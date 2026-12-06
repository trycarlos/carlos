import View from "@lightstart/light";
import T from "@lightstart/light/types";
import { html } from "@lightstart/light/html";
import { t } from "@lightstart/i18n";
import clock from "../controllers/clock.js";
import person from "../controllers/person.js";
import weather from "../controllers/weather.js";
import { greetingFor, firstName } from "../lib/greeting.js";
import { longDate } from "../lib/weather.js";

/** @import { HomeTile } from "../lib/home.js" */

class PersonTile extends View.props({
  entry: /** @type {import("@lightstart/light/types").TypeDefinition<HomeTile | null>} */ (T.object({ attribute: false, defaultValue: null })),
}) {

  connected() {
    this.classList.add("tile", "w", "tall", "person");
    this.dataset.role = "content";
    this.style.setProperty("--carlos-tile", "var(--color-primary)");
    this.setAttribute("aria-label", t("home.tile.me"));
  }

  render() {
    const now = clock.now.value;
    const picture = person.picture.value;
    const temp = weather.current.value?.temp;
    return html`
      <carlos-tile class="person" .role=${"content"}>
        <div slot="cover" class="photo" style=${"background-image:" + (picture === null ? "var(--carlos-wallpaper)" : 'url("' + picture + '")')}></div>
        <div class="shade"></div>
        <div class="live">
          <span class="line greet">${greetingFor(now.getHours(), false)}</span>
          <span class="big huge">${firstName(person.name.value)}</span>
          <span class="line when">${longDate(now) + (typeof temp === "number" ? " · " + temp + "°" : "")}</span>
        </div>
      </carlos-tile>
    `;
  }
}

View.register("carlos-tile-person", PersonTile);
