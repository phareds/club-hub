// Reading the words in a document a coach uploads, in the browser, so the file itself never leaves their device.
// Text and Markdown files, Word documents (.docx) and most PDFs that have real text in them.
export const DOC_MAX_BYTES = 10 * 1024 * 1024;
export const DOC_ACCEPT = ".txt,.md,.docx,.pdf,text/plain,text/markdown,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document";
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
