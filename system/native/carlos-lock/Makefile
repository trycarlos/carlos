PKGS = wayland-client cairo xkbcommon libjpeg
PKG_CONFIG = pkg-config
WAYLAND_PROTOCOLS_DIR = $(shell $(PKG_CONFIG) --variable=pkgdatadir wayland-protocols)
SESSION_LOCK_XML = $(WAYLAND_PROTOCOLS_DIR)/staging/ext-session-lock/ext-session-lock-v1.xml
# VPATH locates the Identity sources when abuild has not staged them beside main.c.
IDENTITY = ../../services/identity
VPATH = $(IDENTITY)/client:$(IDENTITY)/gateway
CFLAGS = -std=c11 -O2 -Wall -Wextra -I. -I$(IDENTITY) -I$(IDENTITY)/client -I$(IDENTITY)/gateway \
	$(shell $(PKG_CONFIG) --cflags $(PKGS))
LIBS = $(shell $(PKG_CONFIG) --libs $(PKGS)) -lm
CC ?= cc

all: carlos-lock

ext-session-lock-v1-client-protocol.h: $(SESSION_LOCK_XML)
	wayland-scanner client-header $(SESSION_LOCK_XML) $@

ext-session-lock-v1-protocol.c: $(SESSION_LOCK_XML)
	wayland-scanner private-code $(SESSION_LOCK_XML) $@

main.o: main.c channel.h face.h lock.h wallpaper.h
	$(CC) $(CFLAGS) -c -o $@ $<

lock.o: lock.c channel.h lock-private.h lock.h face.h wallpaper.h ext-session-lock-v1-client-protocol.h
	$(CC) $(CFLAGS) -c -o $@ $<

seat.o: seat.c lock-private.h lock.h face.h wallpaper.h ext-session-lock-v1-client-protocol.h
	$(CC) $(CFLAGS) -c -o $@ $<

face.o: face.c face.h wallpaper.h
	$(CC) $(CFLAGS) -c -o $@ $<

wallpaper.o: wallpaper.c wallpaper.h
	$(CC) $(CFLAGS) -c -o $@ $<

client.o: client.c
	$(CC) $(CFLAGS) -c -o $@ $<

ext-session-lock-v1-protocol.o: ext-session-lock-v1-protocol.c
	$(CC) $(CFLAGS) -c -o $@ $<

carlos-lock: main.o lock.o seat.o face.o wallpaper.o client.o ext-session-lock-v1-protocol.o
	$(CC) $(CFLAGS) -o $@ $^ $(LIBS)

clean:
	rm -f carlos-lock *.o ext-session-lock-v1-client-protocol.h ext-session-lock-v1-protocol.c

.PHONY: all clean
