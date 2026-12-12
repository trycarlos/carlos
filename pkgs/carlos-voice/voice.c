/* carlos-voice: Carlos's voice on the phone. It turns text into American English phonemes exactly
 * as Piper does (espeak-ng's `en-us`, clause by clause, punctuation kept) and turns a Piper voice's
 * phoneme ids into 16-bit PCM with onnxruntime. One request per line on stdin, one answer per line
 * on stdout; `speak` follows its header with raw PCM bytes.
 *
 *   carlos-voice --model <voice.onnx> [--threads 2] [--espeak-data <dir>] [--sample-rate <hz>]
 *
 * See README.md for the protocol. */

#include <errno.h>
#include <inttypes.h>
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

#include <espeak-ng/speak_lib.h>
#include <onnxruntime/onnxruntime_c_api.h>

/* espeak-ng's clause terminators, as piper1-gpl's src/piper/espeakbridge.c names them:
 * https://github.com/OHF-Voice/piper1-gpl, v1.8.0 (the last with src/piper/). */
#define CLAUSE_INTONATION_FULL_STOP 0x00000000
#define CLAUSE_INTONATION_COMMA 0x00001000
#define CLAUSE_INTONATION_QUESTION 0x00002000
#define CLAUSE_INTONATION_EXCLAMATION 0x00003000

#define CLAUSE_TYPE_CLAUSE 0x00040000
#define CLAUSE_TYPE_SENTENCE 0x00080000

#define CLAUSE_PERIOD (40 | CLAUSE_INTONATION_FULL_STOP | CLAUSE_TYPE_SENTENCE)
#define CLAUSE_COMMA (20 | CLAUSE_INTONATION_COMMA | CLAUSE_TYPE_CLAUSE)
#define CLAUSE_QUESTION (40 | CLAUSE_INTONATION_QUESTION | CLAUSE_TYPE_SENTENCE)
#define CLAUSE_EXCLAMATION (45 | CLAUSE_INTONATION_EXCLAMATION | CLAUSE_TYPE_SENTENCE)
#define CLAUSE_COLON (30 | CLAUSE_INTONATION_FULL_STOP | CLAUSE_TYPE_CLAUSE)
#define CLAUSE_SEMICOLON (30 | CLAUSE_INTONATION_COMMA | CLAUSE_TYPE_CLAUSE)

/* Sentences in the `phonemes` answer are parted by this, so the caller can apply Carlos's accent to
 * each sentence (the fixture's `american` values are per sentence). It is documented in README.md. */
#define SENTENCE_SEPARATOR " | "

static const OrtApi *ort = NULL;
static OrtEnv *ort_env = NULL;
static OrtSession *ort_session = NULL;
static OrtMemoryInfo *ort_mem = NULL;
static OrtAllocator *ort_alloc = NULL;
static char **input_names = NULL;
static size_t input_count = 0;
static char *output_name = NULL;
static int model_sample_rate = 22050;

/* A growable string. */
typedef struct {
  char *p;
  size_t n;
  size_t cap;
} Buf;

static void buf_free(Buf *b) {
  free(b->p);
  b->p = NULL;
  b->n = b->cap = 0;
}

static int buf_reserve(Buf *b, size_t extra) {
  if (b->n + extra + 1 <= b->cap) return 0;
  size_t cap = b->cap ? b->cap : 64;
  while (cap < b->n + extra + 1) cap *= 2;
  char *p = realloc(b->p, cap);
  if (!p) return -1;
  b->p = p;
  b->cap = cap;
  return 0;
}

static int buf_append(Buf *b, const char *s) {
  size_t len = strlen(s);
  if (buf_reserve(b, len) != 0) return -1;
  memcpy(b->p + b->n, s, len);
  b->n += len;
  b->p[b->n] = 0;
  return 0;
}

static int buf_append_char(Buf *b, char c) {
  if (buf_reserve(b, 1) != 0) return -1;
  b->p[b->n++] = c;
  b->p[b->n] = 0;
  return 0;
}

static int ort_check(OrtStatus *status, char *err, size_t errlen) {
  if (!status) return 0;
  if (err && errlen) {
    const char *message = ort->GetErrorMessage(status);
    snprintf(err, errlen, "%s", message ? message : "onnxruntime error");
  }
  ort->ReleaseStatus(status);
  return -1;
}

/* Piper's EspeakPhonemizer.phonemize: each clause gets its terminator back, , : and ; also get a
 * space and do not end the sentence; a sentence's clauses are joined into one string. */
static int phonemize_text(const char *text, Buf *out, char *err, size_t errlen) {
  if (espeak_SetVoiceByName("en-us") != EE_OK) {
    snprintf(err, errlen, "failed to set espeak-ng voice en-us");
    return -1;
  }

  const void *ptr = text;
  Buf sentence = {0};
  int first = 1;
  int pending = 0;

  while (ptr != NULL) {
    int terminator = 0;
    const char *phonemes =
        espeak_TextToPhonemesWithTerminator(&ptr, espeakCHARS_AUTO, espeakPHONEMES_IPA, &terminator);
    if (!phonemes) phonemes = "";
    terminator &= 0x000FFFFF;

    const char *terminator_str = "";
    int clause = 0; /* a comma, colon or semicolon: not a sentence boundary */
    if (terminator == CLAUSE_PERIOD) {
      terminator_str = ".";
    } else if (terminator == CLAUSE_QUESTION) {
      terminator_str = "?";
    } else if (terminator == CLAUSE_EXCLAMATION) {
      terminator_str = "!";
    } else if (terminator == CLAUSE_COMMA) {
      terminator_str = ",";
      clause = 1;
    } else if (terminator == CLAUSE_COLON) {
      terminator_str = ":";
      clause = 1;
    } else if (terminator == CLAUSE_SEMICOLON) {
      terminator_str = ";";
      clause = 1;
    }

    /* Drop (lang) switches, as piper's re.sub(r"\([^)]+\)", "", ...) does. */
    for (const char *s = phonemes; *s; s++) {
      if (*s == '(') {
        const char *close = strchr(s + 1, ')');
        if (close && close > s + 1) {
          s = close;
          continue;
        }
      }
      if (buf_append_char(&sentence, *s) != 0) {
        buf_free(&sentence);
        snprintf(err, errlen, "out of memory");
        return -1;
      }
    }
    if (buf_append(&sentence, terminator_str) != 0 ||
        (clause && buf_append_char(&sentence, ' ')) != 0) {
      buf_free(&sentence);
      snprintf(err, errlen, "out of memory");
      return -1;
    }
    pending = 1;

    if (terminator & CLAUSE_TYPE_SENTENCE) {
      if (!first && buf_append(out, SENTENCE_SEPARATOR) != 0) {
        buf_free(&sentence);
        snprintf(err, errlen, "out of memory");
        return -1;
      }
      if (buf_append(out, sentence.p ? sentence.p : "") != 0) {
        buf_free(&sentence);
        snprintf(err, errlen, "out of memory");
        return -1;
      }
      first = 0;
      pending = 0;
      sentence.n = 0;
      if (sentence.p) sentence.p[0] = 0;
    }
  }

  if (pending) {
    if (!first && buf_append(out, SENTENCE_SEPARATOR) != 0) {
      buf_free(&sentence);
      snprintf(err, errlen, "out of memory");
      return -1;
    }
    if (buf_append(out, sentence.p ? sentence.p : "") != 0) {
      buf_free(&sentence);
      snprintf(err, errlen, "out of memory");
      return -1;
    }
  }

  buf_free(&sentence);
  return 0;
}

/* The voice's `sample_rate` from `<model>.json`, or the 22050 default. */
static int read_sample_rate(const char *model_path) {
  size_t len = strlen(model_path) + sizeof(".json");
  char *path = malloc(len);
  if (!path) return 22050;
  snprintf(path, len, "%s.json", model_path);
  FILE *f = fopen(path, "rb");
  free(path);
  if (!f) return 22050;
  char *data = NULL;
  size_t cap = 0;
  size_t got = 0;
  for (;;) {
    if (got + 4096 + 1 > cap) {
      cap = cap ? cap * 2 : 8192;
      char *p = realloc(data, cap);
      if (!p) {
        free(data);
        fclose(f);
        return 22050;
      }
      data = p;
    }
    size_t n = fread(data + got, 1, 4096, f);
    got += n;
    if (n == 0) break;
  }
  fclose(f);
  if (!data) return 22050;
  data[got] = 0;

  int rate = 22050;
  char *key = strstr(data, "\"sample_rate\"");
  if (key) {
    char *colon = strchr(key, ':');
    if (colon) {
      char *end = NULL;
      long value = strtol(colon + 1, &end, 10);
      if (end != colon + 1 && value > 0 && value <= 192000) rate = (int)value;
    }
  }
  free(data);
  return rate;
}

static int load_model(const char *path, int threads, char *err, size_t errlen) {
  if (ort_check(ort->CreateEnv(ORT_LOGGING_LEVEL_WARNING, "carlos-voice", &ort_env), err, errlen))
    return -1;

  OrtSessionOptions *options = NULL;
  if (ort_check(ort->CreateSessionOptions(&options), err, errlen)) return -1;
  if (ort_check(ort->SetIntraOpNumThreads(options, threads), err, errlen) ||
      ort_check(ort->SetInterOpNumThreads(options, 1), err, errlen)) {
    ort->ReleaseSessionOptions(options);
    return -1;
  }
  int rc = ort_check(ort->CreateSession(ort_env, path, options, &ort_session), err, errlen);
  ort->ReleaseSessionOptions(options);
  if (rc) return -1;

  if (ort_check(ort->GetAllocatorWithDefaultOptions(&ort_alloc), err, errlen)) return -1;
  if (ort_check(ort->CreateCpuMemoryInfo(OrtArenaAllocator, OrtMemTypeDefault, &ort_mem), err,
                errlen))
    return -1;

  if (ort_check(ort->SessionGetInputCount(ort_session, &input_count), err, errlen)) return -1;
  input_names = calloc(input_count ? input_count : 1, sizeof(char *));
  if (!input_names) {
    snprintf(err, errlen, "out of memory");
    return -1;
  }
  for (size_t i = 0; i < input_count; i++) {
    char *name = NULL;
    if (ort_check(ort->SessionGetInputName(ort_session, i, ort_alloc, &name), err, errlen))
      return -1;
    input_names[i] = name;
  }

  size_t output_count = 0;
  if (ort_check(ort->SessionGetOutputCount(ort_session, &output_count), err, errlen)) return -1;
  if (output_count < 1) {
    snprintf(err, errlen, "model has no outputs");
    return -1;
  }
  if (ort_check(ort->SessionGetOutputName(ort_session, 0, ort_alloc, &output_name), err, errlen))
    return -1;

  return 0;
}

static void release_tensors(OrtValue **values, int64_t *ids, int64_t *lengths, float *scales) {
  for (size_t i = 0; i < input_count; i++) {
    if (values[i]) ort->ReleaseValue(values[i]);
  }
  free(values);
  free(ids);
  free(lengths);
  free(scales);
}

static int handle_speak(char *args, char *err, size_t errlen) {
  double noise_scale, length_scale, noise_w;
  char *cursor = args;
  char *end = NULL;

  noise_scale = strtod(cursor, &end);
  if (end == cursor) {
    snprintf(err, errlen, "speak: bad noise_scale");
    return -1;
  }
  cursor = end;
  length_scale = strtod(cursor, &end);
  if (end == cursor) {
    snprintf(err, errlen, "speak: bad length_scale");
    return -1;
  }
  cursor = end;
  noise_w = strtod(cursor, &end);
  if (end == cursor) {
    snprintf(err, errlen, "speak: bad noise_w");
    return -1;
  }
  cursor = end;

  size_t id_count = 0;
  size_t id_cap = 128;
  int64_t *ids = malloc(id_cap * sizeof(int64_t));
  if (!ids) {
    snprintf(err, errlen, "out of memory");
    return -1;
  }
  for (;;) {
    while (*cursor == ' ' || *cursor == '\t') cursor++;
    if (*cursor == 0) break;
    long long value = strtoll(cursor, &end, 10);
    if (end == cursor) {
      free(ids);
      snprintf(err, errlen, "speak: bad id");
      return -1;
    }
    if (id_count == id_cap) {
      id_cap *= 2;
      int64_t *p = realloc(ids, id_cap * sizeof(int64_t));
      if (!p) {
        free(ids);
        snprintf(err, errlen, "out of memory");
        return -1;
      }
      ids = p;
    }
    ids[id_count++] = (int64_t)value;
    cursor = end;
  }
  if (id_count == 0) {
    free(ids);
    snprintf(err, errlen, "speak: no ids");
    return -1;
  }

  int64_t *lengths = malloc(sizeof(int64_t));
  float *scales = malloc(3 * sizeof(float));
  OrtValue **values = calloc(input_count ? input_count : 1, sizeof(OrtValue *));
  if (!lengths || !scales || !values) {
    release_tensors(values, ids, lengths, scales);
    snprintf(err, errlen, "out of memory");
    return -1;
  }
  lengths[0] = (int64_t)id_count;
  scales[0] = (float)noise_scale;
  scales[1] = (float)length_scale;
  scales[2] = (float)noise_w;

  int64_t input_dims[2] = {1, (int64_t)id_count};
  int64_t scalar_dims[1] = {1};
  int64_t scales_dims[1] = {3};

  int rc = -1;
  for (size_t i = 0; i < input_count; i++) {
    const char *name = input_names[i];
    if (strcmp(name, "input") == 0) {
      if (ort_check(ort->CreateTensorWithDataAsOrtValue(
                        ort_mem, ids, id_count * sizeof(int64_t), input_dims, 2,
                        ONNX_TENSOR_ELEMENT_DATA_TYPE_INT64, &values[i]),
                    err, errlen))
        goto done;
    } else if (strcmp(name, "input_lengths") == 0) {
      if (ort_check(ort->CreateTensorWithDataAsOrtValue(
                        ort_mem, lengths, sizeof(int64_t), scalar_dims, 1,
                        ONNX_TENSOR_ELEMENT_DATA_TYPE_INT64, &values[i]),
                    err, errlen))
        goto done;
    } else if (strcmp(name, "scales") == 0) {
      if (ort_check(ort->CreateTensorWithDataAsOrtValue(
                        ort_mem, scales, 3 * sizeof(float), scales_dims, 1,
                        ONNX_TENSOR_ELEMENT_DATA_TYPE_FLOAT, &values[i]),
                    err, errlen))
        goto done;
    } else if (strcmp(name, "sid") == 0) {
      static int64_t sid = 0;
      if (ort_check(ort->CreateTensorWithDataAsOrtValue(
                        ort_mem, &sid, sizeof(int64_t), scalar_dims, 1,
                        ONNX_TENSOR_ELEMENT_DATA_TYPE_INT64, &values[i]),
                    err, errlen))
        goto done;
    } else {
      snprintf(err, errlen, "speak: unsupported model input '%s'", name);
      goto done;
    }
  }

  OrtValue *output = NULL;
  const char *output_names[1] = {output_name};
  if (ort_check(ort->Run(ort_session, NULL, (const char *const *)input_names,
                         (const OrtValue *const *)values, input_count, output_names, 1, &output),
                err, errlen))
    goto done;

  OrtTensorTypeAndShapeInfo *info = NULL;
  size_t samples = 0;
  float *audio = NULL;
  if (ort_check(ort->GetTensorTypeAndShape(output, &info), err, errlen)) {
    ort->ReleaseValue(output);
    goto done;
  }
  if (ort_check(ort->GetTensorShapeElementCount(info, &samples), err, errlen)) {
    ort->ReleaseTensorTypeAndShapeInfo(info);
    ort->ReleaseValue(output);
    goto done;
  }
  ort->ReleaseTensorTypeAndShapeInfo(info);
  if (ort_check(ort->GetTensorMutableData(output, (void **)&audio), err, errlen)) {
    ort->ReleaseValue(output);
    goto done;
  }

  int16_t *pcm = malloc(samples * sizeof(int16_t));
  if (!pcm && samples > 0) {
    ort->ReleaseValue(output);
    snprintf(err, errlen, "out of memory");
    goto done;
  }
  for (size_t i = 0; i < samples; i++) {
    double value = (double)audio[i] * 32767.0;
    if (value > 32767.0) value = 32767.0;
    if (value < -32767.0) value = -32767.0;
    pcm[i] = (int16_t)value;
  }
  ort->ReleaseValue(output);

  printf("audio %zu %d\n", samples * sizeof(int16_t), model_sample_rate);
  fflush(stdout);
  if (samples > 0) fwrite(pcm, sizeof(int16_t), samples, stdout);
  fflush(stdout);
  free(pcm);
  rc = 0;

done:
  release_tensors(values, ids, lengths, scales);
  return rc;
}

static void usage(void) {
  fprintf(stderr,
          "usage: carlos-voice --model <voice.onnx> [--threads N] "
          "[--espeak-data <dir>] [--sample-rate <hz>]\n");
}

int main(int argc, char **argv) {
  const char *model_path = NULL;
  const char *espeak_data = "/usr/share/espeak-ng-data";
  int threads = 2;
  int sample_rate_override = 0;

  for (int i = 1; i < argc; i++) {
    if (strcmp(argv[i], "--model") == 0 && i + 1 < argc) {
      model_path = argv[++i];
    } else if (strcmp(argv[i], "--threads") == 0 && i + 1 < argc) {
      threads = atoi(argv[++i]);
      if (threads < 1) threads = 1;
    } else if (strcmp(argv[i], "--espeak-data") == 0 && i + 1 < argc) {
      espeak_data = argv[++i];
    } else if (strcmp(argv[i], "--sample-rate") == 0 && i + 1 < argc) {
      sample_rate_override = atoi(argv[++i]);
    } else {
      usage();
      return 2;
    }
  }
  if (!model_path) {
    usage();
    return 2;
  }

  setvbuf(stdout, NULL, _IONBF, 0);

  if (espeak_Initialize(AUDIO_OUTPUT_SYNCHRONOUS, 0, espeak_data, 0) < 0) {
    printf("error failed to initialize espeak-ng with data at %s\n", espeak_data);
    fflush(stdout);
    return 1;
  }
  if (espeak_SetVoiceByName("en-us") != EE_OK) {
    printf("error failed to set espeak-ng voice en-us\n");
    fflush(stdout);
    return 1;
  }

  const OrtApiBase *base = OrtGetApiBase();
  ort = base->GetApi(ORT_API_VERSION);
  if (!ort) {
    printf("error onnxruntime API version %d is not available\n", ORT_API_VERSION);
    fflush(stdout);
    return 1;
  }

  char err[512] = "";
  if (load_model(model_path, threads, err, sizeof err) != 0) {
    printf("error %s\n", err);
    fflush(stdout);
    return 1;
  }

  model_sample_rate =
      sample_rate_override > 0 ? sample_rate_override : read_sample_rate(model_path);

  char *line = NULL;
  size_t line_cap = 0;
  ssize_t got;
  while ((got = getline(&line, &line_cap, stdin)) >= 0) {
    while (got > 0 && (line[got - 1] == '\n' || line[got - 1] == '\r')) line[--got] = 0;
    if (got == 0) continue;

    if (strcmp(line, "quit") == 0) break;

    if (strncmp(line, "phonemes", 8) == 0 && (line[8] == ' ' || line[8] == 0)) {
      const char *text = line[8] == ' ' ? line + 9 : "";
      Buf out = {0};
      if (phonemize_text(text, &out, err, sizeof err) != 0) {
        printf("error %s\n", err);
      } else {
        printf("%s\n", out.p ? out.p : "");
      }
      buf_free(&out);
      fflush(stdout);
      continue;
    }

    if (strncmp(line, "speak", 5) == 0 && (line[5] == ' ' || line[5] == 0)) {
      char *args = line[5] == ' ' ? line + 6 : line + 5;
      if (handle_speak(args, err, sizeof err) != 0) {
        printf("error %s\n", err);
        fflush(stdout);
      }
      continue;
    }

    printf("error unknown command\n");
    fflush(stdout);
  }

  free(line);
  return 0;
}
