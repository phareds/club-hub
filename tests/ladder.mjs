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

const yr = new Date().getFullYear();
// On by default: parents see the tab and the friendly message
await as("u-parent"); await go("#team-t1");
ok(main().querySelector('a[href="#ladder-t1"]'), "parent sees ladder tab");
await go("#ladder-t1");
ok(/No ladder yet for/.test(txt()) && /isn't available yet/.test(txt()), "friendly message " + txt().slice(0, 300));
ok(!main().querySelector('form[data-form="ladder"]'), "parent can't edit");
ok(main().querySelector(`[data-action="ladderYear"][data-year="${yr - 1}"]`), "last season's year button");
await act(`[data-action="ladderYear"][data-year="${yr - 1}"]`);
const a = main().querySelector(".ladder-card a.btn");
ok(a && a.getAttribute("target") === "_blank" && /noopener/.test(a.getAttribute("rel")) && /PlayHQ/.test(txt()), "open button for last season");
// Coach of another team can't edit t1
await as("u-coach"); await go("#ladder-t1"); ok(!main().querySelector('form[data-form="ladder"]'), "other coach can't edit");
// Team's coach adds this season's link
await as("u-coach2"); await go("#ladder-t1");
let f = main().querySelector('form[data-form="ladder"]'); ok(f, "coach sees form");
f.querySelector("[name=url]").value = "http://fv.dribl.com/ladders/x"; sub(f); await wait(700);
ok(/start with https/.test(main().querySelector('form[data-form="ladder"] .err')?.textContent || ""), "http refused");
f = main().querySelector('form[data-form="ladder"]');
f.querySelector("[name=url]").value = "https://fv.dribl.com/ladders/?season=abc&competition=def";
f.querySelector("[name=note]").value = "We're in Division 2 <img src=x onerror=alert(1)>";
sub(f); await wait(900);
const got = await B.listLadders("t1");
ok(got.some((l) => l.year === yr && /dribl/.test(l.url)), "saved " + JSON.stringify(got));
ok(/Open the live ladder/.test(txt()) && /Dribl doesn't let other websites/.test(txt()), "shows dribl button");
ok(!main().querySelector(".ladder-card img"), "note escaped");
// Remove
await act(`[data-action="deleteLadder"][data-year="${yr}"]`); await wait(300);
ok(!(await B.listLadders("t1")).some((l) => l.year === yr), "removed");
ok(/No ladder yet/.test(txt()), "back to message");
// Next season's link
f = main().querySelector('form[data-form="ladder"]');
f.querySelector("[name=year]").value = String(yr + 1); f.querySelector("[name=url]").value = "https://www.playhq.com/next"; sub(f); await wait(900);
ok((await B.listLadders("t1")).some((l) => l.year === yr + 1), "next season saved");
ok(main().querySelector(`[data-action="ladderYear"][data-year="${yr + 1}"][aria-pressed="true"]`), "shows next season");
// Switch off: tab gone, nothing deleted
await as("u-admin"); await go("#settings");
const c = main().querySelector('[data-key="ladder"]'); c.checked = false; fire(c); await wait(700);
await as("u-parent"); await go("#team-t1"); ok(!main().querySelector('a[href="#ladder-t1"]'), "tab hidden when off");
await go("#ladder-t1"); ok(/isn't switched on/.test(txt()), "off page");
ok((await B.listLadders("t1")).length >= 2, "nothing deleted");
console.log("ERRORS", JSON.stringify(errs, null, 1));
process.exit(0);
