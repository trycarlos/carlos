export default {
  "/": { name: "chats", title: "Chats", view: "chats-list" },
  "/new": { name: "new", title: "New chat", view: "chats-new" },
  "/chat/:id": { name: "chat", title: "Chat", view: "chats-conversation", props: { photo: "" } },
  "/chat/:id/photo/:photo": { name: "photo", title: "Photo", view: "chats-conversation" },
};
