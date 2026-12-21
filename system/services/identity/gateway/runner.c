/* Replace a lost lock surface without giving its successor any queued messages. */

#define _GNU_SOURCE
#include "channel.h"
#include "runner.h"

#include <signal.h>
#include <stdbool.h>
#include <stdio.h>
#include <stdlib.h>
#include <sys/prctl.h>
#include <sys/wait.h>
#include <sysexits.h>
#include <time.h>

enum { END_LIMIT = 3, END_WINDOW = 60, SAFE_DELAY = 1 };
static const char program[] = "/usr/lib/carlos/bin/carlos-lock";

static pid_t start(int wake, int control)
{
    int data[2], display[2];
    if (channel_pair(SOCK_SEQPACKET | SOCK_NONBLOCK, data))
        return -1;
    if (channel_pair(SOCK_STREAM, display)) {
        close(data[0]);
        close(data[1]);
        return -1;
    }

    pid_t child = -1;
    pid_t parent = getpid();
    if (!channel_send(control, data[0]) && !channel_send(DISPLAY_CONTROL, display[0]))
        child = fork();
    if (child == 0) {
        if (prctl(PR_SET_PDEATHSIG, SIGKILL) || getppid() != parent ||
            dup2(wake, LOCK_CONTROL) < 0 || dup2(data[1], STDIN_FILENO) < 0 ||
            dup2(data[1], STDOUT_FILENO) < 0 || dup2(display[1], LOCK_DISPLAY) < 0 ||
            fcntl(LOCK_DISPLAY, F_SETFD, 0))
            _exit(EX_OSERR);
        execl(program, program, (char *)NULL);
        _exit(EX_OSERR);
    }
    /* The backend must see the peer hang up as soon as the lock process exits. */
    close(display[0]);
    close(display[1]);
    close(data[0]);
    close(data[1]);
    return child;
}

static bool exhausted(struct timespec ends[END_LIMIT])
{
    struct timespec now;
    if (clock_gettime(CLOCK_MONOTONIC, &now))
        return true;
    memmove(ends, ends + 1, (END_LIMIT - 1) * sizeof *ends);
    ends[END_LIMIT - 1] = now;
    struct timespec oldest = ends[0];
    if (oldest.tv_sec < 0)
        return false;
    time_t interval = now.tv_sec - oldest.tv_sec;
    return interval < END_WINDOW || (interval == END_WINDOW && now.tv_nsec < oldest.tv_nsec);
}

int run_session(pid_t backend, int wake, int control)
{
    const char *value = getenv("CARLOS_SAFE");
    bool safe = value && !strcmp(value, "1");
    struct timespec ends[END_LIMIT];
    for (size_t i = 0; i < END_LIMIT; i++)
        ends[i] = (struct timespec){.tv_sec = -1};
    pid_t child = -1;
    for (;;) {
        child = start(wake, control);
        if (child > 0) {
            int status;
            pid_t gone;
            do {
                gone = waitpid(-1, &status, 0);
            } while (gone < 0 && errno == EINTR);
            if (gone == backend) {
                kill(child, SIGKILL);
                return WIFEXITED(status) ? WEXITSTATUS(status) : 128 + WTERMSIG(status);
            }
            if (gone != child)
                break;
            if (send(wake, ".", 1, MSG_NOSIGNAL | MSG_DONTWAIT) < 0 && errno != EAGAIN)
                break;
        } else {
            perror("carlos: starting lock client");
        }
        if (safe)
            sleep(SAFE_DELAY);
        else if (exhausted(ends))
            break;
    }
    kill(backend, SIGKILL);
    return EX_TEMPFAIL;
}
