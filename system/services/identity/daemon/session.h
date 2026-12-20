/* Treat the session as locked unless a live gateway has unlocked it. */

#ifndef CARLOS_IDENTITY_SESSION_H
#define CARLOS_IDENTITY_SESSION_H

#include <stdbool.h>
#include <sys/socket.h>
#include <sys/types.h>

struct gateway {
    pid_t pid;
    uid_t uid;
    int process;
    int fd;
    bool unlocked;
};

bool session_start(void);
bool session_register(int fd, const struct ucred *peer);
const struct gateway *session_live(void);
void session_set(bool unlocked);
void session_end(void);
const char *session_state(void);
const char *session_answer(pid_t pid);

#endif
