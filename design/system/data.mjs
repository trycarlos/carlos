// What the screens show, shared by the desktop and mobile canvases, so the same OS holds the same
// things at every size: the same downloads, the same sites, the same albums.
import { tile } from "./tags.mjs";

export const downloads = [
  { kind: "folder", name: "images", sub: "Folder · 24 items", cells: ["Yesterday, 18:40", "Folder", ""] },
  { kind: "folder", name: "papers", sub: "Folder · 6 items", cells: ["12 Nov 2026", "Folder", ""] },
  { kind: "disk", name: "os-sealed-20261121.qcow2", sub: "Disk image · 604 MB · today", cells: ["Today, 14:12", "Disk image", "604 MB"] },
  { kind: "archive", name: "nixpkgs-master.zip", sub: "ZIP archive · 101 MB · today", cells: ["Today, 13:58", "ZIP archive", "101 MB"] },
  { kind: "archive", name: "light-0.3.0.tgz", sub: "Tar archive · 2.1 MB · today", cells: ["Today, 11:02", "Tar archive", "2.1 MB"] },
  { kind: "pdf", name: "Invoice 2026-11.pdf", sub: "PDF · 184 KB · yesterday", cells: ["Yesterday, 09:21", "PDF document", "184 KB"] },
  { kind: "image", name: "Screenshot 2026-11-21.png", sub: "PNG image · 1.7 MB · today", cells: ["Today, 10:44", "PNG image", "1.7 MB"], thumb: "../assets/wallpaper-dawn.png" },
  { kind: "audio", name: "Night Lines.flac", sub: "FLAC audio · 48 MB · 19 Nov", cells: ["19 Nov 2026", "FLAC audio", "48 MB"] },
  { kind: "text", name: "notes.md", sub: "Markdown · 6 KB · 18 Nov", cells: ["18 Nov 2026", "Markdown", "6 KB"] },
  { kind: "iso", name: "ubuntu-26.04-desktop-arm64.iso", sub: "Disk image · 5.8 GB · 14 Nov", cells: ["14 Nov 2026", "Disk image", "5.8 GB"] },
];

export const places = [
  { icon: "home", text: "Home" },
  { icon: "download", text: "Downloads" },
  { icon: "doc", text: "Documents" },
  { icon: "music", text: "Music" },
  { icon: "image", text: "Pictures" },
];

export const tabs = [
  { title: "Linux – Wikipedia", host: "en.wikipedia.org", path: "/wiki/Linux", fav: ["#fff", "W", "#000", "font-family:Georgia,serif"], shot: "../assets/page.png" },
  { title: "NixOS/nixpkgs: Nix Packages collection", host: "github.com", path: "/NixOS/nixpkgs", fav: ["#24292f", "", "#fff"], shot: "../assets/page.png" },
  { title: "Home – BBC News", host: "www.bbc.com", path: "/news", fav: ["#000", "BBC", "#fff", "font-size:6px"], shot: "../assets/page.png" },
  { title: "Hacker News", host: "news.ycombinator.com", path: "", fav: ["#ff6600", "Y", "#fff"], shot: "" },
];

export const albums = [
  ["c1", "Tidal Memory", "Ada Lorne"], ["c2", "Night Transit", "Kessler"], ["c3", "Low Orbit", "Vela"], ["c4", "Paper Moons", "June Harrow"],
  ["c5", "Signal / Noise", "Orbital Ghost"], ["c6", "Glasshouse", "Iona Wilde"], ["c7", "Quiet Machines", "Tamsin Ko"], ["c8", "Afterlight", "Cold Harbour"],
  ["c9", "Meridian", "The Lowlands"], ["c10", "Heatwave", "Nova Reyes"], ["c11", "Night Lines", "The Static Field"], ["c12", "Shoreline", "Else Marin"],
];

export const notifications = [
  { kind: "teal", i: "download", title: "nixpkgs-master.zip downloaded", sub: "101 MB · Home › Downloads" },
  { kind: "cobalt", i: "shield", title: "1,284 requests blocked today", sub: "Ads and trackers, by host" },
  { kind: "steel", i: "download", title: "System update ready", sub: "Restart to install 20261122" },
];

// Start's tiles, in the order both sizes show them: the person's everyday apps, then pinned sites.
export const everyday = () => [
  tile({ size: "s4", app: "music", cover: "c11", live: { eyebrow: "Now playing", big: "Night Lines", lines: ["The Static Field"] } }),
  tile({ size: "s2", app: "browser", live: { big: "4 tabs", lines: ["Linux – Wikipedia"] } }),
  tile({ app: "files", count: 3 }),
  tile({ app: "terminal" }),
  tile({ size: "s2", app: "calendar", live: { big: "21", lines: ["Dentist · 16:00"] } }),
  tile({ app: "photos", photo: "../assets/wallpaper-dawn.png" }),
  tile({ app: "settings" }),
  tile({ size: "s2", app: "notes", live: { lines: ["Groceries", "eggs, coffee, limes"] } }),
  tile({ size: "s2", bg: "teal", g: "download", name: "Updates", live: { lines: ["Update ready", "Restart to install"] } }),
];
export const pinned = () => [
  tile({ size: "s2", bg: "#f4f4f2", text: "W", textStyle: "font:400 40px Georgia,serif;color:#000", ink: true, name: "Wikipedia", live: { lines: ["Linux", "Wikipedia"] } }),
  tile({ bg: "#24292f", g: "github", name: "GitHub" }),
  tile({ bg: "#ff6600", text: "Y", textStyle: "font-size:38px", name: "Hacker News" }),
  tile({ size: "s2", bg: "#b80000", name: "BBC News", live: { eyebrow: "Top stories", lines: ["The morning's headlines"] } }),
];

// The store's catalogue: web apps, each a site or a PWA, some with an adapter that lays the site out
// for a phone (`adapter`). The same entries as carlOS's apps/ folder, which is where they are
// reviewed. `t` is how its tile looks.
export const store = [
  { id: "whatsapp", name: "WhatsApp", host: "web.whatsapp.com", cat: "messaging", kind: "adapter", t: { bg: "#128c4a", g: "whatsapp" } },
  { id: "telegram", name: "Telegram", host: "web.telegram.org", cat: "messaging", kind: "pwa", t: { bg: "#229ed9", g: "send" } },
  { id: "element", name: "Element", host: "app.element.io", cat: "messaging", kind: "pwa", t: { bg: "#0dbd8b", text: "E" } },
  { id: "proton", name: "Proton Mail", host: "mail.proton.me", cat: "messaging", kind: "pwa", t: { bg: "#6d4aff", text: "P" } },
  { id: "claude", name: "Claude", host: "claude.ai", cat: "ai", kind: "pwa", t: { bg: "#d97757", g: "claude", ink: true } },
  { id: "deepseek", name: "DeepSeek", host: "chat.deepseek.com", cat: "ai", kind: "pwa", t: { bg: "#4d6bfe", g: "deepseek" } },
  { id: "chatgpt", name: "ChatGPT", host: "chatgpt.com", cat: "ai", kind: "pwa", t: { bg: "#202123", g: "chatgpt" } },
  { id: "hn", name: "Hacker News", host: "news.ycombinator.com", cat: "read", kind: "site", t: { bg: "#ff6600", text: "Y", ink: true } },
  { id: "lobsters", name: "Lobsters", host: "lobste.rs", cat: "read", kind: "site", t: { bg: "#9a1b1b", text: "L" } },
  { id: "wikipedia", name: "Wikipedia", host: "wikipedia.org", cat: "read", kind: "site", t: { bg: "#f4f4f2", text: "W", ink: true, textStyle: "font:400 40px/1 Georgia,serif" } },
  { id: "bbc", name: "BBC News", host: "bbc.com", cat: "read", kind: "site", t: { bg: "#bb1919", text: "BBC", textStyle: "font-size:22px;font-weight:700" } },
  { id: "lichess", name: "Lichess", host: "lichess.org", cat: "play", kind: "adapter", t: { bg: "#f4f4f2", text: "♞", ink: true } },
  { id: "2048", name: "2048", host: "play2048.co", cat: "play", kind: "pwa", t: { bg: "#edc22e", text: "2048", ink: true, textStyle: "font-size:21px;font-weight:700" } },
  { id: "excalidraw", name: "Excalidraw", host: "excalidraw.com", cat: "make", kind: "pwa", t: { bg: "#6965db", g: "notes" } },
  { id: "squoosh", name: "Squoosh", host: "squoosh.app", cat: "make", kind: "pwa", t: { bg: "#e5336b", g: "image" } },
];

// The store's shelves, in order: a word for each, as the categories pivot names them.
export const shelves = [["messaging", "Messaging"], ["ai", "AI"], ["read", "Read"], ["play", "Play"], ["make", "Make"]];

// What each kind of entry means, shown on its page and in Installed.
export const storeKinds = {
  adapter: "Phone layout",
  pwa: "Works offline",
  site: "A site",
};

// Tasks: everything can be a project, with its own colour and what the lock screen may show of it
// (`lock`: "titles", "counts" or "hidden"). Duties come back every day; some have a time and remind.
export const projects = [
  { id: "carlos", name: "carlOS", color: "#4f46e5", lock: "titles", open: 4, done: 12, next: "Lock screen on the phone" },
  { id: "guides", name: "Phone guides", color: "#0f766e", lock: "titles", open: 3, done: 7, next: "Guide: your own session" },
  { id: "lisbon", name: "Lisbon trip", color: "#c2410c", lock: "titles", open: 5, done: 3, next: "Book the flat" },
  { id: "taxes", name: "Taxes 2026", color: "#475569", lock: "counts", open: 2, done: 4, next: "Send the receipts to Ana" },
];
// Today, in order: duties at their times among the day's tasks. `p` names the project.
export const today = [
  { title: "Run 5 km", time: "07:00", duty: true, done: true },
  { title: "Standup", time: "10:00", duty: true, done: true },
  { title: "Lock screen on the phone", p: "carlos", done: true },
  { title: "Book the flat", p: "lisbon" },
  { title: "Dentist", time: "16:00", go: "leave 15:20" },
  { title: "Read 30 minutes", time: "21:00", duty: true },
  { title: "Send the receipts to Ana", p: "taxes" },
];
