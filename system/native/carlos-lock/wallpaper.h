/* Track the selected wallpaper and invalidate each output's copy when the image changes. */

#ifndef CARLOS_LOCK_WALLPAPER_H
#define CARLOS_LOCK_WALLPAPER_H

#include <cairo.h>
#include <stdbool.h>

#define WALLPAPER_ID_MAX 64

struct wallpaper {
  char id[WALLPAPER_ID_MAX + 1];
  bool tried;
  cairo_surface_t *image;
  unsigned generation;
};

bool wallpaper_choose(struct wallpaper *wallpaper, const char *id);
bool wallpaper_load(struct wallpaper *wallpaper);
cairo_surface_t *wallpaper_cover(const struct wallpaper *wallpaper, int width, int height);

#endif
