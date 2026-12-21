/* Notify the backend of pending approval changes without disclosing the operation. */

#define _POSIX_C_SOURCE 200809L

#include "client.h"
#include "wire.h"

#include <poll.h>
#include <stdio.h>
#include <unistd.h>

int main(void)
{
    int connection = identity_notices();
    if (connection < 0) {
        fputs("identity-notices: cannot connect to identity\n", stderr);
        return 1;
    }
    /* poll(2) reports POLLERR when the pipe reader exits even if events is zero. */
    struct pollfd watched[] = {
        {.fd = connection, .events = POLLIN},
        {.fd = STDOUT_FILENO, .events = 0},
    };
    int status = 0;
    for (;;) {
        if (poll(watched, sizeof watched / sizeof *watched, -1) < 0) {
            perror("identity-notices: poll");
            status = 1;
            break;
        }
        if (watched[1].revents)
            break;
        if (!identity_noticed(connection) || puts(IDENTITY_SAY_NOTICE) == EOF || fflush(stdout))
            break;
    }
    close(connection);
    return status;
}
