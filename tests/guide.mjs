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
const app = () => main().textContent.replace(/\s+/g, " ");
const dtxt = () => dlg.textContent.replace(/\s+/g, " ");
const act = (sel) => { const el = (sel.startsWith("[") || sel.startsWith(".") || sel.startsWith("#") ? document : main()).querySelector(sel); if (!el) { errs.push("missing " + sel); return null; } el.click(); return el; };
const steps = () => [...main().querySelectorAll(".guide-step")].map((s) => `${s.id.replace("guide-step-", "")}=${s.querySelector(".g-badge").textContent}`).join(" ");
// a browser with speech to text, so the microphone buttons show
window.SpeechRecognition = class { start() {} stop() {} abort() {} };
B.previewSwitch("u-admin"); await wait(900);
await B.saveAiConfig({ enabled: true, url: "https://lusc-club-ai.cuong.workers.dev", coachDay: 0, clubDay: 0, clubMonth: 0 });
await B.saveLineup("t1", [{ gk: "Johnny" }]);
B.previewSwitch("u-coach2"); await wait(900);

// ---- home page notice and the coach tile ----
loc.hash = "#home"; await wait(900); chk("home");
console.log("notice:", (app().match(/Getting started: \d of 3 done Next: [A-Za-z ,]+?(?= Continue| Start)/) || ["NONE"])[0]);
loc.hash = "#coach"; await wait(600);
console.log("coach tile:", !!main().querySelector('a[href="#guide-t1"]'));

// ---- the guide ----
loc.hash = "#guide-t1"; await wait(900); chk("guide");
console.log("guide:", steps(), "|", (app().match(/\d of 3 done/) || ["?"])[0]);
act('[data-action="guideSkip"][data-step="months"]'); await wait(500);
console.log("after skip:", steps());
act('[data-action="guideUnskip"][data-step="months"]'); await wait(500);
console.log("after back:", steps(), "| stored:", store["lusc-guide"]);
console.log("weeks step: library link", !!main().querySelector('#guide-step-weeks a[href="#library"]'), (main().querySelector('#guide-step-weeks a[href="#library"]')?.textContent || "").trim(), "| add week", !!main().querySelector('#guide-step-weeks [data-action="newWeek"]'));

// step 1: months
act('[data-action="guideGo"][data-step="months"]'); await wait(1000); chk("planedit");
console.log("editor:", loc.hash, "| back link", !!main().querySelector('.back-guide a[href="#guide-t1"]'), "| months", main().querySelectorAll(".month-edit").length,
  [...main().querySelectorAll(".month-edit legend")].map((l) => l.textContent).join(", "));
console.log("months AI panel:", !!main().querySelector('[data-ai-panel="months"]'), "| mic:", !!main().querySelector('[data-ai-panel="months"] [data-action="aiMic"]'));
act('[data-action="monthAdd"][data-where="after"]'); await wait(600);
act('[data-action="monthAdd"][data-where="before"]'); await wait(600);
console.log("added:", [...main().querySelectorAll(".month-edit legend")].map((l) => l.textContent.slice(0, 3)).join(","));
act('.month-edit:first-of-type [data-action="monthRemove"]'); await wait(600);
console.log("after remove:", main().querySelectorAll(".month-edit").length);
// ask AI for the months (no names sent)
inp(main().querySelector('.ai-ask[data-panel="months"]'), "March Johnny learns ball mastery, April is passing");
act('[data-action="aiSend"][data-panel="months"]'); await wait(900);
const sent = calls.filter((c) => c.url.endsWith("/ask")).at(-1)?.body || "";
console.log("AI asked:", calls.filter((c) => c.url.endsWith("/ask")).length, "| has Johnny:", /Johnny/.test(sent), "| keys:", (sent.match(/m\d+focus/g) || []).length, "| props:", main().querySelectorAll('[data-ai-panel="months"] .ai-prop').length);
act('[data-ai-panel="months"] [data-action="aiUse"][data-i="0"]'); await wait(200);
console.log("used:", main().querySelector('[data-bind="months.0.focus"]').value);
inp(main().querySelector('[data-bind="months.1.notes"]'), "Passing in triangles");
sub(main().querySelector("form[data-form=planEdit]")); await wait(1200);
console.log("saved, back to:", loc.hash, "|", steps());
const pl = await B.getPlan("t1");
console.log("saved months:", JSON.stringify(pl.months));
loc.hash = "#plan-t1"; await wait(800);
console.log("plan view:", (app().match(/The season, month by month.{0,120}/) || ["NONE"])[0]);
// this month on the team page
const now = new Date(); const ym = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
await B.savePlan("t1", { ...pl, months: [...pl.months, { month: ym, focus: "Having fun", notes: "" }] });
B.previewSwitch("u-coach2"); await wait(900);
loc.hash = "#team-t1"; await wait(900);
console.log("team page this month:", (app().match(/This month.{0,80}/) || ["NONE"])[0], "| at home section:", /Train at home \d playlist/.test(app()));

// step 2 from the guide: add a week
loc.hash = "#guide-t1"; await wait(800);
console.log("week form has library pick:", (act('#guide-step-weeks [data-action="newWeek"]'), await wait(400), !!dlg.querySelector("form[data-form=week]")), /drill|session plan/i.test(dtxt()));
act('[data-action="closeDialog"]'); await wait(200);

// ---- Train at home ----
loc.hash = "#athome-t1"; await wait(800); chk("athome");
console.log("tab on:", main().querySelector(".tabs a.on")?.textContent, "| lists:", main().querySelectorAll(".home-list").length, "| look for:", main().querySelectorAll(".look-for").length, "| edit:", !!main().querySelector('[data-action="editHome"]'));
act('[data-action="newHome"]'); await wait(300);
const hf = () => dlg.querySelector("form[data-form=home]");
console.log("form:", !!hf(), "| privacy line:", /Only this team's coaches and parents can see this playlist\. Please keep children's names out of it\./.test(dtxt()), "| mics:", hf().querySelectorAll('[data-action="aiMic"]').length);
hf().querySelector("[name=title]").value = "Passing at home";
act('[data-action="homeFromPlaylist"]'); await wait(100);
console.log("playlist box shown:", !hf().querySelector(".home-pl").hidden);
hf().querySelector("[name=plurl]").value = "not a link";
act('[data-action="homePlaylistGo"]'); await wait(300);
console.log("bad link:", hf().querySelector(".home-pl-status").textContent);
hf().querySelector("[name=plurl]").value = "https://www.youtube.com/playlist?list=PLabcdefghijk12345";
act('[data-action="homePlaylistGo"]'); await wait(900);
console.log("import:", hf().querySelector(".home-pl-status").textContent, "| rows:", hf().querySelectorAll(".home-row").length);
act('[data-action="homePlaylistGo"]'); await wait(900);
console.log("again:", hf().querySelector(".home-pl-status").textContent, "| rows:", hf().querySelectorAll(".home-row").length);
// narrate the first one by microphone (fake speech result)
const r0 = hf().querySelector(".home-row");
const mic = r0.querySelector('[data-action="aiMic"]'); mic.click(); await wait(50);
console.log("mic on:", mic.getAttribute("aria-pressed"), mic.textContent);
// a child's name in the notes is refused
r0.querySelector("[name=hn]").value = "Johnny, watch the first touch";
sub(hf()); await wait(600);
console.log("name refused:", dlg.querySelector(".err")?.textContent, "| saved:", (await B.listHome("t1")).length);
r0.querySelector("[name=hn]").value = "Watch the first touch: soft and out of your feet";
// a bad link is refused
act('[data-action="homeAddRow"]'); await wait(100);
const last = [...hf().querySelectorAll(".home-row")].at(-1);
last.querySelector("[name=hu]").value = "javascript:alert(1)";
sub(hf()); await wait(600);
console.log("bad url refused:", dlg.querySelector(".err")?.textContent);
act('.home-row:last-child [data-action="homeRemoveRow"]'); await wait(100);
sub(hf()); await wait(900);
const hl = await B.listHome("t1");
console.log("saved lists:", hl.length, hl.map((h) => `${h.title}:${h.items.length}:${h.order}`).join(" "), "| note kept:", hl.find((h) => h.title === "Passing at home")?.items[0].note);
loc.hash = "#athome-t1"; await wait(800);
console.log("shown:", main().querySelectorAll(".home-list").length, "| thumbs:", main().querySelectorAll(".home-list .mini-thumb").length);
// edit and delete
const nid = hl.find((h) => h.title === "Passing at home").id;
act(`[data-action="editHome"][data-id="${nid}"]`); await wait(300);
console.log("edit form rows:", hf().querySelectorAll(".home-row").length, "| title:", hf().querySelector("[name=title]").value);
hf().querySelector("[name=title]").value = `<img src=x onerror="window.HACKED=1">`;
sub(hf()); await wait(900);
loc.hash = "#athome-t1"; await wait(800);
console.log("xss: no img", !main().querySelector("img[src=x]"), "| HACKED", !!window.HACKED);
act(`[data-action="deleteHome"][data-id="${nid}"]`); await wait(900);
console.log("deleted:", (await B.listHome("t1")).length);

// guide step 3 is done (t1 has a playlist), and the guide counts it
loc.hash = "#guide-t1"; await wait(800);
console.log("guide now:", steps(), "|", (app().match(/\d of 3 done/) || ["?"])[0]);
act('[data-action="guideHide"]'); await wait(800);
loc.hash = "#home"; await wait(900);
console.log("hidden on home:", !/Getting started:/.test(app()));

// ---- parents ----
B.previewSwitch("u-parent"); await wait(900);
loc.hash = "#athome-t1"; await wait(800); chk("parent athome");
console.log("parent own team:", main().querySelectorAll(".home-list").length, "| edit buttons:", main().querySelectorAll('[data-action="editHome"],[data-action="newHome"]').length, "| tab:", !!main().querySelector('.tabs a[href="#athome-t1"]'));
loc.hash = "#athome-t2"; await wait(800);
console.log("parent other team:", /Only this team's coaches and families/.test(app()), "| tab:", !!main().querySelector('.tabs a[href="#athome-t2"]'), "| lists:", main().querySelectorAll(".home-list").length);
loc.hash = "#guide-t1"; await wait(600);
console.log("parent guide:", /Getting started guide/.test(app()) ? "SHOWN" : "not shown");
loc.hash = "#team-t2"; await wait(800);
console.log("parent other team page, at home:", /Train at home/.test(app()));

// ---- a new coach with an empty team ----
B.previewSwitch("u-coach"); await wait(900);
await B.setHome?.("t3");
loc.hash = "#guide-t3"; await wait(900);
console.log("t3 guide:", steps(), "| team picker:", !!main().querySelector('[data-change="guideTeam"]'));
const sel = main().querySelector('[data-change="guideTeam"]'); pick(sel, "t2"); fire(sel); await wait(900);
console.log("picked:", loc.hash);
console.log("ERRORS", errs);
process.exit(0);
