import type { ModelApi, ModelSchema, Row } from "@lightstart/light/model";

const marks = new WeakMap<object, readonly string[]>();

/** Allow a method or selected model fields while the session is locked. */
export function whileLocked<T extends object>(declaration: T): T;
export function whileLocked<R extends Row, S extends ModelSchema | undefined>(model: ModelApi<R, S>, fields: readonly (keyof R & string)[]): ModelApi<R, S>;
export function whileLocked(declaration: object, fields: readonly string[] = []): object {
  marks.set(declaration, fields);
  return declaration;
}

/** An empty list is a valid mark, so test for undefined to detect unmarked declarations. */
export const lockMarkOf = (declaration: object): readonly string[] | undefined => marks.get(declaration);
