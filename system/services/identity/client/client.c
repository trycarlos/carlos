/* Query Identity with a timeout and discard the connection after a failed exchange. */

#define _POSIX_C_SOURCE 200809L

#include "client.h"
#include "wire.h"

#include <stdbool.h>
#include <stdint.h>
#include <stdio.h>
#include <string.h>
#include <sys/socket.h>
#include <sys/time.h>
#include <sys/un.h>
#include <unistd.h>

static const struct {
    const char *word;
    enum identity_session session;
} answers[] = {
    {IDENTITY_SAY_UNLOCKED, IDENTITY_UNLOCKED},
    {IDENTITY_SAY_LOCKED, IDENTITY_LOCKED},
    {IDENTITY_SAY_NONE, IDENTITY_NONE},
};

static bool say(int connection, const char *message)
{
    size_t length = strlen(message);
    return send(connection, message, length, MSG_NOSIGNAL) == (ssize_t)length;
}

static enum identity_session receive(int connection, const char *prefix)
{
    char reply[IDENTITY_REPLY_MAX];
    ssize_t got = recv(connection, reply, sizeof reply, 0);
    for (size_t i = 0; got > 0 && i < sizeof answers / sizeof *answers; i++) {
        char line[IDENTITY_REPLY_MAX];
        int length = snprintf(line, sizeof line, "%s%s\n", prefix, answers[i].word);
        if (length == got && !memcmp(line, reply, (size_t)got))
            return answers[i].session;
    }
    return IDENTITY_UNAVAILABLE;
}

int identity_connect(void)
{
    struct sockaddr_un address = {.sun_family = AF_UNIX, .sun_path = IDENTITY_SOCKET};
    struct timeval bound = {
        .tv_sec = IDENTITY_BOUND_MS / 1000,
        .tv_usec = IDENTITY_BOUND_MS % 1000 * 1000,
    };
    int connection = socket(AF_UNIX, SOCK_SEQPACKET | SOCK_CLOEXEC, 0);
    if (connection < 0)
        return -1;
    /* SO_SNDTIMEO also limits connect(2) when the backlog is full (socket(7)). */
    if (setsockopt(connection, SOL_SOCKET, SO_SNDTIMEO, &bound, sizeof bound) ||
        setsockopt(connection, SOL_SOCKET, SO_RCVTIMEO, &bound, sizeof bound) ||
        connect(connection, (const struct sockaddr *)&address, sizeof address)) {
        close(connection);
        return -1;
    }
    return connection;
}

enum identity_session identity_ask(int *connection, pid_t sender)
{
    char request[IDENTITY_REQUEST_MAX];
    snprintf(request, sizeof request, IDENTITY_ASK_SESSION " %jd", (intmax_t)sender);
    if (*connection < 0)
        *connection = identity_connect();
    enum identity_session session = IDENTITY_UNAVAILABLE;
    if (*connection >= 0 && say(*connection, request))
        session = receive(*connection, "");
    /* A late reply could otherwise answer the next request. */
    if (session == IDENTITY_UNAVAILABLE && *connection >= 0) {
        close(*connection);
        *connection = -1;
    }
    return session;
}

enum identity_session identity_state(void)
{
    int connection = identity_connect();
    if (connection < 0)
        return IDENTITY_UNAVAILABLE;
    enum identity_session session = IDENTITY_UNAVAILABLE;
    if (say(connection, IDENTITY_ASK_STATE))
        session = receive(connection, IDENTITY_SAY_STATE " ");
    close(connection);
    return session;
}

int identity_watch(void)
{
    int connection = identity_connect();
    if (connection >= 0 && !say(connection, IDENTITY_ASK_WATCH)) {
        close(connection);
        return -1;
    }
    return connection;
}

enum identity_session identity_watched(int connection)
{
    return receive(connection, IDENTITY_SAY_STATE " ");
}
