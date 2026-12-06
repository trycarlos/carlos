/**
 * What the screen says about carlOS's answer, kept outside the view so it can be tested under node.
 */

/**
 * The capabilities carlOS granted, as one line; `none` when it granted none.
 * @param {{ capabilities?: string[] } | null} ready
 * @returns {string}
 */
export const capabilityText = (ready) => {
  const capabilities = ready?.capabilities ?? [];
  return capabilities.length === 0 ? "none" : capabilities.join(", ");
};

/**
 * A request's refusal as text, whatever was thrown.
 * @param {unknown} error
 * @returns {string}
 */
export const refusalText = (error) => (error instanceof Error ? error.message : String(error));
