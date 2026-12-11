export default {
  "/": { name: "people", title: "People", view: "people-hub" },
  "/jump": { name: "people-jump", title: "Jump list", view: "people-jump" },
  "/person/:id": { name: "person", title: "Person", view: "people-person" },
  "/person/:id/edit": { name: "person-edit", title: "Edit person", view: "people-edit" },
  "/person/:id/sources": { name: "person-sources", title: "Sources", view: "people-sources" },
  "/new": { name: "person-new", title: "New person", view: "people-edit" },
  "/settings": { name: "people-settings", title: "People settings", view: "people-settings" },
};
