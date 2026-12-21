/* Manage one Wayland lock surface per output while the session is locked. */

#define _GNU_SOURCE

#include "channel.h"

#include "lock-private.h"
#include "wallpaper.h"

#include <errno.h>
#include <poll.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <sys/mman.h>
#include <time.h>
#include <unistd.h>

int64_t lock_now(void) {
  struct timespec now;
  clock_gettime(CLOCK_MONOTONIC, &now);
  return (int64_t)now.tv_sec * 1000 + now.tv_nsec / 1000000;
}

void lock_redraw(struct lock *lock) {
  for (struct output *output = lock->outputs; output; output = output->next) output->dirty = true;
}

static void buffer_release(void *data, struct wl_buffer *wl_buffer) {
  (void)wl_buffer;
  struct buffer *buffer = data;
  buffer->busy = false;
}

static const struct wl_buffer_listener buffer_listener = {.release = buffer_release};

static void buffer_drop(struct buffer *buffer) {
  if (buffer->buffer) wl_buffer_destroy(buffer->buffer);
  if (buffer->pixels) munmap(buffer->pixels, buffer->size);
  *buffer = (struct buffer){0};
}

static bool buffer_make(struct lock *lock, struct buffer *buffer, int32_t width, int32_t height,
                        int32_t stride) {
  size_t size = (size_t)stride * (size_t)height;
  int fd = memfd_create("carlos-lock", MFD_CLOEXEC);
  void *pixels = MAP_FAILED;
  if (fd >= 0 && !ftruncate(fd, (off_t)size))
    pixels = mmap(NULL, size, PROT_READ | PROT_WRITE, MAP_SHARED, fd, 0);
  if (pixels == MAP_FAILED) {
    perror("carlos-lock: making a buffer");
    if (fd >= 0) close(fd);
    return false;
  }
  struct wl_shm_pool *pool = wl_shm_create_pool(lock->shm, fd, (int32_t)size);
  close(fd);
  struct wl_buffer *made = NULL;
  if (pool) {
    made = wl_shm_pool_create_buffer(pool, 0, width, height, stride, WL_SHM_FORMAT_XRGB8888);
    wl_shm_pool_destroy(pool);
  }
  if (!made) {
    fprintf(stderr, "carlos-lock: the compositor's buffer could not be made\n");
    munmap(pixels, size);
    return false;
  }
  *buffer = (struct buffer){made, pixels, size, width, height, false};
  wl_buffer_add_listener(made, &buffer_listener, buffer);
  return true;
}

static cairo_surface_t *cover_of(const struct wallpaper *wallpaper, struct output *output,
                                 int width, int height) {
  if (output->cover && output->covered == wallpaper->generation &&
      cairo_image_surface_get_width(output->cover) == width &&
      cairo_image_surface_get_height(output->cover) == height)
    return output->cover;
  if (output->cover) cairo_surface_destroy(output->cover);
  output->cover = wallpaper_cover(wallpaper, width, height);
  output->covered = wallpaper->generation;
  return output->cover;
}

static void draw(struct lock *lock, struct output *output, int64_t now) {
  int64_t width = (int64_t)output->width * output->scale;
  int64_t height = (int64_t)output->height * output->scale;
  struct buffer *buffer = output->buffers[0].busy ? &output->buffers[1] : &output->buffers[0];
  if (output->lock_surface && width && height && buffer->busy) return;
  output->dirty = false;
  if (!output->lock_surface || !width || !height) return;
  /* The pool size in wl_shm.create_pool is a signed 32-bit byte count. */
  int stride =
      width <= INT32_MAX ? cairo_format_stride_for_width(CAIRO_FORMAT_RGB24, (int)width) : -1;
  if (stride <= 0 || height > INT32_MAX / stride) {
    fprintf(stderr, "carlos-lock: an output of %u by %u at scale %d is too large to draw\n",
            output->width, output->height, output->scale);
    return;
  }
  if (buffer->width != width || buffer->height != height) {
    buffer_drop(buffer);
    if (!buffer_make(lock, buffer, (int32_t)width, (int32_t)height, stride)) return;
  }
  cairo_surface_t *surface = cairo_image_surface_create_for_data(
      buffer->pixels, CAIRO_FORMAT_RGB24, (int)width, (int)height, stride);
  /* Show a plain first frame so wallpaper scaling cannot delay the lock. */
  cairo_surface_t *cover =
      output->shown ? cover_of(&lock->face->wallpaper, output, (int)width, (int)height) : NULL;
  cairo_t *cr = cairo_create(surface);
  cairo_scale(cr, output->scale, output->scale);
  face_draw(lock->face, cr, cover, output->width, output->height, now);
  cairo_status_t status = cairo_status(cr);
  cairo_destroy(cr);
  cairo_surface_flush(surface);
  cairo_surface_destroy(surface);
  if (status != CAIRO_STATUS_SUCCESS) {
    fprintf(stderr, "carlos-lock: drawing failed: %s\n", cairo_status_to_string(status));
    return;
  }
  wl_surface_set_buffer_scale(output->surface, output->scale);
  wl_surface_attach(output->surface, buffer->buffer, 0, 0);
  wl_surface_damage_buffer(output->surface, 0, 0, (int32_t)width, (int32_t)height);
  wl_surface_commit(output->surface);
  buffer->busy = true;
  if (!output->shown && lock->face->wallpaper.image) output->dirty = true;
  output->shown = true;
}

static void surface_configure(void *data, struct ext_session_lock_surface_v1 *lock_surface,
                              uint32_t serial, uint32_t width, uint32_t height) {
  struct output *output = data;
  ext_session_lock_surface_v1_ack_configure(lock_surface, serial);
  output->width = width;
  output->height = height;
  output->dirty = true;
}

static const struct ext_session_lock_surface_v1_listener surface_listener = {
    .configure = surface_configure,
};

static void surface_make(struct lock *lock, struct output *output) {
  output->surface = wl_compositor_create_surface(lock->compositor);
  output->lock_surface =
      ext_session_lock_v1_get_lock_surface(lock->session, output->surface, output->output);
  ext_session_lock_surface_v1_add_listener(output->lock_surface, &surface_listener, output);
}

static void surface_drop(struct output *output) {
  if (output->lock_surface) ext_session_lock_surface_v1_destroy(output->lock_surface);
  if (output->surface) wl_surface_destroy(output->surface);
  buffer_drop(&output->buffers[0]);
  buffer_drop(&output->buffers[1]);
  if (output->cover) cairo_surface_destroy(output->cover);
  output->cover = NULL;
  output->shown = false;
  output->lock_surface = NULL;
  output->surface = NULL;
  output->width = 0;
  output->height = 0;
  output->dirty = false;
}

static void settle(struct lock *lock);

static void session_locked(void *data, struct ext_session_lock_v1 *session) {
  (void)session;
  struct lock *lock = data;
  int64_t now = lock_now();
  lock->held = true;
  fprintf(stderr, "carlos-lock: locked %lld ms after asking, %lld ms after starting\n",
          (long long)(now - lock->asked), (long long)(now - lock->opened));
  lock->news(LOCK_LOCKED);
  settle(lock);
}

static void session_finished(void *data, struct ext_session_lock_v1 *session) {
  (void)session;
  struct lock *lock = data;
  lock->news(LOCK_REFUSED);
}

static const struct ext_session_lock_v1_listener session_listener = {
    .locked = session_locked,
    .finished = session_finished,
};

static void released(void *data, struct wl_callback *callback, uint32_t serial) {
  (void)serial;
  struct lock *lock = data;
  wl_callback_destroy(callback);
  lock->news(LOCK_RELEASED);
}

static const struct wl_callback_listener released_listener = {.done = released};

static void settle(struct lock *lock) {
  if (lock->wanted && !lock->session) {
    lock->session = ext_session_lock_manager_v1_lock(lock->manager);
    lock->held = false;
    lock->asked = lock_now();
    ext_session_lock_v1_add_listener(lock->session, &session_listener, lock);
    for (struct output *output = lock->outputs; output; output = output->next)
      surface_make(lock, output);
  } else if (!lock->wanted && lock->held) {
    ext_session_lock_v1_unlock_and_destroy(lock->session);
    lock->session = NULL;
    lock->held = false;
    lock->pointed = NULL;
    for (struct output *output = lock->outputs; output; output = output->next)
      surface_drop(output);
    /* Wait for the compositor to process unlock_and_destroy before reporting the release. */
    wl_callback_add_listener(wl_display_sync(lock->display), &released_listener, lock);
  }
}

void lock_want(struct lock *lock, bool locked) {
  lock->wanted = locked;
  settle(lock);
}

static void output_geometry(void *data, struct wl_output *wl_output, int32_t x, int32_t y,
                            int32_t physical_width, int32_t physical_height, int32_t subpixel,
                            const char *make, const char *model, int32_t transform) {
  (void)data;
  (void)wl_output;
  (void)x;
  (void)y;
  (void)physical_width;
  (void)physical_height;
  (void)subpixel;
  (void)make;
  (void)model;
  (void)transform;
}

static void output_mode(void *data, struct wl_output *wl_output, uint32_t flags, int32_t width,
                        int32_t height, int32_t refresh) {
  (void)data;
  (void)wl_output;
  (void)flags;
  (void)width;
  (void)height;
  (void)refresh;
}

static void output_done(void *data, struct wl_output *wl_output) {
  (void)data;
  (void)wl_output;
}

static void output_scale(void *data, struct wl_output *wl_output, int32_t factor) {
  (void)wl_output;
  struct output *output = data;
  output->scale = factor > 0 ? factor : 1;
  output->dirty = true;
}

static const struct wl_output_listener output_listener = {
    .geometry = output_geometry,
    .mode = output_mode,
    .done = output_done,
    .scale = output_scale,
};

static void output_add(struct lock *lock, uint32_t name) {
  struct output *output = calloc(1, sizeof *output);
  if (!output) {
    perror("carlos-lock: an output");
    return;
  }
  output->name = name;
  output->scale = 1;
  output->output = wl_registry_bind(lock->registry, name, &wl_output_interface,
                                    WL_OUTPUT_RELEASE_SINCE_VERSION);
  wl_output_add_listener(output->output, &output_listener, output);
  output->next = lock->outputs;
  lock->outputs = output;
  if (lock->session) surface_make(lock, output);
}

static void registry_global(void *data, struct wl_registry *registry, uint32_t name,
                            const char *interface, uint32_t version) {
  struct lock *lock = data;
  if (!strcmp(interface, wl_compositor_interface.name) && !lock->compositor &&
      version >= WL_SURFACE_DAMAGE_BUFFER_SINCE_VERSION) {
    lock->compositor = wl_registry_bind(registry, name, &wl_compositor_interface,
                                        WL_SURFACE_DAMAGE_BUFFER_SINCE_VERSION);
  } else if (!strcmp(interface, wl_shm_interface.name) && !lock->shm) {
    lock->shm = wl_registry_bind(registry, name, &wl_shm_interface, 1);
  } else if (!strcmp(interface, ext_session_lock_manager_v1_interface.name) && !lock->manager) {
    lock->manager =
        wl_registry_bind(registry, name, &ext_session_lock_manager_v1_interface, 1);
  } else if (!strcmp(interface, wl_seat_interface.name)) {
    seat_add(lock, name, version);
  } else if (!strcmp(interface, wl_output_interface.name) &&
             version >= WL_OUTPUT_RELEASE_SINCE_VERSION) {
    output_add(lock, name);
  }
}

static void registry_global_remove(void *data, struct wl_registry *registry, uint32_t name) {
  (void)registry;
  struct lock *lock = data;
  for (struct output **at = &lock->outputs; *at; at = &(*at)->next) {
    struct output *output = *at;
    if (output->name != name) continue;
    *at = output->next;
    if (lock->pointed == output) lock->pointed = NULL;
    surface_drop(output);
    wl_output_release(output->output);
    free(output);
    return;
  }
}

static const struct wl_registry_listener registry_listener = {
    .global = registry_global,
    .global_remove = registry_global_remove,
};

struct lock *lock_open(struct face *face, void (*news)(enum lock_news news)) {
  struct lock *lock = calloc(1, sizeof *lock);
  if (!lock) {
    perror("carlos-lock");
    return NULL;
  }
  lock->face = face;
  lock->news = news;
  lock->opened = lock_now();
  lock->xkb = xkb_context_new(XKB_CONTEXT_NO_FLAGS);
  lock->display = wl_display_connect_to_fd(LOCK_DISPLAY);
  if (!lock->xkb || !lock->display) {
    fprintf(stderr, "carlos-lock: cannot connect to the compositor\n");
    return NULL;
  }
  lock->registry = wl_display_get_registry(lock->display);
  wl_registry_add_listener(lock->registry, &registry_listener, lock);
  if (wl_display_roundtrip(lock->display) < 0) {
    fprintf(stderr, "carlos-lock: the compositor did not list its globals\n");
    return NULL;
  }
  if (!lock->compositor || !lock->shm || !lock->manager) {
    fprintf(stderr, "carlos-lock: the compositor offers no session lock\n");
    return NULL;
  }
  return lock;
}

int lock_fd(const struct lock *lock) { return wl_display_get_fd(lock->display); }

static void report(struct lock *lock) {
  int error = wl_display_get_error(lock->display);
  fprintf(stderr, "carlos-lock: the compositor's connection failed: %s\n",
          strerror(error ? error : errno));
}

int lock_prepare(struct lock *lock) {
  while (wl_display_prepare_read(lock->display)) {
    if (wl_display_dispatch_pending(lock->display) < 0) {
      report(lock);
      return -1;
    }
  }
  int64_t now = lock_now();
  bool sent = true;
  for (int pass = 0; pass < 2 && sent; pass++) {
    for (struct output *output = lock->outputs; output; output = output->next)
      if (output->dirty) draw(lock, output, now);
    sent = wl_display_flush(lock->display) >= 0;
  }
  if (sent) return POLLIN;
  if (errno == EAGAIN) return POLLIN | POLLOUT;
  report(lock);
  wl_display_cancel_read(lock->display);
  return -1;
}

bool lock_read(struct lock *lock, short revents) {
  if (!(revents & (POLLIN | POLLERR | POLLHUP)))
    wl_display_cancel_read(lock->display);
  else if (wl_display_read_events(lock->display) < 0) {
    report(lock);
    return false;
  }
  if (wl_display_dispatch_pending(lock->display) >= 0) return true;
  report(lock);
  return false;
}
