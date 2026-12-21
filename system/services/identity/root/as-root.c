/* Run a command as root only after the owner approves its arguments. */

#define _POSIX_C_SOURCE 200809L

#include "client.h"
#include "wire.h"

#include <errno.h>
#include <stdbool.h>
#include <stdio.h>
#include <string.h>
#include <sysexits.h>
#include <unistd.h>

enum { NOT_RUN = 126, NOT_EXECUTED = 127 };

static bool shown(char operation[static IDENTITY_OPERATION_MAX + 1], char *const words[])
{
    static const char prefix[] = "root:";
    size_t length = sizeof prefix - 1;
    memcpy(operation, prefix, length);
    for (; *words; words++) {
        size_t word = strlen(*words);
        if (!word || length + 1 + word > IDENTITY_OPERATION_MAX)
            return false;
        /* Reserve spaces for argument boundaries on the approval sheet. */
        for (size_t i = 0; i < word; i++)
            if ((unsigned char)(*words)[i] <= ' ' || (unsigned char)(*words)[i] > '~')
                return false;
        operation[length] = ' ';
        memcpy(operation + length + 1, *words, word);
        length += 1 + word;
    }
    operation[length] = '\0';
    return true;
}

int main(int argc, char *argv[])
{
    char operation[IDENTITY_OPERATION_MAX + 1];
    if (argc < 2 || !shown(operation, argv + 1)) {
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
    execvp(argv[1], argv + 1);
    fprintf(stderr, "as-root: %s: %s\n", argv[1], strerror(errno));
    return NOT_EXECUTED;
}
