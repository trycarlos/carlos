/* Draw the lock screen and mask each character of the secret. */

#define _GNU_SOURCE

#include "face.h"

#include <math.h>
#include <stdio.h>
#include <string.h>
#include <time.h>

#define WAIT_MOST ((unsigned long)IDENTITY_WAIT_S << IDENTITY_WAIT_DOUBLINGS)
/* Limit key size on large displays. */
#define CELL_MOST 120.0

static const double background[] = {0.04, 0.04, 0.05};
static const double ink[] = {0.93, 0.93, 0.95};
static const double faint[] = {0.35, 0.35, 0.40};
static const double alarm[] = {0.94, 0.36, 0.36};

static const struct key {
  enum face_input input;
  const char *digit;
} pad[] = {
    {FACE_TEXT, "1"}, {FACE_TEXT, "2"}, {FACE_TEXT, "3"},  {FACE_TEXT, "4"},
    {FACE_TEXT, "5"}, {FACE_TEXT, "6"}, {FACE_TEXT, "7"},  {FACE_TEXT, "8"},
    {FACE_TEXT, "9"}, {FACE_ERASE, ""}, {FACE_TEXT, "0"}, {FACE_ENTER, ""},
};

struct layout {
  double cell;
  double left;
  double clock;
  double dots;
  double keys;
};

static struct layout layout_for(enum face_kind kind, double width, double height) {
  /* The PIN keypad adds four rows below the clock and input field. */
  double cell = fmin(fmin(width / 4, height / 8), CELL_MOST);
  double top = (height - (kind == FACE_PIN ? 7 : 3) * cell) / 2;
  return (struct layout){cell, (width - 3 * cell) / 2, top + 0.75 * cell, top + 2 * cell,
                         top + 3 * cell};
}

static const char *after(const char *text, const char *prefix) {
  size_t size = strlen(prefix);
  return strncmp(text, prefix, size) ? NULL : text + size;
}

static bool number(const char **text, unsigned long most, unsigned long *value) {
  const char *at = *text;
  unsigned long sum = 0;
  if (*at < '0' || *at > '9') return false;
  for (; *at >= '0' && *at <= '9'; at++) {
    sum = sum * 10 + (unsigned long)(*at - '0');
    if (sum > most) return false;
  }
  *text = at;
  *value = sum;
  return true;
}

static bool lengths(const char *at, unsigned long *greatest) {
  unsigned long least = 0;
  return (at = after(at, " ")) && number(&at, IDENTITY_SECRET_MAX, &least) &&
         (at = after(at, " ")) && number(&at, IDENTITY_SECRET_MAX, greatest) &&
         !strcmp(at, "\n") && least <= *greatest && *greatest > 0;
}

bool face_kind_said(struct face *face, const char *reply) {
  static const struct {
    const char *word;
    enum face_kind kind;
  } kinds[] = {
      {IDENTITY_SAY_NONE, FACE_NONE},
      {IDENTITY_SAY_PIN, FACE_PIN},
      {IDENTITY_SAY_PASSWORD, FACE_PASSWORD},
  };
  enum face_kind kind = FACE_UNKNOWN;
  unsigned long greatest = 0;
  const char *rest = after(reply, IDENTITY_SAY_KIND " ");
  for (size_t i = 0; rest && i < sizeof kinds / sizeof *kinds; i++) {
    const char *at = after(rest, kinds[i].word);
    if (at && (kinds[i].kind == FACE_NONE ? !strcmp(at, "\n") : lengths(at, &greatest)))
      kind = kinds[i].kind;
  }
  size_t most = kind == FACE_PIN || kind == FACE_PASSWORD ? (size_t)greatest : 0;
  if (kind == face->kind && most == face->greatest) return false;
  face_clear(face);
  face->kind = kind;
  face->greatest = most;
  return true;
}

void face_said(struct face *face, const char *word, int64_t now) {
  unsigned long seconds = 0;
  const char *owed = after(word, IDENTITY_SAY_WRONG " ");
  if (!owed) owed = after(word, IDENTITY_SAY_WAIT " ");
  face->wrong = strcmp(word, IDENTITY_SAY_UNLOCKED) != 0;
  face->until = 0;
  if (owed && number(&owed, WAIT_MOST, &seconds) && !*owed && seconds)
    face->until = now + (int64_t)seconds * 1000;
}

static bool fits(enum face_kind kind, const char *text) {
  if (kind == FACE_PIN) return text[0] >= '0' && text[0] <= '9' && !text[1];
  for (const unsigned char *at = (const unsigned char *)text; *at; at++)
    if (*at < 0x20 || *at == 0x7F) return false;
  return true;
}

enum face_change face_input(struct face *face, enum face_input input, const char *text) {
  size_t size = strlen(text);
  if (face->kind == FACE_NONE) return FACE_SUBMIT;
  if (input == FACE_ENTER) return face->length ? FACE_SUBMIT : FACE_SAME;
  if (input == FACE_ERASE && face->length) {
    size_t end = face->length;
    /* Erase the entire UTF-8 code point. */
    do face->length--;
    while (face->length && ((unsigned char)face->typed[face->length] & 0xC0) == 0x80);
    explicit_bzero(face->typed + face->length, end - face->length);
  } else if (input != FACE_TEXT || !size || size > face->greatest - face->length ||
             !fits(face->kind, text)) {
    return FACE_SAME;
  } else {
    memcpy(face->typed + face->length, text, size);
    face->length += size;
  }
  face->wrong = false;
  return FACE_CHANGED;
}

enum face_change face_press(struct face *face, double x, double y, double width, double height) {
  if (face->kind != FACE_PIN) return face->kind == FACE_NONE ? FACE_SUBMIT : FACE_SAME;
  struct layout at = layout_for(face->kind, width, height);
  double column = floor((x - at.left) / at.cell);
  double row = floor((y - at.keys) / at.cell);
  if (!(column >= 0 && column <= 2 && row >= 0 && row <= 3)) return FACE_SAME;
  const struct key *key = &pad[(size_t)(row * 3 + column)];
  return face_input(face, key->input, key->digit);
}

void face_clear(struct face *face) {
  explicit_bzero(face->typed, sizeof face->typed);
  face->length = 0;
}

static void colour(cairo_t *cr, const double rgb[3]) {
  cairo_set_source_rgb(cr, rgb[0], rgb[1], rgb[2]);
}

static void centred(cairo_t *cr, const char *text, double x, double y, double size) {
  cairo_text_extents_t box;
  cairo_set_font_size(cr, size);
  cairo_text_extents(cr, text, &box);
  cairo_move_to(cr, x - box.width / 2 - box.x_bearing, y - box.height / 2 - box.y_bearing);
  cairo_show_text(cr, text);
}

static void field(cairo_t *cr, const struct face *face, double middle, double y, double cell,
                  double wide) {
  size_t characters = 0;
  for (size_t i = 0; i < face->length; i++)
    if (((unsigned char)face->typed[i] & 0xC0) != 0x80) characters++;
  double step = cell * 0.3;
  if ((double)characters > wide / step) characters = (size_t)(wide / step);
  double first = middle - step * (double)characters / 2 + step / 2;
  colour(cr, ink);
  for (size_t i = 0; i < characters; i++) {
    cairo_new_sub_path(cr);
    cairo_arc(cr, first + step * (double)i, y, cell * 0.07, 0, 2 * M_PI);
  }
  cairo_fill(cr);
  colour(cr, face->wrong ? alarm : faint);
  cairo_move_to(cr, middle - wide / 2, y + cell * 0.35);
  cairo_line_to(cr, middle + wide / 2, y + cell * 0.35);
  cairo_stroke(cr);
}

static void glyph(cairo_t *cr, enum face_input input, double x, double y, double cell) {
  double r = cell * 0.15;
  if (input == FACE_ERASE) {
    cairo_move_to(cr, x + r, y);
    cairo_line_to(cr, x - r, y);
    cairo_move_to(cr, x - r / 2, y - r / 2);
    cairo_line_to(cr, x - r, y);
    cairo_line_to(cr, x - r / 2, y + r / 2);
  } else {
    cairo_move_to(cr, x - r, y);
    cairo_line_to(cr, x - r / 3, y + r * 0.7);
    cairo_line_to(cr, x + r, y - r * 0.7);
  }
  cairo_stroke(cr);
}

static void keypad(cairo_t *cr, struct layout at) {
  for (size_t i = 0; i < sizeof pad / sizeof *pad; i++) {
    double x = at.left + ((double)(i % 3) + 0.5) * at.cell;
    double y = at.keys + ((double)(i / 3) + 0.5) * at.cell;
    colour(cr, faint);
    cairo_new_sub_path(cr);
    cairo_arc(cr, x, y, at.cell * 0.4, 0, 2 * M_PI);
    cairo_stroke(cr);
    colour(cr, ink);
    if (pad[i].input == FACE_TEXT)
      centred(cr, pad[i].digit, x, y, at.cell * 0.4);
    else
      glyph(cr, pad[i].input, x, y, at.cell);
  }
}

static void time_of_day(cairo_t *cr, bool twelve_hours, double middle, double y, double size) {
  time_t now = time(NULL);
  struct tm local;
  char text[8];
  if (!localtime_r(&now, &local)) return;
  int hour = twelve_hours ? (local.tm_hour + 11) % 12 + 1 : local.tm_hour;
  snprintf(text, sizeof text, twelve_hours ? "%d:%02d" : "%02d:%02d", hour, local.tm_min);
  colour(cr, ink);
  centred(cr, text, middle, y, size);
}

void face_draw(const struct face *face, cairo_t *cr, cairo_surface_t *cover, double width,
               double height, int64_t now) {
  struct layout at = layout_for(face->kind, width, height);
  double middle = width / 2;
  if (cover) {
    cairo_save(cr);
    /* The wallpaper already matches the buffer size in pixels. */
    cairo_identity_matrix(cr);
    cairo_set_source_surface(cr, cover, 0, 0);
    cairo_paint(cr);
    cairo_restore(cr);
  } else {
    colour(cr, background);
    cairo_paint(cr);
  }
  cairo_set_line_cap(cr, CAIRO_LINE_CAP_ROUND);
  cairo_set_line_width(cr, at.cell / 32);
  cairo_select_font_face(cr, "sans-serif", CAIRO_FONT_SLANT_NORMAL, CAIRO_FONT_WEIGHT_NORMAL);
  time_of_day(cr, face->twelve_hours, middle, at.clock, at.cell * 0.8);
  if (face->kind == FACE_PIN || face->kind == FACE_PASSWORD) {
    double wide = face->kind == FACE_PIN ? 3 * at.cell : fmin(width - at.cell, 8 * at.cell);
    field(cr, face, middle, at.dots, at.cell, wide);
  } else {
    colour(cr, face->kind == FACE_NONE ? ink : faint);
    cairo_new_sub_path(cr);
    cairo_arc(cr, middle, at.dots, at.cell * 0.4, 0, 2 * M_PI);
    if (face->kind == FACE_UNKNOWN) {
      cairo_move_to(cr, middle - at.cell * 0.28, at.dots + at.cell * 0.28);
      cairo_line_to(cr, middle + at.cell * 0.28, at.dots - at.cell * 0.28);
    }
    cairo_stroke(cr);
  }
  if (face->until > now) {
    long long left = (long long)((face->until - now + 999) / 1000);
    char text[24];
    if (left >= 3600)
      snprintf(text, sizeof text, "%lld:%02lld:%02lld", left / 3600, left / 60 % 60, left % 60);
    else
      snprintf(text, sizeof text, "%lld:%02lld", left / 60, left % 60);
    colour(cr, alarm);
    centred(cr, text, middle, at.dots + at.cell * 0.75, at.cell * 0.3);
  }
  if (face->kind == FACE_PIN) keypad(cr, at);
}

int face_tick(const struct face *face, int64_t now) {
  int64_t left = face->until - now;
  return left > 0 ? (int)((left - 1) % 1000 + 1) : -1;
}
