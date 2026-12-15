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

const chips = () => [...main().querySelectorAll(".role-filter .rf-chip")];
await as("u-parent"); await go("#shape-t1");
const cs = chips();
ok(main().querySelector(".role-filter .rf-title")?.textContent.includes("Filter positions"), "panel title");
ok(main().querySelector(".role-filter .rf-clear")?.hasAttribute("disabled"), "clear disabled with nothing picked");
ok(cs.length >= 4, "role chips " + cs.map((c) => c.textContent.trim()).join("|"));
console.log("chips:", cs.map((c) => c.textContent.trim()).join(" | "));
const allRoles = main().querySelectorAll("#lineup-wrap .roles-all li, #lineup-wrap .role-card, #lineup-wrap [data-role]").length;
const roleText = () => main().querySelector("#lineup-wrap")?.textContent.replace(/\s+/g, " ") || "";
const before = roleText();
// pick the second chip (first real role)
const first = cs[0]; const abbr = first.dataset.abbr;
first.click(); await wait(400);
ok(main().querySelector(`.rf-chip[data-abbr="${abbr}"]`)?.getAttribute("aria-pressed") === "true", "chip pressed");
ok(/Showing .* \(1 of \d+\)/.test(roleText()), "showing note " + roleText().slice(0, 300));
ok(!main().querySelector(".role-filter .rf-clear").hasAttribute("disabled"), "clear enabled");
ok(main().querySelector(".role-filter.active"), "panel marked active");
ok(main().querySelectorAll("svg.pitch g.pl.dim").length > 0, "others dimmed on pitch");
ok(store["lusc.roleFilter.t1"]?.includes(abbr), "saved for team " + store["lusc.roleFilter.t1"]);
// add a second role
const second = chips()[1]; second.click(); await wait(400);
const sel = JSON.parse(store["lusc.roleFilter.t1"] || "[]");
ok(sel.length === 2, "two roles " + JSON.stringify(sel));
const dimTwo = main().querySelectorAll("svg.pitch g.pl.dim").length;
// tap again removes
chips().find((c) => c.dataset.abbr === abbr).click(); await wait(400);
ok(JSON.parse(store["lusc.roleFilter.t1"] || "[]").length === 1, "tap again removes");
ok(main().querySelectorAll("svg.pitch g.pl.dim").length > dimTwo, "more dimmed after removing one");
// clear with the Clear filter button
main().querySelector(".role-filter .rf-clear").click(); await wait(400);
ok(main().querySelectorAll("svg.pitch g.pl.dim").length === 0, "all roles clears dim");
ok(chips().every((c) => c.getAttribute("aria-pressed") === "false"), "nothing pressed after clear");
ok(roleText() === before, "back to same text as before");
// survives a reload of the page
chips()[0].click(); await wait(300);
await go("#home"); await go("#shape-t1");
ok(chips()[0].getAttribute("aria-pressed") === "true", "kept after leaving and coming back");
// other team is not affected
await as("u-coach"); await go("#shape-t2");
ok(!main().querySelector('.rf-chip[aria-pressed="true"]'), "other team unaffected");
// bad stored value is ignored
store["lusc.roleFilter.t2"] = "{not json"; await go("#home"); await go("#shape-t2");
chk("bad store");
// the moment tabs still work with a filter on
const tabs = main().querySelectorAll("#lineup-wrap .moment-tabs button");
if (tabs.length > 1 && chips()[0]) { chips()[0].click(); await wait(300); tabs[1].click(); await wait(300); ok(main().querySelector(".role-filter"), "filter stays after tab switch"); }
// The shape editor has the same filter, in its own panel, apart from the position buttons
await as("u-coach2"); await go("#planedit-t1"); await wait(400);
const ed = () => document.getElementById("shape-ed");
ok(ed()?.querySelector(".role-filter"), "filter in editor");
ok(ed()?.querySelector(".pitch-side > .pitch-wrap + .role-filter") && !ed()?.querySelector(".role-chips .rf-chip"), "editor filter sits beside the pitch, apart from the position buttons");
const rows = () => [...ed().querySelectorAll(".moment-row")];
const total = rows().length;
const lbE = [...ed().querySelectorAll(".role-filter .rf-chip")].find((c) => c.dataset.abbr === "LB") || ed().querySelector(".role-filter .rf-chip");
lbE.click(); await wait(400);
if (total) ok(rows().filter((r) => !r.hasAttribute("hidden")).length < total, "instructions filtered in editor");
ok(ed().querySelectorAll("svg.pitch g.pl.dim").length > 0, "editor pitch dimmed");
ok(ed().querySelectorAll(".role-chips .role-chip").length >= 7, "position buttons all still there");
ed().querySelector(".role-filter .rf-clear").click(); await wait(400);
ok(ed().querySelectorAll("svg.pitch g.pl.dim").length === 0 && rows().every((r) => !r.hasAttribute("hidden")), "editor clear");
console.log(errs.length ? errs.join("\n") : "rolefilter: all passed");
process.exit(0);
