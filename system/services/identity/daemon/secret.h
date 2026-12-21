/* Verify and change the device secret under a shared retry limit. */

#ifndef CARLOS_IDENTITY_SECRET_H
#define CARLOS_IDENTITY_SECRET_H

#include "wire.h"

#include <stdbool.h>
#include <stdint.h>

enum verdict { REFUSED, RIGHT, WRONG, WAIT, UNFIT, FAILED, UNCONFIRMED, CHANGED };

int64_t boot_ns(void);
void secret_start(void);
const char *secret_stored(void);
bool secret_is_set(void);
void secret_kind(char reply[IDENTITY_REPLY_MAX]);
void secret_rules(char reply[IDENTITY_REPLY_MAX]);
enum verdict secret_check(const char *secret, unsigned long *seconds);
enum verdict secret_change(const char *kind, const char *current, const char *next,
                           unsigned long *seconds);

#endif
