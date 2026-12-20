/* Release the compositor lock only after Identity confirms the session is unlocked. */

#define _GNU_SOURCE

#include "client.h"
#include "face.h"
#include "lock.h"
#include "wallpaper.h"
#include "wire.h"

#include <errno.h>
#include <poll.h>
#include <signal.h>
#include <stdbool.h>
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <sys/socket.h>
#include <sys/stat.h>
#include <sys/timerfd.h>
#include <time.h>
#include <unistd.h>

#define SAID "said "
#define SET "set "
#define WALLPAPER "wallpaper "
#define HOURS "hours "
#define ZONE "zone "
#define SUBMIT "submit "
#define ZONEINFO "/usr/share/zoneinfo/"
#define ZONE_CHARACTERS "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789_+-"
#define ZONE_MAX 64
#define LONGER(a, b) ((a) > (b) ? (a) : (b))
#define SAID_MAX (sizeof SAID - 1 + IDENTITY_REPLY_MAX)
#define WALLPAPER_MAX (sizeof SET WALLPAPER + WALLPAPER_ID_MAX)
#define ZONE_LINE_MAX (sizeof SET ZONE + ZONE_MAX)
#define HEARD_MAX LONGER(SAID_MAX, LONGER(WALLPAPER_MAX, ZONE_LINE_MAX))
#define RETRY_MS 1000
/* The compositor gave the lock to another program, and the backend ends the session on this. */
#define EXIT_REFUSED 3

static struct face face;
static struct lock *lock;
static bool held;
static int watch = -1;
static int minute = -1;
static int64_t retry_at;
static char heard_line[HEARD_MAX];
static size_t heard_size;
static bool skipping;

static bool say(const char *line, size_t size) {
  while (size) {
    ssize_t sent = write(STDOUT_FILENO, line, size);
    if (sent < 0 && errno == EINTR) continue;
    if (sent <= 0) {
      perror("carlos-lock: writing to the backend");
      return false;
    }
    line += sent;
    size -= (size_t)sent;
  }
  return true;
}

static void submit(void) {
  char line[sizeof SUBMIT + IDENTITY_SECRET_MAX];
  size_t size = sizeof SUBMIT - 1 + face.length + 1;
  memcpy(line, SUBMIT, sizeof SUBMIT - 1);
  memcpy(line + sizeof SUBMIT - 1, face.typed, face.length);
  line[size - 1] = '\n';
  face_clear(&face);
  bool sent = say(line, size);
  explicit_bzero(line, sizeof line);
  if (!sent) exit(1);
}

static void wipe(void) { face_clear(&face); }

static void news(enum lock_news what) {
  switch (what) {
  case LOCK_LOCKED:
    if (!say("locked\n", sizeof "locked\n" - 1)) exit(1);
    held = true;
    if (wallpaper_load(&face.wallpaper)) lock_redraw(lock);
    break;
  case LOCK_RELEASED:
    if (!say("released\n", sizeof "released\n" - 1)) exit(1);
    held = false;
    break;
  case LOCK_SUBMIT:
    submit();
    break;
  case LOCK_REFUSED:
    fprintf(stderr, "carlos-lock: the compositor refused the lock; another program holds it\n");
    exit(EXIT_REFUSED);
  }
}

static bool ask_kind(void) {
  char reply[IDENTITY_REPLY_MAX] = "";
  int connection = identity_connect();
  if (connection >= 0) {
    ssize_t got = -1;
    if (send(connection, IDENTITY_ASK_KIND, sizeof IDENTITY_ASK_KIND - 1, MSG_NOSIGNAL) ==
        (ssize_t)(sizeof IDENTITY_ASK_KIND - 1))
      got = recv(connection, reply, sizeof reply - 1, 0);
    reply[got > 0 ? got : 0] = '\0';
    close(connection);
  }
  return face_kind_said(&face, reply);
}

/* The session may have locked again since Identity sent the notification. */
static void heard(enum identity_session word) {
  bool changed = false;
  if (word == IDENTITY_UNLOCKED) word = identity_state();
  if (word == IDENTITY_UNLOCKED) {
    face_clear(&face);
  } else if (word == IDENTITY_UNAVAILABLE) {
    if (watch >= 0) close(watch);
    watch = -1;
    retry_at = lock_now() + RETRY_MS;
    changed = face_kind_said(&face, "");
  } else {
    changed = ask_kind();
  }
  if (changed) lock_redraw(lock);
  lock_want(lock, word != IDENTITY_UNLOCKED);
}

static void watch_identity(void) {
  watch = identity_watch();
  heard(watch < 0 ? IDENTITY_UNAVAILABLE : identity_watched(watch));
}

static void arm(void) {
  struct timespec now;
  struct tm local;
  struct itimerspec next = {0};
  int failed;
  /* Recalculate the deadline if the clock changed during setup (timerfd_settime(2)). */
  do {
    if (clock_gettime(CLOCK_REALTIME, &now) || !localtime_r(&now.tv_sec, &local)) {
      perror("carlos-lock: the time of day");
      exit(1);
    }
    next.it_value.tv_sec = now.tv_sec - local.tm_sec + 60;
    failed = timerfd_settime(minute, TFD_TIMER_ABSTIME | TFD_TIMER_CANCEL_ON_SET, &next, NULL);
  } while (failed && errno == ECANCELED);
  if (failed) {
    perror("carlos-lock: the minute's timer");
    exit(1);
  }
}

/* A clock change also requires a redraw (TFD_TIMER_CANCEL_ON_SET). */
static void minute_passed(void) {
  uint64_t fired;
  if (read(minute, &fired, sizeof fired) < 0 && errno != ECANCELED) {
    if (errno == EAGAIN || errno == EINTR) return;
    perror("carlos-lock: the minute's timer");
    exit(1);
  }
  arm();
  lock_redraw(lock);
}

static bool zone_fits(const char *name) {
  size_t parts = 0;
  for (const char *part = name;; part++) {
    size_t size = strspn(part, ZONE_CHARACTERS);
    if (!size || ++parts > 3) return false;
    part += size;
    if (!*part) return true;
    if (*part != '/') return false;
  }
}

/* Check the zone file because musl can fall back to UTC for an unknown name. */
static bool zone(const char *name) {
  char path[sizeof ZONEINFO + ZONE_MAX];
  char tz[sizeof ":" + ZONE_MAX];
  struct stat status;
  if (strlen(name) > ZONE_MAX || !zone_fits(name)) {
    fprintf(stderr, "carlos-lock: a time zone name was not understood\n");
    return false;
  }
  snprintf(path, sizeof path, ZONEINFO "%s", name);
  if (stat(path, &status) || !S_ISREG(status.st_mode)) {
    fprintf(stderr, "carlos-lock: the time zone %s is not installed\n", name);
    return false;
  }
  /* Use the installed zone file even when its name resembles a rule such as EST5EDT. */
  snprintf(tz, sizeof tz, ":%s", name);
  if (setenv("TZ", tz, 1)) {
    perror("carlos-lock: the time zone");
    return false;
  }
  tzset();
  return true;
}

static void set(const char *line) {
  if (!strncmp(line, WALLPAPER, sizeof WALLPAPER - 1)) {
    bool changed = wallpaper_choose(&face.wallpaper, line + sizeof WALLPAPER - 1);
    if (held) changed = wallpaper_load(&face.wallpaper) || changed;
    if (changed) lock_redraw(lock);
  } else if (!strcmp(line, HOURS "12") || !strcmp(line, HOURS "24")) {
    bool twelve_hours = !strcmp(line, HOURS "12");
    if (twelve_hours != face.twelve_hours) lock_redraw(lock);
    face.twelve_hours = twelve_hours;
  } else if (!strncmp(line, HOURS, sizeof HOURS - 1)) {
    fprintf(stderr, "carlos-lock: an hour format was not understood\n");
  } else if (!strncmp(line, ZONE, sizeof ZONE - 1) && zone(line + sizeof ZONE - 1)) {
    arm();
    lock_redraw(lock);
  }
}

static void take(const char *line, int64_t now) {
  if (!strncmp(line, SET, sizeof SET - 1)) {
    set(line + sizeof SET - 1);
    return;
  }
  if (strncmp(line, SAID, sizeof SAID - 1)) {
    fprintf(stderr, "carlos-lock: a line from the backend was not understood\n");
    return;
  }
  face_said(&face, line + sizeof SAID - 1, now);
  lock_redraw(lock);
}

/* Takes the backend's lines; one longer than any the backend sends is dropped whole. */
static bool hear(int64_t now) {
  char chunk[HEARD_MAX];
  ssize_t got = read(STDIN_FILENO, chunk, sizeof chunk);
  if (got < 0 && errno == EINTR) return true;
  if (got < 0) {
    perror("carlos-lock: reading from the backend");
    exit(1);
  }
  for (ssize_t i = 0; i < got; i++) {
    if (chunk[i] == '\n') {
      heard_line[heard_size] = '\0';
      if (!skipping) take(heard_line, now);
      heard_size = 0;
      skipping = false;
    } else if (skipping || heard_size == sizeof heard_line - 1) {
      skipping = true;
    } else {
      heard_line[heard_size++] = chunk[i];
    }
  }
  return got > 0;
}

int main(void) {
  struct sigaction ignore = {.sa_handler = SIG_IGN};
  /* A closed pipe to the backend shows as a failed write with a message, not a silent signal. */
  if (sigaction(SIGPIPE, &ignore, NULL) || atexit(wipe) ||
      (minute = timerfd_create(CLOCK_REALTIME, TFD_CLOEXEC | TFD_NONBLOCK)) < 0) {
    perror("carlos-lock: starting");
    return 1;
  }
  arm();
  lock = lock_open(&face, news);
  if (!lock) return 1;
  lock_want(lock, true);
  for (;;) {
    int events = lock_prepare(lock);
    if (events < 0) return 1;
    int64_t now = lock_now();
    int tick = face_tick(&face, now);
    int timeout = tick;
    if (watch < 0 && (timeout < 0 || retry_at - now < timeout))
      timeout = retry_at > now ? (int)(retry_at - now) : 0;
    struct pollfd ready[] = {
        {lock_fd(lock), (short)events, 0},
        {STDIN_FILENO, POLLIN, 0},
        {watch, POLLIN, 0},
        {minute, POLLIN, 0},
    };
    int count = poll(ready, sizeof ready / sizeof *ready, timeout);
    if (count < 0 && errno != EINTR) {
      perror("carlos-lock: poll");
      return 1;
    }
    if (!lock_read(lock, count > 0 ? ready[0].revents : 0)) return 1;
    now = lock_now();
    if (!count && tick >= 0) lock_redraw(lock);
    if (count > 0 && ready[1].revents && !hear(now)) return 0;
    if (count > 0 && watch >= 0 && ready[2].revents) heard(identity_watched(watch));
    if (count > 0 && ready[3].revents) minute_passed();
    if (watch < 0 && now >= retry_at) watch_identity();
  }
}
