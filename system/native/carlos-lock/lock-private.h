/* Keep the session lock and per-output drawing state shared by lock.c and seat.c. */

#ifndef CARLOS_LOCK_PRIVATE_H
#define CARLOS_LOCK_PRIVATE_H

#include "lock.h"

#include "ext-session-lock-v1-client-protocol.h"

#include <stdbool.h>
#include <stddef.h>
#include <stdint.h>

#include <wayland-client.h>
#include <xkbcommon/xkbcommon.h>

struct buffer {
  struct wl_buffer *buffer;
  void *pixels;
  size_t size;
  int32_t width;
  int32_t height;
  bool busy;
};

struct output {
  uint32_t name;
  struct wl_output *output;
  int32_t scale;
  struct wl_surface *surface;
  struct ext_session_lock_surface_v1 *lock_surface;
  uint32_t width;
  uint32_t height;
  bool dirty;
  /* The compositor can retain the current buffer until the next frame arrives. */
  struct buffer buffers[2];
  cairo_surface_t *cover;
  unsigned covered;
  bool shown;
  struct output *next;
};

struct lock {
  struct wl_display *display;
  struct wl_registry *registry;
  struct wl_compositor *compositor;
  struct wl_shm *shm;
  struct ext_session_lock_manager_v1 *manager;
  struct wl_seat *seat;
  struct wl_pointer *pointer;
  struct wl_keyboard *keyboard;
  struct wl_touch *touch;
  struct output *outputs;
  struct output *pointed;
  double pointer_x;
  double pointer_y;
  struct xkb_context *xkb;
  struct xkb_keymap *keymap;
  struct xkb_state *keys;
  /* A lock request can remain pending after Identity reports an unlock. */
  struct ext_session_lock_v1 *session;
  bool held;
  bool wanted;
  int64_t opened;
  int64_t asked;
  struct face *face;
  void (*news)(enum lock_news news);
};

void seat_add(struct lock *lock, uint32_t name, uint32_t version);

#endif
