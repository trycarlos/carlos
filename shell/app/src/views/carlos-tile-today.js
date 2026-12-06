import View from "@lightstart/light";
import { html, nothing } from "@lightstart/light/html";
import T from "@lightstart/light/types";
import { t } from "@lightstart/i18n";
import start from "../controllers/start.js";
import tasks from "../controllers/tasks.js";

/** @import { HomeTile } from "../lib/home.js" */

class TodayTile extends View.props({
  entry: /** @type {import("@lightstart/light/types").TypeDefinition<HomeTile | null>} */ (T.object({ attribute: false, defaultValue: null })),
}) {
  _frame = 0;

  connected() {
    this.classList.add("today-strip", "tall");
    this.dataset.role = "live";
    this.style.setProperty("--carlos-tile", "var(--color-crimson)");
    this.addEventListener("click", (event) => {
      if (event.target instanceof Element && event.target.closest(".box, .add") !== null) return;
      start.launch("tasks");
    });
    const resize = new ResizeObserver(() => this._scheduleFit());
    resize.observe(this);
    this.$own(() => {
      resize.disconnect();
      if (this._frame !== 0) cancelAnimationFrame(this._frame);
    });
  }

  updated() {
    this._scheduleFit();
  }

  _scheduleFit() {
    if (this._frame === 0) this._frame = requestAnimationFrame(() => this._fit());
  }

  _fit() {
    this._frame = 0;
    const rows = /** @type {HTMLElement[]} */ ([...this.querySelectorAll(".items .it")]);
    const chips = /** @type {HTMLElement[]} */ ([...this.querySelectorAll(".projs .proj")]);
    for (const row of rows) row.hidden = false;
    for (const chip of chips) chip.hidden = false;
    const strip = this.querySelector(".projs");
    if (strip !== null) {
      const edge = strip.getBoundingClientRect().right;
      let over = false;
      for (const chip of chips) {
        if (chip.getBoundingClientRect().right > edge + 1) over = true;
        chip.hidden = over;
      }
    }
    const tile = this.querySelector("carlos-tile");
    if (tile === null) return;
    for (let index = rows.length - 1; index >= 1 && tile.scrollHeight > tile.clientHeight; index -= 1) rows[index].hidden = true;
  }

  render() {
    const items = tasks.today.value;
    this.hidden = items.length === 0;
    if (items.length === 0) return nothing;
    const total = tasks.total.value || items.length;
    const done = tasks.done.value;
    const projects = tasks.projects.value;
    const projectOf = (/** @type {string | null} */ id) => projects.find((project) => project.id === id) ?? null;
    return html`
      <carlos-tile class="today" .role=${"content"} .color=${"var(--color-crimson)"}>
        <div class="hd">
          <span class="eyebrow">${t("home.tile.today")}</span>
          <button type="button" class="add" aria-label=${t("home.tile.newTask")} @click=${(/** @type {Event} */ e) => { e.stopPropagation(); start.launch("tasks"); }}><lc-icon name="os-plus"></lc-icon></button>
        </div>
        <div class="items">${items.filter((item) => !item.done).slice(0, 3).map((item) => {
          const project = projectOf(item.project);
          return html`<div class="it">
            <button type="button" class="box" aria-label=${t("home.tile.markDone", { title: item.title })} @click=${(/** @type {Event} */ e) => { e.stopPropagation(); void tasks.toggle(item.id); }}></button>
            <span class="t">${item.title}</span>
            <span class="m">${item.time !== null && item.time.length > 0 ? item.time : project === null ? nothing : html`<span class="pdot" style=${"background:" + project.color}></span><span>${project.name}</span>`}</span>
          </div>`;
        })}</div>
        <div class="projs">${projects.map((project) => html`<span class="proj"><span class="pdot" style=${"background:" + project.color}></span><span>${project.name}</span><b>${project.open}</b></span>`)}</div>
        <div class="ft"><span class="bar"><i style=${"width:" + (total > 0 ? Math.round((done / total) * 100) : 0) + "%"}></i></span><span>${t("home.tile.done", { done, total })}</span></div>
      </carlos-tile>
    `;
  }
}

View.register("carlos-tile-today", TodayTile);
