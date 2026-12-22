/* Transfer one private socket per launch, with no address to reopen. */

#ifndef CARLOS_CHANNEL_H
#define CARLOS_CHANNEL_H

#include <errno.h>
#include <fcntl.h>
#include <string.h>
#include <sys/socket.h>
#include <unistd.h>

enum { LOCK_CONTROL = 4, DISPLAY_CONTROL = 5, LOCK_DISPLAY = 3 };

static inline int channel_pair(int type, int pair[2])
{
    return socketpair(AF_UNIX, type | SOCK_CLOEXEC, 0, pair);
}

static inline int channel_send(int link, int fd)
{
    char tag = 'L';
    struct iovec iov = {&tag, 1};
    union {
        struct cmsghdr align;
        char bytes[CMSG_SPACE(sizeof(int))];
    } control = {0};
    struct msghdr msg = {.msg_iov = &iov, .msg_iovlen = 1,
                         .msg_control = control.bytes, .msg_controllen = sizeof control.bytes};
    struct cmsghdr *h = CMSG_FIRSTHDR(&msg);
    h->cmsg_len = CMSG_LEN(sizeof fd);
    h->cmsg_level = SOL_SOCKET;
    h->cmsg_type = SCM_RIGHTS;
    memcpy(CMSG_DATA(h), &fd, sizeof fd);
    ssize_t n;
    do {
        n = sendmsg(link, &msg, MSG_NOSIGNAL | MSG_DONTWAIT);
    } while (n < 0 && errno == EINTR);
    return n == 1 ? 0 : -1;
}

enum { CHANNEL_EMPTY = -1, CHANNEL_FAILED = -2 };

static inline int channel_receive(int link)
{
    char tag;
    struct iovec iov = {&tag, 1};
    union {
        struct cmsghdr align;
        char bytes[CMSG_SPACE(sizeof(int))];
    } control;
    struct msghdr msg = {.msg_iov = &iov, .msg_iovlen = 1,
                         .msg_control = control.bytes, .msg_controllen = sizeof control.bytes};
    ssize_t n;
    do {
        n = recvmsg(link, &msg, MSG_DONTWAIT | MSG_CMSG_CLOEXEC);
    } while (n < 0 && errno == EINTR);
    if (n < 0 && errno == EAGAIN)
        return CHANNEL_EMPTY;
    if (n <= 0)
        return CHANNEL_FAILED;
    struct cmsghdr *h = CMSG_FIRSTHDR(&msg);
    if (!h || h->cmsg_level != SOL_SOCKET || h->cmsg_type != SCM_RIGHTS)
        return CHANNEL_FAILED;
    if (n != 1 || tag != 'L' || (msg.msg_flags & (MSG_TRUNC | MSG_CTRUNC)) ||
        h->cmsg_len != CMSG_LEN(sizeof(int))) {
        for (size_t i = 0; CMSG_LEN((i + 1) * sizeof(int)) <= h->cmsg_len; i++)
            close(((int *)CMSG_DATA(h))[i]);
        return CHANNEL_FAILED;
    }
    int fd;
    memcpy(&fd, CMSG_DATA(h), sizeof fd);
    return fd;
}
#endif
