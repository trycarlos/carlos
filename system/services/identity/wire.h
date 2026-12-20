/* Define the message limits and reply strings shared by Identity and its clients. */

#ifndef CARLOS_IDENTITY_WIRE_H
#define CARLOS_IDENTITY_WIRE_H

#define IDENTITY_SOCKET "/run/carlos-identity/identity.sock"
#define IDENTITY_ATTEMPTS "/var/lib/carlos-identity/attempts"
#define IDENTITY_GATEWAY_GROUP "carlos-gateway"

/* The launcher passes the registered connection to the backend on this descriptor. */
#define IDENTITY_GATEWAY_FD 3

/* The longest request is "unlock ", a secret of 128 bytes and a line feed. */
#define IDENTITY_SECRET_MAX 128
#define IDENTITY_REQUEST_MAX 136
#define IDENTITY_REPLY_MAX 32

#define IDENTITY_BOUND_MS 1000

/* Limit each handler so a stalled service exits and OpenRC can restart it. */
#define IDENTITY_EVENT_LIMIT_S 2

#define IDENTITY_PEERS_MAX 32
#define IDENTITY_PEERS_PER_UID 8

/* After the initial delay, each group of failures doubles it up to the cap. */
#define IDENTITY_TRIES 5
#define IDENTITY_WAIT_S 30
#define IDENTITY_WAIT_DOUBLINGS 10

#define IDENTITY_ASK_SESSION "session"
#define IDENTITY_ASK_WATCH "watch"
#define IDENTITY_ASK_SECRET "secret"
#define IDENTITY_ASK_UNLOCK "unlock"
#define IDENTITY_ASK_CHECK "check"
#define IDENTITY_ASK_LOCK "lock"

#define IDENTITY_SAY_UNLOCKED "unlocked"
#define IDENTITY_SAY_LOCKED "locked"
#define IDENTITY_SAY_NONE "none"
#define IDENTITY_SAY_RIGHT "right"
#define IDENTITY_SAY_WRONG "wrong"
#define IDENTITY_SAY_WAIT "wait"
#define IDENTITY_SAY_REFUSED "refused"
#define IDENTITY_SAY_STATE "state"
#define IDENTITY_SAY_SECRET_SET "secret set"
#define IDENTITY_SAY_SECRET_NONE "secret none"

#endif
