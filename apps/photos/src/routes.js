export default {
  "/": { name: "photos", title: "Photos", view: "photos-grid" },
  "/photo/:name": { name: "photo", title: "Photo", view: "photos-viewer" },
};
