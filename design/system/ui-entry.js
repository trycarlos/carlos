// The tags a board may contain, registered for the prerender: every @carlos/ui tag in its
// tags.json (the virtual carlos-tag-table, made by prerender.mjs) and the lc-* tags the shell uses,
// each with the stylesheet the shell imports. esbuild bundles this module into one script and one
// stylesheet.
import { defineTag } from "@lightstart/app/web/tags.ts";
import { carlosTags } from "carlos-tag-table";

import "@lightstart/light/theme/theme.css";

import lcBadge from "@lightstart/components/display/badge.js";
import lcIcon from "@lightstart/components/display/icon.js";
import lcEmptyState from "@lightstart/components/feedback/empty-state.js";
import lcJoin from "@lightstart/components/form/join.js";
import lcLabel from "@lightstart/components/form/label.js";
import lcInput from "@lightstart/components/form/input.js";
import lcListRow from "@lightstart/components/display/list-row.js";
import lcSearch from "@lightstart/components/form/search.js";
import lcSegmented from "@lightstart/components/form/segmented.js";
import lcSettingRow from "@lightstart/components/layout/setting-row.js";
import lcSlider from "@lightstart/components/form/slider.js";
import lcSwitch from "@lightstart/components/form/switch.js";
import lcTileGrid from "@lightstart/components/layout/tile-grid.js";
import lcTooltip from "@lightstart/components/overlay/tooltip.js";
import lcLink from "@lightstart/components/display/link.js";
import lcButton from "@lightstart/components/display/button.js";
import "@lightstart/components/display/badge.css";
import "@lightstart/components/display/icon.css";
import "@lightstart/components/feedback/empty-state.css";
import "@lightstart/components/form/join.css";
import "@lightstart/components/form/label.css";
import "@lightstart/components/form/input.css";
import "@lightstart/components/display/list-row.css";
import "@lightstart/components/form/search.css";
import "@lightstart/components/form/segmented.css";
import "@lightstart/components/layout/setting-row.css";
import "@lightstart/components/form/slider.css";
import "@lightstart/components/form/switch.css";
import "@lightstart/components/layout/tile-grid.css";
import "@lightstart/components/overlay/tooltip.css";
import "@lightstart/components/display/link.css";
import "@lightstart/components/display/button.css";

for (const [tag, definition] of carlosTags) defineTag(tag, definition);

defineTag("lc-badge", lcBadge);
defineTag("lc-icon", lcIcon);
defineTag("lc-empty-state", lcEmptyState);
defineTag("lc-join", lcJoin);
defineTag("lc-label", lcLabel);
defineTag("lc-input", lcInput);
defineTag("lc-list-row", lcListRow);
defineTag("lc-search", lcSearch);
defineTag("lc-segmented", lcSegmented);
defineTag("lc-setting-row", lcSettingRow);
defineTag("lc-slider", lcSlider);
defineTag("lc-switch", lcSwitch);
defineTag("lc-tile-grid", lcTileGrid);
defineTag("lc-tooltip", lcTooltip);
defineTag("lc-link", lcLink);
defineTag("lc-button", lcButton);
