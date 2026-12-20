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
const sub = (form) => form.dispatchEvent(new window.Event("submit", { bubbles: true, cancelable: true }));
// ---- a drill from a YouTube video, a photo or a PowerPoint file, drawn on the drill board for the coach to check ----
globalThis.createImageBitmap = async () => ({ width: 3000, height: 2000, close() {} });
const drawn = [];
globalThis.OffscreenCanvas = class { constructor(w, h) { drawn.push([w, h]); } getContext() { return { fillRect() {}, drawImage() {}, set fillStyle(v) {} }; } async convertToBlob(o) { return new Blob([new Uint8Array(4000).fill(66)], { type: o.type }); } };
const calls = [];
const AIB = { pitch: "grid", numbered: true, items: [{ id: "r1", type: "a", sideways: false }, { id: "r2", type: "a", sideways: false }, { id: "d", type: "b", sideways: false }, { id: "ball", type: "ball", sideways: false }, { id: "c1", type: "cone", sideways: false }, { id: "x", type: "rocket", sideways: false }],
  steps: [{ caption: "Red 1 passes to red 2", positions: [{ id: "r1", x: 20, y: 20 }, { id: "r2", x: 70, y: 20 }, { id: "d", x: 45, y: 32 }, { id: "ball", x: 22, y: 21 }, { id: "c1", x: 8, y: 6 }], arrows: [{ kind: "pass", fromX: 22, fromY: 21, toX: 68, toY: 21 }] },
    { caption: "The defender runs to press <b>", positions: [{ id: "ball", x: 68, y: 21 }], arrows: [{ kind: "run", fromX: 45, fromY: 32, toX: 62, toY: 24 }] },
    { caption: "Red 2 dribbles away", positions: [{ id: "d", x: 62, y: 24 }], arrows: [{ kind: "dribble", fromX: 70, fromY: 20, toX: 80, toY: 40 }] }] };
let boardReply = AIB;
globalThis.fetch = async (url, opt = {}) => {
  url = String(url); const body = opt.body ? JSON.parse(opt.body) : null; calls.push({ url, body });
  const J = (s, d) => ({ ok: s < 300, status: s, json: async () => d, headers: { get: () => "image/jpeg" } });
  if (url.endsWith("/usage")) return J(200, { day: "2026-12-20", month: "2026-12", mine: 1, coachDay: null });
  if (url.includes("/page?url=")) return J(200, { site: "youtube.com", title: "Rondo 4v1 for U10s", description: "Four attackers in a square keep the ball from one defender. Johnny shows it.", text: "", social: false });
  if (url.startsWith("https://i.ytimg.com/")) return { ok: true, status: 200, headers: { get: () => "image/jpeg" }, arrayBuffer: async () => new Uint8Array(5000).fill(67).buffer };
  if (url.endsWith("/ask") || url.includes("anthropic.com") || url.includes("generativelanguage")) {
    const s = body.schema || body.output_config?.format?.schema || body.generationConfig?.responseJsonSchema;
    const out = {};
    for (const k of Object.keys(s?.properties || {})) out[k] = k === "board" ? boardReply : k === "summary" ? "I wrote it up and drew it." : `AI ${k}`;
    const text = JSON.stringify(out);
    if (url.includes("anthropic.com")) return J(200, { stop_reason: "end_turn", content: [{ type: "text", text }] });
    if (url.includes("generativelanguage")) return J(200, { candidates: [{ finishReason: "STOP", content: { parts: [{ text }] } }] });
    return J(200, { text });
  }
  return J(404, { error: "Not found." });
};
const asks = () => calls.filter((c) => c.url.endsWith("/ask") || c.url.includes("anthropic.com") || c.url.includes("generativelanguage"));
B.previewSwitch("u-admin"); await wait(900);
await B.saveAiConfig({ enabled: true, url: "https://lusc-club-ai.cuonga.workers.dev", coachDay: 0 });
B.previewSwitch("u-coach"); await wait(900);
await B.saveLineup("t2", [{ gk: "Johnny" }]);
loc.hash = "#library"; await wait(600); chk("lib");
main().querySelector("[data-action=libAdd]").click(); await wait(400);
const P = () => dlg.querySelector('[data-ai-panel="lib"]');
const ed = () => dlg.querySelector("[data-board-ed]");
console.log("picker takes photos and pptx", /image\/jpeg/.test(P().querySelector("input[type=file]").getAttribute("accept")) && /\.pptx/.test(P().querySelector("input[type=file]").getAttribute("accept")), "| no-children note", /not of children/.test(P().textContent));

// 1. a YouTube link
P().querySelector(".import-url").value = "https://youtu.be/abcdefghijk?si=x";
P().querySelector("[data-action=aiImportLink]").click(); await wait(700);
let a = asks().at(-1);
console.log("YT: page read as watch link", calls.some((c) => c.url.includes(encodeURIComponent("https://www.youtube.com/watch?v=abcdefghijk"))), "| video id sent", a.body.youtube, "| board asked", !!a.body.schema.properties.board, "| description in prompt", a.body.user.includes("Four attackers"), "| Johnny sent", JSON.stringify(a.body).includes("Johnny"), "| drawing rules", /100 wide and 64 high/.test(a.body.user), "| len", a.body.user.length);
console.log("YT: drawing shown", !!P().querySelector(".ai-board .bview"), "| play", !!P().querySelector(".ai-board [data-bact=play]"), "| 3 steps", P().querySelectorAll(".ai-board .bstep").length, "| caption", P().querySelector(".ai-board .bview-cap")?.textContent.trim(), "| unknown piece left out", !JSON.stringify(JSON.parse(P().querySelector(".ai-board .bview").dataset.board)).includes("rocket"));
console.log("YT: video link offered", [...P().querySelectorAll(".ai-prop textarea")].some((t) => t.value === "https://www.youtube.com/watch?v=abcdefghijk"), "| editor still empty", !ed().querySelector("input[name=board]").value);
// step 2 of the viewer
P().querySelector('.ai-board [data-bact="vstep"][data-s="1"]').click(); await wait(50);
console.log("YT: step 2 caption escaped", P().querySelector(".ai-board .bview-cap").innerHTML.includes("&lt;b&gt;"));
// use it
P().querySelector("[data-action=aiBoardUse]").click(); await wait(100);
const saved = JSON.parse(ed().querySelector("input[name=board]").value || "null");
console.log("use: board in editor", saved?.items.length, saved?.steps.length, "| captions kept", saved?.steps.map((s) => s.c).join(" / "), "| marked used", /On the pitch below/.test(P().textContent), "| board open", ed().closest(".board-wrap").open);
// caption edit in the editor
const cap = ed().querySelector("[data-binput=cap]"); cap.value = "Red 1 passes   to red 2 along the ground"; cap.dispatchEvent(new window.Event("input", { bubbles: true })); await wait(30);
console.log("caption edited", JSON.parse(ed().querySelector("input[name=board]").value).steps[0].c);
// 2. ask the AI to change the drawing
P().querySelector("[data-action=aiBoardRedo]").click(); await wait(50);
const fb = P().querySelector(".ai-board-fb"); fb.value = "Add a second defender"; fb.dispatchEvent(new window.Event("input", { bubbles: true }));
boardReply = { ...AIB, items: [...AIB.items, { id: "d2", type: "b", sideways: false }], steps: [{ ...AIB.steps[0], positions: [...AIB.steps[0].positions, { id: "d2", x: 50, y: 45 }] }, ...AIB.steps.slice(1)] };
P().querySelector("[data-action=aiBoardRedoSend]").click(); await wait(500);
a = asks().at(-1);
console.log("redo: earlier drawing sent", a.body.user.includes("Your earlier drawing"), "| change sent", a.body.user.includes("Add a second defender"), "| video still sent", a.body.youtube, "| only board asked", Object.keys(a.body.schema.properties).join(","), "| new drawing pieces", JSON.parse(P().querySelector(".ai-board .bview").dataset.board).items.length);
// fill the words and save
P().querySelector("[data-action=aiUseAll]").click(); await wait(100);
dlg.querySelector('[name="title"]').value = "Rondo 4v1";
sub(dlg.querySelector('form[data-form="libItem"]')); await wait(500);
const lib = await B.listLibrary();
const it = lib.find((x) => x.title === "Rondo 4v1");
console.log("saved drill", !!it, "| board pieces", it && JSON.parse(it.board).items.length, "| captions", it && JSON.parse(it.board).steps.filter((s) => s.c).length, "| link", it?.link);
await wait(300);
console.log("card shows caption", /Step 1\./.test(txt()), "| card play", !!main().querySelector(".bview [data-bact=play]"));

// 3. a photo
boardReply = AIB;
main().querySelector("[data-action=libAdd]").click(); await wait(400);
const f = P().querySelector("input[type=file]");
const mk = (name, content, type) => { const fl = new File([content], name, { type }); Object.defineProperty(f, "files", { configurable: true, get: () => [fl] }); fire(f); };
mk("whiteboard.jpg", new Uint8Array(9000), "image/jpeg"); await wait(700);
a = asks().at(-1);
console.log("photo: one picture sent", a.body.pics?.length, a.body.pics?.[0].media_type, "| made smaller", JSON.stringify(drawn.at(-1)), "| photo note", /uploaded a photo/.test(a.body.user), "| board shown", !!P().querySelector(".ai-board .bview"));
// 4. a PowerPoint file
mk("rondo.pptx", fs.readFileSync(new URL("./rondo.pptx", import.meta.url)), "application/vnd.openxmlformats-officedocument.presentationml.presentation"); await wait(900);
a = asks().at(-1);
console.log("pptx: shapes in prompt", a.body.user.includes("ellipse centred at (30,20)"), "| arrow", a.body.user.includes("arrow from (30,20) to (70,20)"), "| notes", a.body.user.includes("swaps with passer"), "| slide picture sent", a.body.pics?.length, "| src", /rondo\.pptx/.test(P().textContent));
mk("old.ppt", "x", "application/vnd.ms-powerpoint"); await wait(300); console.log("old ppt msg", P().querySelector(".err")?.textContent);
// 5. a session plan has no single drawing
const plan = dlg.querySelector('input[name=kind][value=plan]'); dlg.querySelectorAll("input[name=kind]").forEach((r) => r.removeAttribute("checked")); plan.setAttribute("checked", "");
P().querySelector(".ai-ask").value = "A passing session"; P().querySelector(".ai-ask").dispatchEvent(new window.Event("input", { bubbles: true }));
P().querySelector("[data-action=aiClear]")?.click(); await wait(50);
P().querySelector("[data-action=aiImportClear]")?.click(); await wait(50);
P().querySelector("[data-action=aiSend]").click(); await wait(500);
a = asks().at(-1);
console.log("plan: no board asked", !a.body.schema.properties.board, "| no drawing shown", !P().querySelector(".ai-board"));
// 6. the AI sends no drawing
dlg.querySelectorAll("input[name=kind]").forEach((r) => r.removeAttribute("checked")); dlg.querySelector('input[name=kind][value=drill]').setAttribute("checked", "");
boardReply = { pitch: "grid", numbered: false, items: [], steps: [] };
P().querySelector("[data-action=aiSend]").click(); await wait(500);
console.log("no drawing note", /didn't send back a drawing/.test(P().textContent));
dlg.close();

// 7. the coach's own Gemini key watches the video itself; their own Claude key gets still pictures
const AI = await import(root + "/js/ai.js");
AI.saveKey("gemini", "AIza" + "x".repeat(35)); AI.setProvider("gemini");
await AI.askAI({ system: "s", user: "u", schema: { type: "object", properties: { a: { type: "string" } }, required: ["a"], additionalProperties: false }, video: "abcdefghijk", pics: [{ media_type: "image/jpeg", data: "QUJD" }] });
a = calls.filter((c) => c.url.includes("generativelanguage")).at(-1);
const parts = a.body.contents[0].parts;
console.log("gemini: video part", parts[0].fileData?.fileUri, "| picture part", !!parts[1].inlineData, "| no ytimg reads", !calls.some((c) => c.url.includes("ytimg")));
AI.saveKey("claude", "sk-ant-" + "x".repeat(30)); AI.setProvider("claude");
await AI.askAI({ system: "s", user: "u", video: "abcdefghijk" });
a = calls.filter((c) => c.url.includes("anthropic.com")).at(-1);
console.log("claude: frames read", calls.filter((c) => c.url.includes("i.ytimg.com/vi/abcdefghijk/")).length, "| images sent", a.body.messages[0].content.filter((x) => x.type === "image").length, "| text last", a.body.messages[0].content.at(-1).type);
await AI.askAI({ system: "s", user: "u", video: "bad id!!" });
a = calls.filter((c) => c.url.includes("anthropic.com")).at(-1);
console.log("claude: bad video id ignored", typeof a.body.messages[0].content === "string");
console.log("ERRORS", errs);
process.exit(0);
