# Controlled frames

A controlled frame is how carlOS runs web content away from the shell page's origin. An installed site opens in its own window and partition (`persist:app-<id>`), its adapter injected on its origin. An installed Light app is a bundle served at `http://<id>.apps.localhost:8471/` and opened in a window and partition of its own. Browser tabs use the Browser's profile and partition.

The backend pauses every controlled frame as it starts and gives it Chrome's identity before its first request; on a phone the frames present Android Chrome's mobile identity. It installs the page's main-world layers (the access and notification shims, `setFrameLayers`) in every frame, so media, geolocation and clipboard reads ask the shell before Chromium's own API, and content scripts block trackers and relay permission asks with the frame's real origin.

The page attaches every frame the same way (`attachFrame`), giving it a host API session over a carrier checked against a per-frame token. Components are confined further: a lock, home or keyboard package reaches only its own origin, every other request is refused before it leaves, and its partition is its own.
