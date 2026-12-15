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
loc.hash = "#planedit-t2"; await wait(900); chk("planedit");
console.log("hint:", (shape().textContent.match(/Pick a player to rename their position or add the child who plays there\./) || ["?"])[0]);
const kGK = await nameAt(0, "Johnny");
console.log("kid box:", shape().querySelector("[data-kid]").getAttribute("placeholder"), "| note", (shape().textContent.replace(/\s+/g, " ").match(/Use a first name only.{0,160}/) || ["?"])[0]);
console.log("chip:", chips()[0].textContent.replace(/\s+/g, " ").trim(), "| part 4:", document.querySelector(`[data-role-focus="${kGK}"] .row`).textContent.replace(/\s+/g, " ").trim().slice(0, 30), "| pitch:", document.querySelector(`[data-pitch="edit-shape"] g.pl[data-key="${kGK}"] text.kid`)?.textContent);
const kW = await nameAt(1, "Will");
const kZ = await nameAt(2, "Zoë");
const kX = await nameAt(3, `<img src=x onerror="window.HACKED=1">`);
console.log("xss: no img", !document.querySelector("img[src=x]"), "| shown as text", chips()[3].textContent.includes("<img"));
// pick another player and come back: kept; redraw keeps it too
chips()[4].click(); await wait(80); chips()[0].click(); await wait(80);
console.log("kept:", shape().querySelector("[data-kid]").value, "| after cell tap redraw:", chips()[1].textContent.replace(/\s+/g, " ").trim());
// clear one
await nameAt(3, ""); console.log("cleared chip:", JSON.stringify(chips()[3].textContent.replace(/\s+/g, " ").trim()), "| part 4 tag gone", !document.querySelector(`[data-kid-of="${kX}"]`));
// the plan draft never holds names
console.log("draft plan has no names:", !/Johnny|Zo[eë]/.test(JSON.stringify((await import(root + "/js/app.js")).E ?? "")));
sub(main().querySelector("form[data-form=planEdit]")); await wait(1200);
const lu = await B.getLineup("t2"), plan = await B.getPlan("t2");
console.log("saved lineup:", JSON.stringify(lu), "| plan has names:", /Johnny|Will"|Zo/.test(JSON.stringify(plan)));
// the team's plan page shows them
loc.hash = "#shape-t2"; await wait(800);
const vchips = [...main().querySelectorAll(".lineup .role-chip")].map((c) => c.textContent.replace(/\s+/g, " ").trim());
console.log("view chips:", vchips.slice(0, 3).join(" / "), "| pitch:", main().querySelector(`[data-pitch="view"] g.pl[data-key="${kGK}"] text.kid`)?.textContent, "| every role:", (main().querySelector(".roles-all").textContent.replace(/\s+/g, " ").match(/Goalkeeper \(Johnny\)/) || ["?"])[0]);
main().querySelector(`.lineup .role-chip[data-key="${kGK}"]`).click(); await wait(100);
console.log("role detail:", main().querySelector("#role-detail h4").textContent.replace(/\s+/g, " "));
// ---- the AI never gets a name ----
const badI = /johnny|zo[eë]|priya/i, badW = /\bWill\b/; // "will" the word is fine; "Will" the child is not
const bad = { test: (b) => badI.test(b) || badW.test(b) };
const leaks = () => calls.filter((c) => /\/ask$|anthropic|openai|googleapis/.test(c.url)).filter((c) => bad.test(c.body));
loc.hash = "#planedit-t2"; await wait(900);
const P = (id) => main().querySelector(`[data-ai-panel="${id}"]`);
inp(main().querySelector('[data-bind="goals"]'), "Johnny will learn to dive. JOHNNY and johnny's mum.");
inp(main().querySelector(`[data-bind$=".roles.${kW}.text"]`), "Will leads the press.");
const kP = await nameAt(4, "Priya"); // typed, not saved yet
inp(P("season").querySelector(".ai-ask"), "Johnny plays in goal, Will is up front and we will press. zoe and ZOË and Zoe-Mai too. Priya is new.");
P("season").querySelector("[data-action=aiSend]").click(); await wait(900);
const ask1 = calls.filter((c) => c.url.endsWith("/ask")).at(-1).body;
for (const l of leaks()) console.log("LEAK", (l.body.match(/.{0,60}(johnny|zo[eë]|priya).{0,60}/i) || l.body.match(/.{0,60}\bWill\b.{0,60}/) || [""])[0]);
console.log("club ask: leaks", leaks().length, "| kept 'we will press'", ask1.includes("we will press"), "| has 'the player'", (ask1.match(/the player/g) || []).length, "| teamId sent", JSON.parse(ask1).teamId);
console.log("note to coach:", (P("season").textContent.match(/\d+ children's names were taken out before asking the AI\./) || ["?"])[0]);
// asking the AI to change one suggestion
P("season").querySelector(".ai-prop [data-action=aiRedo]").click(); await wait(80);
inp(P("season").querySelector(".ai-redo-text"), "Mention Johnny and Will");
P("season").querySelector("[data-action=aiRedoSend]").click(); await wait(800);
inp(P("season").querySelector(".ai-revise"), "Say Priya is our captain");
P("season").querySelector("[data-action=aiSend][data-revise]").click(); await wait(800);
inp(P("roles").querySelector(".ai-ask"), "Zoë stays goal side");
P("roles").querySelector("[data-action=aiSend]").click(); await wait(800);
console.log("after redo, revise and roles: leaks", leaks().length, "| asks so far", calls.filter((c) => c.url.endsWith("/ask")).length);
// own keys: Claude, ChatGPT and Gemini straight from the browser
const AI = await import(root + "/js/ai.js");
AI.saveKey("claude", "sk-ant-api03-" + "x".repeat(40)); AI.saveKey("openai", "sk-proj-" + "y".repeat(40)); AI.saveKey("gemini", "AIza" + "z".repeat(35));
for (const provider of ["claude", "openai", "gemini"]) {
  const n0 = calls.length;
  await AI.askAI({ provider, system: "Johnny is GK", user: "Plan for Johnny, Will and Zoë. Priya too.", schema: { type: "object", additionalProperties: false, required: ["text"], properties: { text: { type: "string", description: "about Johnny" } } } }).catch((e) => console.log(provider, "error", e.message));
  const sent = calls.slice(n0);
  console.log(provider, "requests", sent.length, "| host", sent[0]?.url.split("/")[2], "| leaks", sent.filter((c) => bad.test(c.body)).length, "| names removed", AI.namesRemoved());
}
// the week form (no editor open): names come from the team's saved lineup
inp(main().querySelector('[data-bind="goals"]'), ""); inp(main().querySelector(`[data-bind$=".roles.${kW}.text"]`), "");
sub(main().querySelector("form[data-form=planEdit]")); await wait(1200); // saves Priya too, and no names in the plan's own text
loc.hash = "#team-t2"; await wait(800);
main().querySelector("[data-action=newWeek]").click(); await wait(400);
const wf = document.querySelector("form[data-form=week]");
inp(wf.querySelector(".ai-ask"), "Priya and Johnny bring the bibs. Will does warm up.");
wf.querySelector("[data-action=aiSend]").click(); await wait(900);
console.log("week ask: leaks", leaks().length, "| saved lineup now", JSON.stringify(await B.getLineup("t2")));
dlg.close(); await wait(50);
// another team's coach and parent: names stay on their own team
B.previewSwitch("u-admin"); await wait(900);
loc.hash = "#planedit-t1"; await wait(900);
await nameAt(0, "Mia"); sub(main().querySelector("form[data-form=planEdit]")); await wait(1200);
B.previewSwitch("u-parent"); await wait(900); loc.hash = "#shape-t1"; await wait(800);
console.log("t1 parent sees:", (main().textContent.replace(/\s+/g, " ").match(/Goalkeeper \(Mia\)/) || ["?"])[0], "| sees t2's?", main().textContent.includes("Johnny"));
loc.hash = "#shape-t2"; await wait(800); console.log("t1 parent on t2 plan sees names?", /Johnny|Priya/.test(main().textContent), "| t2 plan text has names?", /Johnny|Priya|Zo/.test(JSON.stringify(await B.getPlan("t2"))));
B.previewSwitch("u-coach"); await wait(900); loc.hash = "#shape-t1"; await wait(800);
console.log("t2 coach on t1 plan sees Mia?", main().textContent.includes("Mia"));
// templates never carry names
loc.hash = "#planedit-t2"; await wait(900);
main().querySelector("[data-change=planTemplate]").checked = true; fire(main().querySelector("[data-change=planTemplate]"));
sub(main().querySelector("form[data-form=planEdit]")); await wait(1200);
console.log("template doc has names?", /Johnny|Priya|Zo/.test(JSON.stringify(await B.getPlan("t2"))));
loc.hash = "#planedit-t3"; await wait(900);
const useT = main().querySelector("[data-action=useTemplateHere], [data-action=useTemplate], [data-template-from]");
console.log("t3 editor before:", chips().some((c) => /Johnny/.test(c.textContent)));
// copy the template into t3 through the app
const app = await import(root + "/js/app.js");
// a copied team never gets names
const newId = await B.copyTeam("t2", { name: "U10 Tigers copy", year: new Date().getFullYear() + 1, plan: true, weeks: false, moveMe: false }).catch((e) => "ERR " + e.message);
console.log("copied team:", newId, "| lineup", JSON.stringify(await B.getLineup(newId)), "| plan has names?", /Johnny|Priya/.test(JSON.stringify(await B.getPlan(newId))));
// add and remove formations: names go with them
loc.hash = "#planedit-t2"; await wait(900);
main().querySelector("[data-action=formAdd]").click(); await wait(400);
console.log("new formation copies names:", chips()[0].textContent.replace(/\s+/g, " ").trim());
await nameAt(0, "Leo"); main().querySelector('[data-action="edForm"][data-i="0"]').click(); await wait(300);
console.log("formation 1 still:", chips()[0].textContent.replace(/\s+/g, " ").trim());
main().querySelector('[data-action="edForm"][data-i="1"]').click(); await wait(300);
main().querySelector("[data-action=formRemove]").click(); await wait(400);
sub(main().querySelector("form[data-form=planEdit]")); await wait(1200);
console.log("after remove saved:", JSON.stringify(await B.getLineup("t2")));
// deleting a team deletes its names
B.previewSwitch("u-admin"); await wait(900);
await B.deleteTeam(newId); await B.saveLineup("t5", [{ gk: "Ava" }]); await B.deleteTeam("t5");
console.log("deleted team lineup:", JSON.stringify(await B.getLineup("t5")));
console.log("HACKED?", !!window.HACKED);
console.log("ERRORS", JSON.stringify(errs));
process.exit(0);
