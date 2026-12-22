/* Store the owner's secret and persist each failed attempt before reporting it. */

#define _DEFAULT_SOURCE

#include "secret.h"
#include "wire.h"

#include <errno.h>
#include <fcntl.h>
#include <limits.h>
#include <stdbool.h>
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <sys/random.h>
#include <time.h>
#include <unistd.h>

/* Leave room for verifiers imported from the login account. */
#define RECORD_MAX 256

static const int64_t second = 1000000000;

enum kind { NONE, PIN, PASSWORD };

/* Existing secrets keep their stored limits when these defaults change. */
static const struct rule {
    const char *word;
    size_t least;
    size_t greatest;
} kinds[] = {
    [NONE] = {IDENTITY_SAY_NONE, 0, 0},
    [PIN] = {IDENTITY_SAY_PIN, IDENTITY_PIN_MIN, IDENTITY_PIN_MAX},
    [PASSWORD] = {IDENTITY_SAY_PASSWORD, IDENTITY_PASSWORD_MIN, IDENTITY_SECRET_MAX},
};

struct record {
    enum kind kind;
    size_t least;
    size_t greatest;
    char verifier[RECORD_MAX];
};

static struct record record;
/* A missing or invalid record must never count as a device without a secret. */
static bool readable;

static unsigned long attempts;
static int64_t since;

/* CLOCK_BOOTTIME includes time asleep in the retry delay (clock_gettime(2)). */
int64_t boot_ns(void)
{
    struct timespec now;
    if (clock_gettime(CLOCK_BOOTTIME, &now)) {
        perror("identity: boot clock");
        exit(EXIT_FAILURE);
    }
    return (int64_t)now.tv_sec * second + now.tv_nsec;
}

static unsigned long wait_for(unsigned long n)
{
    if (!n || n % IDENTITY_TRIES)
        return 0;
    unsigned long doublings = n / IDENTITY_TRIES - 1;
    if (doublings > IDENTITY_WAIT_DOUBLINGS)
        doublings = IDENTITY_WAIT_DOUBLINGS;
    return (unsigned long)IDENTITY_WAIT_S << doublings;
}

static unsigned long owed(void)
{
    int64_t left = (int64_t)wait_for(attempts) * second - (boot_ns() - since);
    return left > 0 ? (unsigned long)((left + second - 1) / second) : 0;
}

static bool parse(char *text, ssize_t size, unsigned long *count)
{
    if (size < 2 || text[size - 1] != '\n')
        return false;
    text[size - 1] = 0;
    if (strspn(text, "0123456789") != (size_t)size - 1)
        return false;
    errno = 0;
    *count = strtoul(text, NULL, 10);
    return errno == 0;
}

static bool kind_of(const char *word, enum kind *kind)
{
    for (size_t i = 0; i < sizeof kinds / sizeof *kinds; i++) {
        if (!strcmp(word, kinds[i].word)) {
            *kind = (enum kind)i;
            return true;
        }
    }
    return false;
}

static bool length_of(const char *text, size_t *length)
{
    if (!*text || strspn(text, "0123456789") != strlen(text))
        return false;
    errno = 0;
    *length = strtoul(text, NULL, 10);
    return errno == 0;
}

static bool parse_record(char *text, size_t size)
{
    if (memchr(text, 0, size))
        return false;
    text[size] = 0;
    char *line[4];
    char *rest = text;
    for (size_t i = 0; i < sizeof line / sizeof *line; i++) {
        char *end = strchr(rest, '\n');
        if (!end)
            return false;
        *end = 0;
        line[i] = rest;
        rest = end + 1;
    }
    char *space = strchr(line[2], ' ');
    if (*rest || strcmp(line[0], IDENTITY_SECRET_FORMAT) || !kind_of(line[1], &record.kind) ||
        !space)
        return false;
    *space = 0;
    if (!length_of(line[2], &record.least) || !length_of(space + 1, &record.greatest))
        return false;
    strcpy(record.verifier, line[3]);
    if (record.kind == NONE)
        return !record.least && !record.greatest && !*record.verifier;
    return record.least && record.least <= record.greatest &&
           record.greatest <= IDENTITY_SECRET_MAX && *record.verifier;
}

static bool load(void)
{
    char text[RECORD_MAX + 1];
    int fd = open(IDENTITY_SECRET, O_RDONLY | O_CLOEXEC);
    ssize_t size = fd < 0 ? -1 : read(fd, text, sizeof text);
    if (size < 0)
        perror("identity: " IDENTITY_SECRET);
    if (fd >= 0)
        close(fd);
    bool parsed = size >= 0 && size <= RECORD_MAX && parse_record(text, (size_t)size);
    if (size >= 0 && !parsed)
        fputs("identity: " IDENTITY_SECRET " is not a secret record\n", stderr);
    return parsed;
}

void secret_start(void)
{
    since = boot_ns();
    readable = load();
    if (!readable)
        fputs("identity: without a secret record no secret can be checked\n", stderr);

    int fd = open(IDENTITY_ATTEMPTS, O_RDONLY | O_CLOEXEC);
    if (fd < 0 && errno == ENOENT)
        return;
    char text[sizeof "18446744073709551615\n"];
    ssize_t size = fd < 0 ? -1 : read(fd, text, sizeof text);
    if (fd >= 0)
        close(fd);
    if (size == (ssize_t)sizeof text || !parse(text, size, &attempts)) {
        attempts = 0;
        fputs("identity: the attempt count does not parse; counting from 0\n", stderr);
    }
}

static enum verdict replace(const char *path, const char *text, size_t size)
{
    char pending[PATH_MAX];
    char folder[PATH_MAX];
    snprintf(pending, sizeof pending, "%s.new", path);
    snprintf(folder, sizeof folder, "%.*s", (int)(strrchr(path, '/') - path), path);

    int fd = open(pending, O_WRONLY | O_CREAT | O_TRUNC | O_CLOEXEC, 0600);
    bool written = fd >= 0 && write(fd, text, size) == (ssize_t)size && !fsync(fd);
    if (fd >= 0 && close(fd))
        written = false;
    if (!written || rename(pending, path))
        return FAILED;
    /* Sync the directory to make the rename durable (fsync(2)). */
    int dir = open(folder, O_RDONLY | O_DIRECTORY | O_CLOEXEC);
    bool durable = dir >= 0 && !fsync(dir);
    if (dir >= 0 && close(dir))
        durable = false;
    return durable ? CHANGED : UNCONFIRMED;
}

static bool save(unsigned long count)
{
    char text[sizeof "18446744073709551615\n"];
    int size = snprintf(text, sizeof text, "%lu\n", count);
    return replace(IDENTITY_ATTEMPTS, text, (size_t)size) == CHANGED;
}

/* Compare a crypt result with the stored verifier without leaking where they differ. */
static bool verifier_matches(const char *made, const char *stored)
{
    size_t made_length = strlen(made);
    size_t stored_length = strlen(stored);
    size_t length = made_length > stored_length ? made_length : stored_length;
    unsigned char differ = made_length != stored_length;
    for (size_t i = 0; i < length; i++)
        differ |= (i < made_length ? (unsigned char)made[i] : 0) ^
                  (i < stored_length ? (unsigned char)stored[i] : 0);
    return !differ;
}

/* A failed counter reset must not prevent a valid unlock. */
static enum verdict right(void)
{
    if (attempts) {
        attempts = 0;
        if (!save(0))
            perror("identity: the attempt count cannot be reset");
    }
    return RIGHT;
}

const char *secret_stored(void)
{
    if (!readable)
        return IDENTITY_SAY_REFUSED;
    return record.kind == NONE ? IDENTITY_SAY_SECRET_NONE : IDENTITY_SAY_SECRET_SET;
}

bool secret_is_set(void)
{
    return readable && record.kind != NONE;
}

void secret_kind(char reply[IDENTITY_REPLY_MAX])
{
    if (!readable)
        snprintf(reply, IDENTITY_REPLY_MAX, "%s\n", IDENTITY_SAY_REFUSED);
    else if (record.kind == NONE)
        snprintf(reply, IDENTITY_REPLY_MAX, "%s %s\n", IDENTITY_SAY_KIND, kinds[NONE].word);
    else
        snprintf(reply, IDENTITY_REPLY_MAX, "%s %s %zu %zu\n", IDENTITY_SAY_KIND,
                 kinds[record.kind].word, record.least, record.greatest);
}

void secret_rules(char reply[IDENTITY_REPLY_MAX])
{
    snprintf(reply, IDENTITY_REPLY_MAX, "%s %s %zu %zu %s %zu %zu\n", IDENTITY_SAY_RULES,
             kinds[PIN].word, kinds[PIN].least, kinds[PIN].greatest, kinds[PASSWORD].word,
             kinds[PASSWORD].least, kinds[PASSWORD].greatest);
}

enum verdict secret_check(const char *secret, unsigned long *seconds)
{
    if (!readable)
        return REFUSED;
    if (record.kind == NONE)
        return *secret ? REFUSED : right();
    if (!*secret)
        return REFUSED;
    *seconds = owed();
    if (*seconds)
        return WAIT;
    const char *made = crypt(secret, record.verifier);
    /* A null result from crypt(3) is a system error, so the attempt does not count. */
    if (!made)
        return REFUSED;
    if (verifier_matches(made, record.verifier))
        return right();

    if (attempts < ULONG_MAX)
        attempts++;
    /* Exit before reporting a failed attempt if its count cannot be saved. */
    if (!save(attempts)) {
        perror("identity: the attempt count cannot be written");
        exit(EXIT_FAILURE);
    }
    since = boot_ns();
    *seconds = wait_for(attempts);
    return WRONG;
}

static bool fits(enum kind kind, const char *next)
{
    size_t size = strlen(next);
    if (size < kinds[kind].least || size > kinds[kind].greatest)
        return false;
    for (const unsigned char *byte = (const unsigned char *)next; *byte; byte++) {
        if (kind == PIN ? (*byte < '0' || *byte > '9') : (*byte < 0x20 || *byte == 0x7f))
            return false;
    }
    return true;
}

/* Rollback must restore this verifier to the login account. */
static bool verifier_of(const char *next, char verifier[RECORD_MAX])
{
    static const char alphabet[] =
        "./0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz";
    unsigned char bytes[16];
    if (getrandom(bytes, sizeof bytes, 0) != (ssize_t)sizeof bytes)
        return false;
    char salt[sizeof bytes + 1] = {0};
    /* Each of the 64 salt characters maps to exactly four byte values. */
    for (size_t i = 0; i < sizeof bytes; i++)
        salt[i] = alphabet[bytes[i] % (sizeof alphabet - 1)];
    char setting[sizeof "$6$$" + sizeof bytes];
    snprintf(setting, sizeof setting, "$6$%s$", salt);
    const char *made = crypt(next, setting);
    /* musl can return "*" on failure, so check the verifier prefix as well. */
    if (!made || strncmp(made, setting, strlen(setting)) || strlen(made) >= RECORD_MAX)
        return false;
    strcpy(verifier, made);
    return true;
}

static enum verdict save_record(const struct record *made)
{
    char text[RECORD_MAX + 1];
    int size = snprintf(text, sizeof text, "%s\n%s\n%zu %zu\n%s\n", IDENTITY_SECRET_FORMAT,
                        kinds[made->kind].word, made->least, made->greatest, made->verifier);
    if (size < 0 || size > RECORD_MAX)
        return FAILED;
    return replace(IDENTITY_SECRET, text, (size_t)size);
}

enum verdict secret_change(const char *kind, const char *current, const char *next,
                           unsigned long *seconds)
{
    enum kind chosen;
    if (!readable || !kind_of(kind, &chosen))
        return REFUSED;
    if (!fits(chosen, next))
        return UNFIT;
    enum verdict verdict = secret_check(current, seconds);
    if (verdict != RIGHT)
        return verdict;

    struct record made = {
        .kind = chosen,
        .least = kinds[chosen].least,
        .greatest = kinds[chosen].greatest,
    };
    verdict = chosen == NONE || verifier_of(next, made.verifier) ? save_record(&made) : FAILED;
    if (verdict == FAILED) {
        perror("identity: the secret record cannot be replaced");
        return FAILED;
    }
    record = made;
    if (verdict == UNCONFIRMED)
        perror("identity: the secret record's folder cannot be synced");
    return verdict;
}
