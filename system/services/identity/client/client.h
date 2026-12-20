/* A native reader asks identity about the gateway's session; the zero answer is a refusal. */

#ifndef CARLOS_IDENTITY_CLIENT_H
#define CARLOS_IDENTITY_CLIENT_H

#include <sys/types.h>

enum identity_session { IDENTITY_UNAVAILABLE, IDENTITY_NONE, IDENTITY_LOCKED, IDENTITY_UNLOCKED };

int identity_connect(void);
enum identity_session identity_ask(int *connection, pid_t sender);
enum identity_session identity_state(void);
/* Use watch events to cancel work and a fresh query to authorize it. */
int identity_watch(void);
enum identity_session identity_watched(int connection);

#endif
