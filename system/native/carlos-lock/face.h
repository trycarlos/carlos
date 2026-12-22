/* Keep lock screen input within the byte limit that Identity reports for this secret. */

#ifndef CARLOS_LOCK_FACE_H
#define CARLOS_LOCK_FACE_H

#include "wallpaper.h"
#include "wire.h"

#include <cairo.h>
#include <stdbool.h>
#include <stddef.h>
#include <stdint.h>

enum face_kind { FACE_UNKNOWN, FACE_NONE, FACE_PIN, FACE_PASSWORD };
enum face_input { FACE_TEXT, FACE_ERASE, FACE_ENTER };
enum face_change { FACE_SAME, FACE_CHANGED, FACE_SUBMIT };

struct face {
  enum face_kind kind;
  size_t greatest;
  char typed[IDENTITY_SECRET_MAX];
  size_t length;
  bool wrong;
  /* Retry deadline in monotonic milliseconds, or zero if no delay applies. */
  int64_t until;
  bool twelve_hours;
  struct wallpaper wallpaper;
};

bool face_kind_said(struct face *face, const char *reply);
void face_said(struct face *face, const char *word, int64_t now);
enum face_change face_input(struct face *face, enum face_input input, const char *text);
enum face_change face_press(struct face *face, double x, double y, double width, double height);
void face_clear(struct face *face);
void face_draw(const struct face *face, cairo_t *cr, cairo_surface_t *cover, double width,
               double height, int64_t now);
int face_tick(const struct face *face, int64_t now);

#endif
