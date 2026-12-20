/* The gateway account's secret and the one durable count of wrong attempts that guards it. */

#ifndef CARLOS_IDENTITY_SECRET_H
#define CARLOS_IDENTITY_SECRET_H

#include <sys/types.h>

enum verdict { REFUSED, RIGHT, WRONG, WAIT };

void secret_start(void);
const char *secret_stored(uid_t uid);
enum verdict secret_check(uid_t uid, const char *secret, unsigned long *seconds);

#endif
