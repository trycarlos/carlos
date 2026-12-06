/** @file Tasks' duties content: each duty, the days it returns, its streak and today's box. */
import View from "@lightstart/light";
import T from "@lightstart/light/types";
import { html, nothing, svg } from "@lightstart/light/html";
import { t } from "@lightstart/i18n";
import { daysWords } from "../lib/tasks.js";

/** @import { Duty } from "../../../contract.ts" */

/** @typedef {{ type: "toggle", id: string }} DutiesEvent */

const checkIcon = () => svg`<svg viewBox="0 0 24 24" aria-hidden="true" width="16" height="16"><path d="M5 12.5l4.5 4.5L19 7"></path></svg>`;

class TasksDuties extends View.props({
  duties: /** @type {import("@lightstart/light/types").TypeDefinition<Duty[]>} */ (T.array({ defaultValue: [] })),
  today: T.string({ defaultValue: "" }),
}) {
  /** @param {Duty} duty @param {boolean} done */
  _box(duty, done) {
    return html`
      <button slot="leading" type="button" class="tasks-box" aria-label=${done ? t("tasks.duties.boxDone") : t("tasks.duties.boxMark")} @click=${(/** @type {Event} */ event) => {
        event.stopPropagation();
        this.$emit("carlos-tasks-duties", { type: "toggle", id: duty.id });
      }}>${done ? checkIcon() : nothing}</button>
    `;
  }

  /** @param {Duty} duty */
  _row(duty) {
    const done = duty.doneOn === this.today;
    let caption = daysWords(duty.days);
    if (duty.time !== null && duty.time !== undefined && duty.time !== "") caption += " \u00b7 " + duty.time;
    caption += " \u00b7 " + t("tasks.duties.streak", { count: duty.streak });
    return html`
      <lc-list-row static class=${done ? "done" : ""} label=${duty.title} hint=${caption}>
        ${this._box(duty, done)}
      </lc-list-row>
    `;
  }

  render() {
    return html`
      ${this.duties.length === 0 ? html`<lc-empty-state description=${t("tasks.duties.empty")}></lc-empty-state>` : nothing}
      ${this.duties.map((duty) => this._row(duty))}
    `;
  }
}

View.register("carlos-tasks-duties", TasksDuties);
