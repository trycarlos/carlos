/**
 * @file The interface's language: the person's choice in the `setting` row (controllers/preferences.js),
 * applied with `setLanguage` at start and whenever it changes. The document's `lang` is bound by
 * carlos-root; this controller only holds the choice and keeps the translation in step with it.
 */
import { Controller } from "@lightstart/light/controller/class";
import { computed, effect } from "@lightstart/light/signals";
import { setLanguage } from "@lightstart/i18n";
import { formatSettings } from "../lib/locale.js";
import preferences from "./preferences.js";

/** @typedef {"en" | "pt"} LanguageId */

class Language extends Controller {
  /** The language in use: the saved choice, Portuguese only when it says so. @type {import("@lightstart/light/signals").Computed<LanguageId>} */
  current = computed(() => (preferences.saved.value?.language === "pt" ? "pt" : "en"));

  constructor() {
    super("language");
  }

  connected() {
    const applied = effect(() => {
      void setLanguage(this.current.value);
    });
    const formats = effect(() => {
      const saved = preferences.saved.value;
      formatSettings.value = {
        region: typeof saved?.region === "string" ? saved.region : "",
        hourCycle: typeof saved?.hourCycle === "string" ? saved.hourCycle : "",
        timeZone: typeof saved?.timeZone === "string" ? saved.timeZone : "",
      };
    });
    this.$own(() => applied.dispose());
    this.$own(() => formats.dispose());
    return null;
  }

  /**
   * Choose the interface's language and keep it.
   * @param {string} id
   * @returns {Promise<void>}
   */
  set(id) {
    return preferences.save({ language: id === "pt" ? "pt" : "en" });
  }
}

export default new Language();
