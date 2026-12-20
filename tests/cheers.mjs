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

// Celebrations (Dec 2026): birthdays, team milestones and awards, only for the team's own coaches and families.
const today = new Date(); const md = `${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;

// A parent of the U10 Lions sees the tab, today's birthday, awards and milestones, and no edit buttons.
await as("u-parent"); await go("#team-t1");
ok(main().querySelector('a[href="#cheers-t1"]'), "parent sees the Celebrations tab");
ok(/Happy birthday, Mia!/.test(txt()), "team page shows today's birthday: " + txt().slice(0, 200));
ok(main().querySelector('a.cheer-sum[href="#cheers-t1"]'), "team page links to celebrations");
await go("#cheers-t1");
ok(/Happy birthday, Mia!/.test(txt()), "birthday banner");
ok(/Player of the match/.test(txt()) && /Leo/.test(txt()), "award shown");
ok(/Our first win of the season/.test(txt()), "milestone shown");
ok(/Leo/.test(txt()) && /In 9 days/.test(txt()), "Leo's birthday in 9 days");
{ const rows = [...main().querySelectorAll(".cheer-bday")].map((li) => li.textContent); ok(rows.length >= 4 && rows.every((r) => !/\b(19|20)\d\d\b/.test(r)), "no year on any birthday: " + rows.join(" | ")); }
ok(!main().querySelector('[data-action="newCheer"]') && !main().querySelector('[data-action="editCheer"]'), "parent can't add or edit");
ok(/Only U10 Lions's coaches and families|Only U10 Lions/.test(txt()), "privacy line");

// A parent of another team sees no tab and is told it's for that team only.
await as("u-p3"); await go("#team-t1");
ok(!main().querySelector('a[href="#cheers-t1"]'), "other team's parent has no tab");
ok(!/Mia/.test(txt()), "other team's parent doesn't see Mia");
await go("#cheers-t1");
ok(/Only this team's coaches and families/.test(txt()) && !/Mia/.test(txt()), "other team's parent is turned away");
const BE = await import(root + "/js/backend-preview.js");
let refused = false; try { await BE.listCheers("t1"); } catch { refused = true; }
ok(refused, "preview backend refuses another team's parent");

// The team's coach adds a birthday, an award and a milestone.
await as("u-coach2"); await go("#cheers-t1");
await act('[data-action="newCheer"][data-kind="birthday"]');
let f = dlg.querySelector('form[data-form="cheer"]');
ok(f && !f.querySelector('[name=year]'), "birthday form has no year box");
inp(f.querySelector("[name=name]"), "Zoë"); pick(f.querySelector("[name=day]"), "31"); pick(f.querySelector("[name=month]"), "2");
sub(f); await wait(400);
ok(/doesn't have a 31th|doesn't have/.test(f.querySelector(".err")?.textContent || ""), "31 February refused: " + f.querySelector(".err")?.textContent);
pick(f.querySelector("[name=day]"), "29"); sub(f); await wait(700);
await go("#cheers-t1");
ok(/Zoë/.test(txt()) && /29 February/.test(txt()), "29 February birthday saved");

await act('[data-action="newCheer"][data-kind="award"]');
f = dlg.querySelector('form[data-form="cheer"]');
pick(f.querySelector("[name=award]"), "other"); inp(f.querySelector("[name=who]"), "Ava");
sub(f); await wait(400);
ok(/give the award a name/.test(f.querySelector(".err")?.textContent || ""), "another award needs a name");
inp(f.querySelector("[name=title]"), "Golden boot"); inp(f.querySelector("[name=note]"), "<img src=x onerror=alert(1)> Four goals");
sub(f); await wait(700); await go("#cheers-t1");
ok(/Golden boot/.test(txt()) && /Four goals/.test(txt()), "custom award saved");
ok(!main().querySelector("img[onerror]"), "note is escaped");

await act('[data-action="newCheer"][data-kind="milestone"]');
f = dlg.querySelector('form[data-form="cheer"]');
sub(f); await wait(400);
ok(/what the milestone is/.test(f.querySelector(".err")?.textContent || ""), "milestone needs a title");
inp(f.querySelector("[name=title]"), "50 goals this season"); sub(f); await wait(700); await go("#cheers-t1");
ok(/50 goals this season/.test(txt()), "milestone saved");

// Edit and remove.
const zoe = [...main().querySelectorAll(".cheer-bday")].find((li) => /Zoë/.test(li.textContent));
zoe.querySelector('[data-action="editCheer"]').click(); await wait(500);
f = dlg.querySelector('form[data-form="cheer"]');
ok(f && f.querySelector("[name=name]").value === "Zoë", "edit opens with the name");
inp(f.querySelector("[name=name]"), "Zoe"); sub(f); await wait(700); await go("#cheers-t1");
ok(/Zoe/.test(txt()) && !/Zoë/.test(txt()), "birthday edited");
const zoe2 = [...main().querySelectorAll(".cheer-bday")].find((li) => /Zoe/.test(li.textContent));
zoe2.querySelector('[data-action="deleteCheer"]').click(); await wait(800);
ok(!/Zoe/.test(txt()), "birthday removed");

// Names on birthdays and awards are kept out of the noticeboard and the AI, like names on positions.
const names = (await import(root + "/js/names.js"));
ok(/the player/.test(names.scrubDeep({ t: "Ava played well" }, ["Ava"]).value.t), "scrub works");

// Another team's coach can't add to the Lions.
await as("u-coach"); await go("#cheers-t1");
ok(!main().querySelector('[data-action="newCheer"]'), "other coach can't add");

// The administrator switches Celebrations off: the tab and the team page card go, nothing is deleted.
await as("u-admin"); await go("#settings");
const sw = main().querySelector('input[data-key="celebrate"]');
ok(sw && sw.hasAttribute("checked"), "settings switch is on in the preview");
sw.checked = false; fire(sw); await wait(800);
await go("#team-t1");
ok(!main().querySelector('a[href="#cheers-t1"]') && !/Happy birthday/.test(txt()), "off hides tab and card");
await go("#cheers-t1");
ok(/aren't switched on/.test(txt()), "off message");
const left = await BE.listCheers("t1");
ok(left.length >= 8, "nothing deleted when switched off: " + left.length);

// Deleting a team removes its celebrations.
await BE.deleteTeam("t1"); BE.previewSwitch("u-admin"); await wait(300);
ok((await BE.listCheers("t1").catch(() => [])).length === 0, "deleted team has no celebrations left");
console.log(errs.length ? "cheers: FAILED" : "cheers: all passed");
console.log("ERRORS", JSON.stringify(errs, null, 1));
process.exit(errs.length ? 1 : 0);
