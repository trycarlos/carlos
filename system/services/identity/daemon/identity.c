/* Answer requests by the sender the kernel names, so only the gateway changes its session. */

#define _GNU_SOURCE

#include "secret.h"
#include "session.h"
#include "wire.h"

#include <errno.h>
#include <limits.h>
#include <poll.h>
#include <signal.h>
#include <stdbool.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <sys/socket.h>
#include <sys/stat.h>
#include <sys/un.h>
#include <unistd.h>

enum action { SESSION, WATCH, STORED, UNLOCK, CHECK, LOCK, STATE, KIND, RULES, CHANGE, UNKNOWN };
enum argument { NOTHING, PROCESS, SECRET, SECRETS };

static const struct request {
    const char *word;
    enum argument argument;
    bool gateway;
} requests[] = {
    [SESSION] = {IDENTITY_ASK_SESSION, PROCESS, false},
    [WATCH] = {IDENTITY_ASK_WATCH, NOTHING, false},
    [STORED] = {IDENTITY_ASK_SECRET, NOTHING, false},
    [UNLOCK] = {IDENTITY_ASK_UNLOCK, SECRET, true},
    [CHECK] = {IDENTITY_ASK_CHECK, SECRET, true},
    [LOCK] = {IDENTITY_ASK_LOCK, NOTHING, true},
    [STATE] = {IDENTITY_ASK_STATE, NOTHING, false},
    [KIND] = {IDENTITY_ASK_KIND, NOTHING, false},
    [RULES] = {IDENTITY_ASK_RULES, NOTHING, false},
    [CHANGE] = {IDENTITY_ASK_CHANGE, SECRETS, true},
};

static const char *const verdicts[] = {
    [REFUSED] = IDENTITY_SAY_REFUSED,
    [RIGHT] = IDENTITY_SAY_RIGHT,
    [WRONG] = IDENTITY_SAY_WRONG,
    [WAIT] = IDENTITY_SAY_WAIT,
    [UNFIT] = IDENTITY_SAY_UNFIT,
    [FAILED] = IDENTITY_SAY_FAILED,
    [UNCONFIRMED] = IDENTITY_SAY_UNCONFIRMED,
    [CHANGED] = IDENTITY_SAY_CHANGED,
};

struct peer {
    int fd;
    uid_t uid;
    bool watching;
};

/* Peers are ordered by arrival and exclude the registered gateway. */
static struct peer peers[IDENTITY_PEERS_MAX];
static size_t count;
static const char *told = IDENTITY_SAY_NONE;

enum slot { PROCESS_SLOT, GATEWAY_SLOT, LISTENER_SLOT, PEER_SLOTS };

static void drop(size_t i)
{
    close(peers[i].fd);
    count--;
    memmove(&peers[i], &peers[i + 1], (count - i) * sizeof *peers);
}

static bool say(int fd, const char *text)
{
    size_t size = strlen(text);
    return send(fd, text, size, MSG_NOSIGNAL) == (ssize_t)size;
}

/* Disconnect a watcher if it misses a state change. */
static void tell(void)
{
    const char *now = session_state();
    if (!strcmp(now, told))
        return;
    told = now;
    char text[IDENTITY_REPLY_MAX];
    snprintf(text, sizeof text, "%s %s\n", IDENTITY_SAY_STATE, now);
    for (size_t i = 0; i < count;) {
        if (peers[i].watching && !say(peers[i].fd, text))
            drop(i);
        else
            i++;
    }
}

static enum action parse(char *message, size_t size, char **argument)
{
    if (size && message[size - 1] == '\n')
        size--;
    if (memchr(message, 0, size))
        return UNKNOWN;
    message[size] = 0;
    char *space = strchr(message, ' ');
    if (space)
        *space++ = 0;
    for (size_t i = 0; i < sizeof requests / sizeof *requests; i++) {
        if (strcmp(message, requests[i].word))
            continue;
        if ((requests[i].argument == NOTHING) != !space)
            return UNKNOWN;
        *argument = space;
        return (enum action)i;
    }
    return UNKNOWN;
}

static bool process_of(const char *text, pid_t *pid)
{
    if (!*text || strspn(text, "0123456789") != strlen(text))
        return false;
    errno = 0;
    unsigned long n = strtoul(text, NULL, 10);
    if (errno || n > INT_MAX)
        return false;
    *pid = (pid_t)n;
    return true;
}

static bool change_of(char *argument, char **current, char **next)
{
    char *first = strchr(argument, '\n');
    char *second = first ? strchr(first + 1, '\n') : NULL;
    if (!second || strchr(second + 1, '\n') || second - first - 1 > IDENTITY_SECRET_MAX)
        return false;
    *first = 0;
    *second = 0;
    *current = first + 1;
    *next = second + 1;
    return true;
}

/* The gateway's own connection has no watching bit: a watch there would silence the gateway. */
static void answer(int fd, bool *watching, char *message, size_t size,
                   char reply[IDENTITY_REPLY_MAX])
{
    char *argument = NULL;
    bool line_ended = message && size && message[size - 1] == '\n';
    enum action action = !message || (watching && *watching) ? UNKNOWN
                                                              : parse(message, size, &argument);
    const struct gateway *gateway = session_live();
    bool from_gateway = gateway && gateway->fd == fd;
    const char *word = IDENTITY_SAY_REFUSED;
    if (action != UNKNOWN && requests[action].gateway && !from_gateway)
        action = UNKNOWN;
    if (action != UNKNOWN && requests[action].argument == SECRET &&
        strlen(argument) > IDENTITY_SECRET_MAX)
        action = UNKNOWN;
    /* A change carries exactly three line feeds, the last ending it, so no secret can hold one. */
    if (action != UNKNOWN && requests[action].argument == SECRETS && !line_ended)
        action = UNKNOWN;

    unsigned long seconds = 0;
    enum verdict verdict = REFUSED;
    pid_t pid;
    char *current;
    char *next;
    switch (action) {
    case SESSION:
        if (process_of(argument, &pid))
            word = session_answer(pid);
        break;
    case WATCH:
    case STATE:
        if (action == WATCH) {
            if (!watching)
                break;
            *watching = true;
        }
        snprintf(reply, IDENTITY_REPLY_MAX, "%s %s\n", IDENTITY_SAY_STATE, session_state());
        return;
    case STORED:
        word = secret_stored();
        break;
    case KIND:
        secret_kind(reply);
        return;
    case RULES:
        secret_rules(reply);
        return;
    case UNLOCK:
    case CHECK:
        verdict = secret_check(argument, &seconds);
        word = verdicts[verdict];
        if (verdict == RIGHT && action == UNLOCK) {
            session_set(true);
            word = IDENTITY_SAY_UNLOCKED;
        }
        break;
    case CHANGE:
        if (gateway->unlocked && change_of(argument, &current, &next))
            verdict = secret_change(argument, current, next, &seconds);
        word = verdicts[verdict];
        break;
    case LOCK:
        session_set(false);
        word = IDENTITY_SAY_LOCKED;
        break;
    case UNKNOWN:
        break;
    }
    if (verdict == WRONG || verdict == WAIT)
        snprintf(reply, IDENTITY_REPLY_MAX, "%s %lu\n", word, seconds);
    else
        snprintf(reply, IDENTITY_REPLY_MAX, "%s\n", word);
}

static bool serve(int fd, bool *watching)
{
    char message[IDENTITY_REQUEST_MAX + 1];
    /* Reserve space for the sender credentials only. */
    union {
        struct cmsghdr align;
        char space[CMSG_SPACE(sizeof(struct ucred))];
    } control;
    struct iovec io = {.iov_base = message, .iov_len = IDENTITY_REQUEST_MAX};
    struct msghdr header = {
        .msg_iov = &io,
        .msg_iovlen = 1,
        .msg_control = control.space,
        .msg_controllen = sizeof control.space,
    };
    ssize_t size = recvmsg(fd, &header, 0);
    if (size < 0)
        return errno == EAGAIN;
    if (size == 0)
        return false;

    pid_t sender = 0;
    struct cmsghdr *data = CMSG_FIRSTHDR(&header);
    if (data && data->cmsg_level == SOL_SOCKET && data->cmsg_type == SCM_CREDENTIALS &&
        data->cmsg_len == CMSG_LEN(sizeof(struct ucred))) {
        struct ucred credentials;
        memcpy(&credentials, CMSG_DATA(data), sizeof credentials);
        sender = credentials.pid;
    }

    const struct gateway *gateway = session_live();
    /* The gateway could mistake a reply to another sender for its own. */
    bool stranger = gateway && gateway->fd == fd && gateway->pid != sender;
    char reply[IDENTITY_REPLY_MAX];
    bool whole = !(header.msg_flags & MSG_TRUNC);
    if (!stranger)
        answer(fd, watching, whole ? message : NULL, (size_t)size, reply);
    explicit_bzero(message, sizeof message);
    return stranger || say(fd, reply);
}

static void admit(int listener)
{
    int fd = accept4(listener, NULL, NULL, SOCK_CLOEXEC | SOCK_NONBLOCK);
    if (fd < 0) {
        if (errno == EAGAIN || errno == ECONNABORTED)
            return;
        perror("identity: accept");
        exit(EXIT_FAILURE);
    }
    struct ucred peer;
    socklen_t size = sizeof peer;
    int on = 1;
    if (getsockopt(fd, SOL_SOCKET, SO_PEERCRED, &peer, &size) ||
        setsockopt(fd, SOL_SOCKET, SO_PASSCRED, &on, sizeof on)) {
        close(fd);
        return;
    }
    if (session_register(fd, &peer))
        return;

    size_t mine = 0;
    size_t oldest = 0;
    for (size_t i = 0; i < count; i++) {
        if (peers[i].uid == peer.uid && !mine++)
            oldest = i;
    }
    if (mine >= IDENTITY_PEERS_PER_UID)
        drop(oldest);
    else if (count == IDENTITY_PEERS_MAX)
        drop(0);
    peers[count++] = (struct peer){.fd = fd, .uid = peer.uid};
}

static int listen_on(void)
{
    struct sockaddr_un address = {.sun_family = AF_UNIX, .sun_path = IDENTITY_SOCKET};
    int on = 1;
    int fd = socket(AF_UNIX, SOCK_SEQPACKET | SOCK_CLOEXEC | SOCK_NONBLOCK, 0);
    /* Set SO_PASSCRED before accept(2) so the first queued message identifies its sender. */
    if (fd < 0 || setsockopt(fd, SOL_SOCKET, SO_PASSCRED, &on, sizeof on)) {
        perror("identity: socket");
        exit(EXIT_FAILURE);
    }
    if ((unlink(IDENTITY_SOCKET) && errno != ENOENT) ||
        bind(fd, (const struct sockaddr *)&address, sizeof address) ||
        chmod(IDENTITY_SOCKET, 0666) || listen(fd, SOMAXCONN)) {
        perror("identity: " IDENTITY_SOCKET);
        exit(EXIT_FAILURE);
    }
    return fd;
}

int main(void)
{
    if (!session_start()) {
        fputs("identity: the group " IDENTITY_GATEWAY_GROUP " cannot be found\n", stderr);
        return EXIT_FAILURE;
    }
    secret_start();

    /* Restore SIGALRM before using it to stop a stalled handler. */
    sigset_t alarm_only;
    sigemptyset(&alarm_only);
    sigaddset(&alarm_only, SIGALRM);
    if (signal(SIGALRM, SIG_DFL) == SIG_ERR || sigprocmask(SIG_UNBLOCK, &alarm_only, NULL)) {
        perror("identity: SIGALRM");
        return EXIT_FAILURE;
    }
    int listener = listen_on();

    for (;;) {
        const struct gateway *gateway = session_live();
        struct pollfd fds[PEER_SLOTS + IDENTITY_PEERS_MAX] = {
            [PROCESS_SLOT] = {.fd = gateway ? gateway->process : -1, .events = POLLIN},
            [GATEWAY_SLOT] = {.fd = gateway ? gateway->fd : -1, .events = POLLIN},
            [LISTENER_SLOT] = {.fd = listener, .events = POLLIN},
        };
        size_t polled = count;
        for (size_t i = 0; i < polled; i++)
            fds[PEER_SLOTS + i] = (struct pollfd){.fd = peers[i].fd, .events = POLLIN};

        alarm(0);
        if (poll(fds, PEER_SLOTS + polled, -1) < 0) {
            if (errno == EINTR)
                continue;
            perror("identity: poll");
            return EXIT_FAILURE;
        }

        if (fds[PROCESS_SLOT].revents) {
            alarm(IDENTITY_EVENT_LIMIT_S);
            tell();
        }
        gateway = session_live();
        if (fds[GATEWAY_SLOT].revents && gateway && gateway->fd == fds[GATEWAY_SLOT].fd) {
            alarm(IDENTITY_EVENT_LIMIT_S);
            if (!serve(gateway->fd, NULL))
                session_end();
            tell();
        }
        for (size_t slot = PEER_SLOTS; slot < PEER_SLOTS + polled; slot++) {
            if (!fds[slot].revents)
                continue;
            size_t i = 0;
            while (i < count && peers[i].fd != fds[slot].fd)
                i++;
            if (i == count)
                continue;
            alarm(IDENTITY_EVENT_LIMIT_S);
            if (!serve(peers[i].fd, &peers[i].watching))
                drop(i);
            tell();
        }
        /* Accept new peers last to avoid reusing a descriptor in the current poll results. */
        if (fds[LISTENER_SLOT].revents) {
            alarm(IDENTITY_EVENT_LIMIT_S);
            admit(listener);
            tell();
        }
    }
}
