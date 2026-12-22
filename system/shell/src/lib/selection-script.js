/**
 * @file The content script by which a frame on a phone hands a touch long press's selection to
 * carlOS: it cancels Chromium's menu and bubble, re-creates the selection from script so Chromium
 * draws no handle of its own, draws carlOS's handles and reports the selection's box to the shell;
 * and the code run in the frame for the bar's actions, which share state through the DOM.
 */

/**
 * @typedef {{ x: number, y: number, h: number }} SelectionPoint
 * @typedef {{ x: number, y: number, w: number, h: number }} SelectionBox
 * @typedef {{ start: SelectionPoint, end: SelectionPoint, box: SelectionBox, editable: boolean, collapsed: boolean }} SelectionInfo
 * @typedef {{ selection: SelectionInfo | null, moving: boolean }} SelectionMessage
 */

/**
 * The script a controlled frame gets at document-start on a phone so a touch long press selects
 * the word under the finger with carlOS's own bar and handles, never Chromium's bubble, and reports
 * the selection to the shell with the frame's token; mouse right-clicks keep the desktop menu's
 * old behaviour (cancelled outside fields, allowed in them).
 * @param {string} token
 * @param {{ accent: string, handle: number }} look
 * @returns {string}
 */
export const selectionScript = (token, look) => `(() => {
  const token = ${JSON.stringify(token)};
  const look = ${JSON.stringify(look)};
  const cssOk = typeof CSS !== "undefined" && typeof CSS.supports === "function";
  const accent = look && typeof look.accent === "string" && (!cssOk || CSS.supports("color", look.accent)) ? look.accent : "#4c8dff";
  const handleSize = look && typeof look.handle === "number" && look.handle > 0 ? look.handle : 22;
  const stem = Math.max(6, Math.round(handleSize * 0.4));
  const MARK = "data-carlos-selection";
  const HOST_TAG = "carlos-selection-handles";
  const root = () => document.documentElement;
  const marker = () => (root() ? root().getAttribute(MARK) : null);
  const setMarker = (value) => { if (root()) root().setAttribute(MARK, value); };
  const clearMarker = () => { if (root()) root().removeAttribute(MARK); };
  const syncSelection = () => document.dispatchEvent(new Event("carlos-selection-sync"));

  const nodeIds = new WeakMap();
  let nextNodeId = 1;
  const nodeId = (node) => {
    if (!node) return 0;
    let id = nodeIds.get(node);
    if (!id) { id = nextNodeId++; nodeIds.set(node, id); }
    return id;
  };
  const fieldIds = new WeakMap();
  let nextFieldId = 1;
  const fieldId = (field) => {
    let id = fieldIds.get(field);
    if (!id) { id = nextFieldId++; fieldIds.set(field, id); }
    return id;
  };

  const isField = (node) => node instanceof HTMLInputElement || node instanceof HTMLTextAreaElement;
  const isTextInput = (field) => {
    if (field instanceof HTMLTextAreaElement) return true;
    if (!(field instanceof HTMLInputElement)) return false;
    const type = (field.getAttribute("type") || "text").toLowerCase();
    return ["text", "search", "url", "email", "password", "number", "tel"].includes(type);
  };
  const fieldOf = (node) => {
    if (!(node instanceof Element)) return null;
    const found = node.closest("input, textarea");
    return isField(found) && isTextInput(found) ? found : null;
  };
  const editableOf = (node) => {
    if (!(node instanceof Element)) return null;
    const found = node.closest("[contenteditable]");
    return found instanceof HTMLElement && found.isContentEditable ? found : null;
  };
  const noSelect = (node) => {
    if (!(node instanceof Element)) return false;
    const style = getComputedStyle(node);
    return style.userSelect === "none" || style.webkitUserSelect === "none";
  };

  const wordBounds = (value, at) => {
    const isWord = (ch) => /[\\p{L}\\p{N}_]/u.test(ch);
    const clamped = Math.max(0, Math.min(value.length, at));
    let i = clamped;
    if (i >= value.length || !isWord(value[i])) {
      if (i > 0 && isWord(value[i - 1])) i -= 1;
      else return [clamped, clamped];
    }
    let start = i;
    while (start > 0 && isWord(value[start - 1])) start -= 1;
    let end = i;
    while (end < value.length && isWord(value[end])) end += 1;
    return [start, end];
  };

  const measureField = (field, start, end) => {
    const style = getComputedStyle(field);
    const rect = field.getBoundingClientRect();
    const mirror = document.createElement("div");
    const borderLeft = parseFloat(style.borderLeftWidth) || 0;
    const borderTop = parseFloat(style.borderTopWidth) || 0;
    mirror.style.position = "fixed";
    mirror.style.left = (rect.left + borderLeft) + "px";
    mirror.style.top = (rect.top + borderTop) + "px";
    mirror.style.width = field.clientWidth + "px";
    mirror.style.height = field.clientHeight + "px";
    mirror.style.boxSizing = "border-box";
    mirror.style.overflow = "hidden";
    mirror.style.visibility = "hidden";
    mirror.style.pointerEvents = "none";
    mirror.style.zIndex = "-1";
    mirror.style.margin = "0";
    mirror.style.border = "0";
    mirror.style.paddingTop = style.paddingTop;
    mirror.style.paddingRight = style.paddingRight;
    mirror.style.paddingBottom = style.paddingBottom;
    mirror.style.paddingLeft = style.paddingLeft;
    mirror.style.fontFamily = style.fontFamily;
    mirror.style.fontSize = style.fontSize;
    mirror.style.fontWeight = style.fontWeight;
    mirror.style.fontStyle = style.fontStyle;
    mirror.style.fontVariant = style.fontVariant;
    mirror.style.lineHeight = style.lineHeight;
    mirror.style.letterSpacing = style.letterSpacing;
    mirror.style.textTransform = style.textTransform;
    mirror.style.textAlign = style.textAlign;
    mirror.style.textIndent = style.textIndent;
    mirror.style.direction = style.direction;
    mirror.style.tabSize = style.tabSize;
    mirror.style.whiteSpace = field instanceof HTMLTextAreaElement ? "pre-wrap" : "pre";
    mirror.style.overflowWrap = style.overflowWrap;
    mirror.style.wordBreak = style.wordBreak;
    const value = field.value || "";
    const startAt = Math.max(0, Math.min(value.length, start));
    const endAt = Math.max(startAt, Math.min(value.length, end));
    const before = document.createTextNode(value.slice(0, startAt));
    const selected = document.createElement("span");
    if (startAt === endAt) {
      selected.style.display = "inline-block";
      selected.style.width = "0";
      selected.style.verticalAlign = "top";
      selected.textContent = String.fromCharCode(8203);
    } else {
      selected.textContent = value.slice(startAt, endAt);
    }
    const after = document.createTextNode(value.slice(endAt));
    mirror.append(before, selected, after);
    (document.body || document.documentElement).appendChild(mirror);
    const scrollLeft = field.scrollLeft || 0;
    const scrollTop = field.scrollTop || 0;
    const adjust = (item) => ({
      left: item.left - scrollLeft,
      right: item.right - scrollLeft,
      top: item.top - scrollTop,
      bottom: item.bottom - scrollTop,
      height: item.height,
    });
    let rects = Array.from(selected.getClientRects()).filter((item) => item.height > 0).map(adjust);
    if (rects.length === 0) {
      const item = selected.getBoundingClientRect();
      const height = item.height || parseFloat(style.lineHeight) || parseFloat(style.fontSize) || 16;
      rects = [adjust({
        left: item.left,
        right: item.left + Math.max(item.width, 0),
        top: item.top,
        bottom: item.top + height,
        height: height,
      })];
    }
    mirror.remove();
    const first = rects[0];
    const last = rects[rects.length - 1];
    let left = first.left;
    let right = last.right;
    let top = first.top;
    let bottom = first.bottom;
    for (const item of rects) {
      left = Math.min(left, item.left);
      right = Math.max(right, item.right);
      top = Math.min(top, item.top);
      bottom = Math.max(bottom, item.bottom);
    }
    const firstHeight = first.height || first.bottom - first.top;
    const lastHeight = last.height || last.bottom - last.top;
    return {
      start: { x: first.left, y: first.top, h: firstHeight },
      end: { x: last.right, y: last.top, h: lastHeight },
      box: { x: left, y: top, w: Math.max(0, right - left), h: Math.max(0, bottom - top) },
    };
  };

  const readField = (field) => {
    const value = field.value || "";
    const rawStart = field.selectionStart;
    const rawEnd = field.selectionEnd;
    const start = rawStart === null ? 0 : Math.max(0, Math.min(value.length, rawStart));
    const end = rawEnd === null ? start : Math.max(start, Math.min(value.length, rawEnd));
    const collapsed = start === end;
    const measured = measureField(field, start, end);
    const key = fieldId(field) + "|" + value.length + "|" + start + "|" + end + "|" + value.slice(start, end);
    return {
      info: { start: measured.start, end: measured.end, box: measured.box, editable: true, collapsed: collapsed },
      key: key,
      hideHandles: true,
    };
  };

  const rectsOf = (range) => {
    let rects = Array.from(range.getClientRects()).filter((item) => item.width > 0 && item.height > 0);
    if (rects.length === 0) {
      const item = range.getBoundingClientRect();
      if (item.width > 0 && item.height > 0) rects = [item];
    }
    return rects;
  };

  const readDocument = () => {
    const selection = window.getSelection();
    if (!selection || selection.rangeCount === 0) return null;
    const range = selection.getRangeAt(0);
    const collapsed = selection.isCollapsed || range.collapsed;
    const active = document.activeElement;
    const editable = !!(active instanceof Element && active.isContentEditable);
    let rects = [];
    if (collapsed) {
      const item = range.getBoundingClientRect();
      if (item.width === 0 && item.height === 0) {
        if (!editable || !(active instanceof HTMLElement)) return null;
        const box = active.getBoundingClientRect();
        const height = Math.max(16, box.height);
        rects = [{ left: box.left, right: box.left, top: box.top, bottom: box.top + height, width: 0, height: height }];
      } else {
        rects = [{ left: item.left, right: item.left, top: item.top, bottom: item.bottom, width: 0, height: item.height }];
      }
    } else {
      rects = rectsOf(range);
      if (rects.length === 0) return null;
    }
    const text = selection.toString();
    if (!collapsed && text.length === 0) return null;
    const first = rects[0];
    const last = rects[rects.length - 1];
    let left = first.left;
    let right = last.right;
    let top = first.top;
    let bottom = first.bottom;
    for (const item of rects) {
      left = Math.min(left, item.left);
      right = Math.max(right, item.right);
      top = Math.min(top, item.top);
      bottom = Math.max(bottom, item.bottom);
    }
    const boxRect = collapsed ? null : range.getBoundingClientRect();
    const box = boxRect && boxRect.width > 0 && boxRect.height > 0
      ? { x: boxRect.left, y: boxRect.top, w: boxRect.width, h: boxRect.height }
      : { x: left, y: top, w: Math.max(0, right - left), h: Math.max(0, bottom - top) };
    const info = {
      start: { x: first.left, y: first.top, h: first.height },
      end: { x: last.right, y: last.top, h: last.height },
      box: box,
      editable: editable,
      collapsed: collapsed,
    };
    const key = nodeId(range.startContainer) + ":" + range.startOffset + "|" + nodeId(range.endContainer) + ":" + range.endOffset + "|" + text;
    return { info: info, key: key, hideHandles: false };
  };

  const readSelection = () => {
    const active = document.activeElement;
    if (isField(active) && isTextInput(active) && active.isConnected) return readField(active);
    return readDocument();
  };

  let host = null;
  let startHandle = null;
  let endHandle = null;
  let dragging = null;
  let lastKey = "";
  let lastInfo = null;
  let owned = false;
  let takingOver = false;
  let takeoverTimer = 0;
  let pendingReport = null;
  let reportFrame = 0;
  let scrollTimer = 0;

  const ensureHost = () => {
    if (host && host.isConnected) return;
    host = document.createElement(HOST_TAG);
    host.style.cssText = "all: initial; position: fixed; left: 0; top: 0; width: 0; height: 0; pointer-events: none; z-index: 2147483647;";
    const shadow = host.attachShadow({ mode: "closed" });
    const style = document.createElement("style");
    style.textContent = ".handle{position:fixed;box-sizing:border-box;width:" + handleSize + "px;height:" + handleSize + "px;margin-left:" + (-handleSize / 2) + "px;border-radius:50%;background:" + accent + ";border:2px solid #fff;pointer-events:auto;touch-action:none;cursor:grab;user-select:none;-webkit-user-select:none;box-shadow:0 1px 2px rgba(0,0,0,0.3);}"
      + ".handle::before{content:'';position:absolute;left:50%;bottom:100%;width:2px;height:" + stem + "px;margin-left:-1px;background:" + accent + ";}";
    shadow.appendChild(style);
    startHandle = document.createElement("div");
    startHandle.className = "handle";
    endHandle = document.createElement("div");
    endHandle.className = "handle";
    startHandle.addEventListener("pointerdown", (event) => beginDrag(event, "start"));
    endHandle.addEventListener("pointerdown", (event) => beginDrag(event, "end"));
    shadow.append(startHandle, endHandle);
    document.documentElement.appendChild(host);
  };

  const clearHandles = () => {
    if (host && host.parentNode) host.parentNode.removeChild(host);
    host = null;
    startHandle = null;
    endHandle = null;
  };

  const positionHandles = (state) => {
    if (!state || !state.info || state.info.collapsed || state.hideHandles) {
      clearHandles();
      return;
    }
    ensureHost();
    const info = state.info;
    startHandle.style.left = info.start.x + "px";
    startHandle.style.top = (info.start.y + info.start.h + stem) + "px";
    endHandle.style.left = info.end.x + "px";
    endHandle.style.top = (info.end.y + info.end.h + stem) + "px";
  };

  const scheduleReport = (selection, moving) => {
    pendingReport = { selection: selection, moving: moving === true };
    if (reportFrame) return;
    reportFrame = requestAnimationFrame(() => {
      reportFrame = 0;
      const next = pendingReport;
      pendingReport = null;
      if (!next) return;
      const message = { selection: next.selection };
      if (next.selection && next.moving) message.moving = true;
      console.log(token + JSON.stringify(message));
    });
  };

  const adopt = (state) => {
    owned = true;
    setMarker("1");
    lastKey = state.key;
    lastInfo = state.info;
    positionHandles(state);
    scheduleReport(state.info, false);
  };

  const gone = () => {
    const was = owned || marker() !== null;
    owned = false;
    lastKey = "";
    lastInfo = null;
    clearMarker();
    clearHandles();
    if (scrollTimer) {
      clearTimeout(scrollTimer);
      scrollTimer = 0;
    }
    if (was) scheduleReport(null, false);
  };

  const onSelectionChange = () => {
    if (takingOver) return;
    const mark = marker();
    if (mark === "clear") {
      gone();
      return;
    }
    if (mark !== null) owned = true;
    if (!owned) return;
    const state = readSelection();
    if (mark === "pending") {
      if (state && state.info && (!state.info.collapsed || state.info.editable)) adopt(state);
      else gone();
      return;
    }
    if (!state) {
      gone();
      return;
    }
    if (dragging) return;
    if (state.key !== lastKey) {
      gone();
      return;
    }
    lastInfo = state.info;
    positionHandles(state);
  };

  document.addEventListener("selectionchange", onSelectionChange);
  document.addEventListener("select", onSelectionChange, true);
  document.addEventListener("carlos-selection-sync", onSelectionChange);
  document.addEventListener("focusout", () => {
    if (!owned || takingOver || dragging) return;
    setTimeout(() => {
      if (!takingOver && !dragging) onSelectionChange();
    }, 0);
  }, true);

  const caretRangeAt = (x, y) => {
    if (typeof document.caretRangeFromPoint === "function") {
      const range = document.caretRangeFromPoint(x, y);
      if (range) return range;
    }
    if (typeof document.caretPositionFromPoint === "function") {
      const position = document.caretPositionFromPoint(x, y);
      if (position) {
        const range = document.createRange();
        range.setStart(position.offsetNode, position.offset);
        range.collapse(true);
        return range;
      }
    }
    return null;
  };

  const takeOverDocument = (x, y) => {
    takingOver = true;
    if (takeoverTimer) {
      clearTimeout(takeoverTimer);
      takeoverTimer = 0;
    }
    clearHandles();
    const selection = window.getSelection();
    if (selection) selection.removeAllRanges();
    takeoverTimer = setTimeout(() => {
      takeoverTimer = 0;
      takingOver = false;
      const range = caretRangeAt(x, y);
      const current = window.getSelection();
      if (!range || !current) {
        owned = false;
        clearMarker();
        clearHandles();
        return;
      }
      current.removeAllRanges();
      current.addRange(range);
      try {
        current.modify("move", "backward", "word");
        current.modify("extend", "forward", "word");
      } catch {}
      const state = readSelection();
      if (state && state.info && !state.info.collapsed) adopt(state);
      else {
        owned = false;
        clearMarker();
        clearHandles();
      }
    }, 80);
  };

  const fieldSelection = (field) => {
    const value = field.value || "";
    const rawStart = field.selectionStart;
    const rawEnd = field.selectionEnd;
    const start = rawStart === null ? 0 : Math.max(0, Math.min(value.length, rawStart));
    const end = rawEnd === null ? start : Math.max(start, Math.min(value.length, rawEnd));
    const bounds = wordBounds(value, start);
    if (bounds[1] > bounds[0]) return bounds;
    if (end > start) return [start, end];
    return [start, start];
  };

  const takeOverField = (field) => {
    const pair = fieldSelection(field);
    try {
      if (document.activeElement !== field) field.focus({ preventScroll: true });
    } catch {}
    takingOver = true;
    if (takeoverTimer) {
      clearTimeout(takeoverTimer);
      takeoverTimer = 0;
    }
    clearHandles();
    const start = pair[0];
    const end = pair[1];
    const collapsed = start === end;
    try {
      field.setSelectionRange(start, start);
    } catch {}
    if (collapsed) {
      takingOver = false;
      adopt(readField(field));
      return;
    }
    takeoverTimer = setTimeout(() => {
      takeoverTimer = 0;
      takingOver = false;
      if (!field.isConnected) {
        owned = false;
        clearMarker();
        clearHandles();
        return;
      }
      try {
        field.setSelectionRange(start, end);
      } catch {}
      adopt(readField(field));
    }, 80);
  };

  document.addEventListener("contextmenu", (event) => {
    const target = event.target instanceof Element ? event.target : null;
    const capabilities = event.sourceCapabilities;
    const touch = !!(capabilities && capabilities.firesTouchEvents);
    const inField = !!(target && target.closest('input,textarea,[contenteditable]:not([contenteditable="false"])'));
    if (!touch) {
      if (inField) return;
      event.preventDefault();
      return;
    }
    event.preventDefault();
    if (target && !fieldOf(target) && noSelect(target)) return;
    const field = fieldOf(target);
    if (field) {
      takeOverField(field);
      return;
    }
    const editable = editableOf(target);
    if (editable) {
      try {
        if (document.activeElement !== editable) editable.focus({ preventScroll: true });
      } catch {}
    }
    const selection = window.getSelection();
    const hasText = !!(selection && selection.rangeCount > 0 && !selection.isCollapsed && selection.toString().length > 0);
    if (hasText) {
      let x = Number.isFinite(event.clientX) ? event.clientX : 0;
      let y = Number.isFinite(event.clientY) ? event.clientY : 0;
      if (x === 0 && y === 0) {
        const rect = selection.getRangeAt(0).getBoundingClientRect();
        if (rect.width > 0 && rect.height > 0) {
          x = rect.left + rect.width / 2;
          y = rect.top + rect.height / 2;
        }
      }
      takeOverDocument(x, y);
      return;
    }
    if (editable) {
      takingOver = true;
      if (takeoverTimer) {
        clearTimeout(takeoverTimer);
        takeoverTimer = 0;
      }
      clearHandles();
      const x = Number.isFinite(event.clientX) ? event.clientX : 0;
      const y = Number.isFinite(event.clientY) ? event.clientY : 0;
      const range = caretRangeAt(x, y);
      if (selection && range) {
        selection.removeAllRanges();
        selection.addRange(range);
      }
      takingOver = false;
      const state = readSelection();
      if (state && state.info && state.info.editable) adopt(state);
      else {
        owned = false;
        clearMarker();
        clearHandles();
      }
    }
  }, true);

  const selectionPoints = () => {
    const selection = window.getSelection();
    if (!selection || selection.rangeCount === 0) return null;
    const range = selection.getRangeAt(0);
    return {
      startNode: range.startContainer,
      startOffset: range.startOffset,
      endNode: range.endContainer,
      endOffset: range.endOffset,
    };
  };

  const comparePoints = (aNode, aOffset, bNode, bOffset) => {
    const a = document.createRange();
    a.setStart(aNode, aOffset);
    a.collapse(true);
    const b = document.createRange();
    b.setStart(bNode, bOffset);
    b.collapse(true);
    return a.compareBoundaryPoints(Range.START_TO_START, b);
  };

  const beginDrag = (event, role) => {
    if (!owned || !startHandle || !endHandle) return;
    const state = readSelection();
    if (!state || state.hideHandles || !state.info || state.info.collapsed) return;
    event.preventDefault();
    event.stopPropagation();
    dragging = role;
    const handle = role === "start" ? startHandle : endHandle;
    try {
      handle.setPointerCapture(event.pointerId);
    } catch {}
    document.addEventListener("pointermove", dragMove, true);
    document.addEventListener("pointerup", endDrag, true);
    document.addEventListener("pointercancel", endDrag, true);
  };

  const dragMove = (event) => {
    if (!dragging) return;
    const selection = window.getSelection();
    if (!selection || selection.rangeCount === 0) return;
    event.preventDefault();
    const points = selectionPoints();
    if (!points) return;
    const lineHeight = lastInfo && lastInfo.start && lastInfo.start.h ? lastInfo.start.h : 16;
    const caret = caretRangeAt(event.clientX, event.clientY - Math.max(8, lineHeight));
    if (!caret) return;
    const movedNode = caret.startContainer;
    const movedOffset = caret.startOffset;
    let fixedNode;
    let fixedOffset;
    if (dragging === "start") {
      fixedNode = points.endNode;
      fixedOffset = points.endOffset;
      if (comparePoints(movedNode, movedOffset, fixedNode, fixedOffset) > 0) dragging = "end";
    } else {
      fixedNode = points.startNode;
      fixedOffset = points.startOffset;
      if (comparePoints(movedNode, movedOffset, fixedNode, fixedOffset) < 0) dragging = "start";
    }
    try {
      selection.setBaseAndExtent(fixedNode, fixedOffset, movedNode, movedOffset);
    } catch {
      try {
        selection.setBaseAndExtent(movedNode, movedOffset, fixedNode, fixedOffset);
      } catch {}
    }
    const state = readSelection();
    if (state && state.info && !state.info.collapsed) {
      lastKey = state.key;
      lastInfo = state.info;
      setMarker("1");
      positionHandles(state);
      scheduleReport(state.info, true);
    }
  };

  const endDrag = (event) => {
    if (!dragging) return;
    const handle = dragging === "start" ? startHandle : endHandle;
    try {
      if (handle && event && typeof event.pointerId === "number") handle.releasePointerCapture(event.pointerId);
    } catch {}
    dragging = null;
    document.removeEventListener("pointermove", dragMove, true);
    document.removeEventListener("pointerup", endDrag, true);
    document.removeEventListener("pointercancel", endDrag, true);
    const state = readSelection();
    if (state && state.info && !state.info.collapsed) {
      lastKey = state.key;
      lastInfo = state.info;
      setMarker("1");
      positionHandles(state);
      scheduleReport(state.info, false);
    } else {
      gone();
    }
  };

  const onScroll = () => {
    if (!owned || takingOver || dragging) return;
    const state = readSelection();
    if (!state || !state.info) return;
    lastKey = state.key;
    lastInfo = state.info;
    positionHandles(state);
    scheduleReport(state.info, true);
    if (scrollTimer) clearTimeout(scrollTimer);
    scrollTimer = setTimeout(() => {
      scrollTimer = 0;
      if (!owned || takingOver || dragging) return;
      const now = readSelection();
      if (!now || !now.info) return;
      lastKey = now.key;
      lastInfo = now.info;
      positionHandles(now);
      scheduleReport(now.info, false);
    }, 250);
  };

  const onResize = () => {
    if (!owned || takingOver || dragging) return;
    const state = readSelection();
    if (!state || !state.info) return;
    lastKey = state.key;
    lastInfo = state.info;
    positionHandles(state);
    scheduleReport(state.info, false);
  };

  window.addEventListener("scroll", onScroll, true);
  window.addEventListener("resize", onResize, true);
})();`;

/** The code, run in the frame, whose completion value is the current selection's text. @type {string} */
export const SELECTION_TEXT_CODE = `(() => {
  const active = document.activeElement;
  if (active instanceof HTMLInputElement || active instanceof HTMLTextAreaElement) {
    const value = active.value || "";
    const start = active.selectionStart === null ? 0 : active.selectionStart;
    const end = active.selectionEnd === null ? start : active.selectionEnd;
    return value.slice(Math.max(0, start), Math.max(start, end));
  }
  const selection = window.getSelection();
  return selection ? selection.toString() : "";
})();`;

/** The code, run in the frame, that selects all text and hands it to carlOS's selection. @type {string} */
export const SELECT_ALL_CODE = `(() => {
  const html = document.documentElement;
  const mark = (value) => { if (html) html.setAttribute("data-carlos-selection", value); };
  const sync = () => document.dispatchEvent(new Event("carlos-selection-sync"));
  const active = document.activeElement;
  mark("pending");
  if (active instanceof HTMLInputElement || active instanceof HTMLTextAreaElement) {
    try { active.focus({ preventScroll: true }); } catch {}
    active.select();
    sync();
    return true;
  }
  let node = active instanceof Element && active !== document.body && active !== html ? active : null;
  const selection = window.getSelection();
  if (!node && selection && selection.anchorNode) {
    node = selection.anchorNode.nodeType === 1 ? selection.anchorNode : selection.anchorNode.parentElement;
  }
  let container = document.body || html;
  for (let el = node; el && el !== html && el !== document.body; el = el.parentElement) {
    const style = getComputedStyle(el);
    const scrollY = /(auto|scroll|overlay)/.test(style.overflowY) && el.scrollHeight > el.clientHeight;
    const scrollX = /(auto|scroll|overlay)/.test(style.overflowX) && el.scrollWidth > el.clientWidth;
    if (scrollX || scrollY) {
      container = el;
      break;
    }
  }
  if (selection) {
    selection.removeAllRanges();
    selection.selectAllChildren(container);
  }
  sync();
  return true;
})();`;

/** The code, run in the frame, whose completion value is the selected text, deleting it as Cut does. @type {string} */
export const CUT_CODE = `(() => {
  const active = document.activeElement;
  if (active instanceof HTMLInputElement || active instanceof HTMLTextAreaElement) {
    const value = active.value || "";
    const start = active.selectionStart === null ? 0 : Math.max(0, active.selectionStart);
    const end = active.selectionEnd === null ? start : Math.max(start, active.selectionEnd);
    const text = value.slice(start, end);
    if (end > start) {
      let done = false;
      try { done = document.execCommand("delete"); } catch {}
      if (!done || active.value === value) {
        active.value = value.slice(0, start) + value.slice(end);
        try { active.setSelectionRange(start, start); } catch {}
        active.dispatchEvent(new InputEvent("input", { bubbles: true, inputType: "deleteContentBackward", data: null }));
      }
    }
    document.dispatchEvent(new Event("carlos-selection-sync"));
    return text;
  }
  const selection = window.getSelection();
  const text = selection ? selection.toString() : "";
  const editable = document.activeElement instanceof Element && document.activeElement.isContentEditable;
  if (editable && text.length > 0) {
    try { document.execCommand("delete"); } catch {}
  }
  document.dispatchEvent(new Event("carlos-selection-sync"));
  return text;
})();`;

/**
 * The code, run in the frame, that inserts text at the focused field's caret or selection.
 * @param {string} text
 * @returns {string}
 */
export const pasteCode = (text) => `(() => {
  const text = ${JSON.stringify(String(text))};
  let done = false;
  try { done = document.execCommand("insertText", false, text); } catch {}
  if (!done) {
    const active = document.activeElement;
    if (active instanceof HTMLInputElement || active instanceof HTMLTextAreaElement) {
      const value = active.value || "";
      const start = active.selectionStart === null ? value.length : Math.max(0, Math.min(value.length, active.selectionStart));
      const end = active.selectionEnd === null ? start : Math.max(start, Math.min(value.length, active.selectionEnd));
      active.value = value.slice(0, start) + text + value.slice(end);
      const at = start + text.length;
      try { active.setSelectionRange(at, at); } catch {}
      active.dispatchEvent(new InputEvent("input", { bubbles: true, inputType: "insertText", data: text }));
    }
  }
  document.dispatchEvent(new Event("carlos-selection-sync"));
})();`;

/** The code, run in the frame, that collapses carlOS's selection to its end, removes the handles and reports it gone. @type {string} */
export const CLEAR_SELECTION_CODE = `(() => {
  const html = document.documentElement;
  if (html) html.setAttribute("data-carlos-selection", "clear");
  const active = document.activeElement;
  if (active instanceof HTMLInputElement || active instanceof HTMLTextAreaElement) {
    const end = active.selectionEnd === null ? (active.value || "").length : active.selectionEnd;
    try { active.setSelectionRange(end, end); } catch {}
  } else {
    const selection = window.getSelection();
    if (selection) {
      if (selection.rangeCount > 0) selection.collapseToEnd();
      else selection.removeAllRanges();
    }
  }
  for (const host of document.querySelectorAll("carlos-selection-handles")) host.remove();
  document.dispatchEvent(new Event("carlos-selection-sync"));
})();`;

/**
 * @param {unknown} value
 * @returns {SelectionPoint | null}
 */
const selectionPoint = (value) => {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return null;
  const point = /** @type {Record<string, unknown>} */ (value);
  if (typeof point.x !== "number" || !Number.isFinite(point.x)) return null;
  if (typeof point.y !== "number" || !Number.isFinite(point.y)) return null;
  if (typeof point.h !== "number" || !Number.isFinite(point.h)) return null;
  return { x: point.x, y: point.y, h: point.h };
};

/**
 * @param {unknown} value
 * @returns {SelectionBox | null}
 */
const selectionBox = (value) => {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return null;
  const box = /** @type {Record<string, unknown>} */ (value);
  if (typeof box.x !== "number" || !Number.isFinite(box.x)) return null;
  if (typeof box.y !== "number" || !Number.isFinite(box.y)) return null;
  if (typeof box.w !== "number" || !Number.isFinite(box.w)) return null;
  if (typeof box.h !== "number" || !Number.isFinite(box.h)) return null;
  return { x: box.x, y: box.y, w: box.w, h: box.h };
};

/**
 * @param {unknown} value
 * @returns {SelectionInfo | null}
 */
const selectionInfo = (value) => {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return null;
  const info = /** @type {Record<string, unknown>} */ (value);
  const start = selectionPoint(info.start);
  const end = selectionPoint(info.end);
  const box = selectionBox(info.box);
  if (start === null || end === null || box === null) return null;
  if (typeof info.editable !== "boolean" || typeof info.collapsed !== "boolean") return null;
  return { start, end, box, editable: info.editable, collapsed: info.collapsed };
};

/**
 * What a frame's console line says about its carlOS selection or its end; null when the line is
 * not this frame's token's or malformed.
 * @param {string} token
 * @param {unknown} message
 * @returns {SelectionMessage | null}
 */
export const selectionMessage = (token, message) => {
  if (typeof message !== "string" || token.length === 0 || !message.startsWith(token)) return null;
  let value;
  try {
    value = JSON.parse(message.slice(token.length));
  } catch {
    return null;
  }
  if (typeof value !== "object" || value === null || Array.isArray(value)) return null;
  const record = /** @type {Record<string, unknown>} */ (value);
  if (!("selection" in record)) return null;
  if (record.moving !== undefined && typeof record.moving !== "boolean") return null;
  let selection = null;
  if (record.selection !== null) {
    selection = selectionInfo(record.selection);
    if (selection === null) return null;
  }
  return { selection, moving: record.moving === true };
};
