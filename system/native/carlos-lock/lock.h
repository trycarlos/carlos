/* Apply the requested lock state to every output through one Wayland session lock. */

#ifndef CARLOS_LOCK_LOCK_H
#define CARLOS_LOCK_LOCK_H

#include "face.h"

#include <stdbool.h>
#include <stdint.h>

enum lock_news { LOCK_LOCKED, LOCK_RELEASED, LOCK_REFUSED, LOCK_SUBMIT };

struct lock;

int64_t lock_now(void);
struct lock *lock_open(struct face *face, void (*news)(enum lock_news news));
void lock_want(struct lock *lock, bool locked);
void lock_redraw(struct lock *lock);
int lock_fd(const struct lock *lock);
int lock_prepare(struct lock *lock);
bool lock_read(struct lock *lock, short revents);

#endif
