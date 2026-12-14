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

const dtxt = () => dlg.textContent.replace(/\s+/g, " ");
const hf = () => dlg.querySelector("form[data-form=home]");
const libCount = async () => (await B.listVideos()).length;
const lib0 = await libCount();
B.previewSwitch("u-coach2"); await wait(900);
await go("#athome-t1");
console.log("newHome btn:", !!main().querySelector('[data-action="newHome"]'), errs);
await act('[data-action="newHome"]');
ok(hf(), "home form opens");
// order of the three ways to add
const adds = [...hf().querySelectorAll(".home-adds button")].map((b) => b.textContent.trim());
ok(adds.join("|") === "+ From the Skills library|+ A YouTube video link|+ A YouTube playlist", "add buttons in order: " + adds.join("|"));
ok(hf().querySelector(".home-adds button").className === "btn small", "library button is the main one");
ok(!hf().querySelector(".home-lib").hidden, "library picker open on a new playlist");
ok(hf().querySelectorAll(".home-row").length === 0, "no blank row on a new playlist");
const items = () => hf().querySelectorAll(".hl-item");
ok(items().length >= lib0 - 1 && items().length <= lib0, `picker lists the library (${items().length} of ${lib0}, social links hidden)`);
// search and skill filter
inp(hf().querySelector(".home-lib-q"), "laces");
ok(items().length === 1 && /Laces shot/.test(items()[0].textContent), "search finds Laces shot");
inp(hf().querySelector(".home-lib-q"), "");
pick(hf().querySelector(".home-lib-skill"), "shooting"); fire(hf().querySelector(".home-lib-skill"));
ok([...items()].every((li) => /Shooting/i.test(li.textContent)) && items().length >= 2, "skill filter shows shooting only");
// add one from the library
const firstId = items()[0].querySelector("button").dataset.id;
await act('.hl-item button[data-action="homeLibAdd"]', hf()); await wait(50);
let rows = hf().querySelectorAll(".home-row");
ok(rows.length === 1 && rows[0].querySelector("[name=hl]")?.value === firstId, "library video added as a row");
ok(rows[0].querySelector("[name=hu]").hasAttribute("readonly") && /From the Skills library/.test(rows[0].textContent) && !rows[0].querySelector("[name=hs]"), "library row: link fixed, chip, no skill box");
ok(hf().querySelector(`[data-action="homeLibAdd"][data-id="${firstId}"]`).disabled, "added video shows Added");
ok(/Added “/.test(hf().querySelector(".home-lib-status").textContent), "status says added");
// remove it, then it can be added again
await act('.home-row [data-action="homeRemoveRow"]', hf());
ok(hf().querySelectorAll(".home-row").length === 0 && !hf().querySelector(`[data-action="homeLibAdd"][data-id="${firstId}"]`).disabled, "removed row frees the Add button");
await act(`[data-action="homeLibAdd"][data-id="${firstId}"]`, hf());
// playlist skill fills new rows
hf().querySelector("[name=title]").value = "Shooting at home";
pick(hf().querySelector("[name=skill]"), "shooting"); fire(hf().querySelector("[name=skill]"));
// a direct YouTube link, no skill yet: refused
await act('[data-action="homeAddRow"]', hf());
let last = [...hf().querySelectorAll(".home-row")].at(-1);
ok(last.querySelector("[name=hs]")?.value === "shooting", "new link row takes the playlist skill: " + last.querySelector("[name=hs]")?.value);
pick(last.querySelector("[name=hs]"), "");
last.querySelector("[name=hu]").value = "https://www.youtube.com/watch?v=abcDEF12345";
sub(hf()); await wait(700);
ok(/Choose a skill for/.test(dlg.querySelector(".err")?.textContent || ""), "new video without a skill refused: " + dlg.querySelector(".err")?.textContent);
pick(last.querySelector("[name=hs]"), "passing");
sub(hf()); await wait(700);
ok(/Give this video a title/.test(dlg.querySelector(".err")?.textContent || ""), "new video without a title refused");
last.querySelector("[name=ht]").value = "Driven pass to a wall";
// a web page link stays out of the library
await act('[data-action="homeAddRow"]', hf());
last = [...hf().querySelectorAll(".home-row")].at(-1);
last.querySelector("[name=hu]").value = "https://example.org/backyard-games";
last.querySelector("[name=ht]").value = "Backyard games";
// the same video twice goes in the library once
await act('[data-action="homeAddRow"]', hf());
last = [...hf().querySelectorAll(".home-row")].at(-1);
last.querySelector("[name=hu]").value = "https://youtu.be/abcDEF12345";
last.querySelector("[name=ht]").value = "Driven pass again";
pick(last.querySelector("[name=hs]"), "passing");
sub(hf()); await wait(1200);
ok(!hf(), "saved and closed: " + (dlg.querySelector(".err")?.textContent || ""));
const libNow = await B.listVideos();
ok(libNow.length === lib0 + 1, `one new library video (${libNow.length - lib0})`);
const nv = libNow.find((v) => /abcDEF12345/.test(v.url));
ok(nv && nv.skill === "passing" && nv.level === "all" && nv.title === "Driven pass to a wall", "new library video has skill, level, title");
ok(!libNow.some((v) => /example\.org/.test(v.url)), "web page not in library");
const toastTxt = document.querySelector(".toast, #toast")?.textContent || "";
console.log("toast:", toastTxt);
const saved = (await B.listHome("t1")).find((h) => h.title === "Shooting at home");
ok(saved && saved.items.length === 4, "playlist keeps 4 items: " + saved?.items.length);
// editing: old rows need no skill, and nothing new goes to the library
await go("#athome-t1");
await act(`[data-action="editHome"][data-id="${saved.id}"]`);
ok(hf().querySelector(".home-lib").hidden, "picker closed when editing");
const er = [...hf().querySelectorAll(".home-row")];
ok(er.length === 4 && er.filter((r) => r.querySelector("[name=hl]")).length === 3 && er.filter((r) => r.querySelector("[name=ho]")).length === 1 && !hf().querySelector("[name=hs]"), "edit rows marked library or kept, no skill boxes");
sub(hf()); await wait(1000);
ok(!hf() && (await libCount()) === lib0 + 1, "edit save adds nothing to library");
// YouTube playlist: library videos are matched, new ones get the playlist skill
await act('[data-action="newHome"]');
hf().querySelector("[name=title]").value = "From a playlist";
pick(hf().querySelector("[name=skill]"), "dribbling"); fire(hf().querySelector("[name=skill]"));
await act('[data-action="homeFromPlaylist"]', hf());
hf().querySelector("[name=plurl]").value = "https://www.youtube.com/playlist?list=PLabcdefghijk12345";
await act('[data-action="homePlaylistGo"]', hf()); await wait(800);
const pr = [...hf().querySelectorAll(".home-row")];
ok(pr.length > 0 && pr.every((r) => r.querySelector("[name=hl]") || r.querySelector("[name=hs]")?.value === "dribbling"), "playlist rows: library or dribbling");
const before = await libCount(), newOnes = pr.filter((r) => !r.querySelector("[name=hl]")).length;
sub(hf()); await wait(1500);
ok(!hf() && (await libCount()) === before + newOnes, `playlist videos added to library (${(await libCount()) - before} of ${newOnes})`);
// again: all now from the library
await act('[data-action="newHome"]');
hf().querySelector("[name=title]").value = "Same playlist";
await act('[data-action="homeFromPlaylist"]', hf());
hf().querySelector("[name=plurl]").value = "https://www.youtube.com/playlist?list=PLabcdefghijk12345";
await act('[data-action="homePlaylistGo"]', hf()); await wait(800);
ok([...hf().querySelectorAll(".home-row")].every((r) => r.querySelector("[name=hl]")), "second time every playlist video comes from the library");
act('[data-action="closeDialog"]'); await wait(200);
// xss in a library title stays text
await B.saveVideo(null, { title: `<img src=x onerror="window.HACKED=1">`, url: "https://www.youtube.com/watch?v=zzzzzzzzzzz", skill: "passing", level: "all", description: "" });
await go("#skills"); await go("#athome-t1");
await act('[data-action="newHome"]');
ok(!dlg.querySelector("img[src=x]") && !window.HACKED, "library title escaped");
console.log("ERRORS", errs);
process.exit(0);
