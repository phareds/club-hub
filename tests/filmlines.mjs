// Video maker lines: a coach draws, picks, changes and deletes solid and dotted lines on a part's pitch.
// Run: node tests/filmlines.mjs <path to docs>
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
  scrollTo() {}, matchMedia: () => ({ matches: false, addEventListener() {} }), requestAnimationFrame: (f) => setTimeout(f, 0), cancelAnimationFrame: clearTimeout });
window.location = loc; window.scrollTo = () => {};
window.HTMLElement.prototype.scrollIntoView = function () {};
if (window.HTMLCanvasElement) window.HTMLCanvasElement.prototype.getContext = () => null;
process.on("unhandledRejection", (e) => errs.push("rej " + (e.stack || e)));
console.error = (...a) => errs.push("console " + a.map(String).join(" "));
const dlg = document.getElementById("dlg");
if (dlg) { dlg.showModal = function () { setTimeout(() => { this.returnValue = "yes"; this.dispatchEvent(new window.Event("close")); }, 10); }; dlg.close = function () { this.dispatchEvent(new window.Event("close")); }; }
await import(root + "/js/app.js");
const B = await import(root + "/js/backend-preview.js");
const { _studioTest } = await import(root + "/js/filmstudio.js");
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const ok = (c, m) => { if (!c) errs.push("FAIL " + m); };
await wait(400);
B.previewSwitch("u-coach2"); await wait(900);
loc.hash = "#films-t1"; await wait(900);
const click = async (sel) => { const el = document.querySelector(sel); ok(el, "no " + sel); el?.click(); await wait(300); };
await click('#film-studio [data-fs="copyClub"]');
const st = () => _studioTest.state();
ok(st()?.draft, "a draft is open");
const scene = () => st().draft.scenes[st().si];
const before = (scene().arrows || []).length;
// The pitch maps 0..100 on to its viewBox. Pretend it is drawn 72 by 109 pixels at the top left.
const pitch = () => document.querySelector("#film-studio [data-fs-pitch]");
const fake = (svg) => { svg.getBoundingClientRect = () => ({ left: 0, top: 0, width: 72, height: 109 }); Object.defineProperty(svg, "viewBox", { configurable: true, value: { baseVal: { x: -2, y: -2, width: 72, height: 109 } } }); };
const px = (x, y) => ({ clientX: x * 0.68 + 2, clientY: 105 - y * 1.05 + 2 });
const ev = (type, target, p) => { const e = new window.Event(type, { bubbles: true, cancelable: true }); Object.assign(e, p); target.dispatchEvent(e); };
const dragOn = async (target, from, to) => { fake(pitch()); ev("pointerdown", target, px(...from)); ev("pointermove", document, px(...to)); ev("pointerup", document, px(...to)); await wait(200); };
// 1. Pick the solid line tool and draw a line from a spot to another spot.
await click('#film-studio [data-fs="tool"][data-t="pass"]');
ok(st().tool === "pass", "solid tool picked");
await dragOn(pitch().querySelector(".fs-grass"), [20, 30], [40, 60]);
let list = scene().arrows || [];
ok(list.length === before + 1, `a line was added (${before} -> ${list.length})`);
let ln = list[list.length - 1];
ok(ln && ln.k === "pass" && Array.isArray(ln.a) && Math.abs(ln.a[0] - 20) < 1 && Math.abs(ln.b[1] - 60) < 1, "solid line from 20,30 to 40,60: " + JSON.stringify(ln));
ok(st().line === list.length - 1, "the new line is picked");
ok(pitch().querySelectorAll(".fs-end").length === 2, "the picked line shows two ends");
ok(/Solid line from a spot to a spot/.test(document.querySelector("#film-studio .fs-lines-box").textContent), "the list names the new line");
// 2. A dotted line.
await click('#film-studio [data-fs="tool"][data-t="run"]');
await dragOn(pitch().querySelector(".fs-grass"), [60, 40], [70, 70]);
list = scene().arrows; ln = list[list.length - 1];
ok(ln.k === "run", "dotted line added");
// 3. A very short drag adds nothing.
const n3 = list.length;
await dragOn(pitch().querySelector(".fs-grass"), [50, 50], [50.5, 50.5]);
ok(scene().arrows.length === n3, "a tap without a drag adds no line");
// 4. Move players again, then drag the end of the picked line.
await click('#film-studio [data-fs="tool"][data-t="move"]');
const end = pitch().querySelector('.fs-end[data-end="b"]');
ok(end, "end handle shown");
await dragOn(end, [70, 70], [80, 90]);
ln = scene().arrows[st().line];
ok(Math.abs(ln.b[0] - 80) < 1 && Math.abs(ln.b[1] - 90) < 1, "the end moved: " + JSON.stringify(ln.b));
// 5. Change the dotted line to solid, then back.
const i = st().line;
await click(`#film-studio [data-fs="lineKind"][data-i="${i}"]`);
ok(scene().arrows[i].k === "pass", "made it solid");
await click(`#film-studio [data-fs="lineKind"][data-i="${i}"]`);
ok(scene().arrows[i].k === "run", "made it dotted again");
// 6. A club pass from a player turned dotted keeps its start as a spot, so nobody starts running.
const club = scene().arrows.findIndex((a) => typeof a.a === "string" && a.k === "pass");
if (club >= 0) { await click(`#film-studio [data-fs="lineKind"][data-i="${club}"]`); ok(Array.isArray(scene().arrows[club].a) && scene().arrows[club].k === "run", "a pass from a player turned dotted starts from a spot"); }
// 7. Pick a line by tapping it on the pitch, then delete it.
const hit = pitch().querySelector('.fs-hit[data-line="0"]');
ok(hit, "lines can be tapped");
ev("pointerdown", hit, px(10, 10)); await wait(100);
ok(st().line === 0, "tapping a line picks it");
const n7 = scene().arrows.length;
await click('#film-studio [data-fs="lineDel"][data-i="0"]');
ok((scene().arrows || []).length === n7 - 1, "a line was deleted");
// 8. Moving a player still works.
const dot = pitch().querySelector('.fs-dot[data-k="gk"]');
await dragOn(dot, [50, 5], [44, 12]);
ok(JSON.stringify(scene().pos?.gk) === "[44,12]", "keeper moved: " + JSON.stringify(scene().pos?.gk));
// 9. Up to six lines in a part.
await click('#film-studio [data-fs="tool"][data-t="pass"]');
for (let k = 0; k < 8; k++) await dragOn(pitch().querySelector(".fs-grass"), [10 + k * 5, 20], [12 + k * 5, 60]);
ok(scene().arrows.length === 6, "a part keeps up to 6 lines: " + scene().arrows.length);
// 10. Save, and the lines are kept.
await click('#film-studio [data-fs="save"]'); await wait(500);
const saved = (await B.getPlan("t1")).formations[0].films?.at(-1);
ok(saved && saved.scenes.some((x) => (x.arrows || []).filter((a) => Array.isArray(a.a)).length >= 3), "saved video keeps the drawn lines");
console.log(errs.length ? "filmlines FAIL" : "filmlines: all passed", "ERRORS", errs);
process.exit(errs.length ? 1 : 0);
