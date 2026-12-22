/* Decode the selected wallpaper and leave the lock usable if the JPEG is invalid. */

#define _GNU_SOURCE

#include "wallpaper.h"

#include <errno.h>
#include <fcntl.h>
#include <math.h>
#include <setjmp.h>
#include <stddef.h>
#include <stdint.h>
#include <stdio.h>
#include <string.h>
#include <sys/stat.h>
#include <unistd.h>

#include <jpeglib.h>

#define WALLPAPERS "/usr/lib/carlos/share/carlos-shell/web/assets/wallpapers"
#define ID_CHARACTERS "abcdefghijklmnopqrstuvwxyz0123456789-"
#define FILE_MOST (16L << 20)
#define SIDE_MOST 8192
/* Keep white text legible on light backgrounds. */
#define SCRIM 0.45

struct failure {
  struct jpeg_error_mgr manager;
  jmp_buf jump;
};

/* The default libjpeg error handler would terminate the lock client. */
static void failed(j_common_ptr jpeg) {
  /* The cast requires manager to be the first member of struct failure (C11 6.7.2.1). */
  struct failure *failure = (struct failure *)jpeg->err;
  char message[JMSG_LENGTH_MAX];
  jpeg->err->format_message(jpeg, message);
  fprintf(stderr, "carlos-lock: the wallpaper cannot be decoded: %s\n", message);
  longjmp(failure->jump, 1);
}

static bool decode(struct jpeg_decompress_struct *jpeg, struct failure *failure, FILE *file,
                   cairo_surface_t **image) {
  bool decoded = false;
  if (setjmp(failure->jump)) {
    jpeg_destroy_decompress(jpeg);
    return false;
  }
  jpeg_create_decompress(jpeg);
  jpeg_stdio_src(jpeg, file);
  if (jpeg_read_header(jpeg, TRUE) != JPEG_HEADER_OK) goto done;
  if (jpeg->image_width > SIDE_MOST || jpeg->image_height > SIDE_MOST) {
    fprintf(stderr, "carlos-lock: the wallpaper is %u by %u; %d a side is the most\n",
            jpeg->image_width, jpeg->image_height, SIDE_MOST);
    goto done;
  }
  /* Cairo stores RGB24 as native-endian 0x00RRGGBB with an unused high byte (cairo.h). */
  jpeg->out_color_space =
      __BYTE_ORDER__ == __ORDER_LITTLE_ENDIAN__ ? JCS_EXT_BGRX : JCS_EXT_XRGB;
  if (!jpeg_start_decompress(jpeg)) goto done;
  int stride = cairo_format_stride_for_width(CAIRO_FORMAT_RGB24, (int)jpeg->output_width);
  if (stride <= 0 || jpeg->output_height > (unsigned)(INT32_MAX / stride)) goto done;
  *image = cairo_image_surface_create(CAIRO_FORMAT_RGB24, (int)jpeg->output_width,
                                      (int)jpeg->output_height);
  if (cairo_surface_status(*image) != CAIRO_STATUS_SUCCESS) goto done;
  unsigned char *pixels = cairo_image_surface_get_data(*image);
  stride = cairo_image_surface_get_stride(*image);
  cairo_surface_flush(*image);
  while (jpeg->output_scanline < jpeg->output_height) {
    JSAMPROW row = pixels + (size_t)jpeg->output_scanline * (size_t)stride;
    if (jpeg_read_scanlines(jpeg, &row, 1) != 1) goto done;
  }
  cairo_surface_mark_dirty(*image);
  decoded = jpeg_finish_decompress(jpeg);
done:
  jpeg_destroy_decompress(jpeg);
  return decoded;
}

static cairo_surface_t *load(const char *path) {
  int fd = open(path, O_RDONLY | O_CLOEXEC);
  struct stat status;
  if (fd < 0 || fstat(fd, &status)) {
    fprintf(stderr, "carlos-lock: the wallpaper %s cannot be read: %s\n", path, strerror(errno));
    if (fd >= 0) close(fd);
    return NULL;
  }
  if (!S_ISREG(status.st_mode) || status.st_size > FILE_MOST) {
    fprintf(stderr, "carlos-lock: the wallpaper %s is not a file of at most 16 MiB\n", path);
    close(fd);
    return NULL;
  }
  FILE *file = fdopen(fd, "rb");
  if (!file) {
    perror("carlos-lock: the wallpaper");
    close(fd);
    return NULL;
  }
  struct jpeg_decompress_struct jpeg = {0};
  struct failure failure = {0};
  jpeg.err = jpeg_std_error(&failure.manager);
  failure.manager.error_exit = failed;
  cairo_surface_t *image = NULL;
  if (!decode(&jpeg, &failure, file, &image) && image) {
    cairo_surface_destroy(image);
    image = NULL;
  }
  fclose(file);
  return image;
}

/* Reject path separators before building a path from the wallpaper ID. */
bool wallpaper_choose(struct wallpaper *wallpaper, const char *id) {
  size_t size = strspn(id, ID_CHARACTERS);
  if (!size || size > WALLPAPER_ID_MAX || id[size]) {
    fprintf(stderr, "carlos-lock: a wallpaper id was not understood\n");
    return false;
  }
  if (!strcmp(wallpaper->id, id)) return false;
  if (wallpaper->image) cairo_surface_destroy(wallpaper->image);
  wallpaper->image = NULL;
  wallpaper->tried = false;
  wallpaper->generation++;
  memcpy(wallpaper->id, id, size + 1);
  return true;
}

bool wallpaper_load(struct wallpaper *wallpaper) {
  char path[sizeof WALLPAPERS "/" + WALLPAPER_ID_MAX + sizeof ".jpg" - 1];
  if (!wallpaper->id[0] || wallpaper->tried) return false;
  wallpaper->tried = true;
  snprintf(path, sizeof path, WALLPAPERS "/%s.jpg", wallpaper->id);
  wallpaper->image = load(path);
  if (!wallpaper->image) return false;
  wallpaper->generation++;
  return true;
}

cairo_surface_t *wallpaper_cover(const struct wallpaper *wallpaper, int width, int height) {
  if (!wallpaper->image) return NULL;
  double wide = cairo_image_surface_get_width(wallpaper->image);
  double tall = cairo_image_surface_get_height(wallpaper->image);
  double scale = fmax(width / wide, height / tall);
  cairo_surface_t *cover = cairo_image_surface_create(CAIRO_FORMAT_RGB24, width, height);
  cairo_t *cr = cairo_create(cover);
  cairo_translate(cr, (width - wide * scale) / 2, (height - tall * scale) / 2);
  cairo_scale(cr, scale, scale);
  cairo_set_source_surface(cr, wallpaper->image, 0, 0);
  cairo_pattern_set_filter(cairo_get_source(cr), CAIRO_FILTER_GOOD);
  cairo_pattern_set_extend(cairo_get_source(cr), CAIRO_EXTEND_PAD);
  cairo_paint(cr);
  cairo_identity_matrix(cr);
  cairo_set_source_rgba(cr, 0, 0, 0, SCRIM);
  cairo_paint(cr);
  cairo_status_t status = cairo_status(cr);
  cairo_destroy(cr);
  if (status == CAIRO_STATUS_SUCCESS) return cover;
  fprintf(stderr, "carlos-lock: the wallpaper cannot be scaled: %s\n",
          cairo_status_to_string(status));
  cairo_surface_destroy(cover);
  return NULL;
}
