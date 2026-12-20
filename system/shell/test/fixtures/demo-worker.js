/**
 * @file The stores a browser test opens the page with: the demo's worker (the generated
 * `.light/worker.js`), which keeps the page's models (seeded from the demo's data) and answers
 * carlOS's actions, as the backend does on the phone; and the lock client's word, which the demo
 * gives only when a test asks, since it draws no lock.
 */
import { WorkerStores, worker } from "@lightstart/app/web/worker";

/** @returns {WorkerStores} */
export const demoStores = () => new WorkerStores(() => new Worker(new URL("../../.light/worker.js", import.meta.url), { type: "module" }));

/** @param {boolean} locked @returns {Promise<unknown>} */
export const demoLocked = (locked) => worker.request("demo.setLocked", { locked });
