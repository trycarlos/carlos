/* Read only the newest lock socket and discard queued input on disconnect. */

#define _GNU_SOURCE
#include "channel.h"

#include <poll.h>

static int face = -1;

int lock_channel_init(void)
{
    if (fcntl(STDIN_FILENO, F_SETFD, FD_CLOEXEC) || fcntl(LOCK_CONTROL, F_SETFD, FD_CLOEXEC))
        return -1;
    return 0;
}

static int events(void)
{
    struct pollfd item = {.fd = face, .events = POLLIN | POLLRDHUP};
    int result;
    do {
        result = poll(&item, 1, 0);
    } while (result < 0 && errno == EINTR);
    return result < 0 ? POLLERR : item.revents;
}

int lock_channel_current(void)
{
    if (face < 0 || (events() & (POLLERR | POLLHUP | POLLRDHUP | POLLNVAL)))
        return CHANNEL_EMPTY;
    return face;
}

int lock_channel_next(void)
{
    for (;;) {
        int next = channel_receive(LOCK_CONTROL);
        if (next == CHANNEL_FAILED)
            return CHANNEL_FAILED;
        if (next == CHANNEL_EMPTY)
            break;
        if (face >= 0)
            close(face);
        face = next;
    }
    if (face < 0)
        return CHANNEL_EMPTY;
    /* poll(2) can report readable data and hangup in the same event. */
    int flags = events();
    if (flags & (POLLERR | POLLHUP | POLLRDHUP | POLLNVAL)) {
        close(face);
        face = -1;
        return CHANNEL_EMPTY;
    }
    return flags & POLLIN ? face : CHANNEL_EMPTY;
}
