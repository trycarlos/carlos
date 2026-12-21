/* Sway grants the lock interface to one private connection for its entire lifetime. */

#include "session.h"
#include "channel.h"
#include "sway/server.h"

#include <signal.h>
#include <stdlib.h>
#include <sysexits.h>
#include <wayland-server-core.h>

static struct wl_client *locker;
static struct wl_listener disconnect;
static struct wl_event_source *control;

bool carlos_locker(const struct wl_client *client)
{
    return locker && client == locker;
}

static void disconnected(struct wl_listener *listener, void *data)
{
    (void)data;
    wl_list_remove(&listener->link);
    locker = NULL;
}

static int receive(int link, uint32_t mask, void *data)
{
    (void)mask;
    struct sway_server *srv = data;
    unsigned char result[2];
    ssize_t n = recv(link, result, sizeof result, MSG_PEEK | MSG_DONTWAIT);
    if (n < 0 && (errno == EAGAIN || errno == EINTR))
        return 0;
    if (n == 2 && result[0] == 0) {
        wl_event_source_remove(control);
        close(link);
        const char *safe = getenv("CARLOS_SAFE");
        if (!safe || strcmp(safe, "1") || !srv->session_lock.lock)
            sway_terminate(result[1]);
        return 0;
    }

    int fd = channel_receive(link);
    if (fd == CHANNEL_EMPTY)
        return 0;
    if (fd == CHANNEL_FAILED) {
        sway_terminate(EX_TEMPFAIL);
        return 0;
    }
    /* The runner can reap the old client before Wayland dispatches its disconnect. */
    if (locker)
        wl_client_destroy(locker);
    locker = wl_client_create(srv->wl_display, fd);
    if (!locker) {
        close(fd);
        sway_terminate(EX_OSERR);
        return 0;
    }
    disconnect.notify = disconnected;
    wl_client_add_destroy_listener(locker, &disconnect);
    return 0;
}

bool carlos_start(struct sway_server *srv)
{
    const char *profile = getenv("CARLOS_PROFILE");
    const char *home = getenv("HOME");
    const char *downloads = getenv("CARLOS_DOWNLOADS");
    const char *terminal = getenv("CARLOS_TERMINAL");
    int pair[2];
    if (!profile || !home || !downloads || !terminal || channel_pair(SOCK_SEQPACKET, pair))
        return false;
    control = wl_event_loop_add_fd(srv->wl_event_loop, pair[0], WL_EVENT_READABLE, receive, srv);
    if (!control) {
        close(pair[0]);
        close(pair[1]);
        return false;
    }
    pid_t pid = fork();
    if (pid == 0) {
        close(pair[0]);
        sigset_t empty;
        sigemptyset(&empty);
        if (sigprocmask(SIG_SETMASK, &empty, NULL) || signal(SIGCHLD, SIG_DFL) == SIG_ERR ||
            dup2(pair[1], DISPLAY_CONTROL) < 0 || fcntl(DISPLAY_CONTROL, F_SETFD, 0))
            _exit(EX_OSERR);
        const char *program = "/usr/libexec/carlos/gateway-launch";
        execl(program, program, "--user-data-dir", profile, "--home", home, "--downloads", downloads,
              "--terminal-socket", terminal, "--windowed", (char *)NULL);
        _exit(EX_OSERR);
    }
    close(pair[1]);
    return pid > 0;
}
