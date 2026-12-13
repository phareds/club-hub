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
B.previewSwitch("u-coach"); await wait(900);
const AI = await import(root + "/js/ai.js");
Object.assign(globalThis.navigator ||= {}, {});
let clip = ""; globalThis.navigator.clipboard = { writeText: async (t) => { clip = t; } };
B.previewSwitch("u-coach"); await wait(900);
loc.hash = "#coach"; await wait(500); console.log("tiles", [...main().querySelectorAll(".coach-tile strong")].map((x) => x.textContent).join(" | "));
const calls = [];
globalThis.fetch = async (url, opt = {}) => {
  url = String(url); const body = opt.body ? JSON.parse(opt.body) : null; calls.push({ url, auth: opt.headers?.Authorization, body });
  const J = (s, d) => ({ ok: s < 300, status: s, json: async () => d });
  if (url.endsWith("/usage")) return J(200, globalThis.USAGE || { day: "2026-12-13", month: "2026-12", mine: 1, coachDay: null, club: 4, clubDay: null, clubMonthUsed: 4, clubMonth: null });
  if (url.endsWith("/ask")) {
    const s = body.schema;
    if (!s) return J(200, { text: "Play (10 min): 3v3." });
    if (s.properties.text) return J(200, { text: JSON.stringify({ text: "Changed text from the AI." }) });
    const out = {}; for (const k of Object.keys(s.properties)) out[k] = k === "summary" ? "I filled in the boxes you talked about." : globalThis.EMPTYAI ? "" : `AI text for ${k}`;
    return J(200, { text: JSON.stringify(out) });
  }
  return J(404, { error: "Not found." });
};
const sub = (form) => form.dispatchEvent(new window.Event("submit", { bubbles: true, cancelable: true }));
const inp = (el, v) => { el.value = v; el.dispatchEvent(new window.Event("input", { bubbles: true })); };
// coach before Club AI: no AI panels
loc.hash = "#planedit-t2"; await wait(700); console.log("coach no club: panels", main().querySelectorAll("[data-ai-panel]").length);
// parent can't see admin card or settings
B.previewSwitch("u-parent"); await wait(900); loc.hash = "#ai-settings"; await wait(500); console.log("parent ai-settings:", txt().includes("AI settings") && txt().includes("Which AI") ? "SHOWN (bad)" : "not shown");
// admin sets up Club AI
B.previewSwitch("u-admin"); await wait(900);
loc.hash = "#admin"; await wait(800); chk("#admin");
let cf = () => main().querySelector("form[data-form=clubAI]");
console.log("admin card:", cf().querySelector("h2").textContent, "| limit boxes", [...cf().querySelectorAll("input[type=number]")].map((i) => `${i.name}=${JSON.stringify(i.value)}/${i.getAttribute("placeholder")}`).join(" "));
cf().querySelector("[name=enabled]").checked = true; sub(cf()); await wait(500);
console.log("on without url err:", cf().querySelector(".err").textContent);
cf().querySelector("[name=url]").value = "https://lusc-club-ai.cuong.workers.dev/";
for (const [n, v] of [["coachDay", "600"], ["clubDay", "5001"], ["clubMonth", "100001"], ["coachDay", "2.5"], ["clubDay", "-1"]]) {
  for (const x of ["coachDay", "clubDay", "clubMonth"]) cf().querySelector(`[name=${x}]`).value = "";
  cf().querySelector(`[name=${n}]`).value = v; sub(cf()); await wait(400); console.log(`${n}=${v} err:`, cf().querySelector(".err").textContent);
}
for (const x of ["coachDay", "clubDay", "clubMonth"]) cf().querySelector(`[name=${x}]`).value = "";
sub(cf()); await wait(800);
console.log("saved no limits:", JSON.stringify(await B.getAiConfig()), "| toast", document.getElementById("toast").textContent);
console.log("boxes show No limit set:", [...cf().querySelectorAll("input[type=number]")].every((i) => i.value === "" && i.getAttribute("placeholder") === "No limit set"));
cf().querySelector("[name=coachDay]").value = "20"; cf().querySelector("[name=clubMonth]").value = "3000"; sub(cf()); await wait(800);
console.log("saved limits:", JSON.stringify(await B.getAiConfig()), "| boxes", cf().querySelector("[name=coachDay]").value, JSON.stringify(cf().querySelector("[name=clubDay]").value), cf().querySelector("[name=clubMonth]").value);
globalThis.USAGE = { day: "2026-12-13", month: "2026-12", mine: 1, coachDay: 20, club: 4, clubDay: null, clubMonthUsed: 40, clubMonth: 3000 };
cf().querySelector("[data-action=clubCheck]").click(); await wait(600);
console.log("check:", (txt().match(/The helper is working.{0,140}/) || ["?"])[0], "|", calls.at(-1).url, calls.at(-1).auth);
globalThis.USAGE = { day: "2026-12-13", mine: 1, perCoach: 15, club: 4, perDay: 150 };
cf().querySelector("[data-action=clubCheck]").click(); await wait(600);
console.log("old helper check:", (txt().match(/The helper answered, but.{0,60}/) || ["?"])[0]);
globalThis.USAGE = { day: "2026-12-13", month: "2026-12", mine: 1, coachDay: 500, club: 4, clubDay: 5000, clubMonthUsed: 40, clubMonth: 100000, hardLimits: true };
cf().querySelector("[data-action=clubCheck]").click(); await wait(600);
console.log("hard limits check:", (txt().match(/The helper is working.{0,120}/) || ["?"])[0]);
// back to no limit, for the rest
for (const x of ["coachDay", "clubDay", "clubMonth"]) cf().querySelector(`[name=${x}]`).value = "";
sub(cf()); await wait(800);
// coach uses Club AI
B.previewSwitch("u-coach"); await wait(900);
loc.hash = "#ai-settings"; await wait(500); console.log("coach settings:", (txt().match(/Club AIPaid for by the club.{0,40}/) || ["?"])[0], "|", (txt().match(/No daily limit is set.{0,40}/) || ["?"])[0]);
loc.hash = "#me"; await wait(500); console.log("me card:", (txt().match(/You're using Club AI.{0,60}/) || ["?"])[0]);
// plan editor: the season panel and the positions panel
loc.hash = "#planedit-t2"; await wait(900); chk("planedit");
const panels = [...main().querySelectorAll("[data-ai-panel]")].map((p) => p.dataset.aiPanel);
console.log("panels:", panels.join(","), "| old season box gone:", !/Plan the season with/.test(txt()), "| old buttons", main().querySelectorAll("[data-action=aiHelp]").length);
const P = (id) => main().querySelector(`[data-ai-panel="${id}"]`);
console.log("mic hint (no speech api here):", (P("season").textContent.replace(/\s+/g, " ").match(/To speak instead of typing.{0,60}/) || ["?"])[0], "| mic button", !!P("season").querySelector("[data-action=aiMic]"));
P("season").querySelector("[data-action=aiSend]").click(); await wait(300);
console.log("empty send toast:", document.getElementById("toast").textContent);
const before = JSON.stringify(await B.getPlan("t2"));
const goalsBefore = main().querySelector('[data-bind="goals"]').value;
inp(P("season").querySelector(".ai-ask"), "We want lots of passing. Parents can help at home. Our keeper talks to the defenders.");
P("season").querySelector("[data-action=aiSend]").click(); await wait(900);
const sAsk = calls.filter((c) => c.url.endsWith("/ask")).at(-1);
console.log("season schema keys:", Object.keys(sAsk.body.schema.properties).join(","));
console.log("season prompt:", sAsk.body.user.slice(0, 220).replace(/\n/g, " | "), "| teamId", sAsk.body.teamId);
const props = () => [...P("season").querySelectorAll(".ai-prop")];
console.log("proposals:", props().length, "| first", props()[0]?.querySelector("label").firstChild.textContent, "| summary", (P("season").textContent.match(/I filled in the boxes you talked about\./) || ["?"])[0]);
console.log("nothing changed yet:", main().querySelector('[data-bind="goals"]').value === goalsBefore, "| plan unsaved", JSON.stringify(await B.getPlan("t2")) === before);
// edit a proposal, then use it
const gi = props().findIndex((x) => /What we'll work on/.test(x.textContent));
inp(props()[gi].querySelector(".ai-prop-text"), "Edited by the coach");
props()[gi].querySelector("[data-action=aiUse]").click(); await wait(200);
console.log("use it:", main().querySelector('[data-bind="goals"]').value, "| marked", props()[gi].classList.contains("used"), "| still unsaved", JSON.stringify(await B.getPlan("t2")) === before);
// ask AI to change one
props()[0].querySelector("[data-action=aiRedo]").click(); await wait(100);
P("season").querySelector("[data-action=aiRedoSend]").click(); await wait(200); console.log("redo empty toast:", document.getElementById("toast").textContent);
inp(P("season").querySelector(".ai-redo-text"), "Shorter please");
P("season").querySelector("[data-action=aiRedoSend]").click(); await wait(800);
const rAsk = calls.filter((c) => c.url.endsWith("/ask")).at(-1);
console.log("redo prompt has change:", rAsk.body.user.includes("Shorter please"), "| schema", Object.keys(rAsk.body.schema.properties).join(","), "| new text", props()[0].querySelector(".ai-prop-text").value);
// discard one, then use all
const n0 = props().length; props().at(-1).querySelector("[data-action=aiDrop]").click(); await wait(100);
console.log("discard:", n0, "->", props().length);
P("season").querySelector("[data-action=aiUseAll]").click(); await wait(300);
const roleKey = main().querySelector(".role-edit").dataset.roleFocus;
console.log("use all: message", main().querySelector('[data-bind="message"]').value, "| role", main().querySelector(`[data-bind$=".roles.${roleKey}.text"]`).value, "| toast", document.getElementById("toast").textContent);
// change all of them
inp(P("season").querySelector(".ai-revise"), "Make it simpler");
P("season").querySelector("[data-action=aiSend][data-revise]").click(); await wait(900);
const vAsk = calls.filter((c) => c.url.endsWith("/ask")).at(-1);
console.log("revise prompt:", vAsk.body.user.includes("Your earlier suggestions") && vAsk.body.user.includes("Make it simpler"), "| proposals", props().length);
// the AI suggests nothing
globalThis.EMPTYAI = true; P("season").querySelector("[data-action=aiSend]:not([data-revise])").click(); await wait(800); globalThis.EMPTYAI = false;
console.log("empty answer:", (P("season").textContent.match(/The AI didn't suggest anything.{0,30}/) || ["?"])[0]);
// error from the helper
const realFetch = globalThis.fetch; globalThis.fetch = async (u, o) => (String(u).endsWith("/ask") ? { ok: false, status: 429, json: async () => ({ error: "The club has used all of this month's Club AI requests. They reset on the 1st." }) } : realFetch(u, o));
P("season").querySelector("[data-action=aiSend]:not([data-revise])").click(); await wait(800); globalThis.fetch = realFetch;
console.log("error shown:", P("season").querySelector(".err")?.textContent);
// positions panel
inp(P("roles").querySelector(".ai-ask"), "Defenders stay goal side.");
P("roles").querySelector("[data-action=aiSend]").click(); await wait(900);
const roAsk = calls.filter((c) => c.url.endsWith("/ask")).at(-1);
console.log("roles schema:", Object.keys(roAsk.body.schema.properties).join(","));
P("roles").querySelector("[data-action=aiUseAll]").click(); await wait(200);
// save keeps it all
sub(main().querySelector("form[data-form=planEdit]")); await wait(1200);
const saved = await B.getPlan("t2");
console.log("saved:", saved.formations[0].notes, "|", saved.formations[0].roles[roleKey]?.text, "|", saved.goals.slice(0, 30), "| hash", loc.hash);
// week form panel
loc.hash = "#team-t2"; await wait(800);
main().querySelector("[data-action=newWeek]").click(); await wait(400);
const wf = () => document.querySelector("form[data-form=week]");
console.log("week panel:", !!wf().querySelector('[data-ai-panel="week"]'), "| first focus is the date:", document.activeElement?.name);
inp(wf().querySelector(".ai-ask"), "Tuesday dribbling, Thursday passing, then a game.");
wf().querySelector("[data-action=aiSend]").click(); await wait(900);
const wAsk = calls.filter((c) => c.url.endsWith("/ask")).at(-1);
console.log("week schema:", Object.keys(wAsk.body.schema.properties).join(","));
wf().querySelector("[data-action=aiUseAll]").click(); await wait(300);
console.log("week rows now:", wf().querySelectorAll(".session-edit").length, "| s3 focus", wf().querySelectorAll("[name=sf]")[2]?.value, "| title", wf().querySelector("[name=title]").value, "| notes", wf().querySelector("[name=notes]").value);
sub(wf()); await wait(900);
const wk = (await B.listWeeks("t2")).find((w) => w.title === "AI text for title");
console.log("week saved:", !!wk, wk?.sessions?.length, wk?.notes);
// drill / session plan form panel
loc.hash = "#library"; await wait(800);
document.querySelector("[data-action=libAdd]")?.click() ?? main().querySelector("[data-action=libAdd]").click(); await wait(400);
const lf = () => document.querySelector("form[data-form=libItem]");
console.log("lib panel:", !!lf()?.querySelector('[data-ai-panel="lib"]'));
await B.saveLineup("t2", [{ gk: "Johnny" }]);
inp(lf().querySelector(".ai-ask"), "A 1v1 dribbling game with gates for 8 players. Johnny can demo it. Make it harder with a defender.");
lf().querySelector("[data-action=aiSend]").click(); await wait(900);
const lAsk = calls.filter((c) => c.url.endsWith("/ask")).at(-1);
console.log("lib schema:", Object.keys(lAsk.body.schema.properties).join(","), "| Johnny sent?", JSON.stringify(lAsk.body).includes("Johnny"), "| drill about:", /drill for the club/.test(JSON.stringify(lAsk.body)));
lf().querySelector("[data-action=aiUseAll]").click(); await wait(300);
console.log("lib boxes:", ["title", "setup", "steps", "points"].map((n) => lf().querySelector(`[name=${n}]`).value).join(" | "));
lf().querySelector("[name=skill] option[value=dribbling]").setAttribute("selected", ""); sub(lf()); await wait(900);
console.log("lib saved:", !!(await B.listLibrary()).find((x) => x.title === "AI text for title"));
// parent: no AI on anything
B.previewSwitch("u-parent"); await wait(900); loc.hash = "#team-t1"; await wait(600); console.log("parent panels:", main().querySelectorAll("[data-ai-panel]").length, "| parent can open week form?", !!main().querySelector("[data-action=newWeek]"));
// switched off
B.previewSwitch("u-admin"); await wait(900); loc.hash = "#admin"; await wait(700);
cf().querySelector("[name=enabled]").checked = false; sub(cf()); await wait(800);
B.previewSwitch("u-coach"); await wait(900); loc.hash = "#planedit-t2"; await wait(600); console.log("after off: panels", main().querySelectorAll("[data-ai-panel]").length);
console.log("ERRORS", JSON.stringify(errs));
process.exit(0);
