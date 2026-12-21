/* Define the message limits and reply strings shared by Identity and its clients. */

#ifndef CARLOS_IDENTITY_WIRE_H
#define CARLOS_IDENTITY_WIRE_H

#define IDENTITY_SOCKET "/run/carlos-identity/identity.sock"
#define IDENTITY_ATTEMPTS "/var/lib/carlos-identity/attempts"
#define IDENTITY_SECRET "/var/lib/carlos-identity/secret"
#define IDENTITY_GATEWAY_GROUP "carlos-gateway"

#define IDENTITY_SECRET_FORMAT "carlos-identity-secret 1"

/* The launcher passes the registered connection to the backend on this descriptor. */
#define IDENTITY_GATEWAY_FD 3

/* Allow for a password change with two full-length secrets and three newlines. */
#define IDENTITY_SECRET_MAX 128
#define IDENTITY_REQUEST_MAX 274
#define IDENTITY_REPLY_MAX 32

#define IDENTITY_PIN_MIN 6
#define IDENTITY_PIN_MAX 12
#define IDENTITY_PASSWORD_MIN 8

/* Keep existing PINs valid under the limits in effect when the owner set them. */
#define IDENTITY_ADOPTED_PIN_MIN 4

#define IDENTITY_BOUND_MS 1000

/* Limit each handler so a stalled service exits and OpenRC can restart it. */
#define IDENTITY_EVENT_LIMIT_S 2

#define IDENTITY_PEERS_MAX 32
#define IDENTITY_PEERS_PER_UID 8

/* After the initial delay, each group of failures doubles it up to the cap. */
#define IDENTITY_TRIES 5
#define IDENTITY_WAIT_S 30
#define IDENTITY_WAIT_DOUBLINGS 10

#define IDENTITY_APPROVAL_S 60

/* Bound either requester's text in bytes to four lines of 40 ASCII characters on the sheet. */
#define IDENTITY_OPERATION_MAX 160

/* Reserve ten decimal digits for the approval number. */
#define IDENTITY_PROMPT_MAX                                                                \
  (sizeof IDENTITY_SAY_PENDING " " - 1 + 10 + 1 +                                          \
   (sizeof IDENTITY_SAY_ROOT > sizeof IDENTITY_SAY_APP ? sizeof IDENTITY_SAY_ROOT          \
                                                       : sizeof IDENTITY_SAY_APP) - 1 +    \
   1 + IDENTITY_OPERATION_MAX + 1)

#define IDENTITY_ASK_SESSION "session"
#define IDENTITY_ASK_WATCH "watch"
#define IDENTITY_ASK_SECRET "secret"
#define IDENTITY_ASK_UNLOCK "unlock"
#define IDENTITY_ASK_CHECK "check"
#define IDENTITY_ASK_LOCK "lock"
#define IDENTITY_ASK_STATE "state"
#define IDENTITY_ASK_KIND "kind"
#define IDENTITY_ASK_RULES "rules"
#define IDENTITY_ASK_CHANGE "change"
#define IDENTITY_ASK_REQUEST "request"
#define IDENTITY_ASK_NOTICES "notices"
#define IDENTITY_ASK_PENDING "pending"
#define IDENTITY_ASK_APPROVE "approve"
#define IDENTITY_ASK_DENY "deny"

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
#define IDENTITY_SAY_KIND "kind"
#define IDENTITY_SAY_RULES "rules"
#define IDENTITY_SAY_CHANGED "changed"
#define IDENTITY_SAY_UNFIT "unfit"
#define IDENTITY_SAY_FAILED "failed"
#define IDENTITY_SAY_UNCONFIRMED "unconfirmed"
#define IDENTITY_SAY_APPROVED "approved"
#define IDENTITY_SAY_DENIED "denied"
#define IDENTITY_SAY_EXPIRED "expired"
#define IDENTITY_SAY_BUSY "busy"
#define IDENTITY_SAY_GONE "gone"
#define IDENTITY_SAY_NOTICE "notice"
#define IDENTITY_SAY_PENDING "pending"
#define IDENTITY_SAY_ROOT "root"
#define IDENTITY_SAY_APP "app"

#define IDENTITY_SAY_PIN "pin"
#define IDENTITY_SAY_PASSWORD "password"

#endif
