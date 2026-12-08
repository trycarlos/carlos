/**
 * @file The Terminal's text and its choices, kept outside the view and the controller so they can be
 * tested under node: a theme token with a fallback, the line the pty's end prints, and whether a
 * stored session is reused or a new one opened.
 */

/** The message the app shows when there is no shell to talk to. */
export const UNAVAILABLE = "No development environment on this machine.";

/**
 * A token from the theme, or a fallback before it has loaded.
 * @param {{ getPropertyValue: (name: string) => string }} styles
 * @param {string} name
 * @param {string} fallback
 * @returns {string}
 */
export const tokenOf = (styles, name, fallback) => {
  const value = styles.getPropertyValue(name).trim();
  return value.length > 0 ? value : fallback;
};

/**
 * What xterm writes when the shell exits.
 * @param {number} status
 * @returns {string}
 */
export const exitText = (status) => "\r\n[process exited with status " + String(status) + "]\r\n";

/**
 * Whether a session kept across sleep can be reused: there is a stored id and the backend still has
 * that session for this app. Otherwise the app opens a fresh one.
 * @param {string} stored
 * @param {boolean} attached
 * @returns {boolean}
 */
export const resumeSession = (stored, attached) => stored.length > 0 && attached === true;
