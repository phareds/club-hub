// XSS fuzz: put attack text in every field a person can type, then open every page as every role.
import { parseHTML } from "linkedom";
import fs from "fs";
const root = process.argv[2];
const html = fs.readFileSync(root + "/index.html", "utf8");
const { window, document } = parseHTML(html);
const errs = [], finds = [];
let hash = "#home";
const store = {};
const loc = { get hash() { return hash; }, set hash(v) { hash = v.startsWith("#") ? v : "#" + v; window.dispatchEvent(new window.Event("hashchange")); }, search: "?preview", href: "http://x/?preview" };
Object.assign(globalThis, { window, document, location: loc, HTMLElement: window.HTMLElement, Event: window.Event,
  localStorage: { getItem(k) { return store[k] ?? null; }, setItem(k, v) { store[k] = v; }, removeItem(k) { delete store[k]; } }, sessionStorage: { getItem() { return null; }, setItem() {}, removeItem() {} },
  scrollTo() {}, matchMedia: () => ({ matches: false, addEventListener() {} }), requestAnimationFrame: (f) => setTimeout(f, 0) });
window.location = loc; window.scrollTo = () => {};
document.getElementById = function (id) { return document.querySelector("#" + String(id).replace(/([^a-zA-Z0-9_-])/g, "\\$1")); };
window.HTMLElement.prototype.scrollIntoView = function () {};
process.on("unhandledRejection", (e) => errs.push("rej " + (e.stack || e)));
console.error = (...a) => errs.push("console " + a.map(String).join(" "));
const FP0 = Object.getPrototypeOf(document.createElement("form"));
if (!("elements" in FP0)) Object.defineProperty(FP0, "elements", { configurable: true, get() { const f = this; return new Proxy({}, { get: (_, k) => f.querySelector(`[name="${String(k)}"]`) }); } });
const dlg = document.getElementById("dlg");
dlg.showModal = function () {}; dlg.close = function () { this.dispatchEvent(new window.Event("close")); };
await import(root + "/js/app.js");
const B = await import(root + "/js/backend-preview.js");
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
await wait(400);
const X = (tag) => `"'><img src=x onerror=alert(1) id=PWN${tag}><svg/onload=alert(2)></textarea></title><script>alert(3)</script><a href="javascript:alert(4)">j</a>`;
const JS = "javascript:alert(5)//https://x";
// Seed attack text as the admin and a coach
B.previewSwitch("u-admin"); await wait(600);
await B.createTeam({ name: X("team"), year: new Date().getFullYear() });
await B.updateProfile("u-coach", { name: X("coachname") });
await B.updateProfile("u-pending", { name: X("pendname") });
await B.updateProfile("u-wait", { email: X("email") });
await B.saveAiConfig({ enabled: true, url: "https://x.example", perCoach: 10, perDay: 100 });
const plan = await B.getPlan("t1");
const f0 = plan.formations[0];
f0.name = X("fname"); f0.notes = X("fnotes");
for (const k of Object.keys(f0.roles)) { f0.roles[k].text = X("role" + k); f0.roles[k].name = X("rname" + k); f0.roles[k].abbr = X("rab" + k); }
if (f0.rowNotes) f0.rowNotes = f0.rowNotes.map((_, i) => X("row" + i));
plan.message = X("msg"); plan.goals = X("goals"); plan.parentTips = X("tips"); plan.outline = X("outline"); plan.template = true;
plan.videos = [{ title: X("pvid"), url: JS }, { title: X("pvid2"), url: "https://www.youtube.com/watch?v=" + encodeURIComponent('"><b id=PWNyt>') }];
plan.setPlays = (plan.setPlays || []).map((s) => ({ ...s, name: X("sp"), notes: X("spn") }));
plan.months = [{ month: "2026-03", focus: X("mfocus"), notes: X("mnotes") }, { month: `${new Date().getFullYear()}-${String(new Date().getMonth() + 1).padStart(2, "0")}`, focus: X("mnow"), notes: X("mnownotes") }, { month: '"><b id=PWNmonth>', focus: "x", notes: "y" }];
await B.savePlan("t1", plan); await B.savePlan("t2", plan);
for (const t of ["t1", "t2"]) await B.saveHome(t, null, { title: X("htitle"), skill: '"><b id=PWNhskill>', intro: X("hintro"), order: 0,
  items: [{ title: X("hitem"), url: JS, note: X("hjs") }, { title: X("hitem2"), url: "https://example.com/" + '"><b id=PWNhlink>', note: X("hnote") }, { title: X("hyt"), url: "https://www.youtube.com/watch?v=" + encodeURIComponent('"><b id=PWNhyt>'), note: X("hytnote") }] });
for (const t of ["t1", "t2"]) {
  const ws = await B.listWeeks(t);
  for (const w of ws) {
    const { id, ...d } = w;
    d.title = X("wtitle"); d.notes = X("wnotes");
    d.sessions = (d.sessions || [{}]).map((s) => ({ ...s, name: X("sname"), focus: X("sfocus"), plan: X("splan"), notes: X("snotes"), also: X("salso") }));
    d.links = [{ title: X("ltitle"), url: JS }, { title: X("lt2"), url: "https://example.com/" + '"><b id=PWNlink>' }];
    await B.saveWeek(t, id, d);
  }
}
const vids = await B.listVideos();
for (const v of vids.slice(0, 3)) { const { id, ...d } = v; d.title = X("vt"); d.description = X("vd"); d.url = JS; await B.saveVideo(id, d); }
await B.saveLibraryItem(null, { kind: "drill", title: X("libtitle"), skill: "passing", ages: ["U10"], minutes: 10, setup: X("libsetup"), steps: X("libsteps"), points: X("libpoints"), link: JS });
B.playlistSample.push({ id: "xssVideo001", title: X("pltitle") });
await B.saveLibraryItem(null, { kind: "plan", title: X("libplan"), skill: "passing", ages: [], minutes: 60, setup: "", steps: X("libplansteps"), points: "", link: "https://example.com/" + '"><b id=PWNliblink>' });
await B.addInvite(X("inv").toLowerCase().replace(/\s/g, "") + "@x.com", "t1").catch(() => {});
// AI answers with attack text
globalThis.fetch = async (url, opt = {}) => {
  const body = opt.body ? JSON.parse(opt.body) : {}; const s = body.schema;
  const J = (st, d) => ({ ok: st < 300, status: st, json: async () => d });
  if (String(url).endsWith("/usage")) return J(200, { day: "d", mine: 1, perCoach: 10, club: 1, perDay: 100 });
  if (!s) return J(200, { text: X("aitext") });
  if (s.properties?.weeks) return J(200, { text: JSON.stringify({ weeks: [{ title: X("aiw"), parentMessage: X("aip"), homePractice: X("aih"), sessions: [{ name: X("ais"), mainSkill: "passing", alsoWorkOn: X("aia"), focus: X("aif"), plan: X("aipl") }] }] }) });
  if (s.properties?.goals) return J(200, { text: JSON.stringify({ message: X("aim"), goals: X("aig"), parentTips: X("ait"), outline: X("aio") }) });
  if (s.properties?.roles) return J(200, { text: JSON.stringify({ notes: X("ain"), roles: Object.fromEntries(Object.keys(s.properties.roles.properties).map((k) => [k, X("air" + k)])) }) });
  return J(200, { text: JSON.stringify({ notes: X("aix"), focus: X("aifx"), plan: X("aiplx") }) });
};
const seen = new Set();
const scan = (where) => {
  for (const m of (document.body.textContent + " " + [...document.querySelectorAll("textarea,input")].map((e) => e.value || e.textContent).join(" ")).matchAll(/id=PWN(\w+)/g)) seen.add(m[1]);
  const all = [...document.querySelectorAll("*")];
  for (const el of all) {
    for (const a of el.attributes || []) {
      if (/^on/i.test(a.name)) finds.push(`${where}: <${el.tagName.toLowerCase()} ${a.name}> (id=${el.id})`);
      if (/^(href|src|action|formaction)$/i.test(a.name) && /^\s*javascript:/i.test(a.value)) finds.push(`${where}: ${a.name}=${a.value.slice(0, 40)} on <${el.tagName.toLowerCase()}>`);
    }
    if (/^PWN/.test(el.id || "")) finds.push(`${where}: element id=${el.id}`);
    if (el.tagName === "SCRIPT" && /alert/.test(el.textContent)) finds.push(`${where}: script element`);
  }
};
const routes = ["#home", "#team-t1", "#team-t2", "#plan-t1", "#plan-t2", "#planedit-t1", "#teams", "#skills", "#skills-passing", "#way", "#coach", "#start", "#start-t2", "#library", "#templates", "#planedit-t2", "#ai-settings", "#prompts", "#admin", "#families", "#me", "#athome-t1", "#athome-t2", "#guide", "#guide-t1", "#guide-t2",
  '#team-"><img src=x onerror=alert(9) id=PWNhash>', '#plan-<b id=PWNhash2>', '#planedit-<b id=PWNhash3>', '#skills-<b id=PWNhash4>', '#start-<b id=PWNhash5>', '#templates-<b id=PWNhash6>', '#way-<b id=PWNhash7>', '#athome-<b id=PWNhash8>', '#guide-<b id=PWNhash9>'];
const roles = ["", "u-new", "u-wait", "u-pending", "u-parent", "u-p3", "u-coach", "u-coach2", "u-admin"];
let pages = 0;
for (const r of roles) {
  B.previewSwitch(r); await wait(700);
  for (const h of routes) {
    loc.hash = h; await wait(350); pages++; scan(`${r || "signed-out"} ${h.slice(0, 30)}`);
    // open every dialog-ish/details control that only shows text
    for (const d of document.querySelectorAll("details")) d.setAttribute("open", "");
  }
  // AI flows as coach/admin
  if (r === "u-coach" || r === "u-admin") {
    loc.hash = "#planedit-t2"; await wait(600);
    for (const b of document.querySelectorAll("[data-action=aiHelp]")) { b.click(); await wait(400); scan(`${r} aiHelp ${b.dataset.kind}`); }
    // library dialogs and the week form's picker
    loc.hash = "#library"; await wait(600);
    for (const b of [...document.querySelectorAll("[data-action=libEdit],[data-action=libCopy]")].slice(0, 3)) { b.click(); await wait(300); scan(`${r} lib dialog`); }
    loc.hash = "#team-t2"; await wait(600);
    const nw = document.querySelector("[data-action=newWeek]"); if (nw) { nw.click(); await wait(500); scan(`${r} week form`); }
    for (const t of ["t1", "t2"]) {
      loc.hash = "#athome-" + t; await wait(600);
      const eh = document.querySelector("[data-action=editHome]");
      if (eh) { eh.click(); await wait(400); scan(`${r} home form ${t}`);
        document.querySelector("[data-action=homeFromPlaylist]").click(); const hf = document.querySelector("form[data-form=home]");
        hf.querySelector("[name=plurl]").value = "PL1234567890abcdef"; document.querySelector("[data-action=homePlaylistGo]").click(); await wait(900); scan(`${r} home playlist ${t}`);
        hf.dispatchEvent(new window.Event("submit", { bubbles: true, cancelable: true })); await wait(900); scan(`${r} home saved ${t}`); loc.hash = "#athome-" + t; await wait(600); scan(`${r} home after ${t}`); }
    }
    // copying a template into another team
    loc.hash = "#planedit-t3"; await wait(800); scan(`${r} template picker`);
    const use = document.querySelector("[data-action=useTemplate]"); if (use) { use.click(); await wait(900); scan(`${r} template copied`); }
    // a YouTube playlist with a hostile title
    loc.hash = "#skills"; await wait(600);
    const np = document.querySelector("[data-action=newPlaylist]");
    if (np) { np.click(); await wait(300); const f = document.querySelector("form[data-form=playlistFind]"); f.querySelector("[name=url]").value = "PL1234567890abcdef"; f.dispatchEvent(new window.Event("submit", { bubbles: true, cancelable: true })); await wait(900); scan(`${r} playlist review`);
      const af = document.querySelector("form[data-form=playlistAdd]"); af?.querySelectorAll("select[name^=skill-]").forEach((s) => s.querySelectorAll("option")[1]?.setAttribute("selected", ""));
      af?.dispatchEvent(new window.Event("submit", { bubbles: true, cancelable: true })); await wait(1200); scan(`${r} playlist added`); loc.hash = "#skills"; await wait(600); scan(`${r} skills after playlist`); }
    // play a video thumbnail
    for (const p of [...document.querySelectorAll("[data-action=play]")].slice(0, 2)) { p.click(); await wait(100); }
    scan(`${r} play`);
    // open a video in the player, rate it, and search
    const w = document.querySelector("[data-action=watch]"); if (w) { w.click(); await wait(200); scan(`${r} watch`); document.querySelector("dialog [data-action=rate]")?.click(); await wait(400); scan(`${r} watch rated`); document.querySelector("[data-action=closeDialog]")?.click(); }
    const sb = document.querySelector("[data-vsearch]"); if (sb) { sb.value = "<img"; sb.dispatchEvent(new window.Event("input", { bubbles: true })); await wait(100); scan(`${r} search`); sb.value = ""; sb.dispatchEvent(new window.Event("input", { bubbles: true })); }
  }
}
// dialogs: render them by scanning dlg too (scan covers document)
console.log("pages scanned:", pages);
console.log("payloads shown as plain text:", [...seen].sort().join(" "));
console.log("FINDINGS", finds.length); for (const f of [...new Set(finds)].slice(0, 60)) console.log("  " + f);
console.log("ERRORS", errs.slice(0, 10));
process.exit(0);
