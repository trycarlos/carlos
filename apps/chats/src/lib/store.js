/** @file Writing what the engine told into a model: only the differences, since the store refuses a repeated id. */
import { difference } from "./rows.js";

/**
 * @param {{ addMany: (rows: any[]) => Promise<unknown>, edit: (id: string, patch: any) => Promise<unknown> }} model
 * @param {any[]} held
 * @param {any[]} told
 */
export const write = async (model, held, told) => {
  const { add, edit } = difference(held, told);
  if (add.length > 0) await model.addMany(add);
  for (const one of edit) await model.edit(one.id, one.patch);
};

/**
 * The rows a model holds of these.
 * @template R
 * @param {{ get: (id: string) => Promise<R | null | undefined> }} model
 * @param {{ id: string }[]} told
 * @returns {Promise<R[]>}
 */
export const heldOf = async (model, told) => {
  const rows = await Promise.all(told.map((one) => model.get(one.id)));
  return rows.flatMap((row) => row === null || row === undefined ? [] : [row]);
};
