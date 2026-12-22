/* Reserve session lock access for the connection issued at launch. */

#ifndef CARLOS_SESSION_H
#define CARLOS_SESSION_H

#include <stdbool.h>
struct wl_client;
struct sway_server;

bool carlos_start(struct sway_server *server);
bool carlos_locker(const struct wl_client *client);

#endif
