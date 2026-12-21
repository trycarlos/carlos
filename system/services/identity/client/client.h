/* Query session state and request approval from Identity without caching either result. */

#ifndef CARLOS_IDENTITY_CLIENT_H
#define CARLOS_IDENTITY_CLIENT_H

#include <sys/types.h>

enum identity_session { IDENTITY_UNAVAILABLE, IDENTITY_NONE, IDENTITY_LOCKED, IDENTITY_UNLOCKED };
enum identity_approval { IDENTITY_NOT_APPROVED, IDENTITY_APPROVED };

int identity_connect(void);
enum identity_session identity_ask(int *connection, pid_t sender);
enum identity_session identity_state(void);
/* Use watch events to cancel work and a fresh query to authorize it. */
int identity_watch(void);
enum identity_session identity_watched(int connection);
/* On return, *said points to a static reply string even if Identity is unavailable. */
enum identity_approval identity_request(const char *operation, const char **said);
/* A notice tells the reader to query the pending operation again. */
int identity_notices(void);
int identity_noticed(int connection);

#endif
