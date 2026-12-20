/* Check the gateway account's secret; no answer leaves before the wrong count is on disk. */

#define _DEFAULT_SOURCE

#include "secret.h"
#include "wire.h"

#include <errno.h>
#include <fcntl.h>
#include <limits.h>
#include <pwd.h>
#include <shadow.h>
#include <stdbool.h>
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <time.h>
#include <unistd.h>

static const int64_t second = 1000000000;
static const char pending[] = IDENTITY_ATTEMPTS ".new";

static unsigned long attempts;
static int64_t since;

/* CLOCK_BOOTTIME includes time asleep in the retry delay (clock_gettime(2)). */
static int64_t boot_ns(void)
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

void secret_start(void)
{
    since = boot_ns();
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

static bool save(unsigned long count)
{
    char text[sizeof "18446744073709551615\n"];
    int size = snprintf(text, sizeof text, "%lu\n", count);
    char folder[sizeof IDENTITY_ATTEMPTS];
    memcpy(folder, IDENTITY_ATTEMPTS, sizeof folder);
    *strrchr(folder, '/') = 0;

    int fd = open(pending, O_WRONLY | O_CREAT | O_TRUNC | O_CLOEXEC, 0600);
    bool saved = fd >= 0 && write(fd, text, (size_t)size) == size && !fsync(fd);
    if (fd >= 0 && close(fd))
        saved = false;
    if (saved && !rename(pending, IDENTITY_ATTEMPTS)) {
        int dir = open(folder, O_RDONLY | O_DIRECTORY | O_CLOEXEC);
        saved = dir >= 0 && !fsync(dir);
        if (dir >= 0 && close(dir))
            saved = false;
    } else
        saved = false;
    return saved;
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

static const char *hash_of(uid_t uid)
{
    const struct passwd *account = getpwuid(uid);
    if (!account)
        return NULL;
    const struct spwd *entry = getspnam(account->pw_name);
    return entry ? entry->sp_pwdp : NULL;
}

const char *secret_stored(uid_t uid)
{
    const char *hash = hash_of(uid);
    if (!hash)
        return IDENTITY_SAY_REFUSED;
    return *hash ? IDENTITY_SAY_SECRET_SET : IDENTITY_SAY_SECRET_NONE;
}

enum verdict secret_check(uid_t uid, const char *secret, unsigned long *seconds)
{
    const char *hash = hash_of(uid);
    if (!hash)
        return REFUSED;
    if (!*hash)
        return *secret ? REFUSED : right();
    if (!*secret)
        return REFUSED;
    *seconds = owed();
    if (*seconds)
        return WAIT;
    const char *made = crypt(secret, hash);
    /* A null result from crypt(3) is a system error, so the attempt does not count. */
    if (!made)
        return REFUSED;
    if (!strcmp(made, hash))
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
