// A team's matches (the fixture list): reading dates and times the way Australians write them,
// and reading a fixture list from a spreadsheet (.csv or .xlsx) on the coach's device.
import { zipOpen } from "./zip.js";

export const SHEET_ACCEPT = ".csv,.tsv,.xlsx,text/csv,text/tab-separated-values,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
export const MATCH_MAX = { opponent: 80, ground: 120, address: 200, round: 60, notes: 1500, title: 120 };
export const IMPORT_MAX = 60;

const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
const pad = (n) => String(n).padStart(2, "0");
const ymd = (y, m, d) => {
  const t = new Date(Date.UTC(y, m - 1, d));
  return t.getUTCFullYear() === y && t.getUTCMonth() === m - 1 && t.getUTCDate() === d && y >= 2000 && y <= 2100 ? `${y}-${pad(m)}-${pad(d)}` : "";
};
const fullYear = (y) => (y < 100 ? 2000 + y : y);
// With no year written, the next time that date comes around (or within the last two months).
function guessYear(m, d, today) {
  const ty = +today.slice(0, 4);
  for (const y of [ty, ty + 1]) { const s = ymd(y, m, d); if (s && s >= addDaysStr(today, -60)) return y; }
  return ty;
}
const addDaysStr = (s, n) => { const t = new Date(s + "T12:00:00Z"); t.setUTCDate(t.getUTCDate() + n); return t.toISOString().slice(0, 10); };
export const isDate = (s) => typeof s === "string" && /^\d{4}-\d{2}-\d{2}$/.test(s) && !!ymd(+s.slice(0, 4), +s.slice(5, 7), +s.slice(8, 10));
export const isTime = (s) => typeof s === "string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(s);

// "14/03/2027", "2027-03-14", "Sat 14 Mar 2027", "14 March", "Saturday, March 14 2027", or a spreadsheet's date number.
export function parseDate(v, today = new Date().toISOString().slice(0, 10)) {
  if (typeof v === "number" && v > 20000 && v < 80000) { // a spreadsheet date: days since 30 December 1899
    const t = new Date(Date.UTC(1899, 11, 30) + Math.floor(v) * 864e5);
    return t.toISOString().slice(0, 10);
  }
  const s = String(v ?? "").trim().toLowerCase();
  if (!s) return "";
  let m = /(\d{4})-(\d{1,2})-(\d{1,2})/.exec(s);
  if (m) return ymd(+m[1], +m[2], +m[3]);
  m = /\b(\d{1,2})[/.\-](\d{1,2})(?:[/.\-](\d{2,4}))?\b/.exec(s); // day first, as in Australia
  if (m) { const d = +m[1], mo = +m[2]; const y = m[3] ? fullYear(+m[3]) : guessYear(mo, d, today); return ymd(y, mo, d); }
  const mon = (w) => MONTHS.indexOf(w.slice(0, 3)) + 1;
  m = /\b(\d{1,2})(?:st|nd|rd|th)?\s+(?:of\s+)?([a-z]{3,9})\.?,?(?:\s+(\d{2,4}))?/.exec(s);
  if (m && mon(m[2]) > 0) { const d = +m[1], mo = mon(m[2]); const y = m[3] ? fullYear(+m[3]) : guessYear(mo, d, today); return ymd(y, mo, d); }
  m = /\b([a-z]{3,9})\.?\s+(\d{1,2})(?:st|nd|rd|th)?,?(?:\s+(\d{4}))?/.exec(s);
  if (m && mon(m[1]) > 0) { const d = +m[2], mo = mon(m[1]); const y = m[3] ? +m[3] : guessYear(mo, d, today); return ymd(y, mo, d); }
  return "";
}
// "9am", "9:30 am", "09:30", "1.15pm", "13:15", or a spreadsheet's time (a part of a day).
export function parseTime(v) {
  if (typeof v === "number" && v >= 0 && v < 1) { const mins = Math.round(v * 1440); return `${pad(Math.floor(mins / 60) % 24)}:${pad(mins % 60)}`; }
  if (typeof v === "number" && v > 20000) return parseTime(v - Math.floor(v));
  const s = String(v ?? "").trim().toLowerCase();
  const m = /\b(\d{1,2})(?:[:.](\d{2}))?\s*(am|pm|a\.m\.|p\.m\.)?(?![\d/])/.exec(s.replace(/\b\d{1,2}[/.\-]\d{1,2}[/.\-]\d{2,4}\b/g, " "));
  if (!m) return "";
  let h = +m[1]; const mi = m[2] ? +m[2] : 0, ap = (m[3] || "")[0];
  if (!m[2] && !ap) return "";
  if (ap === "p" && h < 12) h += 12;
  if (ap === "a" && h === 12) h = 0;
  return h <= 23 && mi <= 59 ? `${pad(h)}:${pad(mi)}` : "";
}
export function timeLabel(t) {
  if (!isTime(t)) return "";
  const h = +t.slice(0, 2), m = t.slice(3);
  return `${h % 12 || 12}${m === "00" ? "" : ":" + m}${h < 12 ? "am" : "pm"}`;
}

const httpsOnly = (u) => { try { const x = new URL(String(u).trim()); return x.protocol === "https:" && !x.username && !x.password && x.href.length <= 500 ? x.href : ""; } catch { return ""; } };
const line = (v, n) => String(v ?? "").replace(/\s+/g, " ").trim().slice(0, n);
// A match as it's saved. Any number of video links.
export function cleanMatch(m) {
  m = m && typeof m === "object" ? m : {};
  const ha = String(m.homeAway || "").toLowerCase();
  return {
    date: isDate(m.date) ? m.date : "",
    time: isTime(m.time) ? m.time : "",
    opponent: line(m.opponent, MATCH_MAX.opponent),
    homeAway: ha === "home" || ha === "away" ? ha : "",
    ground: line(m.ground, MATCH_MAX.ground),
    address: line(m.address, MATCH_MAX.address),
    round: line(m.round, MATCH_MAX.round),
    notes: String(m.notes ?? "").replace(/\r\n?/g, "\n").trim().slice(0, MATCH_MAX.notes),
    videos: (Array.isArray(m.videos) ? m.videos : []).map((x) => ({ title: line(x?.title, MATCH_MAX.title), url: httpsOnly(x?.url) })).filter((x) => x.url),
  };
}
export const mapLink = (m) => { const q = [m.ground, m.address].filter(Boolean).join(", "); return q ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}` : ""; };

// ---------- spreadsheets ----------
export function parseCsv(text) {
  text = String(text).replace(/^﻿/, "");
  const first = text.split(/\r?\n/, 1)[0] || "";
  const sep = (first.match(/\t/g) || []).length > (first.match(/,/g) || []).length ? "\t" : (first.match(/;/g) || []).length > (first.match(/,/g) || []).length ? ";" : ",";
  const rows = []; let row = [], cell = "", q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) { if (c === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else q = false; } else cell += c; continue; }
    if (c === '"' && cell === "") q = true;
    else if (c === sep) { row.push(cell); cell = ""; }
    else if (c === "\n" || c === "\r") { if (c === "\r" && text[i + 1] === "\n") i++; row.push(cell); rows.push(row); row = []; cell = ""; }
    else cell += c;
  }
  if (cell !== "" || row.length) { row.push(cell); rows.push(row); }
  return rows.filter((r) => r.some((c) => String(c).trim()));
}
const xmlText = (s) => s.replace(/<[^>]+>/g, "").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(+d)).replace(/&amp;/g, "&");
const colIndex = (ref) => { const l = /^([A-Z]+)/.exec(ref || "")?.[1] || "A"; let n = 0; for (const ch of l) n = n * 26 + ch.charCodeAt(0) - 64; return n - 1; };
async function xlsxRows(file) {
  const z = await zipOpen(file), dec = new TextDecoder();
  const get = async (name) => { const e = z.entries.find((x) => x.name === name); return e ? dec.decode(await z.read(e, 30 * 1024 * 1024)) : ""; };
  const strings = [...(await get("xl/sharedStrings.xml")).matchAll(/<si\b[^>]*>([\s\S]*?)<\/si>/g)].map((m) => xmlText(m[1].replace(/<rPh\b[\s\S]*?<\/rPh>/g, "")));
  // The first sheet in the workbook.
  const wb = await get("xl/workbook.xml"), rels = await get("xl/_rels/workbook.xml.rels");
  const rid = /<sheet\b[^>]*\br:id="([^"]+)"/.exec(wb)?.[1];
  let target = rid ? new RegExp(`<Relationship\\b[^>]*\\bId="${rid}"[^>]*\\bTarget="([^"]+)"`).exec(rels)?.[1] || new RegExp(`<Relationship\\b[^>]*\\bTarget="([^"]+)"[^>]*\\bId="${rid}"`).exec(rels)?.[1] : "";
  target = target ? (target.startsWith("/") ? target.slice(1) : "xl/" + target.replace(/^\.\//, "")) : "xl/worksheets/sheet1.xml";
  const sheet = await get(target) || await get("xl/worksheets/sheet1.xml");
  if (!sheet) throw new Error("Couldn't find a sheet in that spreadsheet.");
  const rows = [];
  for (const r of sheet.matchAll(/<row\b[^>]*>([\s\S]*?)<\/row>/g)) {
    const row = [];
    for (const c of r[1].matchAll(/<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)) {
      const attrs = c[1], body = c[2] || "", i = colIndex(/\br="([A-Z]+)\d*"/.exec(attrs)?.[1]), t = /\bt="([^"]+)"/.exec(attrs)?.[1] || "";
      const v = /<v>([\s\S]*?)<\/v>/.exec(body)?.[1];
      let val = "";
      if (t === "s") val = strings[+v] ?? "";
      else if (t === "inlineStr") val = xmlText(/<is>([\s\S]*?)<\/is>/.exec(body)?.[1] || "");
      else if (t === "str" || t === "b" || t === "e") val = xmlText(v || "");
      else if (v != null && v !== "") val = Number(v);
      row[i] = val;
    }
    if (row.some((x) => String(x ?? "").trim())) rows.push(Array.from(row, (x) => x ?? ""));
  }
  return rows;
}
export async function readSheet(file) {
  const name = String(file?.name || "").toLowerCase();
  if (file.size > 10 * 1024 * 1024) throw new Error("That spreadsheet is over 10 MB. Try a smaller one.");
  if (name.endsWith(".xlsx")) return xlsxRows(file);
  if (name.endsWith(".xls")) throw new Error("Older Excel files (.xls) can't be read. In Excel, use Save As and choose .xlsx or CSV.");
  return parseCsv(await file.text());
}

// Which column holds what, from the heading row.
const COLS = {
  date: /^(date|day|match date|game date|fixture date|when)$|date/,
  time: /time|kick|start|ko\b/,
  opponent: /opponent|opposition|against|versus|^vs\.?$|other team/,
  home: /^home( team| club)?$|home team/,
  away: /^away( team| club)?$|away team/,
  homeAway: /^(h\s*\/\s*a|home\s*\/\s*away|home or away|h\/a)$/,
  ground: /venue|ground|field|location|pitch|where|park|oval/,
  address: /address|suburb|street/,
  round: /^(round|rd|week|wk|game|match|grade)\b|round/,
  notes: /note|comment|info|detail/,
};
const words = (s) => String(s || "").toLowerCase().replace(/[^a-z0-9 ]/g, " ").split(/\s+/).filter((w) => w.length > 2 && !/^u\d+$|^under$|^the$|^and$|^fc$|^sc$|^club$|^soccer$|^football$|^team$|^boys$|^girls$|^mixed$/.test(w));
// How much a team name sounds like ours.
const ourScore = (name, ours) => { const a = words(name); return a.filter((w) => ours.has(w)).length; };

// Turn spreadsheet rows into matches. ourNames is our team's and club's names, to tell us from them.
export function fixturesFromRows(rows, ourNames = [], today) {
  const hi = rows.slice(0, 10).findIndex((r) => r.some((c) => /date|day/i.test(String(c))));
  if (hi < 0) throw new Error("Couldn't find the heading row. The spreadsheet needs a column called Date.");
  const head = rows[hi].map((c) => String(c).trim().toLowerCase());
  const col = {};
  for (const [k, re] of Object.entries(COLS)) { const i = head.findIndex((h, j) => re.test(h) && !Object.values(col).includes(j)); if (i >= 0) col[k] = i; }
  if (col.date == null) throw new Error("Couldn't find the Date column.");
  const ours = new Set(ourNames.flatMap(words));
  const out = [];
  for (const r of rows.slice(hi + 1)) {
    const g = (k) => (col[k] == null ? "" : r[col[k]] ?? "");
    const date = parseDate(g("date"), today);
    if (!date) continue;
    let time = parseTime(g("time"));
    if (!time && typeof g("date") === "number") time = parseTime(g("date")) === "00:00" ? "" : parseTime(g("date"));
    let opponent = String(g("opponent")).trim(), homeAway = "";
    const ha = String(g("homeAway")).trim().toLowerCase();
    if (/^h/.test(ha)) homeAway = "home"; else if (/^a/.test(ha)) homeAway = "away";
    const home = String(g("home")).trim(), away = String(g("away")).trim();
    if (!opponent && (home || away)) {
      const hs = ourScore(home, ours), as = ourScore(away, ours);
      if (hs > as) { opponent = away; homeAway = "home"; } else if (as > hs) { opponent = home; homeAway = "away"; } else opponent = [home, away].filter(Boolean).join(" v ");
    }
    if (/^bye$/i.test(opponent)) opponent = "Bye";
    out.push(cleanMatch({ date, time, opponent, homeAway, ground: g("ground"), address: g("address"), round: g("round"), notes: g("notes") }));
    if (out.length >= IMPORT_MAX) break;
  }
  if (!out.length) throw new Error("Couldn't find any matches with a date in that spreadsheet.");
  return out;
}
