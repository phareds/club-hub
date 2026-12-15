// Team view: Team Foundations is the first tab, lineup videos sit at the bottom of the card, examples have no formation videos.
import { parseHTML } from "linkedom";
import fs from "fs";
const root = process.argv[2];
const html = fs.readFileSync(root + "/index.html", "utf8");
const { window, document } = parseHTML(html);
const errs = [];
let hash = "#home";
const store = {};
const loc = { get hash() { return hash; }, set hash(v) { hash = v.startsWith("#") ? v : "#" + v; window.dispatchEvent(new window.Event("hashchange")); }, search: "?preview", href: "http://x/?preview" };
Object.assign(globalThis, { window, document, location: loc, HTMLElement: window.HTMLElement, Event: window.Event,
  localStorage: { getItem(k) { return store[k] ?? null; }, setItem(k, v) { store[k] = v; }, removeItem(k) { delete store[k]; } }, sessionStorage: { getItem() { return null; }, setItem() {}, removeItem() {} },
  scrollTo() {}, matchMedia: () => ({ matches: false, addEventListener() {} }), requestAnimationFrame: (f) => setTimeout(f, 0) });
window.location = loc; window.scrollTo = () => {};
document.getElementById = function (id) { return document.querySelector("#" + String(id).replace(/([^a-zA-Z0-9_-])/g, "\\$1")); };
window.HTMLElement.prototype.scrollIntoView = function () {};
const IP = Object.getPrototypeOf(document.createElement("input"));
Object.defineProperty(IP, "checked", { configurable: true, get() { return this.hasAttribute("checked"); }, set(v) { v ? this.setAttribute("checked", "") : this.removeAttribute("checked"); } });
const SP = Object.getPrototypeOf(document.createElement("select"));
Object.defineProperty(SP, "value", { configurable: true, get() { const o = this.querySelector("option[selected]") || this.querySelector("option"); return o ? (o.getAttribute("value") ?? o.textContent) : ""; } });
const pick = (sel, val) => sel.querySelectorAll("option").forEach((o) => ((o.getAttribute("value") ?? o.textContent) === val ? o.setAttribute("selected", "") : o.removeAttribute("selected")));
process.on("unhandledRejection", (e) => errs.push("rej " + (e.stack || e)));
console.error = (...a) => errs.push("console " + a.map(String).join(" "));
await import(root + "/js/app.js");
const B = await import(root + "/js/backend-preview.js");
const FP = Object.getPrototypeOf(document.createElement("form"));
Object.defineProperty(FP, "elements", { configurable: true, get() { const f = this; return new Proxy({}, { get: (_, k) => f.querySelector(`[name="${String(k)}"]`) }); } });
const dlg = document.getElementById("dlg");
dlg.showModal = function () { setTimeout(() => { if (this.querySelector('form[method="dialog"]')) { this.returnValue = "yes"; this.dispatchEvent(new window.Event("close")); } }, 10); };
dlg.close = function () { this.dispatchEvent(new window.Event("close")); };
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
await wait(400);
const main = () => document.getElementById("main");
const txt = () => main().textContent.replace(/\s+/g, " ");
const chk = (h) => { if (/Something went wrong/.test(txt())) errs.push(h + " page error: " + txt().slice(0, 300)); };
const fire = (el) => el.dispatchEvent(new window.Event("change", { bubbles: true }));
const calls = [];
globalThis.fetch = async (url, opt = {}) => {
  url = String(url); const body = opt.body ? String(opt.body) : ""; calls.push({ url, body });
  const J = (s, d) => ({ ok: s < 300, status: s, json: async () => d });
  const answer = (schema) => { const o = {}; for (const k of Object.keys(schema?.properties || { text: 1 })) o[k] = `AI text for ${k}`; return JSON.stringify(o); };
  if (url.endsWith("/ask")) return J(200, { text: answer(JSON.parse(body).schema) });
  if (url.includes("api.anthropic.com")) return J(200, { content: [{ type: "text", text: answer(JSON.parse(body).output_config?.format?.schema) }], stop_reason: "end_turn" });
  if (url.includes("api.openai.com")) return J(200, { output: [{ type: "message", content: [{ type: "output_text", text: answer({ properties: { text: 1 } }) }] }], status: "completed" });
  if (url.includes("generativelanguage.googleapis.com")) return J(200, { candidates: [{ content: { parts: [{ text: answer({ properties: { text: 1 } }) }] }, finishReason: "STOP" }] });
  return J(404, { error: "Not found." });
};
const sub = (form) => form.dispatchEvent(new window.Event("submit", { bubbles: true, cancelable: true }));
const inp = (el, v) => { el.value = v; el.dispatchEvent(new window.Event("input", { bubbles: true })); };
const ok = (c, m) => { if (!c) errs.push("FAIL " + m); };
const as = async (uid) => { B.previewSwitch(uid); await wait(900); };
const go = async (h) => { loc.hash = h; await wait(700); chk(h); };
const act = async (sel, root = document) => { const el = root.querySelector(sel); ok(el, "no element " + sel); el?.click(); await wait(600); };
const setFiles = (el, files) => Object.defineProperty(el, "files", { configurable: true, value: files });


const fails = { get length() { return errs.filter((e) => e.startsWith("FAIL")).length; }, join: (j) => errs.filter((e) => e.startsWith("FAIL")).join(j) };
B.previewSwitch("u-coach"); await wait(900);
const pl = await B.getPlan("t1");
console.log("t1 formations:", pl?.formations?.length, "| moments:", pl?.formations?.[0]?.moments?.length);
if (pl?.formations?.[0]) {
  pl.formations[0].videos = [{ title: "Formation clip", url: "https://www.youtube.com/watch?v=abcdefghijk" }];
  pl.formations[0].moments = [{ name: "Our goal kick", cell: "0-1", notes: {}, videos: [{ title: "Goal kick clip", url: "https://vimeo.com/123456" }] }, { name: "General play", cell: "1-1", notes: {}, videos: [] }];
  await B.savePlan("t1", pl);
}
B.previewSwitch("u-coach"); await wait(900);
loc.hash = "#teams"; await wait(900);
const tile = main().querySelector("a.team-tile");
ok(tile && /^#plan-/.test(tile.getAttribute("href")), "team tile opens Team Foundations: " + tile?.getAttribute("href"));
loc.hash = "#plan-t1"; await wait(1200);
const tabs = [...document.querySelectorAll("nav.tabs a")].map((a) => a.textContent.trim());
ok(tabs[0] === "Team Foundations" && tabs[1] === "Formations & set pieces" && tabs[2] === "Weekly focus", "tab order: " + tabs.join(" | "));
ok(!main().querySelector("article.lineup") && !main().querySelector(".sp-group-title"), "no lineup or set pieces on Team Foundations");
ok(main().querySelector('a.link-card[href="#shape-t1"]'), "Team Foundations links to the new tab");
loc.hash = "#shape-t1"; await wait(1200);
ok(document.querySelector("nav.tabs a.on")?.textContent.trim() === "Formations & set pieces", "new tab is picked");
ok(!main().querySelector('a.btn[href="#planedit-t1"]'), "a coach of another team sees no Edit");
const card = main().querySelector("article.lineup");
ok(!!card, "lineup card");
if (card) {
  const kids = [...card.children].map((c) => c.id || c.className);
  const vi = kids.indexOf("lineup-videos"), ri = kids.indexOf("role-detail");
  ok(vi === kids.length - 1 && vi > ri, "videos block last in card: " + kids.join(","));
  ok(!card.querySelector(".formation ~ .sec-videos:not(.lineup-videos)"), "no videos near the top");
  ok(!card.querySelector("#phase-note .links"), "no videos in the ball position note");
  console.log("videos block:", card.querySelector("#lineup-videos").textContent.trim().slice(0, 120));
  ok(card.querySelector(".pitch-side > .pitch-wrap + .pitch-aside > .role-filter"), "filter sits to the right of the pitch");
  const items = [...card.querySelectorAll(".role-filter .rf-chip")];
  ok(items.length && items.every((b) => /--rf:#[0-9a-f]{6}/.test(b.getAttribute("style") || "")), "each tick box has a colour");
  ok(card.querySelector(".role-filter .rf-chips + .rf-clear"), "Clear filter under the list");
  console.log("filter list:", items.map((b) => b.querySelector(".rf-abbr").textContent + "=" + b.getAttribute("style").slice(5)).join(" "));
  const mt = card.querySelectorAll(".moment-tabs button");
  ok(/Goal kick clip/.test(main().querySelector("#lineup-videos").textContent), "ball position video shown at the bottom on the first tab");
  for (const b of mt) { b.click(); await wait(300); }
  ok(!/Goal kick clip/.test(main().querySelector("#lineup-videos").textContent) && /Formation clip/.test(main().querySelector("#lineup-videos").textContent), "videos follow the ball position tab");
  console.log("moment tabs:", mt.length, "| videos after last tab:", (main().querySelector("#lineup-videos")?.textContent || "").trim().slice(0, 80));
  const next = main().querySelector("article.lineup")?.nextElementSibling;
  ok(next && next.matches("details.roles-all"), "Read every role comes right after: " + next?.className);
}
console.log(fails.length ? "teamview FAIL\n" + fails.join("\n") : "teamview: all passed");
console.log("ERRORS", JSON.stringify(errs));
process.exit(0);
