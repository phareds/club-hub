import { parseHTML } from "linkedom";
import fs from "fs";
const root = process.argv[2];
const html = fs.readFileSync(root + "/index.html", "utf8");
const { window, document } = parseHTML(html);
const errs = [];
let hash = "#home";
const store = {};
const loc = { get hash() { return hash; }, set hash(v) { hash = v.startsWith("#") ? v : "#" + v; window.dispatchEvent(new window.Event("hashchange")); }, search: "?preview&examples", href: "http://x/?preview&examples", pathname: "/" };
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
const FP = Object.getPrototypeOf(document.createElement("form"));
Object.defineProperty(FP, "elements", { configurable: true, get() { const f = this; return new Proxy({}, { get: (_, k) => f.querySelector(`[name="${String(k)}"]`) }); } });
const dlg = document.getElementById("dlg");
dlg.showModal = function () { setTimeout(() => { if (this.querySelector('form[method="dialog"]')) { this.returnValue = "yes"; this.dispatchEvent(new window.Event("close")); } }, 10); };
dlg.close = function () { this.dispatchEvent(new window.Event("close")); };
const B = await import(root + "/js/backend-preview.js");
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const main = () => document.getElementById("main");
const txt = () => main().textContent.replace(/\s+/g, " ");
const chk = (h) => { if (/Something went wrong/.test(txt())) errs.push(h + " page error: " + txt().slice(0, 300)); };
const fire = (el) => el.dispatchEvent(new window.Event("change", { bubbles: true }));
const go = async (h, ms = 700) => { loc.hash = h; await wait(ms); chk(h); return txt(); };
const want = (cond, msg) => { if (!cond) errs.push(msg); };
const bar = () => (document.getElementById("examples-bar")?.textContent || "").replace(/\s+/g, " ");
const before = JSON.stringify(await Promise.all([B.listTeams(), B.getPlan("t1"), B.listWeeks("t1"), B.listHome("t1"), B.listUsers(), B.listInvites(null)]));
await wait(400);
want(/EXAMPLE TEAMS/.test(bar()), "bar missing when signed out");
// A real parent can't open the example teams.
B.previewSwitch("u-parent"); await wait(900);
want(/example teams are for coaches/i.test(txt()), "parent not blocked: " + txt().slice(0, 200));
want(!/See it as/.test(bar()), "parent sees the switch");
// A coach can.
B.previewSwitch("u-coach"); await wait(1200);
let t = await go("#teams");
want(/U8 Example Team/.test(t) && /U10 Example Team/.test(t) && /U14 Example Team/.test(t), "example teams missing on Teams");
want(!/Lions|Tigers|Eagles/.test(t), "real teams shown in examples: " + t.slice(0, 300));
t = await go("#shape-ex-u14", 1200);
want(/11v11/.test(t), "u14 not 11v11");
want(/Our goal kick/.test(t) && /Pressing high/.test(t), "u14 moments missing");
want(/Player 1/.test(t), "u14 lineup labels missing");
want(!document.querySelector('a[href^="#planedit-"]'), "edit link shown in examples");
console.log("u14 plan:", t.slice(0, 400));
t = await go("#shape-ex-u8", 1000);
want(/7v7/.test(t) && /Our goal kick/.test(t), "u8 plan");
t = await go("#shape-ex-u10", 1000);
want(/9v9/.test(t) && /Attacking down the left/.test(t), "u10 plan");
t = await go("#planedit-ex-u10", 900);
want(/Only this team's coaches can edit/.test(t), "editor reachable: " + t.slice(0, 200));
t = await go("#team-ex-u10", 1000);
console.log("u10 team:", t.slice(0, 500));
want(/Week|Training/.test(t), "u10 weeks missing");
want(document.querySelector('a[href="#ladder-ex-u10"]'), "ladder tab in examples");
t = await go("#ladder-ex-u10", 900);
want(/isn't available yet/.test(t) && !document.querySelector('form[data-form="ladder"]'), "example ladder: " + t.slice(0, 200));
t = await go("#athome-ex-u10", 900);
console.log("u10 home:", t.slice(0, 300));
want(/Ball mastery at home/.test(t), "u10 Train at home missing");
t = await go("#families", 800);
want(!/riley|kim\.family|jo\.family/.test(t), "real families shown: " + t.slice(0, 200));
t = await go("#me", 600);
want(!/Remove my registration/.test(t) && /example teams/.test(t), "me page: " + t.slice(0, 200));
t = await go("#library", 600);
want(/isn't in the example teams/.test(t), "library route open");
t = await go("#coach", 600);
want(!/Quick start|AI settings/.test(t) && /Back to the club site/.test(t), "coach corner in examples: " + t.slice(0, 300));
t = await go("#templates", 900);
want(/Club examples/.test(t) && (t.match(/Club example/g) || []).length >= 3, "templates page: " + t.slice(0, 300));
t = await go("#skills", 900);
want(!/Add a video/.test(t), "add video shown");
// The team buttons on My team switch between the example teams without saving.
t = await go("#home", 1000);
const chips = [...document.querySelectorAll('.team-switch [data-action="setHome"]')];
want(chips.length === 3, "team switch buttons: " + chips.length);
const u14 = chips.find((c) => /U14/.test(c.textContent));
if (u14) { u14.click(); await wait(1500); }
t = txt();
want(/U14 Example Team/.test(t) && !/nothing here can be saved/i.test(document.body.textContent), "switch to U14 failed: " + t.slice(0, 200));
const u8b = [...document.querySelectorAll('.team-switch [data-action="setHome"]')].find((c) => /U8/.test(c.textContent));
if (u8b) { u8b.click(); await wait(1500); }
want(/U8 Example Team/.test(txt()), "switch to U8 failed");
// Switch to a parent of the U8 example team.
const sel = document.querySelector('#examples-bar select[data-change="exampleAs"]');
want(!!sel, "switch missing");
if (sel) { pick(sel, "parent:ex-u8"); fire(sel); await wait(1500); }
t = txt();
console.log("parent home:", t.slice(0, 400));
want(/U8 Example Team/.test(t), "parent home not U8");
want(![...document.querySelectorAll("#nav a")].some((a) => a.getAttribute("href") === "#coach"), "parent sees Coach nav");
t = await go("#shape-ex-u8", 1000);
want(/Player 1/.test(t), "parent can't see lineup labels");
t = await go("#athome-ex-u8", 900);
want(/Ball mastery/.test(t), "parent train at home");
// Every write is refused, and the real data is unchanged.
const { makeExamples } = await import(root + "/js/backend-examples.js");
const X = makeExamples(B);
for (const k of ["savePlan", "saveWeek", "saveVideo", "saveLineup", "saveLibraryItem", "saveHome", "saveAiConfig", "removeInvite", "rejectParent", "approveParent", "addInvite", "deleteProfile", "changeTeam", "setTeamRetired", "deleteWeek", "deleteVideo", "deleteTeam", "deleteLibraryItem", "deleteHome", "createTeam", "createProfile", "copyTeam", "claimAdmin", "rateVideo", "updateProfile"]) {
  let threw = false; try { await X[k]("t1", {}); } catch { threw = true; } want(threw, k + " did not throw");
}
want(JSON.stringify(await Promise.all([B.listTeams(), B.getPlan("t1"), B.listWeeks("t1"), B.listHome("t1"), B.listUsers(), B.listInvites(null)])) === before, "real data changed");
// Data: only made-up labels, safe links.
const { buildExamples } = await import(root + "/js/examples.js");
const d = buildExamples(await B.listVideos());
for (const id of Object.keys(d.lineups)) for (const f of d.lineups[id]) for (const v of Object.values(f)) want(/^Player \d+$/.test(v), "lineup label " + v);
const urls = JSON.stringify(d).match(/"url":"[^"]*"/g) || [];
want(urls.every((u) => u.startsWith('"url":"https://')), "non-https link");
console.log("counts:", Object.fromEntries(d.teams.map((x) => [x.id, { forms: d.plans[x.id].formations.length, moments: d.plans[x.id].formations[0].moments.length, sp: d.plans[x.id].setPlays.length, weeks: d.weeks[x.id].length, homes: d.homes[x.id].length, vids: d.plans[x.id].videos.length, sv: Object.keys(d.plans[x.id].sectionVideos || {}).length }])), "urls:", urls.length);
console.log("ERRORS", errs);
process.exit(0);
