/* Run a command as root only after the owner approves its arguments. */

#define _POSIX_C_SOURCE 200809L

#include "client.h"
#include "wire.h"

#include <errno.h>
#include <limits.h>
#include <stdbool.h>
#include <stdio.h>
#include <string.h>
#include <sysexits.h>
#include <sys/stat.h>
#include <unistd.h>

enum { NOT_RUN = 126, NOT_EXECUTED = 127 };

static bool shown(char operation[static IDENTITY_OPERATION_MAX + 1], const char *command,
                  char *const rest[])
{
    size_t length = 0;
    const char *word = command;
    char *const *next = rest;
    for (;;) {
        size_t size = strlen(word);
        size_t start = length ? length + 1 : 0;
        if (!size || start + size > IDENTITY_OPERATION_MAX)
            return false;
        /* Reserve spaces for argument boundaries on the approval sheet. */
        for (size_t i = 0; i < size; i++)
            if ((unsigned char)word[i] <= ' ' || (unsigned char)word[i] > '~')
                return false;
        if (start)
            operation[length] = ' ';
        memcpy(operation + start, word, size);
        length = start + size;
        if (!*next)
            break;
        word = *next++;
    }
    operation[length] = '\0';
    return true;
}

static const char search[] = "/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin";

static bool safe(const char *path)
{
    struct stat file, folder;
    if (stat(path, &file) || !S_ISREG(file.st_mode) ||
        !(file.st_mode & (S_IXUSR | S_IXGRP | S_IXOTH)) || file.st_uid != 0 ||
        (file.st_mode & (S_IWGRP | S_IWOTH)))
        return false;
    const char *slash = strrchr(path, '/');
    if (!slash)
        return false;
    size_t length = slash == path ? 1 : (size_t)(slash - path);
    char directory[PATH_MAX];
    if (length >= sizeof directory)
        return false;
    memcpy(directory, path, length);
    directory[length] = '\0';
    if (stat(directory, &folder) || !S_ISDIR(folder.st_mode) || folder.st_uid != 0 ||
        (folder.st_mode & (S_IWGRP | S_IWOTH)))
        return false;
    return true;
}

static bool resolve(const char *name, char resolved[PATH_MAX])
{
    if (strchr(name, '/')) {
        if (name[0] != '/' || strlen(name) >= PATH_MAX)
            return false;
        strcpy(resolved, name);
        return safe(resolved);
    }
    const char *directory = search;
    for (;;) {
        const char *end = strchr(directory, ':');
        size_t length = end ? (size_t)(end - directory) : strlen(directory);
        int written = snprintf(resolved, PATH_MAX, "%.*s/%s", (int)length, directory, name);
        if (written < 0 || written >= PATH_MAX)
            return false;
        struct stat file;
        if (!stat(resolved, &file))
            return safe(resolved);
        if (errno != ENOENT && errno != ENOTDIR)
            return false;
        if (!end)
            return false;
        directory = end + 1;
    }
}

int main(int argc, char *argv[])
{
    char operation[IDENTITY_OPERATION_MAX + 1];
    if (argc < 2) {
        fputs("as-root: this command cannot be shown for approval; put it in a script\n", stderr);
        return EX_USAGE;
    }
    char resolved[PATH_MAX];
    if (!resolve(argv[1], resolved)) {
        fprintf(stderr, "as-root: %s: not a root-owned executable in a root-owned directory\n",
                argv[1]);
        return NOT_EXECUTED;
    }
    if (!shown(operation, resolved, argv + 2)) {
        fputs("as-root: this command cannot be shown for approval; put it in a script\n", stderr);
        return EX_USAGE;
    }
    if (geteuid() != 0) {
        fputs("as-root: run it through doas or sudo\n", stderr);
        return NOT_RUN;
    }
    const char *said;
    if (identity_request(operation, &said) != IDENTITY_APPROVED) {
        fprintf(stderr, "as-root: not approved (%s)\n", said);
        return NOT_RUN;
    }
    execv(resolved, argv + 1);
    fprintf(stderr, "as-root: %s: %s\n", argv[1], strerror(errno));
    return NOT_EXECUTED;
}
