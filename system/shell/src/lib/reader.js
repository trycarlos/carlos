import { READABILITY_SOURCE } from "./readability-source.js";

/**
 * The Reader's pure helpers: the scripts it runs in the page, the answer it parses and the
 * reading-time and paragraph maths.
 */

/** @typedef {{ title: string, byline: string, excerpt: string, content: string, textContent: string, length: number, siteName: string, images: { src: string, alt: string }[] }} ReaderArticle */

/**
 * JavaScript source, run in a frame, that runs Readability on a copy of the document and
 * answers a JSON string of the article, or null when the page is not an article.
 * @returns {string}
 */
export function readerCode() {
  return "(function(){"
    + "if(!window.__carlosReadability){"
    + "var module={exports:{}};var exports=module.exports;"
    + "(function(module,exports){" + READABILITY_SOURCE + "})(module,exports);"
    + "window.__carlosReadability=typeof module.exports===\"function\"?module.exports:Readability;"
    + "}"
    + "var Readability=window.__carlosReadability;"
    + "try{"
    + "var article=new Readability(document.cloneNode(true)).parse();"
    + "if(!article)return null;"
    + "var container=document.createElement(\"div\");"
    + "container.innerHTML=article.content||\"\";"
    + "var images=[];"
    + "var imgs=container.querySelectorAll(\"img\");"
    + "for(var i=0;i<imgs.length;i++){"
    + "var src=imgs[i].getAttribute(\"src\")||\"\";"
    + "try{src=new URL(src,document.baseURI).href;}catch(e){continue;}"
    + "if(!/^https?:/i.test(src))continue;"
    + "images.push({src:src,alt:imgs[i].getAttribute(\"alt\")||\"\"});"
    + "}"
    + "return JSON.stringify({"
    + "title:article.title||\"\",byline:article.byline||\"\",excerpt:article.excerpt||\"\","
    + "content:article.content||\"\",textContent:article.textContent||\"\","
    + "length:article.length||0,siteName:article.siteName||\"\",images:images"
    + "});"
    + "}catch(e){return null;}"
    + "})()";
}

/**
 * JavaScript source, run in a frame, that cheaply guesses whether the page is an article:
 * an article element, or more than 400 words in paragraph elements.
 * @returns {string}
 */
export function readableCode() {
  return "(function(){"
    + "if(document.querySelector(\"article\"))return \"true\";"
    + "var words=0;var ps=document.querySelectorAll(\"p\");"
    + "for(var i=0;i<ps.length;i++){"
    + "var text=(ps[i].textContent||\"\").trim();"
    + "if(!text)continue;"
    + "words+=text.split(/\\s+/).length;"
    + "}"
    + "return words>400?\"true\":\"false\";"
    + "})()";
}

/**
 * The article object from a frame's answer, or null.
 * @param {unknown} value
 * @returns {{ title: string, byline: string, excerpt: string, content: string, textContent: string, length: number, siteName: string, images: { src: string, alt: string }[] } | null}
 */
export function parseReader(value) {
  let raw = value;
  if (Array.isArray(value)) raw = value[0];
  if (typeof raw !== "string") return null;
  const trimmed = raw.trim();
  if (trimmed === "" || trimmed === "null") return null;
  try {
    const parsed = JSON.parse(trimmed);
    if (parsed === null || typeof parsed !== "object" || Array.isArray(parsed)) return null;
    return /** @type {{ title: string, byline: string, excerpt: string, content: string, textContent: string, length: number, siteName: string, images: { src: string, alt: string }[] }} */ (parsed);
  } catch {
    return null;
  }
}

/**
 * Reading time in minutes: words at 200 a minute, rounded up, at least one.
 * @param {string} text
 * @returns {number}
 */
export function readingMinutes(text) {
  const words = text.trim().split(/\s+/).filter((word) => word.length > 0).length;
  return Math.max(1, Math.ceil(words / 200));
}

/**
 * An article's text split into trimmed, non-empty paragraphs for reading aloud.
 * @param {string} text
 * @returns {string[]}
 */
export function paragraphsOf(text) {
  return text.split(/\r?\n+/).map((part) => part.trim()).filter((part) => part.length > 0);
}
