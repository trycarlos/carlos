/**
 * The demo image project the editor opens when carlOS is not serving its files
 * yet: a minimal `studio/0.1` still with a photo and a line of text, copied into
 * an in-memory backend. A real carlOS reads and writes `Pictures/Projects`
 * through `files.*` instead (`seams.js`).
 */

import { MemoryFilesBackend } from "@carlos/studio/host/memory.js";

const SEED = ["project.json", "timeline.json", "assets/photo.jpg"];
const BINARY = /\.(png|jpe?g|webp|gif|avif)$/i;

/** @param {string} url @returns {Promise<string>} */
const readText = async (url) => {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`The seed file ${url} answered ${String(response.status)}`);
  return await response.text();
};

/** @param {string} url @returns {Promise<Blob>} */
const readBlob = async (url) => {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`The seed file ${url} answered ${String(response.status)}`);
  return await response.blob();
};

/**
 * Where the demo's files are served: beside the built bundle (at the app's root or under
 * `/apps/<id>/`), at the app root in development, or under public/ beside the source.
 * @param {string} slug
 * @returns {Promise<URL>}
 */
const seedBase = async (slug) => {
  const candidates = [new URL(`./seed/${slug}/`, import.meta.url)];
  if (typeof location !== "undefined") candidates.push(new URL(`/seed/${slug}/`, location.href));
  candidates.push(new URL(`../../public/seed/${slug}/`, import.meta.url));
  for (const base of candidates) {
    try {
      if ((await fetch(new URL("project.json", base), { method: "HEAD" })).ok) return base;
    } catch {}
  }
  return candidates[0];
};

/**
 * Copy the demo project's files into `backend` under `<root>/Projects/<slug>/`.
 * @param {MemoryFilesBackend} backend
 * @param {string} root
 * @param {string} [slug]
 * @returns {Promise<void>}
 */
export const seedDemo = async (backend, root, slug = "demo") => {
  const base = await seedBase(slug);
  for (const name of SEED) {
    const url = new URL(name, base).href;
    await backend.write(`${root}/Projects/${slug}/${name}`, BINARY.test(name) ? await readBlob(url) : await readText(url));
  }
};

/**
 * An in-memory backend seeded with the demo project.
 * @param {string} root
 * @returns {Promise<MemoryFilesBackend>}
 */
export const memoryBackend = async (root) => {
  const backend = new MemoryFilesBackend();
  await seedDemo(backend, root);
  return backend;
};
