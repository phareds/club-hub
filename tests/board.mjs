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
const BD = await import(root + "/js/board.js");
const chk = (h) => { if (/Something went wrong/.test(txt())) errs.push(h + " page error: " + txt().slice(0, 300)); };
const fire = (el) => el.dispatchEvent(new window.Event("change", { bubbles: true }));
const sub = (form) => form.dispatchEvent(new window.Event("submit", { bubbles: true, cancelable: true }));
B.previewSwitch("u-coach"); await wait(900);
loc.hash = "#library"; await wait(600); chk("library");
main().querySelector("[data-action=libAdd]").click(); await wait(400);
const lf = () => dlg.querySelector('form[data-form="libItem"]');
const box = lf().querySelector("[data-board-ed]");
console.log("editor present", !!box, "| tools", box.querySelectorAll(".btool").length);
const act = (a, arg) => { const r = BD.editorDo(box, a, arg); if (r?.error) console.log("ERR", r.error); };
// two red players, a blue defender, a ball, two cones, a goal
act("tool", { tool: "a" }); act("down", { p: [20, 30] }); act("up", {}); act("down", { p: [60, 20] }); act("up", {});
act("tool", { tool: "b" }); act("down", { p: [45, 30] }); act("up", {});
act("tool", { tool: "ball" }); act("down", { p: [21.5, 31] }); act("up", {});
act("tool", { tool: "cone" }); act("down", { p: [10, 10] }); act("up", {}); act("down", { p: [90, 10] }); act("up", {});
act("tool", { tool: "goal" }); act("down", { p: [95, 32] }); act("up", {});
// pass from player 1 to player 2, and a run for player 2
act("tool", { tool: "pass" }); act("down", { p: [21.5, 31] }); act("move", { p: [60, 20] }); act("up", { p: [60, 20] });
act("tool", { tool: "run" }); act("down", { p: [60, 20] }); act("up", { p: [75, 35] });
let b = JSON.parse(lf().querySelector('[name="board"]').value);
console.log("items", b.items.map((x) => x.t).join(","), "| arrows", b.steps[0].ar.map((a) => a.k).join(","));
act("addStep", {});
b = JSON.parse(lf().querySelector('[name="board"]').value);
const ball = b.items.find((x) => x.t === "ball").i, p2 = b.items.filter((x) => x.t === "a")[1].i;
console.log("steps", b.steps.length, "| ball moved to", JSON.stringify(b.steps[1].at[ball]), "| player 2 ran to", JSON.stringify(b.steps[1].at[p2]));
// move tool: drag the defender in step 2, then undo, then drag again
act("tool", { tool: "move" }); act("down", { p: [45, 30] }); act("move", { p: [55, 25] }); act("up", {});
b = JSON.parse(lf().querySelector('[name="board"]').value);
const def = b.items.find((x) => x.t === "b").i;
console.log("defender step1", JSON.stringify(b.steps[0].at[def]), "step2", JSON.stringify(b.steps[1].at[def]));
act("undo", {}); b = JSON.parse(lf().querySelector('[name="board"]').value); console.log("after undo defender step2", JSON.stringify(BD.posAt(b, def, 1)));
act("num", { on: true }); act("pitch", { value: "half" });
console.log("svg has numbers", /bd-num/.test(box.innerHTML), "| half pitch", JSON.parse(lf().querySelector('[name="board"]').value).p);
// rotate the goal
act("down", { p: [95, 32] }); act("up", {}); act("rotate", {}); console.log("goal turned", JSON.parse(lf().querySelector('[name="board"]').value).items.find((x) => x.t === "goal").r);
// fill in and save
lf().querySelector('[name="title"]').value = "Pass and move";
lf().querySelector('[name="steps"]').value = "Pass to your team-mate, then run into space.";
sub(lf()); await wait(500);
const L = await B.listLibrary();
const saved = L.find((x) => x.title === "Pass and move");
console.log("saved with board", !!saved?.board, saved?.board?.length);
loc.hash = "#home"; await wait(200); loc.hash = "#library"; await wait(600); chk("library2");
const card = [...main().querySelectorAll(".lib-item")].find((c) => c.textContent.includes("Pass and move"));
console.log("card viewer", !!card?.querySelector(".bview svg"), "| play", !!card?.querySelector("[data-bact=play]"), "| steps", card?.querySelectorAll(".bstep").length);
card.querySelector('[data-bact="vstep"][data-s="1"]').click(); await wait(50);
console.log("viewer step 2 on", card.querySelector(".bstep.on")?.dataset.s);
card.querySelector("[data-bact=play]").click(); await wait(2600); console.log("played back to", card.querySelector(".bstep.on")?.dataset.s, "| button", card.querySelector("[data-bact=play]").textContent);
// edit it again: the editor opens with the board
card.querySelector("[data-action=libEdit]").click(); await wait(300);
console.log("edit keeps board", JSON.parse(lf().querySelector('[name="board"]').value).steps.length, "| details open", lf().querySelector(".board-wrap").hasAttribute("open"));
dlg.close(); await wait(100);
// a week: pick the drill, the diagram comes with it and families can see it
loc.hash = "#team-t2"; await wait(700); chk("team");
const addW = main().querySelector("[data-action=addWeek]") || main().querySelector("[data-action=newWeek]");
addW?.click(); await wait(400);
const wf = dlg.querySelector('form[data-form="week"]');
console.log("week form", !!wf);
const sl = wf.querySelector("[name=slib]"); pick(sl, saved.id); fire(sl); await wait(100);
console.log("session board shown", !wf.querySelector(".s-board").hidden, "| sbd set", !!wf.querySelector("[name=sbd]").value);
sub(wf); await wait(600);
const weeks = await B.listWeeks("t2");
const wk = weeks.find((w) => (w.sessions || []).some((s) => s.board));
console.log("week saved with board", !!wk);
B.previewSwitch("u-parent"); await wait(900);
loc.hash = "#team-t2"; await wait(700);
console.log("parent sees diagram", main().querySelectorAll(".sessions .bview svg").length > 0);
// bad boards are refused
console.log("clean junk", BD.cleanBoard('{"items":[{"i":"<img>","t":"a"}],"steps":[{"at":{"<img>":[1,2]}}]}'), BD.cleanBoard("x".repeat(30000)), BD.cleanBoard({ items: [{ i: "a1", t: "a" }], steps: [{ at: { a1: [999, -5] }, ar: [{ k: "evil", a: [0, 0], b: [1, 1] }] }] })?.steps[0].at.a1);
console.log("ERRORS", errs);
process.exit(0);
