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

// Off by default: no Facebook or Instagram anywhere a coach looks
await as("u-coach"); await go("#skills");
ok(!/Facebook|Instagram/i.test(txt()), "skills page names no social sites");
ok(!main().querySelector('[data-id="v9"]'), "facebook sample video hidden");
await go("#coach"); ok(!main().querySelector('a[href="#saves"]'), "no import tile");
await go("#saves"); ok(!/Get your saved posts/.test(txt()), "import page off");
await go("#team-t2"); ok(!/Facebook|Instagram/i.test(txt()), "team page names none");
// Adding an Instagram video is refused, with no site named
await go("#skills");
const add = main().querySelector('[data-action="newVideo"]') || document.querySelector('[data-action="newVideo"]');
ok(add, "add video button"); add?.click(); await wait(400);
const vf = document.querySelector('#dlg form[data-form="video"]');
ok(vf && !/Facebook|Instagram|TikTok/.test(vf.textContent), "add form names none " + (vf?.textContent || "").replace(/\s+/g, " ").slice(0, 200));
if (vf) {
  vf.querySelector("[name=title]").value = "Reel"; vf.querySelector("[name=url]").value = "https://www.instagram.com/reel/XYZ/";
  sub(vf); await wait(500);
  const e = vf.querySelector(".err")?.textContent || "";
  ok(/need an account to watch/.test(e) && !/Instagram/.test(e.replace(/https:\S+/, "")), "refused: " + e);
  vf.querySelector("[name=url]").value = "https://vimeo.com/123456"; sub(vf); await wait(600);
  await go("#skills"); ok(/Reel/.test(txt()), "vimeo allowed");
}
// Admin switches it on in Club settings
await as("u-admin"); await go("#settings");
const sw = main().querySelector('[data-change="setFeature"][data-key="socialLinks"]');
ok(sw && !sw.checked, "switch present and off");
sw.checked = true; fire(sw); await wait(600);
await as("u-coach"); await go("#skills");
ok(main().querySelector('[data-id="v9"]'), "facebook sample shown when on");
await go("#saves"); ok(/Get your saved posts/.test(txt()), "import page on");
// and off again hides them, nothing deleted
await as("u-admin"); await go("#settings");
const sw2 = main().querySelector('[data-change="setFeature"][data-key="socialLinks"]'); sw2.checked = false; fire(sw2); await wait(600);
const all = await B.listVideos(); ok(all.some((v) => v.id === "v9"), "nothing deleted");
await as("u-coach"); await go("#skills"); ok(!main().querySelector('[data-id="v9"]'), "hidden again");
// Examples never show it
console.log(errs.length ? errs.join("\n") : "social: all passed");
process.exit(0);
