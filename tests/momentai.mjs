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
const shape = () => document.getElementById("shape-ed");
const chips = () => [...shape().querySelectorAll(".role-chip[data-key]")];
async function nameAt(i, name) { // pick the i-th player and type a child's name
  const c = chips()[i]; if (!c.classList.contains("on")) { c.click(); await wait(100); }
  inp(shape().querySelector("[data-kid]"), name); await wait(30);
  return c.dataset.key;
}
// Club AI on
B.previewSwitch("u-admin"); await wait(900);
await B.saveAiConfig({ enabled: true, url: "https://lusc-club-ai.cuong.workers.dev", coachDay: 0, clubDay: 0, clubMonth: 0 });
B.previewSwitch("u-coach"); await wait(900);
loc.hash = "#planedit-t2"; await wait(1000); chk("planedit");
const want = (c, m) => { if (!c) errs.push(m); };
const P = () => shape().querySelector('[data-ai-panel="moment"]');
want(!!P(), "no AI panel in the ball position editor");
const kGK = await nameAt(0, "Johnny");
const boxes = () => [...shape().querySelectorAll('.moment-edit textarea[data-bind*=".moments.0.notes."]')];
const nPlayers = boxes().length;
want(nPlayers >= 7, "too few player boxes: " + nPlayers);
// existing text in one box is kept and sent along
inp(boxes()[1], "Stay wide. Johnny shouts.");
inp(P().querySelector(".ai-ask"), "Johnny presses high and our defenders hold the line");
P().querySelector("[data-action=aiSend]").click(); await wait(1000);
const asks = calls.filter((c) => c.url.endsWith("/ask"));
want(asks.length === 1, "asks: " + asks.length);
const body = asks.at(-1)?.body || "";
want(!/johnny/i.test(body), "child's name sent to the AI");
const req = JSON.parse(body);
const keys = Object.keys(req.schema.properties).filter((k) => k.startsWith("n_"));
want(keys.length === nPlayers, `schema boxes ${keys.length} vs ${nPlayers}`);
want(/% across from the left/.test(req.user) && /The coach has placed the players like this/.test(req.user), "positions not described");
want(/Write the text for every player's box/.test(req.user), "fill-all instruction missing");
want(/Ball position|goal kick|Our /i.test(req.user), "ball position name missing");
console.log("prompt start:", req.user.slice(0, 700));
const props = [...P().querySelectorAll(".ai-prop")];
want(props.length === nPlayers, "suggestions " + props.length);
want(/1 child's name was taken out|children's names were taken out/.test(P().textContent), "no names-removed note");
P().querySelector("[data-action=aiUseAll]").click(); await wait(200);
want(boxes().every((b) => /^AI text for n_/.test(b.value)), "boxes not filled: " + boxes().map((b) => b.value).join("|"));
// dragging a player redraws the editor, but the suggestions stay for this ball position
chips()[2].click(); await wait(100);
want(P() && P().querySelectorAll(".ai-prop").length === nPlayers, "suggestions lost on redraw");
// another ball position starts fresh
shape().querySelector('[data-action="edMoment"][data-i="1"]').click(); await wait(150);
want(P() && !P().querySelector(".ai-prop"), "suggestions carried to another ball position");
want(!shape().querySelector('.moment-edit textarea[data-bind*=".moments.1.notes."]')?.value?.startsWith("AI text"), "wrong ball position filled");
// "Any square" has no panel
shape().querySelector('[data-action="edMoment"][data-i="-1"]').click(); await wait(150);
want(!P(), "panel shown for any square");
// save and check
const form = main().querySelector("form[data-form=planEdit]");
form.dispatchEvent(new window.Event("submit", { bubbles: true, cancelable: true })); await wait(1300);
const plan = await B.getPlan("t2");
const notes = plan.formations[0].moments[0].notes;
want(notes.gk === "AI text for n_gk", "saved gk note: " + notes.gk);
want(Object.values(notes).length === nPlayers, "saved notes " + Object.values(notes).length);
want(!/johnny/i.test(JSON.stringify(plan)), "name in plan");
want(!plan.formations[0].moments[1].notes || !Object.values(plan.formations[0].moments[1].notes).some((v) => /AI text/.test(v)), "moment 1 touched");
console.log("ERRORS", errs);
process.exit(0);
