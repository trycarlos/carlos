/* Bind the gateway registration to one process and its connection. */

#define _GNU_SOURCE

#include "session.h"
#include "wire.h"

#include <grp.h>
#include <poll.h>
#include <sys/syscall.h>
#include <unistd.h>

static gid_t group;
static struct gateway gateway = {.process = -1, .fd = -1};

bool session_start(void)
{
    const struct group *entry = getgrnam(IDENTITY_GATEWAY_GROUP);
    if (!entry)
        return false;
    group = entry->gr_gid;
    return true;
}

void session_end(void)
{
    close(gateway.process);
    close(gateway.fd);
    gateway = (struct gateway){.process = -1, .fd = -1};
}

/* The pidfd becomes readable when the gateway exits (pidfd_open(2)). */
const struct gateway *session_live(void)
{
    if (gateway.process < 0)
        return NULL;
    struct pollfd exited = {.fd = gateway.process, .events = POLLIN};
    /* A failed poll also invalidates the registration. */
    if (poll(&exited, 1, 0) == 0)
        return &gateway;
    session_end();
    return NULL;
}

/* SO_PEERCRED reports the group in effect at connect(2) time (unix(7)). */
bool session_register(int fd, const struct ucred *peer)
{
    if (peer->gid != group || session_live())
        return false;
    long process = syscall(SYS_pidfd_open, peer->pid, 0);
    if (process < 0)
        return false;
    gateway = (struct gateway){
        .pid = peer->pid,
        .uid = peer->uid,
        .process = (int)process,
        .fd = fd,
        .unlocked = false,
    };
    return true;
}

void session_set(bool unlocked)
{
    gateway.unlocked = unlocked;
}

const char *session_state(void)
{
    const struct gateway *live = session_live();
    if (!live)
        return IDENTITY_SAY_NONE;
    return live->unlocked ? IDENTITY_SAY_UNLOCKED : IDENTITY_SAY_LOCKED;
}

const char *session_answer(pid_t pid)
{
    const struct gateway *live = session_live();
    if (!live || live->pid != pid)
        return IDENTITY_SAY_NONE;
    return live->unlocked ? IDENTITY_SAY_UNLOCKED : IDENTITY_SAY_LOCKED;
}
