/** @file Pictures and files: a photo made small, a chat's picture, and a message's whole file. Runs in WhatsApp Web's page. */

/** @type {import("../kit.js").Calls} */
export const media = {
  budgets: {
    preview: { within: [[4, 5000], [30, 60_000], [300, 3_600_000]] },
    picture: { within: [[6, 5000], [40, 60_000], [300, 3_600_000]] },
    file: { within: [[8, 5000], [60, 60_000], [400, 3_600_000]] },
  },
  calls: (WPP, kit) => {
    const PART = 700_000;
    const AT_ONCE = 3;
    /** The files whose parts are being taken, by message. @type {Map<string, { type: string, text: string }>} */
    const taking = new Map();
    return {
      preview: async (id) => {
        const file = await WPP.chat.downloadMedia(id);
        const image = await createImageBitmap(file, { resizeWidth: 480, resizeQuality: "medium" });
        const canvas = new OffscreenCanvas(image.width, image.height);
        canvas.getContext("2d")?.drawImage(image, 0, 0);
        image.close();
        return "data:image/jpeg;base64," + await kit.base64(await canvas.convertToBlob({ type: "image/jpeg", quality: 0.7 }));
      },
      picture: async (id) => {
        const url = await WPP.contact.getProfilePictureUrl(id, false);
        if (typeof url !== "string" || url.length === 0) return "";
        const answer = await fetch(url);
        if (!answer.ok) throw new Error("the picture was not there: " + answer.status);
        const file = await answer.blob();
        return "data:" + (file.type || "image/jpeg") + ";base64," + await kit.base64(file);
      },
      file: async (id, part) => {
        let held = taking.get(id);
        if (held === undefined) {
          const file = await WPP.chat.downloadMedia(id);
          held = { type: String(file.type).split(";")[0] || "application/octet-stream", text: await kit.base64(file) };
          taking.set(id, held);
          for (const other of taking.keys()) if (taking.size > AT_ONCE) taking.delete(other);
        }
        const parts = Math.max(1, Math.ceil(held.text.length / PART));
        const data = held.text.slice(part * PART, (part + 1) * PART);
        if (part >= parts - 1) taking.delete(id);
        return { type: held.type, parts, data };
      },
    };
  },
};
