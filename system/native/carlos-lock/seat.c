/* Process input for the lock screen and clear the temporary text after each key. */

#define _GNU_SOURCE

#include "lock-private.h"

#include <stdio.h>
#include <string.h>
#include <sys/mman.h>
#include <unistd.h>

/* Later versions of wl_seat introduce events this client does not handle. */
#define SEAT_VERSION 4

static void changed(struct lock *lock, enum face_change change) {
  if (change == FACE_SUBMIT) lock->news(LOCK_SUBMIT);
  if (change != FACE_SAME) lock_redraw(lock);
}

static struct output *output_of(struct lock *lock, struct wl_surface *surface) {
  for (struct output *output = lock->outputs; output; output = output->next)
    if (surface && output->surface == surface) return output;
  return NULL;
}

static void pointer_enter(void *data, struct wl_pointer *pointer, uint32_t serial,
                          struct wl_surface *surface, wl_fixed_t x, wl_fixed_t y) {
  (void)pointer;
  (void)serial;
  struct lock *lock = data;
  lock->pointed = output_of(lock, surface);
  lock->pointer_x = wl_fixed_to_double(x);
  lock->pointer_y = wl_fixed_to_double(y);
}

static void pointer_leave(void *data, struct wl_pointer *pointer, uint32_t serial,
                          struct wl_surface *surface) {
  (void)pointer;
  (void)serial;
  (void)surface;
  struct lock *lock = data;
  lock->pointed = NULL;
}

static void pointer_motion(void *data, struct wl_pointer *pointer, uint32_t msec, wl_fixed_t x,
                           wl_fixed_t y) {
  (void)pointer;
  (void)msec;
  struct lock *lock = data;
  lock->pointer_x = wl_fixed_to_double(x);
  lock->pointer_y = wl_fixed_to_double(y);
}

static void pointer_button(void *data, struct wl_pointer *pointer, uint32_t serial, uint32_t msec,
                           uint32_t button, uint32_t state) {
  (void)pointer;
  (void)serial;
  (void)msec;
  (void)button;
  struct lock *lock = data;
  if (state == WL_POINTER_BUTTON_STATE_PRESSED && lock->pointed)
    changed(lock, face_press(lock->face, lock->pointer_x, lock->pointer_y, lock->pointed->width,
                             lock->pointed->height));
}

static void pointer_axis(void *data, struct wl_pointer *pointer, uint32_t msec, uint32_t axis,
                         wl_fixed_t value) {
  (void)data;
  (void)pointer;
  (void)msec;
  (void)axis;
  (void)value;
}

static const struct wl_pointer_listener pointer_listener = {
    .enter = pointer_enter,
    .leave = pointer_leave,
    .motion = pointer_motion,
    .button = pointer_button,
    .axis = pointer_axis,
};

static void keyboard_keymap(void *data, struct wl_keyboard *keyboard, uint32_t format, int32_t fd,
                            uint32_t size) {
  (void)keyboard;
  struct lock *lock = data;
  struct xkb_keymap *keymap = NULL;
  if (format == WL_KEYBOARD_KEYMAP_FORMAT_XKB_V1) {
    char *text = mmap(NULL, size, PROT_READ, MAP_PRIVATE, fd, 0);
    if (text != MAP_FAILED) {
      /* Bound the search for the terminating NUL to the mapped keymap. */
      keymap = xkb_keymap_new_from_buffer(lock->xkb, text, strnlen(text, size),
                                          XKB_KEYMAP_FORMAT_TEXT_V1, XKB_KEYMAP_COMPILE_NO_FLAGS);
      munmap(text, size);
    }
  }
  close(fd);
  if (!keymap) fprintf(stderr, "carlos-lock: the keyboard's keymap is unreadable; keys go unread\n");
  xkb_state_unref(lock->keys);
  xkb_keymap_unref(lock->keymap);
  lock->keymap = keymap;
  lock->keys = keymap ? xkb_state_new(keymap) : NULL;
}

static void keyboard_enter(void *data, struct wl_keyboard *keyboard, uint32_t serial,
                           struct wl_surface *surface, struct wl_array *keys) {
  (void)data;
  (void)keyboard;
  (void)serial;
  (void)surface;
  (void)keys;
}

static void keyboard_leave(void *data, struct wl_keyboard *keyboard, uint32_t serial,
                           struct wl_surface *surface) {
  (void)data;
  (void)keyboard;
  (void)serial;
  (void)surface;
}

static void keyboard_key(void *data, struct wl_keyboard *keyboard, uint32_t serial, uint32_t msec,
                         uint32_t key, uint32_t state) {
  (void)keyboard;
  (void)serial;
  (void)msec;
  struct lock *lock = data;
  if (state != WL_KEYBOARD_KEY_STATE_PRESSED || !lock->keys) return;
  /* The xkb_v1 keymap uses the Wayland key code plus eight (wl_keyboard.keymap). */
  xkb_keycode_t code = key + 8;
  xkb_keysym_t sym = xkb_state_key_get_one_sym(lock->keys, code);
  /* Discard truncated key input to avoid appending a partial UTF-8 sequence. */
  char text[8] = "";
  enum face_input input = FACE_TEXT;
  if (sym == XKB_KEY_Return || sym == XKB_KEY_KP_Enter)
    input = FACE_ENTER;
  else if (sym == XKB_KEY_BackSpace)
    input = FACE_ERASE;
  else if (xkb_state_key_get_utf8(lock->keys, code, text, sizeof text) >= (int)sizeof text)
    text[0] = '\0';
  changed(lock, face_input(lock->face, input, text));
  explicit_bzero(text, sizeof text);
}

static void keyboard_modifiers(void *data, struct wl_keyboard *keyboard, uint32_t serial,
                               uint32_t depressed, uint32_t latched, uint32_t locked,
                               uint32_t group) {
  (void)keyboard;
  (void)serial;
  struct lock *lock = data;
  if (lock->keys) xkb_state_update_mask(lock->keys, depressed, latched, locked, 0, 0, group);
}

static void keyboard_repeat_info(void *data, struct wl_keyboard *keyboard, int32_t rate,
                                 int32_t delay) {
  (void)data;
  (void)keyboard;
  (void)rate;
  (void)delay;
}

static const struct wl_keyboard_listener keyboard_listener = {
    .keymap = keyboard_keymap,
    .enter = keyboard_enter,
    .leave = keyboard_leave,
    .key = keyboard_key,
    .modifiers = keyboard_modifiers,
    .repeat_info = keyboard_repeat_info,
};

static void touch_down(void *data, struct wl_touch *touch, uint32_t serial, uint32_t msec,
                       struct wl_surface *surface, int32_t id, wl_fixed_t x, wl_fixed_t y) {
  (void)touch;
  (void)serial;
  (void)msec;
  (void)id;
  struct lock *lock = data;
  struct output *output = output_of(lock, surface);
  if (output)
    changed(lock, face_press(lock->face, wl_fixed_to_double(x), wl_fixed_to_double(y),
                             output->width, output->height));
}

static void touch_up(void *data, struct wl_touch *touch, uint32_t serial, uint32_t msec,
                     int32_t id) {
  (void)data;
  (void)touch;
  (void)serial;
  (void)msec;
  (void)id;
}

static void touch_motion(void *data, struct wl_touch *touch, uint32_t msec, int32_t id,
                         wl_fixed_t x, wl_fixed_t y) {
  (void)data;
  (void)touch;
  (void)msec;
  (void)id;
  (void)x;
  (void)y;
}

static void touch_frame(void *data, struct wl_touch *touch) {
  (void)data;
  (void)touch;
}

static void touch_cancel(void *data, struct wl_touch *touch) {
  (void)data;
  (void)touch;
}

static const struct wl_touch_listener touch_listener = {
    .down = touch_down,
    .up = touch_up,
    .motion = touch_motion,
    .frame = touch_frame,
    .cancel = touch_cancel,
};

static void seat_capabilities(void *data, struct wl_seat *seat, uint32_t capabilities) {
  struct lock *lock = data;
  bool keyboard = (capabilities & WL_SEAT_CAPABILITY_KEYBOARD) != 0;
  bool pointer = (capabilities & WL_SEAT_CAPABILITY_POINTER) != 0;
  bool touch = (capabilities & WL_SEAT_CAPABILITY_TOUCH) != 0;
  if (keyboard && !lock->keyboard) {
    lock->keyboard = wl_seat_get_keyboard(seat);
    wl_keyboard_add_listener(lock->keyboard, &keyboard_listener, lock);
  } else if (!keyboard && lock->keyboard) {
    wl_keyboard_release(lock->keyboard);
    lock->keyboard = NULL;
  }
  if (pointer && !lock->pointer) {
    lock->pointer = wl_seat_get_pointer(seat);
    wl_pointer_add_listener(lock->pointer, &pointer_listener, lock);
  } else if (!pointer && lock->pointer) {
    wl_pointer_release(lock->pointer);
    lock->pointer = NULL;
    lock->pointed = NULL;
  }
  if (touch && !lock->touch) {
    lock->touch = wl_seat_get_touch(seat);
    wl_touch_add_listener(lock->touch, &touch_listener, lock);
  } else if (!touch && lock->touch) {
    wl_touch_release(lock->touch);
    lock->touch = NULL;
  }
}

static void seat_name(void *data, struct wl_seat *seat, const char *name) {
  (void)data;
  (void)seat;
  (void)name;
}

static const struct wl_seat_listener seat_listener = {
    .capabilities = seat_capabilities,
    .name = seat_name,
};

void seat_add(struct lock *lock, uint32_t name, uint32_t version) {
  if (lock->seat || version < SEAT_VERSION) return;
  lock->seat = wl_registry_bind(lock->registry, name, &wl_seat_interface, SEAT_VERSION);
  wl_seat_add_listener(lock->seat, &seat_listener, lock);
}
