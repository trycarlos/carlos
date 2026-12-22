/* Supervise one registered backend and replace its lock client when it exits. */

#ifndef CARLOS_RUNNER_H
#define CARLOS_RUNNER_H

#include <sys/types.h>

int run_session(pid_t backend, int wake, int control);
#endif
