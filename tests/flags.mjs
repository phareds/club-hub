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

const radio = (form, v) => { form.querySelectorAll("[name=reason]").forEach((r) => (r.checked = r.value === v)); };
// Admin: reminder on sign-in about the sample flag
await as("u-admin"); await go("#home");
ok(main().querySelector(".mod-remind"), "reminder strip on home " + txt().slice(0, 120));
ok(/1 flagged video is waiting/.test(txt()), "reminder text");
await go("#admin");
ok(/Flagged videos \(1\)/.test(txt()), "admin card count");
await go("#flags");
ok(!main().querySelector(".mod-remind"), "no strip on flags page");
ok(/Waiting for review \(1\)/.test(txt()) && /The link doesn't work/.test(txt()) && /opens a search page/.test(txt()), "flag shown " + txt().slice(0, 500));
ok(!/u-parent|Parent/.test(main().querySelector(".flag-card")?.textContent || ""), "no name on flag");
// Parent flags another video
await as("u-parent"); await go("#skills");
const v3btn = main().querySelector('[data-action="watch"][data-id="v3"]');
ok(v3btn, "watch v3"); v3btn?.click(); await wait(400);
const fbtn = document.querySelector('#dlg [data-action="flagVideo"]'); ok(fbtn, "flag button in watch view"); fbtn?.click(); await wait(400);
let ff = document.querySelector('#dlg form[data-form="flagVideo"]'); ok(ff, "flag form");
sub(ff); await wait(400); ok(/pick why/.test(ff.querySelector(".err")?.textContent || ""), "reason required");
radio(ff, "children"); ff.querySelector("[name=note]").value = "Swearing at 1:20"; sub(ff); await wait(600);
ok(!main().querySelector('[data-action="watch"][data-id="v3"]'), "flagged video hidden for the flagger");
ok(!main().querySelector('[data-action="watch"][data-id="v5"]'), "earlier flagged v5 hidden for the flagger too");
// Coach still sees v3
await as("u-coach"); await go("#skills");
ok(main().querySelector('[data-action="watch"][data-id="v3"]'), "others still see v3");
// Admin: now 2 waiting; hide v3 for 7 days
await as("u-admin"); await go("#flags");
ok(/Waiting for review \(2\)/.test(txt()), "two waiting " + txt().slice(0, 200));
ok(/Not suitable for children: Swearing at 1:20/.test(txt()), "reason and note");
let hf = [...main().querySelectorAll('form[data-form="modHide"]')].find((f) => f.dataset.id === "v3");
pick(hf.querySelector("select"), "7"); sub(hf); await wait(800);
ok(/Hidden \(1\)/.test(txt()) && /7 days left/.test(txt()), "hidden 7 days " + txt().slice(0, 600));
await as("u-coach"); await go("#skills");
ok(!main().querySelector('[data-action="watch"][data-id="v3"]'), "hidden from everyone");
// Hiding more than 30 days refused by backend
await as("u-admin");
let threw = false; try { await B.hideVideo("v1", 90); } catch { threw = true; }
const hv = await B.listHiddenVideos(); const v1h = hv.find((h) => h.id === "v1");
ok(!v1h || (v1h.hiddenUntil.seconds - Date.now() / 1000) <= 30 * 86400, "max 30 days");
if (v1h) await B.reinstateVideo("v1", []);
// Overdue: pretend days are up
await go("#flags");
await act('[data-action="modAgePreview"][data-id="v3"]'); await go("#home");
ok(main().querySelector(".mod-remind.overdue") && /reached the end of its 30 days/.test(txt()), "overdue reminder " + txt().slice(0, 200));
await go("#flags");
ok(main().querySelector(".flag-card.overdue") && /stays hidden until you delete it or put it back/.test(txt()), "overdue card");
// Put it back
await act('.flag-card.overdue [data-action="modReinstate"]');
ok(/Hidden \(0\)/.test(txt()), "unhidden " + txt().slice(0, 300));
await as("u-coach"); await go("#skills");
ok(main().querySelector('[data-action="watch"][data-id="v3"]'), "v3 back for everyone");
// Admin keeps v5 (clears flags)
await as("u-admin"); await go("#flags");
await act('[data-action="modReinstate"][data-id="v5"]');
ok(/Waiting for review \(0\)/.test(txt()), "flags cleared " + txt().slice(0, 300));
ok(!document.querySelector(".mod-remind"), "no reminder now");
// Flag then delete for good
await as("u-coach"); await go("#skills");
main().querySelector('[data-action="watch"][data-id="v4"]').click(); await wait(400);
document.querySelector('#dlg [data-action="flagVideo"]').click(); await wait(400);
ff = document.querySelector('#dlg form[data-form="flagVideo"]'); radio(ff, "notSoccer"); sub(ff); await wait(600);
await as("u-admin"); await go("#flags");
await act('[data-action="modRemove"][data-id="v4"]');
ok(/Waiting for review \(0\)/.test(txt()), "deleted for good");
await go("#skills"); ok(!main().querySelector('[data-action="watch"][data-id="v4"]'), "v4 gone");
// Signed out: no flag button
await as(""); await go("#skills");
const anyWatch = main().querySelector('[data-action="watch"]');
if (anyWatch) { anyWatch.click(); await wait(400); ok(!document.querySelector('#dlg [data-action="flagVideo"]'), "no flag when signed out"); }
// Non-admin can't open #flags
await as("u-coach"); await go("#flags"); ok(!/Waiting for review/.test(txt()), "coach can't see flags");
// non-admin backend calls refused
let r = false; try { await B.listFlags(); } catch { r = true; } ok(r, "listFlags refused for coach");
console.log(errs.length ? errs.join("\n") : "flags: all passed");
process.exit(0);
