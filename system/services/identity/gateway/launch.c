/* Start the installed session with a private channel and one registered gateway. */

#define _GNU_SOURCE

#include "channel.h"
#include "client.h"
#include "runner.h"
#include <signal.h>
#include <sys/prctl.h>
#include "wire.h"

#include <errno.h>
#include <fcntl.h>
#include <stdbool.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <sysexits.h>
#include <unistd.h>

static char *const program = "/usr/lib/carlos/bin/carlos-shell";
static const char path[] = "/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin";
static char *const fixed[] = {
    "--launcher",  "/usr/lib/carlos/bin/chromium-launch",
    "--chromium",  "/usr/lib/chromium/chromium",
    "--web",       "/usr/lib/carlos/share/carlos-shell/web",
    "--light",     "/usr/lib/carlos/share/carlos-shell/light",
    "--blocklist", "/usr/share/carlos/blocklist.hosts",
    "--filters",   "/usr/share/carlos/filters.txt",
};

static const struct {
    const char *name;
    bool takes_path;
} allowed[] = {
    {"--user-data-dir", true},
    {"--home", true},
    {"--downloads", true},
    {"--terminal-socket", true},
    {"--windowed", false},
};

static _Noreturn void stop(int status, const char *subject, const char *why)
{
    fprintf(stderr, "gateway-launch: %s: %s\n", subject, why);
    exit(status);
}

static void check(int argc, char **argv)
{
    for (int i = 1; i < argc; i++) {
        size_t row = 0;
        while (row < sizeof allowed / sizeof *allowed && strcmp(argv[i], allowed[row].name))
            row++;
        if (row == sizeof allowed / sizeof *allowed)
            stop(EX_USAGE, argv[i], "not allowed");
        /* Require absolute paths because the backend scans option values for flags too. */
        if (allowed[row].takes_path && (++i == argc || argv[i][0] != '/'))
            stop(EX_USAGE, allowed[row].name, "needs an absolute path");
    }
}

static void drop_group(void)
{
    gid_t own = getgid();
    gid_t gateway = getegid();
    if (setresgid(own, own, own))
        stop(EXIT_FAILURE, "setresgid", strerror(errno));
    /* Verify that the backend cannot regain the gateway group. */
    if (gateway != own && !setegid(gateway))
        stop(EXIT_FAILURE, "setegid", "the gateway group can come back");
}

static void parent_lifetime(pid_t parent)
{
    if (prctl(PR_SET_PDEATHSIG, SIGTERM) || getppid() != parent)
        _exit(EX_TEMPFAIL);
}

/* Replace both caller-supplied descriptors before any input can reach the backend. */
static void start_session(void)
{
    int wake[2], control[2];
    pid_t compositor = getppid();
    if (fcntl(DISPLAY_CONTROL, F_SETFD, FD_CLOEXEC) || compositor == 1)
        stop(EX_CONFIG, "session", "missing compositor");
    close(IDENTITY_GATEWAY_FD);
    close(LOCK_CONTROL);
    if (channel_pair(SOCK_SEQPACKET | SOCK_NONBLOCK, wake) ||
        channel_pair(SOCK_SEQPACKET | SOCK_NONBLOCK, control))
        stop(EX_OSERR, "socketpair", strerror(errno));

    pid_t runner = getpid();
    pid_t backend = fork();
    if (backend < 0)
        stop(EX_OSERR, "fork", strerror(errno));
    if (backend > 0) {
        drop_group();
        parent_lifetime(compositor);
        close(wake[1]);
        close(control[1]);
        int code = run_session(backend, wake[0], control[0]);
        unsigned char result[] = {0, (unsigned char)code};
        if (send(DISPLAY_CONTROL, result, sizeof result, MSG_NOSIGNAL) < 0 && errno != EPIPE)
            perror("gateway-launch: reporting exit");
        _exit(code);
    }

    close(DISPLAY_CONTROL);
    close(wake[0]);
    close(control[0]);
    if (dup2(wake[1], STDIN_FILENO) < 0 || dup2(control[1], LOCK_CONTROL) < 0)
        stop(EX_OSERR, "backend channels", strerror(errno));
    parent_lifetime(runner);
}

int main(int argc, char **argv)
{
    check(argc, argv);
    start_session();

    /* Connect before dropping the gateway group so Identity sees it in SO_PEERCRED (unix(7)). */
    int connection = identity_connect();
    bool placed = connection >= 0 && dup2(connection, IDENTITY_GATEWAY_FD) >= 0 &&
                  fcntl(IDENTITY_GATEWAY_FD, F_SETFD, 0) == 0;

    drop_group();

    /* The environment can contain duplicate PATH entries. */
    if (unsetenv("PATH") || setenv("PATH", path, 1))
        stop(EXIT_FAILURE, "PATH", strerror(errno));

    char descriptor[sizeof "2147483647"];
    snprintf(descriptor, sizeof descriptor, "%d", IDENTITY_GATEWAY_FD);
    size_t given = argc > 1 ? (size_t)argc - 1 : 0;
    char **args = calloc(1 + sizeof fixed / sizeof *fixed + 2 + given + 1, sizeof *args);
    if (!args)
        stop(EXIT_FAILURE, "calloc", strerror(errno));
    size_t n = 0;
    args[n++] = program;
    for (size_t i = 0; i < sizeof fixed / sizeof *fixed; i++)
        args[n++] = fixed[i];
    if (placed) {
        args[n++] = "--identity-fd";
        args[n++] = descriptor;
    }
    for (int i = 1; i < argc; i++)
        args[n++] = argv[i];
    execv(program, args);
    stop(EXIT_FAILURE, program, strerror(errno));
}
