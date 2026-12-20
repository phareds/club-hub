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

const addDaysT = (d, n) => { const [y, m, dd] = d.split("-").map(Number); const x = new Date(y, m - 1, dd + n); return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, "0")}-${String(x.getDate()).padStart(2, "0")}`; };
// Team goals and the match calendar (Dec 2026).
const BE = await import(root + "/js/backend-preview.js");
const today = (() => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; })();

await B.saveFeatures({ noticeboard: false, matches: true, ladder: true, socialLinks: false, celebrate: true });

// A parent sees the goals first on Celebrations, with how often each was done.
await as("u-parent"); await go("#cheers-t1");
const secs = [...main().querySelectorAll("h2.section")].map((h) => h.textContent);
ok(secs[0] === "Team goals", "team goals come first: " + secs.join(" | "));
ok(/Two different scorers/.test(txt()) && /Done twice/.test(txt()) && /Keep a clean sheet/.test(txt()) && /Done once/.test(txt()), "goal counts");
ok(/Not done yet/.test(txt()), "goal not done yet");
ok(!main().querySelector('[data-action="goalHit"]') && !main().querySelector(".goal-ideas"), "parent can't tick goals or see ideas");

// The coach sets a goal from the ideas, then ticks it off from a played match.
await as("u-coach2"); await go("#cheers-t1");
const idea = [...main().querySelectorAll('.goal-ideas [data-action="newCheer"]')].find((b) => /Three different scorers/.test(b.textContent));
ok(idea, "idea chip"); idea?.click(); await wait(500);
let f = dlg.querySelector('form[data-form="cheer"][data-kind="goal"]');
ok(f && f.querySelector("[name=title]").value === "Three different scorers", "idea fills the goal");
sub(f); await wait(700); await go("#cheers-t1");
const card = [...main().querySelectorAll(".cheer-goal")].find((c) => /Three different scorers/.test(c.textContent));
ok(card && /Not done yet/.test(card.textContent), "new goal shows");
ok(![...main().querySelectorAll('.goal-ideas button')].some((b) => /Three different scorers/.test(b.textContent)), "used idea leaves the list");
card.querySelector('[data-action="goalHit"]').click(); await wait(800);
f = dlg.querySelector('form[data-form="goalHit"]');
ok(f && f.querySelector("select[name=match]"), "played matches offered");
const lastPlayed = (await BE.listMatches("t1")).filter((m) => m.date <= today).sort((a, b) => b.date.localeCompare(a.date))[0];
ok(f.querySelector("[name=vs]").value === lastPlayed.opponent && f.querySelector("[name=date]").value === lastPlayed.date, "latest played match picked: " + f.querySelector("[name=vs]").value);
inp(f.querySelector("[name=note]"), "Mia, Leo and Ava all scored"); sub(f); await wait(800); await go("#cheers-t1");
const card2 = [...main().querySelectorAll(".cheer-goal")].find((c) => /Three different scorers/.test(c.textContent));
ok(card2 && /Done once/.test(card2.textContent) && card2.textContent.includes("against " + lastPlayed.opponent), "ticked off: " + card2?.textContent.replace(/\s+/g, " ").slice(0, 200));
// It shows on the team page.
await go("#team-t1");
ok(txt().includes("Team goal reached: Three different scorers against " + lastPlayed.opponent), "team page shows the goal reached");
// Take it off again.
await go("#cheers-t1");
const card3 = [...main().querySelectorAll(".cheer-goal")].find((c) => /Three different scorers/.test(c.textContent));
card3.querySelector('[data-action="goalUnhit"]').click(); await wait(900);
const card4 = [...main().querySelectorAll(".cheer-goal")].find((c) => /Three different scorers/.test(c.textContent));
ok(card4 && /Not done yet/.test(card4.textContent), "tick taken off");
// A goal needs a name.
await act('[data-action="newCheer"][data-kind="goal"]');
f = dlg.querySelector('form[data-form="cheer"]'); sub(f); await wait(400);
ok(/what the team goal is/.test(f.querySelector(".err")?.textContent || ""), "goal needs a name");
dlg.close();

// The match calendar: this month, matches and events and birthdays on their days.
await go("#matches-t1");
ok(main().querySelector(".cal-grid"), "calendar shows by default");
const cell = (d) => main().querySelector(`.cal-day[data-day="${d}"]`);
ok(cell(today)?.classList.contains("today"), "today marked");
ok(/Mia/.test(cell(today)?.textContent || ""), "Mia's birthday on today");
const ms = await BE.listMatches("t1"), evs = await BE.listEvents("t1");
const m3 = ms.find((m) => /Bundoora/.test(m.opponent)), e1 = evs.find((e) => /Thursday/.test(e.title));
// move to the month of the match if needed, then tap its day
const goMonth = async (d) => { for (let i = 0; i < 3 && !cell(d); i++) await act('[data-action="calMonth"][data-step="1"]'); };
await goMonth(m3.date);
cell(m3.date).click(); await wait(600);
ok(/Bundoora United U10/.test(txt()) && main().querySelector(".match"), "tapping a day shows its match");
await act('[data-action="calToday"]');
await goMonth(e1.date); cell(e1.date).click(); await wait(600);
ok(/Training moved to Thursday/.test(txt()) && main().querySelector(".event"), "event shows on its day");
// The coach adds an event on a chosen day.
const day = addDaysT(today, 1);
await act('[data-action="calToday"]'); await goMonth(day); cell(day).click(); await wait(500);
await act('[data-action="newEvent"][data-date]');
f = dlg.querySelector('form[data-form="event"]');
ok(f && f.querySelector("[name=date]").value === day, "event form has the day");
sub(f); await wait(400);
ok(/what's on/.test(f.querySelector(".err")?.textContent || ""), "event needs a title");
inp(f.querySelector("[name=title]"), "Team photo day"); inp(f.querySelector("[name=place]"), "<b>Club rooms</b>"); pick(f.querySelector("[name=kind]"), "club");
sub(f); await wait(800);
ok(/Team photo day/.test(txt()) && /Club event/.test(txt()) && !main().querySelector(".event b"), "event added and escaped");
ok(/Team photo day/.test(cell(day)?.textContent || ""), "event on the calendar");
// Edit then delete it.
const ev = [...main().querySelectorAll(".event")].find((x) => /Team photo day/.test(x.textContent));
ev.querySelector('[data-action="editEvent"]').click(); await wait(500);
f = dlg.querySelector('form[data-form="event"]'); inp(f.querySelector("[name=title]"), "Team photo day (moved)"); sub(f); await wait(800);
ok(/Team photo day \(moved\)/.test(txt()), "event edited");
[...main().querySelectorAll(".event")].find((x) => /moved/.test(x.textContent)).querySelector('[data-action="deleteEvent"]').click(); await wait(900);
ok(!/Team photo day/.test(txt()), "event deleted");
// The coach can add a match on a chosen day.
await act('[data-action="newMatch"][data-date]');
f = dlg.querySelector('form[data-form="match"]');
ok(f && f.querySelector("[name=date]").value === day, "match form has the day");
dlg.close();
// The list view still works, with events coming up.
await act('[data-action="calView"][data-view="list"]');
ok(!main().querySelector(".cal-grid") && /Coming up/.test(txt()) && /Events coming up/.test(txt()), "list view");
await act('[data-action="calView"][data-view="cal"]');

// Another team's parent sees the matches but none of the Lions' events or birthdays.
await as("u-p3"); await go("#matches-t1");
ok(main().querySelector(".cal-grid"), "other parent sees the calendar");
ok(!/Mia/.test(main().querySelector(".cal-grid").textContent) && !main().querySelector('[data-action="newEvent"]'), "no birthdays or adding for another team");
let refused = false; try { await BE.listEvents("t1"); } catch { refused = true; }
ok(refused, "events refused for another team's parent");
await goMonth(e1.date); cell(e1.date)?.click(); await wait(500);
ok(!/Training moved to Thursday/.test(txt()), "other parent doesn't see the event");

console.log(errs.length ? "goals: FAILED" : "goals: all passed");
console.log("ERRORS", JSON.stringify(errs, null, 1));
process.exit(errs.length ? 1 : 0);
