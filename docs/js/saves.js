// The posts a coach saved on Instagram or Facebook, read from the file Meta's "Export your information"
// gives them. The file is read on the coach's device and only the saved-posts files inside it are opened.
// Nothing is uploaded: the coach ticks which links to keep, and only those links are saved.
import { zipOpen } from "./zip.js";
import { platformOf } from "./util.js";

export const SAVES_ACCEPT = ".zip,.json,.html,.htm,application/zip,application/x-zip-compressed,application/json,text/html";
export const SAVES_MAX_ITEMS = 3000;
const FILE_MAX = 40 * 1024 * 1024;

// Only these files in an export are opened: the saved posts and collections.
export const isSavesFile = (path) => /(^|\/)[^/]*(saved|collection)[^/]*\.(json|html?)$/i.test(path) && !/(^|\/)(media|photos_and_videos|messages)\//i.test(path);

// Meta writes letters like é and ’ in a garbled way in its JSON. This puts them right.
export function fixText(s) {
  s = String(s ?? "");
  if (!/[\u0080-ÿ]/.test(s) || /[^\u0000-ÿ]/.test(s)) return s;
  try {
    const t = new TextDecoder("utf-8", { fatal: true }).decode(Uint8Array.from(s, (c) => c.charCodeAt(0)));
    return t;
  } catch { return s; }
}

// A link worth keeping: https, not a short-lived picture file, and without tracking bits on the end.
export function cleanLink(u) {
  let x;
  try { x = new URL(String(u).trim()); } catch { return ""; }
  if (x.protocol === "http:") x.protocol = "https:";
  if (x.protocol !== "https:" || x.username || x.password) return "";
  const host = x.hostname.toLowerCase();
  if (/(^|\.)(fbcdn\.net|cdninstagram\.com|fbsbx\.com)$/.test(host)) return "";
  if (/(^|\.)l\.(facebook|instagram)\.com$/.test(host) && x.searchParams.get("u")) return cleanLink(x.searchParams.get("u")); // Meta's link wrapper
  if (/(^|\.)instagram\.com$/.test(host)) { x.search = ""; x.hostname = "www.instagram.com"; }
  for (const k of [...x.searchParams.keys()]) if (/^(fbclid|igsh|igshid|mibextid|utm_[a-z]+|__cft__.*|__tn__|rdid|share_url|si)$/i.test(k)) x.searchParams.delete(k);
  x.hash = "";
  const out = x.href;
  return out.length <= 500 ? out : "";
}
// Links to a whole profile or a site's front page aren't saved posts.
const isPostLink = (u) => {
  const x = new URL(u), host = x.hostname.replace(/^(www|m|web)\./, ""), parts = x.pathname.split("/").filter(Boolean);
  if (host === "instagram.com") return /^(p|reel|reels|tv)$/.test(parts[0] || "") && parts.length >= 2;
  if (host === "facebook.com") return parts.length >= 2 || x.searchParams.has("v") || x.searchParams.has("story_fbid") || /^(watch|reel|share)$/.test(parts[0] || "");
  return parts.length > 0 || !!x.search;
};

const LINK_KEYS = new Set(["href", "url", "uri", "value"]);
const TITLE_KEYS = ["name", "title", "text"];
function walkStrings(node, fn, key = "", depth = 0) {
  if (depth > 12 || node == null) return;
  if (typeof node === "string") { fn(key, node); return; }
  if (Array.isArray(node)) { for (const x of node) walkStrings(x, fn, key, depth + 1); return; }
  if (typeof node === "object") {
    // A label and its value, as newer exports write them: { label: "URL", value: "https://…" }
    if (typeof node.label === "string" && typeof node.value === "string") fn(`label:${node.label.toLowerCase()}`, node.value);
    for (const [k, v] of Object.entries(node)) if (k !== "label") walkStrings(v, fn, k.toLowerCase(), depth + 1);
  }
}
function firstNumber(node, key, depth = 0) {
  if (depth > 12 || node == null || typeof node !== "object") return 0;
  for (const [k, v] of Object.entries(node)) {
    if (k === key && Number.isFinite(v) && v > 1e8) return v;
    const got = firstNumber(v, key, depth + 1);
    if (got) return got;
  }
  return 0;
}

// One saved thing in the JSON: its link, a title and when it was saved.
function itemOf(el, collection) {
  let url = "", title = "", account = "";
  const names = [], spare = [];
  walkStrings(el, (k, v) => {
    const s = fixText(v).trim();
    if (!s) return;
    if (/^https?:\/\//i.test(s)) { if (!url && (LINK_KEYS.has(k) || k.startsWith("label:"))) { const c = cleanLink(s); if (c && isPostLink(c)) url = c; } return; }
    if (k === "label:username" || k === "label:author") account = s;
    else if (k.startsWith("label:") && /title|caption|name/.test(k)) names.push(s);
    else if (TITLE_KEYS.includes(k)) names.push(s);
    else if (k === "value") spare.push(s);
  });
  if (!url) return null;
  // "Someone saved a link." says nothing about the post, so prefer a real name when there is one.
  const good = names.filter((s) => !/\bsaved\b|\badded\b.*\bcollection\b/i.test(s));
  title = (good[0] || account || spare[0] || names[0] || "").replace(/\s+/g, " ").slice(0, 120);
  const ts = firstNumber(el, "timestamp") || firstNumber(el, "creation_timestamp");
  return { url, title, account: account.slice(0, 80), when: ts > 1e11 ? Math.round(ts / 1000) : Math.round(ts), collection };
}

// Newer exports (late 2026) write each saved post as a list of labels: URL, Caption, Title, Owner and so on.
// A collection is { label_values: [Name, Type, Privacy, …, { title: "Media", dict: [ { dict: [the post's labels] }, … ] }] }.
// Facebook's collections are the same, with Title for the collection's name, Saves for its posts, and Name for the page that posted each one.
const hasLabels = (x) => !!x && typeof x === "object" && Array.isArray(x.label_values);
const labelOf = (list, name) => (Array.isArray(list) ? list : []).find((e) => e && typeof e === "object" && String(e.label || "").toLowerCase() === name);
const groupOf = (list, name) => (Array.isArray(list) ? list : []).find((e) => e && typeof e === "object" && String(e.title || "").toLowerCase() === name && Array.isArray(e.dict));
function labelPost(entries, when, collection) {
  const u = labelOf(entries, "url");
  const url = cleanLink(u?.href || u?.value || "");
  if (!url || !isPostLink(url)) return null;
  const text = (e) => fixText(typeof e?.value === "string" ? e.value : "").replace(/\s+/g, " ").trim();
  const owner = groupOf(entries, "owner")?.dict?.[0]?.dict;
  const account = (text(labelOf(owner, "username")) || text(labelOf(entries, "name"))).slice(0, 80);
  const full = text(labelOf(entries, "title")) || text(labelOf(entries, "caption"));
  // "about" keeps a little more of the caption (its hashtags) for the soccer check. It's never saved.
  return { url, title: full.slice(0, 120), about: full.slice(0, 600), account, when: when > 1e11 ? Math.round(when / 1000) : Math.round(when || 0), collection };
}
function fromLabels(data, source, out) {
  for (const el of (Array.isArray(data) ? data : [data]).filter(hasLabels)) {
    const lv = el.label_values, media = groupOf(lv, "media") || groupOf(lv, "saves"), name = labelOf(lv, "name") || labelOf(lv, "title");
    if (media && name) {
      const collection = fixText(String(name.value || "")).replace(/\s+/g, " ").trim().slice(0, 60);
      for (const m of media.dict) { const it = labelPost(m?.dict, Number(m?.timestamp) || 0, collection); if (it) out.push({ ...it, source: source || platformOf(it.url) }); }
    } else { const it = labelPost(lv, Number(el.timestamp) || 0, ""); if (it) out.push({ ...it, source: source || platformOf(it.url) }); }
  }
}

function fromJson(data, path, out) {
  const source = /facebook|your_saved_items|saves_v2|collections_v2/i.test(path) ? "facebook" : /instagram|saved_saved|saved_collections/i.test(path) ? "instagram" : "";
  if (hasLabels(data) || (Array.isArray(data) && data.some(hasLabels))) { fromLabels(data, source, out); return; }
  const lists = [];
  const findLists = (node, depth = 0) => {
    if (depth > 6 || node == null || typeof node !== "object") return;
    if (Array.isArray(node)) { if (node.some((x) => x && typeof x === "object")) lists.push(node); return; }
    for (const v of Object.values(node)) findLists(v, depth + 1);
  };
  findLists(data);
  for (const list of lists) {
    let collection = "";
    for (const el of list) {
      if (!el || typeof el !== "object") continue;
      const it = itemOf(el, collection);
      if (it) { out.push({ ...it, source: source || platformOf(it.url) }); continue; }
      // An Instagram collection's heading: it has a name but no link. The posts after it belong to it.
      const smd = el.string_map_data || {};
      const name = smd.Name?.value || smd.name?.value || "";
      if (name && !smd.Name?.href) collection = fixText(name).slice(0, 60);
    }
  }
}
const decodeEntities = (s) => s.replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#0?39;|&apos;/g, "'").replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(+d));
function fromHtml(html, path, out) {
  const source = /facebook/i.test(path) ? "facebook" : /instagram/i.test(path) ? "instagram" : "";
  const re = /<a\b[^>]*\bhref\s*=\s*"([^"]+)"[^>]*>([\s\S]*?)<\/a>/gi;
  let m;
  while ((m = re.exec(html))) {
    const url = cleanLink(decodeEntities(m[1]));
    if (!url || !isPostLink(url)) continue;
    const text = decodeEntities(m[2].replace(/<[^>]*>/g, " ")).replace(/\s+/g, " ").trim();
    out.push({ url, title: /^https?:/i.test(text) ? "" : text.slice(0, 120), account: "", when: 0, collection: "", source: source || platformOf(url) });
  }
}
function parseFile(name, text, out) {
  if (/\.json$/i.test(name)) {
    let data;
    try { data = JSON.parse(text); } catch { throw new Error(`${name.split("/").pop()} isn't a JSON file this site can read.`); }
    fromJson(data, name, out);
  } else fromHtml(text, name, out);
}

// Every saved post in the files the coach chose, newest first, each link once.
export async function readSaves(files) {
  const out = [], read = [];
  for (const file of files) {
    const name = String(file.name || "");
    if (/\.zip$/i.test(name) || /zip/.test(file.type || "")) {
      const z = await zipOpen(file);
      const wanted = z.entries.filter((e) => isSavesFile(e.name));
      for (const e of wanted) {
        const text = new TextDecoder().decode(await z.read(e, FILE_MAX));
        parseFile(e.name, text, out); read.push(e.name);
      }
    } else if (/\.(json|html?)$/i.test(name)) {
      if (file.size > FILE_MAX) throw new Error(`${name} is too big to read.`);
      parseFile(name, await file.text(), out); read.push(name);
    } else throw new Error(`${name || "That file"} isn't an export file. Choose the .zip file from Instagram or Facebook.`);
  }
  if (!read.length) throw new Error("Couldn't find any saved posts in that file. When you make the export, tick “Saved” (Instagram) or “Saved items and collections” (Facebook), and choose JSON.");
  const seen = new Map();
  for (const it of out) {
    const was = seen.get(it.url);
    if (!was) seen.set(it.url, it);
    else { was.title ||= it.title; was.collection ||= it.collection; was.account ||= it.account; if (it.when && (!was.when || it.when < was.when)) was.when = it.when; }
  }
  const items = [...seen.values()].sort((a, b) => (b.when || 0) - (a.when || 0)).slice(0, SAVES_MAX_ITEMS);
  return { items, files: read.length, more: seen.size > SAVES_MAX_ITEMS };
}
