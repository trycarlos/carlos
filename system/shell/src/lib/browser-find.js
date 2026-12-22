/**
 * @typedef {{ count: number, active: number }} FindResult
 * @typedef {{ key: string, values?: { n: number, total: number } }} FindLabel
 */

const CLEANUP = `
  if (window.CSS && CSS.highlights) {
    CSS.highlights.delete("carlos-find");
    CSS.highlights.delete("carlos-find-active");
  }
  const oldStyle = document.getElementById("carlos-find-style");
  if (oldStyle) oldStyle.remove();
  delete window.__carlosFind;
`;

/**
 * A page script that highlights every match of a query and returns the count and active index.
 * @param {string} query
 * @param {{ caseSensitive?: boolean }} [options]
 * @returns {string}
 */
export function findCode(query, { caseSensitive = false } = {}) {
  return `(() => {
    const query = ${JSON.stringify(query)};
    const caseSensitive = ${caseSensitive ? "true" : "false"};
    ${CLEANUP}
    let style = document.getElementById("carlos-find-style");
    if (!style) {
      style = document.createElement("style");
      style.id = "carlos-find-style";
      style.textContent = "::highlight(carlos-find){background:#ffe066;color:inherit} ::highlight(carlos-find-active){background:#ff9f1c;color:inherit}";
      (document.head || document.documentElement).appendChild(style);
    }
    const ranges = [];
    const needle = caseSensitive ? query : query.toLowerCase();
    if (needle.length > 0 && document.body) {
      const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, {
        acceptNode(node) {
          const parent = node.parentElement;
          if (parent && /^(SCRIPT|STYLE|NOSCRIPT)$/.test(parent.tagName)) return NodeFilter.FILTER_REJECT;
          return NodeFilter.FILTER_ACCEPT;
        },
      });
      while (walker.nextNode()) {
        const node = walker.currentNode;
        const raw = node.nodeValue || "";
        const haystack = caseSensitive ? raw : raw.toLowerCase();
        let from = 0;
        while (true) {
          const at = haystack.indexOf(needle, from);
          if (at === -1) break;
          const range = document.createRange();
          range.setStart(node, at);
          range.setEnd(node, at + needle.length);
          ranges.push(range);
          from = at + needle.length;
        }
      }
    }
    if (typeof CSS !== "undefined" && CSS.highlights && typeof Highlight !== "undefined") {
      CSS.highlights.set("carlos-find", new Highlight(...ranges));
      if (ranges.length > 0) CSS.highlights.set("carlos-find-active", new Highlight(ranges[0]));
    }
    const state = {
      ranges,
      active: ranges.length > 0 ? 0 : -1,
      scroll() {
        if (this.active < 0 || !this.ranges[this.active]) return;
        const element = this.ranges[this.active].startContainer.parentElement;
        if (element && element.scrollIntoView) element.scrollIntoView({ block: "center", inline: "nearest" });
      },
      cleanup() {
        ${CLEANUP}
      },
    };
    window.__carlosFind = state;
    state.scroll();
    return JSON.stringify({ count: ranges.length, active: state.active });
  })()`;
}

/**
 * A page script that moves the active match by one, wrapping, and answers the new state.
 * @param {number} direction
 * @returns {string}
 */
export function stepCode(direction) {
  const step = Number(direction) < 0 ? -1 : 1;
  return `(() => {
    const state = window.__carlosFind;
    if (!state || !state.ranges || state.ranges.length === 0) {
      return JSON.stringify({ count: 0, active: -1 });
    }
    const total = state.ranges.length;
    state.active = (state.active + (${step}) + total) % total;
    if (typeof CSS !== "undefined" && CSS.highlights && typeof Highlight !== "undefined") {
      CSS.highlights.set("carlos-find-active", new Highlight(state.ranges[state.active]));
    }
    const range = state.ranges[state.active];
    const element = range && range.startContainer ? range.startContainer.parentElement : null;
    if (element && element.scrollIntoView) element.scrollIntoView({ block: "center", inline: "nearest" });
    return JSON.stringify({ count: total, active: state.active });
  })()`;
}

/**
 * A page script that removes the find highlights and state and answers an empty result.
 * @returns {string}
 */
export function stopCode() {
  return `(() => {
    ${CLEANUP}
    return JSON.stringify({ count: 0, active: -1 });
  })()`;
}

/**
 * Reads the find result from what a frame answers.
 * @param {unknown} value
 * @returns {FindResult}
 */
export function parseFindResult(value) {
  const raw = Array.isArray(value) ? value[0] : undefined;
  if (typeof raw !== "string") return { count: 0, active: -1 };
  try {
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return { count: 0, active: -1 };
    const count = parsed.count;
    const active = parsed.active;
    if (!Number.isInteger(count) || !Number.isInteger(active) || count < 0) return { count: 0, active: -1 };
    if (count === 0 ? active !== -1 : active < 0 || active >= count) return { count: 0, active: -1 };
    return { count, active };
  } catch {
    return { count: 0, active: -1 };
  }
}

/**
 * Names the words for a find result.
 * @param {FindResult} result
 * @returns {FindLabel}
 */
export function findLabel(result) {
  const count = result && Number.isInteger(result.count) ? result.count : 0;
  const active = result && Number.isInteger(result.active) ? result.active : -1;
  if (count <= 0 || active < 0) return { key: "browserFind.none" };
  return { key: "browserFind.count", values: { n: active + 1, total: count } };
}
