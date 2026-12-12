/**
 * @file What Carlos asks before an action that cannot be undone, in the words the face shows and the
 * voice says: who a message goes to, as the phone found them, and the question ("Text Ana Souza?").
 */
import { t } from "@lightstart/i18n";

/**
 * Who a message goes to: the contact's name, else the number, else what the person said.
 * @param {unknown} input
 * @returns {string}
 */
export const recipientOf = (input) => {
  const fields = typeof input === "object" && input !== null && !Array.isArray(input) ? /** @type {Record<string, unknown>} */ (input) : {};
  return String(fields["name"] ?? fields["number"] ?? fields["to"] ?? "");
};

/**
 * The question for a pending action, the face's headline and what Carlos says.
 * @param {string} tool
 * @param {unknown} input
 * @returns {string}
 */
export const confirmHeadline = (tool, input) => {
  if (tool === "send_message") {
    const value = t("carlos.textWho", { name: recipientOf(input) });
    return value === "carlos.textWho" ? "Text " + recipientOf(input) + "?" : value;
  }
  const value = t("carlos.confirm");
  return value === "carlos.confirm" ? "Confirm" : value;
};
