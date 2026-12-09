export default {
  "/": { name: "collection", title: "Music", view: "music-collection" },
  "/album/:id": { name: "album", title: "Album", view: "music-album" },
  "/now": { name: "now", title: "Now playing", view: "music-now" },
};
