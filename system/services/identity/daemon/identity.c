/* Check the sender of each request before allowing access to the registered session. */

#define _GNU_SOURCE

#include "secret.h"
#include "session.h"
#include "wire.h"

#include <errno.h>
#include <limits.h>
#include <poll.h>
#include <signal.h>
#include <stdbool.h>
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <sys/socket.h>
#include <sys/stat.h>
#include <sys/un.h>
#include <unistd.h>

enum action {
    SESSION, WATCH, STORED, UNLOCK, CHECK, LOCK, STATE, KIND, RULES, CHANGE,
    REQUEST, NOTICES, PENDING, APPROVE, DENY, UNKNOWN,
};
enum argument { NOTHING, PROCESS, SECRET, SECRETS, OPERATION, NUMBER, NUMBER_AND_SECRET };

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
    [REQUEST] = {IDENTITY_ASK_REQUEST, OPERATION, false},
    [NOTICES] = {IDENTITY_ASK_NOTICES, NOTHING, false},
    [PENDING] = {IDENTITY_ASK_PENDING, NOTHING, true},
    [APPROVE] = {IDENTITY_ASK_APPROVE, NUMBER_AND_SECRET, true},
    [DENY] = {IDENTITY_ASK_DENY, NUMBER, true},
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

/* A subscription takes over the connection. */
enum hold { ASKING, WATCHING, NOTICING };

struct peer {
    int fd;
    uid_t uid;
    enum hold hold;
};

/* Peers are ordered by arrival and exclude the registered gateway. */
static struct peer peers[IDENTITY_PEERS_MAX];
static size_t count;
static const char *told = IDENTITY_SAY_NONE;

/* Keep the last approval number so a late answer cannot approve the next request. */
static struct approval {
    int fd;
    unsigned number;
    int64_t since;
    char operation[IDENTITY_OPERATION_MAX + 1];
} pending = {.fd = -1};
static bool notice_owed;

static const int64_t millisecond = 1000000;

enum slot { PROCESS_SLOT, GATEWAY_SLOT, LISTENER_SLOT, PEER_SLOTS };

static void drop(size_t i)
{
    if (peers[i].fd == pending.fd) {
        pending.fd = -1;
        notice_owed = true;
    }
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
        if (peers[i].hold == WATCHING && !say(peers[i].fd, text))
            drop(i);
        else
            i++;
    }
}

static void notify(void)
{
    char text[IDENTITY_REPLY_MAX];
    snprintf(text, sizeof text, "%s\n", IDENTITY_SAY_NOTICE);
    for (size_t i = 0; i < count;) {
        if (peers[i].hold == NOTICING && !say(peers[i].fd, text))
            drop(i);
        else
            i++;
    }
}

static bool conclude(const char *word)
{
    char text[IDENTITY_REPLY_MAX];
    snprintf(text, sizeof text, "%s\n", word);
    bool taken = say(pending.fd, text);
    pending.fd = -1;
    notice_owed = true;
    return taken;
}

static int left_ms(void)
{
    int64_t left = (int64_t)IDENTITY_APPROVAL_S * 1000 * millisecond - (boot_ns() - pending.since);
    return left > 0 ? (int)((left + millisecond - 1) / millisecond) : 0;
}

static void expire(void)
{
    if (pending.fd < 0)
        return;
    const struct gateway *gateway = session_live();
    if (!gateway || !gateway->unlocked)
        conclude(IDENTITY_SAY_LOCKED);
    else if (!left_ms())
        conclude(IDENTITY_SAY_EXPIRED);
}

static void settle(void)
{
    expire();
    tell();
    /* Dropping the requester in notify() can cancel the approval and trigger another notice. */
    while (notice_owed) {
        notice_owed = false;
        notify();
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

static bool number_of(const char *text, unsigned long most, unsigned long *n)
{
    if (!*text || strspn(text, "0123456789") != strlen(text))
        return false;
    errno = 0;
    *n = strtoul(text, NULL, 10);
    return !errno && *n <= most;
}

/* The approval sheet displays this text verbatim. */
static bool showable(const char *text)
{
    size_t size = strlen(text);
    if (!size || size > IDENTITY_OPERATION_MAX)
        return false;
    for (const unsigned char *byte = (const unsigned char *)text; *byte; byte++) {
        if (*byte < 0x20 || *byte > 0x7e)
            return false;
    }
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

static bool approval_of(char *argument, unsigned long *number, char **secret)
{
    char *feed = strchr(argument, '\n');
    if (!feed || strchr(feed + 1, '\n') || strlen(feed + 1) > IDENTITY_SECRET_MAX)
        return false;
    *feed = 0;
    *secret = feed + 1;
    return number_of(argument, UINT_MAX, number);
}

/* A null return defers the reply until the approval ends. */
static const char *make_approval(const struct peer *peer, const char *operation)
{
    const struct gateway *gateway = session_live();
    /* Prevent programs in the session from prompting the owner for a secret. */
    if (!peer || (gateway && gateway->uid == peer->uid))
        return IDENTITY_SAY_REFUSED;
    if (!secret_is_set())
        return IDENTITY_SAY_REFUSED;
    if (!gateway || !gateway->unlocked)
        return IDENTITY_SAY_LOCKED;
    if (pending.fd >= 0)
        return IDENTITY_SAY_BUSY;
    pending.fd = peer->fd;
    pending.number++;
    pending.since = boot_ns();
    strcpy(pending.operation, operation);
    notice_owed = true;
    return NULL;
}

/* Reserve the gateway connection for requests so a subscription cannot block it. */
static void answer(int fd, struct peer *peer, char *message, size_t size,
                   char reply[IDENTITY_PROMPT_MAX + 1])
{
    char *argument = NULL;
    bool line_ended = message && size && message[size - 1] == '\n';
    enum action action = !message || (peer && peer->hold != ASKING)
                             ? UNKNOWN
                             : parse(message, size, &argument);
    const struct gateway *gateway = session_live();
    bool from_gateway = gateway && gateway->fd == fd;
    const char *word = IDENTITY_SAY_REFUSED;
    if (action != UNKNOWN && requests[action].gateway && !from_gateway)
        action = UNKNOWN;
    if (action != UNKNOWN && requests[action].argument == SECRET &&
        strlen(argument) > IDENTITY_SECRET_MAX)
        action = UNKNOWN;
    /* Require the final newline so embedded newlines cannot change the field count. */
    if (action != UNKNOWN && !line_ended &&
        (requests[action].argument == SECRETS || requests[action].argument == NUMBER_AND_SECRET))
        action = UNKNOWN;
    if (action != UNKNOWN && requests[action].argument == OPERATION && !showable(argument))
        action = UNKNOWN;

    unsigned long seconds = 0;
    enum verdict verdict = REFUSED;
    unsigned long n;
    char *current;
    char *next;
    char *secret;
    switch (action) {
    case SESSION:
        if (number_of(argument, INT_MAX, &n))
            word = session_answer((pid_t)n);
        break;
    case WATCH:
    case STATE:
        if (action == WATCH) {
            if (!peer)
                break;
            peer->hold = WATCHING;
        }
        snprintf(reply, IDENTITY_REPLY_MAX, "%s %s\n", IDENTITY_SAY_STATE, session_state());
        return;
    case NOTICES:
        if (!peer)
            break;
        peer->hold = NOTICING;
        snprintf(reply, IDENTITY_REPLY_MAX, "%s\n", IDENTITY_SAY_NOTICE);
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
    case REQUEST:
        word = make_approval(peer, argument);
        if (word)
            break;
        *reply = 0;
        return;
    case PENDING:
        if (pending.fd < 0)
            snprintf(reply, IDENTITY_PROMPT_MAX + 1, "%s %s\n", IDENTITY_SAY_PENDING,
                     IDENTITY_SAY_NONE);
        else
            snprintf(reply, IDENTITY_PROMPT_MAX + 1, "%s %u %s\n", IDENTITY_SAY_PENDING,
                     pending.number, pending.operation);
        return;
    case APPROVE:
        if (!secret_is_set() || !approval_of(argument, &n, &secret))
            break;
        word = IDENTITY_SAY_GONE;
        if (pending.fd < 0 || n != pending.number)
            break;
        verdict = secret_check(secret, &seconds);
        word = verdicts[verdict];
        if (verdict == RIGHT)
            word = conclude(IDENTITY_SAY_APPROVED) ? IDENTITY_SAY_APPROVED : IDENTITY_SAY_GONE;
        break;
    case DENY:
        if (!number_of(argument, UINT_MAX, &n))
            break;
        word = IDENTITY_SAY_GONE;
        if (pending.fd >= 0 && n == pending.number)
            word = conclude(IDENTITY_SAY_DENIED) ? IDENTITY_SAY_DENIED : IDENTITY_SAY_GONE;
        break;
    case UNKNOWN:
        break;
    }
    if (verdict == WRONG || verdict == WAIT)
        snprintf(reply, IDENTITY_REPLY_MAX, "%s %lu\n", word, seconds);
    else
        snprintf(reply, IDENTITY_REPLY_MAX, "%s\n", word);
}

static bool serve(int fd, struct peer *peer)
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
    char reply[IDENTITY_PROMPT_MAX + 1];
    bool whole = !(header.msg_flags & MSG_TRUNC);
    if (!stranger)
        answer(fd, peer, whole ? message : NULL, (size_t)size, reply);
    explicit_bzero(message, sizeof message);
    /* A pending approval has no immediate reply. */
    return stranger || !*reply || say(fd, reply);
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
        if (poll(fds, PEER_SLOTS + polled, pending.fd < 0 ? -1 : left_ms()) < 0) {
            if (errno == EINTR)
                continue;
            perror("identity: poll");
            return EXIT_FAILURE;
        }
        /* Expire pending requests before processing an answer. */
        alarm(IDENTITY_EVENT_LIMIT_S);
        settle();

        if (fds[PROCESS_SLOT].revents) {
            alarm(IDENTITY_EVENT_LIMIT_S);
            settle();
        }
        gateway = session_live();
        if (fds[GATEWAY_SLOT].revents && gateway && gateway->fd == fds[GATEWAY_SLOT].fd) {
            alarm(IDENTITY_EVENT_LIMIT_S);
            if (!serve(gateway->fd, NULL))
                session_end();
            settle();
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
            if (!serve(peers[i].fd, &peers[i]))
                drop(i);
            settle();
        }
        /* Accept new peers last to avoid reusing a descriptor in the current poll results. */
        if (fds[LISTENER_SLOT].revents) {
            alarm(IDENTITY_EVENT_LIMIT_S);
            admit(listener);
            settle();
        }
    }
}
