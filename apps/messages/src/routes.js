export default {
  "/": { name: "messages", title: "Messages", view: "messages-list" },
  "/c/:id": { name: "conversation", title: "Messages", view: "messages-conversation" },
  "/new": { name: "new", title: "New message", view: "messages-new" },
};
