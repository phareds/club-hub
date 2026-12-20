// Reading the words in a document a coach uploads, in the browser, so the file itself never leaves their device.
// Text and Markdown files, Word documents (.docx) and most PDFs that have real text in them.
export const DOC_MAX_BYTES = 10 * 1024 * 1024;
export const DOC_ACCEPT = ".txt,.md,.docx,.pdf,text/plain,text/markdown,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document";
// For a drill: also photos and pictures (of a drawing, a whiteboard or a diagram) and PowerPoint files (.pptx).
export const DRILL_ACCEPT = `${DOC_ACCEPT},.pptx,application/vnd.openxmlformats-officedocument.presentationml.presentation,image/jpeg,image/png,image/webp,image/gif,.jpg,.jpeg,.png,.webp,.gif,.heic,.heif`;
export const PIC_MAX_BYTES = 15 * 1024 * 1024, PPTX_MAX_BYTES = 40 * 1024 * 1024, PICS_MAX = 4;
const tidy = (t) => String(t).replace(/\r\n?/g, "\n").replace(/[ \t\f\v]+/g, " ").replace(/ *\n */g, "\n").replace(/\n{3,}/g, "\n\n").trim();

export async function readDocText(file) {
  if (!file) throw new Error("Choose a file first.");
  if (file.size > DOC_MAX_BYTES) throw new Error("That file is over 10 MB. Try a smaller one.");
  const name = String(file.name || "").toLowerCase();
  let text = "";
  if (name.endsWith(".doc")) throw new Error("Older Word files (.doc) can't be read. In Word, use Save As and choose .docx, then upload that.");
  if (/\.(txt|md|markdown)$/.test(name) || (/^text\//.test(file.type) && !/\.(pdf|docx)$/.test(name))) text = await file.text();
  else if (name.endsWith(".docx")) text = await docxText(new Uint8Array(await file.arrayBuffer()));
  else if (name.endsWith(".pdf") || file.type === "application/pdf") text = await pdfText(new Uint8Array(await file.arrayBuffer()));
  else throw new Error("That kind of file can't be read. Use a PDF, a Word document (.docx) or a text file.");
  text = tidy(text);
  const letters = (text.match(/[A-Za-z]/g) || []).length;
  if (letters < 40) throw new Error(name.endsWith(".pdf")
    ? "Couldn't find words in this PDF. It may be a scan or a picture. Try copying the text into the AI box instead."
    : "Couldn't find any words in that file.");
  return text;
}

// ---------- Word (.docx): a zip with the words in word/document.xml ----------
async function inflate(bytes, format) {
  if (typeof DecompressionStream === "undefined") throw new Error("This browser can't open that file. Try Chrome, Safari or Edge.");
  // Keep what came out even if the data has extra bytes after it, as many PDFs do.
  const reader = new Blob([bytes]).stream().pipeThrough(new DecompressionStream(format)).getReader(), parts = [];
  let size = 0;
  try {
    for (;;) { const { done, value } = await reader.read(); if (done) break; parts.push(value); size += value.length; if (size > 30 * 1024 * 1024) break; }
  } catch (e) { if (!size) throw e; }
  const out = new Uint8Array(size); let at = 0;
  for (const p of parts) { out.set(p.subarray(0, size - at), at); at += p.length; if (at >= size) break; }
  return out;
}
export function zipEntries(b) {
  const v = new DataView(b.buffer, b.byteOffset, b.byteLength), out = {};
  let e = -1;
  for (let i = b.length - 22; i >= Math.max(0, b.length - 66000); i--) if (v.getUint32(i, true) === 0x06054b50) { e = i; break; }
  if (e < 0) throw new Error("That Word file looks damaged.");
  const count = v.getUint16(e + 10, true);
  let p = v.getUint32(e + 16, true);
  for (let k = 0; k < count && p + 46 <= b.length; k++) {
    if (v.getUint32(p, true) !== 0x02014b50) break;
    const method = v.getUint16(p + 10, true), size = v.getUint32(p + 20, true), nl = v.getUint16(p + 28, true), xl = v.getUint16(p + 30, true), cl = v.getUint16(p + 32, true), off = v.getUint32(p + 42, true);
    const name = new TextDecoder().decode(b.subarray(p + 46, p + 46 + nl));
    out[name] = { method, size, off };
    p += 46 + nl + xl + cl;
  }
  return out;
}
async function zipRead(b, ent) {
  const v = new DataView(b.buffer, b.byteOffset, b.byteLength);
  if (v.getUint32(ent.off, true) !== 0x04034b50) throw new Error("That Word file looks damaged.");
  const start = ent.off + 30 + v.getUint16(ent.off + 26, true) + v.getUint16(ent.off + 28, true);
  const data = b.subarray(start, start + ent.size);
  if (ent.method === 0) return data;
  if (ent.method === 8) return inflate(data, "deflate-raw");
  throw new Error("That Word file uses a format that can't be read.");
}
const xmlDecode = (t) => t.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&#(\d+);/g, (_, n) => { try { return String.fromCodePoint(+n); } catch { return " "; } }).replace(/&amp;/g, "&");
async function docxText(b) {
  const ent = zipEntries(b)["word/document.xml"];
  if (!ent) throw new Error("That doesn't look like a Word document.");
  if (ent.size > 20 * 1024 * 1024) throw new Error("That Word document is too big to read.");
  const xml = new TextDecoder().decode(await zipRead(b, ent));
  return xmlDecode(xml.replace(/<w:tab\/>/g, "\t").replace(/<w:br\/>|<\/w:p>/g, "\n").replace(/<[^>]+>/g, ""));
}

// ---------- PDF: the text drawn on each page, where the PDF keeps it as plain text ----------
const latin1 = (b) => { let s = ""; for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode.apply(null, b.subarray(i, i + 8192)); return s; };
function pdfString(s, i) { // a (literal) string starting at s[i] === "("
  let depth = 0, out = "";
  for (; i < s.length; i++) {
    const c = s[i];
    if (c === "\\") {
      const n = s[++i];
      const map = { n: "\n", r: "", t: " ", b: "", f: "", "(": "(", ")": ")", "\\": "\\" };
      if (n in map) out += map[n];
      else if (/[0-7]/.test(n)) { let o = n; while (o.length < 3 && /[0-7]/.test(s[i + 1])) o += s[++i]; out += String.fromCharCode(parseInt(o, 8)); }
      continue;
    }
    if (c === "(") { if (depth++) out += c; continue; }
    if (c === ")") { if (--depth === 0) return [out, i]; out += c; continue; }
    out += c;
  }
  return [out, i];
}
function pageText(c, merged = { 2: new Map(), 4: new Map() }, fonts = {}) {
  let out = "", i = 0, inText = false, map = merged;
  while (i < c.length) {
    const ch = c[i];
    if (c.startsWith("BT", i) && /\s/.test(c[i + 2] || " ")) { inText = true; i += 2; continue; }
    if (c.startsWith("ET", i) && /\s/.test(c[i + 2] || " ")) { inText = false; out += "\n"; i += 2; continue; }
    if (!inText) { i++; continue; }
    if (ch === "/") { const m = /^\/([\w.+-]+)\s+[-0-9.]+\s+Tf/.exec(c.slice(i, i + 60)); if (m) { map = fonts[m[1]] || merged; i += m[0].length; continue; } }
    if (ch === "(") { const [t, j] = pdfString(c, i); out += t; i = j + 1; continue; }
    if (ch === "<" && c[i + 1] !== "<") {
      const j = c.indexOf(">", i); const hex = c.slice(i + 1, j).replace(/\s/g, "").toUpperCase();
      const w = map[4].size && hex.length % 4 === 0 && map[4].has(hex.slice(0, 4)) ? 4 : map[2].size && map[2].has(hex.slice(0, 2)) ? 2 : 0;
      if (w) for (let k = 0; k + w <= hex.length; k += w) out += map[w].get(hex.slice(k, k + w)) ?? "";
      else if (hex.length % 4 === 0 && /^(00[0-9a-f]{2})+$/i.test(hex)) for (let k = 0; k < hex.length; k += 4) out += String.fromCharCode(parseInt(hex.slice(k, k + 4), 16));
      else if (hex.length % 2 === 0 && hex.length <= 400) for (let k = 0; k < hex.length; k += 2) { const n = parseInt(hex.slice(k, k + 2), 16); if (n >= 32 && n < 127) out += String.fromCharCode(n); }
      i = j + 1; continue;
    }
    // spacing inside a TJ array, and moves to a new line
    if (/[-0-9.]/.test(ch) && c[i - 1] !== "/") {
      const m = /^-?[0-9.]+/.exec(c.slice(i, i + 12));
      if (m && Math.abs(parseFloat(m[0])) > 180 && /^\s*[(<]/.test(c.slice(i + m[0].length, i + m[0].length + 4))) out += " ";
      i += m ? m[0].length : 1; continue;
    }
    if (c.startsWith("T*", i) || c.startsWith("'", i) || c.startsWith('"', i)) { out += "\n"; i += 1; continue; }
    if ((c.startsWith("Td", i) || c.startsWith("TD", i)) && /\s/.test(c[i - 1] || " ")) { out += " \n"; i += 2; continue; }
    i++;
  }
  return out;
}
function ascii85(t) {
  const s = t.replace(/\s/g, "").replace(/^<~/, "").replace(/~>.*$/, ""), out = [];
  for (let i = 0; i < s.length;) {
    if (s[i] === "z") { out.push(0, 0, 0, 0); i++; continue; }
    const chunk = s.slice(i, i + 5); i += 5;
    const pad = 5 - chunk.length, c = chunk + "u".repeat(pad);
    let n = 0; for (const ch of c) n = n * 85 + (ch.charCodeAt(0) - 33);
    const bytes = [(n >>> 24) & 255, (n >>> 16) & 255, (n >>> 8) & 255, n & 255];
    out.push(...bytes.slice(0, 4 - pad));
  }
  return new Uint8Array(out);
}
// What each character code means, from the PDF's ToUnicode maps (merged: good enough for plain documents).
function parseCMap(c, map = { 2: new Map(), 4: new Map() }) {
  const hexText = (h) => { let t = ""; for (let k = 0; k + 4 <= h.length; k += 4) t += String.fromCharCode(parseInt(h.slice(k, k + 4), 16)); return t; };
  for (const blk of c.matchAll(/beginbfchar([\s\S]*?)endbfchar/g)) for (const m of blk[1].matchAll(/<([0-9a-fA-F]+)>\s*<([0-9a-fA-F]+)>/g)) map[m[1].length]?.set(m[1].toUpperCase(), hexText(m[2]));
  for (const blk of c.matchAll(/beginbfrange([\s\S]*?)endbfrange/g)) for (const m of blk[1].matchAll(/<([0-9a-fA-F]+)>\s*<([0-9a-fA-F]+)>\s*<([0-9a-fA-F]+)>/g)) {
    const a = parseInt(m[1], 16), z = parseInt(m[2], 16), base = parseInt(m[3], 16), w = m[1].length;
    if (!map[w] || z - a > 2000) continue;
    for (let k = a; k <= z; k++) map[w].set(k.toString(16).toUpperCase().padStart(w, "0"), String.fromCharCode(base + k - a));
  }
  return map;
}
async function streamData(b, s, dict, start, end) {
  let data = b.subarray(start, end);
  const filters = [...(dict.match(/\/Filter\s*(\[[^\]]*\]|\/\w+)/)?.[1] || "").matchAll(/\/(\w+)/g)].map((m) => m[1]);
  for (const f of filters) {
    if (f === "ASCII85Decode" || f === "A85") data = ascii85(latin1(data));
    else if (f === "FlateDecode" || f === "Fl") data = await inflate(data, "deflate");
    else return null;
  }
  return data;
}
async function pdfText(b) {
  const s = latin1(b);
  if (!s.startsWith("%PDF")) throw new Error("That doesn't look like a PDF.");
  if (/\/Encrypt\s/.test(s)) throw new Error("This PDF is locked, so it can't be read. Try copying the text into the AI box instead.");
  const pages = [], cmaps = [];
  let i = 0, n = 0;
  while ((i = s.indexOf("stream", i)) >= 0 && n < 600) {
    const dictStart = s.lastIndexOf("<<", i), dict = dictStart >= 0 ? s.slice(dictStart, i) : "";
    let start = i + 6; if (s[start] === "\r") start++; if (s[start] === "\n") start++;
    let end = s.indexOf("endstream", start);
    if (end < 0) break;
    i = end + 9; n++;
    while (end > start && (s[end - 1] === "\n" || s[end - 1] === "\r")) end--;
    if (/\/Subtype\s*\/(Image|XML)|\/FontFile|\/Length1|\/Type\s*\/(XObject|ObjStm|XRef|Metadata|EmbeddedFile)/.test(dict)) continue;
    let data;
    try { data = await streamData(b, s, dict, start, end); } catch { continue; }
    if (!data) continue;
    const c = latin1(data);
    if (/begincmap/.test(c)) { const obj = /(\d+)\s+\d+\s+obj\s*$/.exec(s.slice(Math.max(0, dictStart - 30), dictStart)); cmaps.push([obj ? obj[1] : "", c]); }
    else if (/\bBT\b/.test(c)) pages.push(c);
    if (pages.reduce((a, p) => a + p.length, 0) > 2000000) break;
  }
  // Each font's own map, found through the fonts' /ToUnicode and the pages' font names (/F1 and so on).
  const merged = { 2: new Map(), 4: new Map() }, byObj = {};
  for (const [obj, c] of cmaps) { parseCMap(c, merged); if (obj) byObj[obj] = parseCMap(c); }
  const objText = (n) => { const m = new RegExp(`(?:^|[^0-9])${n}\\s+0\\s+obj([\\s\\S]{0,3000}?)endobj`).exec(s); return m ? m[1] : ""; };
  const fontMap = (fontObj) => { const u = /\/ToUnicode\s+(\d+)\s+0\s+R/.exec(objText(fontObj)); return u && byObj[u[1]] ? byObj[u[1]] : null; };
  const fonts = {};
  const addFonts = (d) => { for (const m of d.matchAll(/\/([\w.+-]+)\s+(\d+)\s+0\s+R/g)) { const fm = fontMap(m[2]); if (fm) fonts[m[1]] = fm; } };
  for (const m of s.matchAll(/\/Font\s*(<<[^>]*>>|(\d+)\s+0\s+R)/g)) addFonts(m[2] ? objText(m[2]) : m[1]);
  return pages.map((c) => pageText(c, merged, fonts)).join("\n").slice(0, 60000);
}

// ---------- a drill from a file: words, and pictures the AI can look at ----------
// Returns { kind: "doc" | "photo" | "slides", text, pics: [{ media_type, data }] }. data is base64, without the "data:" part.
// Pictures are redrawn smaller on the device before they go anywhere. That also drops what a camera
// stores inside a photo, such as where it was taken.
export async function readDrillFile(file) {
  if (!file) throw new Error("Choose a file first.");
  const name = String(file.name || "").toLowerCase(), type = String(file.type || "").toLowerCase();
  if (/\.(heic|heif)$/.test(name) || /heic|heif/.test(type)) {
    try { return { kind: "photo", text: "", pics: [await shrinkPic(file)] }; }
    catch { throw new Error("This browser can't open iPhone HEIC photos. On the iPhone, choose the photo from Photos (it turns into a JPEG), or take a screenshot of it and upload that."); }
  }
  if (/^image\//.test(type) || /\.(jpe?g|png|webp|gif)$/.test(name)) {
    if (file.size > PIC_MAX_BYTES) throw new Error("That photo is over 15 MB. Try a smaller one.");
    return { kind: "photo", text: "", pics: [await shrinkPic(file)] };
  }
  if (name.endsWith(".ppt")) throw new Error("Older PowerPoint files (.ppt) can't be read. In PowerPoint, use Save As and choose .pptx, then upload that.");
  if (name.endsWith(".pptx")) {
    if (file.size > PPTX_MAX_BYTES) throw new Error("That PowerPoint file is over 40 MB. Try saving just the slides with the drill.");
    return pptxDrill(new Uint8Array(await file.arrayBuffer()));
  }
  return { kind: "doc", text: await readDocText(file), pics: [] };
}

// Draw a picture smaller (up to 1280 pixels on its longest side) and save it as a JPEG.
const PIC_SIDE = 1280;
export async function shrinkPic(blob) {
  let bmp;
  try { bmp = await createImageBitmap(blob); } catch { throw new Error("That picture couldn't be opened. Try a JPEG or PNG."); }
  const k = Math.min(1, PIC_SIDE / Math.max(bmp.width, bmp.height)), w = Math.max(1, Math.round(bmp.width * k)), h = Math.max(1, Math.round(bmp.height * k));
  const cv = typeof OffscreenCanvas !== "undefined" ? new OffscreenCanvas(w, h) : Object.assign(document.createElement("canvas"), { width: w, height: h });
  const g = cv.getContext("2d");
  g.fillStyle = "#fff"; g.fillRect(0, 0, w, h); // a see-through PNG gets a white background
  g.drawImage(bmp, 0, 0, w, h);
  bmp.close?.();
  const out = cv.convertToBlob ? await cv.convertToBlob({ type: "image/jpeg", quality: 0.82 })
    : await new Promise((ok) => cv.toBlob(ok, "image/jpeg", 0.82));
  if (!out) throw new Error("That picture couldn't be opened. Try a JPEG or PNG.");
  return { media_type: "image/jpeg", data: await b64(out) };
}
async function b64(blob) {
  const b = new Uint8Array(await blob.arrayBuffer());
  let s = "";
  for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode.apply(null, b.subarray(i, i + 8192));
  return btoa(s);
}

// ---------- PowerPoint (.pptx): a zip of slides, each an XML drawing ----------
// A tiny XML reader: enough for PowerPoint's own files.
function xmlTree(xml) {
  const root = { n: "#root", a: {}, c: [], t: "" }, stack = [root];
  const re = /<(\/?)([A-Za-z_][\w:.-]*)((?:\s+[\w:.-]+\s*=\s*(?:"[^"]*"|'[^']*'))*)\s*(\/?)>|<!\[CDATA\[([\s\S]*?)\]\]>|<[?!][\s\S]*?>|([^<]+)/g;
  let m, guard = 0;
  while ((m = re.exec(xml)) && guard++ < 400000) {
    const top = stack[stack.length - 1];
    if (m[6] != null || m[5] != null) { top.t += m[6] != null ? xmlDecode(m[6]) : m[5]; continue; }
    if (!m[2]) continue;
    if (m[1]) { if (stack.length > 1) stack.pop(); continue; }
    const a = {};
    for (const x of m[3].matchAll(/([\w:.-]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g)) a[x[1]] = xmlDecode(x[2] ?? x[3] ?? "");
    const el = { n: m[2].replace(/^.*:/, ""), a, c: [], t: "" };
    top.c.push(el);
    if (!m[4]) stack.push(el);
  }
  return root;
}
const kid = (el, n) => el?.c.find((x) => x.n === n) || null;
const kids = (el, n) => (el ? el.c.filter((x) => x.n === n) : []);
const deep = (el, n, out = []) => { for (const x of el?.c || []) { if (x.n === n) out.push(x); deep(x, n, out); } return out; };
const textOf = (el) => deep(el, "p").map((p) => deep(p, "t").map((t) => t.t).join("")).filter((t) => t.trim()).join(" / ");
const relTarget = (base, t) => { // "slides/slide1.xml" against "ppt/" -> "ppt/slides/slide1.xml"; "../media/a.png" against "ppt/slides/"
  const parts = (t.startsWith("/") ? t.slice(1) : base + t).split("/"), out = [];
  for (const p of parts) { if (p === "..") out.pop(); else if (p && p !== ".") out.push(p); }
  return out.join("/");
};
async function zipText(b, all, name) { const e = all[name]; if (!e || e.size > 8 * 1024 * 1024) return ""; return new TextDecoder().decode(await zipRead(b, e)); }
async function rels(b, all, dir, file) {
  const x = await zipText(b, all, `${dir}_rels/${file}.rels`), out = {};
  for (const r of deep(xmlTree(x), "Relationship")) out[r.a.Id] = { target: r.a.TargetMode === "External" ? "" : relTarget(dir, r.a.Target || ""), type: String(r.a.Type || "").replace(/^.*\//, "") };
  return out;
}
const COLOUR_WORDS = { FF0000: "red", C00000: "dark red", "0000FF": "blue", "0070C0": "blue", "00B0F0": "light blue", "002060": "navy", FFFF00: "yellow", FFC000: "orange", "00B050": "green", "92D050": "light green", "000000": "black", FFFFFF: "white", "7030A0": "purple" };
function colourOf(el) {
  const f = kid(el, "solidFill"); if (!f) return kid(el, "noFill") ? "none" : "";
  const s = kid(f, "srgbClr"), sc = kid(f, "schemeClr"), p = kid(f, "prstClr");
  if (s) { const v = String(s.a.val || "").toUpperCase(); return COLOUR_WORDS[v] ? `${COLOUR_WORDS[v]} #${v}` : `#${v}`; }
  return sc ? `theme ${sc.a.val}` : p ? p.a.val : "";
}
// Every shape on a slide, as a short line of words with where it sits: x 0 to 100, y 0 to 64 like the drill board.
function slideShapes(tree, W, H, picNames) {
  const lines = [], pics = [];
  const R = (v) => Math.round(v * 10) / 10;
  const walk = (el, tf) => {
    for (const x of el.c) {
      if (x.n === "grpSp") {
        const g = kid(kid(x, "grpSpPr"), "xfrm"), off = kid(g, "off"), ext = kid(g, "ext"), co = kid(g, "chOff"), ce = kid(g, "chExt");
        if (off && ext && co && ce && +ce.a.cx && +ce.a.cy) {
          const sx = (+ext.a.cx / +ce.a.cx) * tf.sx, sy = (+ext.a.cy / +ce.a.cy) * tf.sy;
          walk(x, { sx, sy, dx: tf.dx + (+off.a.x - +co.a.x * (+ext.a.cx / +ce.a.cx)) * tf.sx, dy: tf.dy + (+off.a.y - +co.a.y * (+ext.a.cy / +ce.a.cy)) * tf.sy });
        } else walk(x, tf);
        continue;
      }
      if (!["sp", "cxnSp", "pic"].includes(x.n)) continue;
      if (lines.length >= 80) return;
      const pr = kid(x, "spPr"), xf = kid(pr, "xfrm"), off = kid(xf, "off"), ext = kid(xf, "ext");
      const name = kid(kid(x, x.n === "pic" ? "nvPicPr" : x.n === "cxnSp" ? "nvCxnSpPr" : "nvSpPr"), "cNvPr")?.a.name || "";
      const text = textOf(kid(x, "txBody")).slice(0, 120);
      if (!off || !ext) { if (text) lines.push(`text "${text}"`); continue; }
      const x0 = tf.dx + +off.a.x * tf.sx, y0 = tf.dy + +off.a.y * tf.sy, w = +ext.a.cx * tf.sx, h = +ext.a.cy * tf.sy;
      const X = (v) => R((v / W) * 100), Y = (v) => R((v / H) * 64);
      if (x.n === "pic") {
        const id = kid(kid(x, "blipFill"), "blip")?.a["r:embed"] || kid(kid(x, "blipFill"), "blip")?.a.embed;
        if (id && picNames[id]) pics.push(picNames[id]);
        lines.push(`picture${pics.length ? ` ${pics.length}` : ""} from (${X(x0)},${Y(y0)}) to (${X(x0 + w)},${Y(y0 + h)})`);
        continue;
      }
      const geom = kid(pr, "prstGeom")?.a.prst || (kid(pr, "custGeom") ? "freeform" : "shape");
      const ln = kid(pr, "ln"), fill = colourOf(pr), line = colourOf(ln || { c: [] });
      const heads = [kid(ln, "headEnd"), kid(ln, "tailEnd")].map((e) => e && e.a.type && e.a.type !== "none");
      const dash = kid(ln, "prstDash")?.a.val;
      const isLine = x.n === "cxnSp" || /line|connector/i.test(geom);
      let d;
      if (isLine) {
        const fh = xf.a.flipH === "1", fv = xf.a.flipV === "1";
        const a = [fh ? x0 + w : x0, fv ? y0 + h : y0], b = [fh ? x0 : x0 + w, fv ? y0 : y0 + h];
        const arrow = heads[1] ? "arrow" : heads[0] ? "arrow (pointing back to its start)" : "line";
        d = `${dash && dash !== "solid" ? `${dash} ` : ""}${/curved/i.test(geom) ? "curved " : ""}${arrow} from (${X(a[0])},${Y(a[1])}) to (${X(b[0])},${Y(b[1])})`;
      } else d = `${geom} centred at (${X(x0 + w / 2)},${Y(y0 + h / 2)}) size ${R((w / W) * 100)}x${R((h / H) * 64)}${xf.a.rot ? ` turned ${Math.round(+xf.a.rot / 60000)}°` : ""}`;
      const col = [fill && fill !== "none" ? `fill ${fill}` : "", line && line !== "none" ? `line ${line}` : ""].filter(Boolean).join(", ");
      lines.push(`${d}${col ? `, ${col}` : ""}${text ? `, text "${text}"` : ""}${name && !/^(TextBox|Rectangle|Oval|Straight|Picture|Title|Content|Group|Isosceles|Freeform|Connector|Right|Arrow|Shape|Elbow|Curved)\b/i.test(name) && name.length < 40 ? `, named "${name}"` : ""}`);
    }
  };
  walk(deep(tree, "spTree")[0] || tree, { sx: 1, sy: 1, dx: 0, dy: 0 });
  return { lines, pics };
}
async function pptxDrill(b) {
  let all;
  try { all = zipEntries(b); } catch { throw new Error("That PowerPoint file looks damaged."); }
  if (!all["ppt/presentation.xml"]) throw new Error("That doesn't look like a PowerPoint file.");
  const pres = xmlTree(await zipText(b, all, "ppt/presentation.xml"));
  const sz = deep(pres, "sldSz")[0], W = +sz?.a.cx || 12192000, H = +sz?.a.cy || 6858000;
  const prel = await rels(b, all, "ppt/", "presentation.xml");
  let order = deep(pres, "sldId").map((s) => prel[s.a["r:id"] || s.a.id]?.target).filter((t) => t && all[t]);
  if (!order.length) order = Object.keys(all).filter((k) => /^ppt\/slides\/slide\d+\.xml$/.test(k)).sort((x, y) => +x.match(/\d+/)[0] - +y.match(/\d+/)[0]);
  if (!order.length) throw new Error("That PowerPoint file has no slides.");
  const parts = [], picFiles = [];
  let shapes = 0;
  for (const [i, path] of order.slice(0, 15).entries()) {
    const dir = path.replace(/[^/]+$/, ""), file = path.slice(dir.length);
    const r = await rels(b, all, dir, file), picNames = {};
    for (const [id, x] of Object.entries(r)) if (x.type === "image" && /\.(png|jpe?g|gif|webp|bmp)$/i.test(x.target) && all[x.target]) picNames[id] = x.target;
    const { lines, pics } = slideShapes(xmlTree(await zipText(b, all, path)), W, H, picNames);
    shapes += lines.length;
    for (const p of pics) if (!picFiles.includes(p)) picFiles.push(p);
    const notes = Object.values(r).find((x) => x.type === "notesSlide" && all[x.target]);
    const noteText = notes ? textOf(xmlTree(await zipText(b, all, notes.target))).replace(/^\s*\d+\s*$/, "").slice(0, 800) : "";
    parts.push(`Slide ${i + 1}:\n${lines.map((l) => `- ${l}`).join("\n") || "- (empty)"}${noteText.trim() ? `\nSpeaker notes: ${noteText}` : ""}`);
  }
  const pics = [];
  for (const f of picFiles.slice(0, PICS_MAX)) {
    try {
      const raw = await zipRead(b, all[f]);
      const t = /\.png$/i.test(f) ? "image/png" : /\.gif$/i.test(f) ? "image/gif" : /\.webp$/i.test(f) ? "image/webp" : /\.bmp$/i.test(f) ? "image/bmp" : "image/jpeg";
      pics.push(await shrinkPic(new Blob([raw], { type: t })));
    } catch {}
  }
  const text = parts.join("\n\n").slice(0, 9000);
  if (!shapes && !pics.length) throw new Error("Couldn't find anything on those slides.");
  return { kind: "slides", text: `${order.length > 15 ? `The file has ${order.length} slides. These are the first 15.\n` : ""}Each slide's shapes, with where they sit (x 0 to 100 left to right, y 0 to 64 top to bottom):\n${text}`, pics, slides: order.length };
}
