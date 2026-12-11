// LUSC Club Hub: the whole app in one file. No build step needed.
import * as cfg from "./config.js";
import {
  SKILLS, LEVELS, RATINGS, skillLabel, levelLabel, esc, escLines, safeUrl, platformOf,
  PLATFORM_LABEL, youtubeId, todayStr, mondayOf, prettyDate, videoScore,
} from "./util.js";
import {
  FORMATS, MAX_FORMATIONS, SET_PLAY_TYPES, setPlayType, parseFormation, positionsFor, setPlayPositions,
  gridSize, cellRC, cellCentre, cellAt, startCell, rowLabel, cellLabel, cellPositions, okRect,
  pitchSVG, movePitch, highlightRole, enablePitchDrag,
  SET_PIECE_GROUPS, MAX_VARIATIONS, GROUPED_TYPES, mirrorXY, sideOf,
} from "./pitch.js";
import { AIM, PILLARS, AWARENESS, FOCUS_2026, HOW_WE_COACH, FOR_PARENTS, LEARN_MORE, PILLAR_OF_SKILL } from "./philosophy.js";

const params = new URLSearchParams(location.search);
const usePreview = params.has("preview") || String(cfg.firebaseConfig.apiKey || "").startsWith("PASTE");
const B = usePreview ? await import("./backend-preview.js") : await import("./backend-firebase.js");

// ---------------- state ----------------
const S = {
  spUI: {}, ready: false, user: null, profile: null, setup: null,
  teams: [], coaches: [], users: null, families: null, videos: null, myRatings: {},
  teamCache: {}, years: {}, filter: { skill: "", level: "", sort: "top" }, planUI: { teamId: null, fi: 0, cell: null, role: null },
};
const main = document.getElementById("main");
const dlg = document.getElementById("dlg");

const isAdmin = () => S.profile?.role === "admin";
const isApproved = () => S.profile?.status === "approved";
const isCoach = () => isApproved() && (S.profile.role === "coach" || isAdmin());
// Coaches look after families on their own team; the admin looks after every team.
const familyTeam = () => (isAdmin() ? null : S.profile.teamId);
const canApproveFamilies = () => isAdmin() || (isCoach() && !!teamById(S.profile.teamId));
// A coach getting next season's team ready (they copied it from their current team) can edit it before moving across.
const preparing = (teamId) => { const t = teamById(teamId); return !!t && S.profile?.role === "coach" && isApproved() && t.createdBy === S.user?.uid && t.copiedFrom === S.profile.teamId; };
const canEditTeam = (teamId) => isAdmin() || (S.profile?.role === "coach" && isApproved() && S.profile.teamId === teamId) || preparing(teamId);
const canCopyTeam = (teamId) => isAdmin() || (S.profile?.role === "coach" && isApproved() && S.profile.teamId === teamId);
// Next season's copies of a team that are still open.
const copiesOf = (teamId) => S.teams.filter((t) => t.copiedFrom === teamId && !t.retired);
const canEditVideo = () => isCoach();
const teamById = (id) => S.teams.find((t) => t.id === id);
const teamName = (id) => { const t = teamById(id); return t ? `${t.name} (${t.year})` : "No team"; };
const coachesOf = (teamId) => S.coaches.filter((c) => c.teamId === teamId && c.status === "approved");
const myName = () => S.profile?.name || "";

// ---------------- small UI helpers ----------------
let toastTimer;
function toast(msg, bad = false) {
  const t = document.getElementById("toast");
  t.textContent = msg; t.className = "toast show" + (bad ? " bad" : "");
  clearTimeout(toastTimer); toastTimer = setTimeout(() => (t.className = "toast"), 3500);
}
function fail(e) { console.error(e); toast(e?.message || "Something went wrong. Please try again.", true); }

function openDialog(html) { dlg.returnValue = ""; dlg.innerHTML = html; dlg.showModal(); dlg.querySelector("input,textarea,select")?.focus(); }
function closeDialog() { dlg.close(); dlg.innerHTML = ""; }
function confirmBox(message, okLabel = "Yes, remove") {
  return new Promise((resolve) => {
    openDialog(`<form method="dialog" class="dlg-body">
      <p>${esc(message)}</p>
      <div class="row end"><button value="no" class="btn ghost">Cancel</button><button value="yes" class="btn danger">${esc(okLabel)}</button></div>
    </form>`);
    dlg.addEventListener("close", () => { resolve(dlg.returnValue === "yes"); dlg.innerHTML = ""; }, { once: true });
  });
}
const skillOptions = (sel, withNone) =>
  (withNone ? `<option value="">— none —</option>` : "") +
  SKILLS.map((s) => `<option value="${s.key}" ${s.key === sel ? "selected" : ""}>${esc(s.label)}</option>`).join("");
const levelOptions = (sel) => LEVELS.map((l) => `<option value="${l.key}" ${l.key === sel ? "selected" : ""}>${esc(l.label)}</option>`).join("");
// Team pickers leave out retired teams (apart from the one already chosen).
function teamOptions(sel) {
  const open = S.teams.filter((t) => !t.retired || t.id === sel);
  const years = [...new Set(open.map((t) => t.year))].sort((a, b) => b - a);
  return years.map((y) => `<optgroup label="${esc(y)}">` +
    open.filter((t) => t.year === y).sort((a, b) => a.name.localeCompare(b.name))
      .map((t) => `<option value="${esc(t.id)}" ${t.id === sel ? "selected" : ""}>${esc(t.name)}</option>`).join("") +
    `</optgroup>`).join("");
}

// Season chips for picking a year. The newest season with open teams is picked first.
function pickedYear(scope) {
  const years = [...new Set(S.teams.map((t) => t.year))].sort((a, b) => b - a);
  const y = S.years[scope] ?? (scope === "admin" ? "all" : teamById(S.profile?.teamId)?.year);
  if (y === "all" || years.includes(y)) return y;
  return S.teams.filter((t) => !t.retired).map((t) => t.year).sort((a, b) => b - a)[0] ?? years[0] ?? "all";
}
function yearChips(scope) {
  const years = [...new Set(S.teams.map((t) => t.year))].sort((a, b) => b - a);
  if (years.length < 2) return "";
  const on = pickedYear(scope);
  const chip = (y, label) => `<button type="button" class="chip-btn ${on === y ? "on" : ""}" data-action="pickYear" data-scope="${scope}" data-year="${y}" aria-pressed="${on === y}">${label}</button>`;
  return `<div class="chip-row year-chips" role="group" aria-label="Season">${years.map((y) => chip(y, `${esc(y)} season`)).join("")}${chip("all", "All years")}</div>`;
}
const inYear = (scope) => { const y = pickedYear(scope); return (t) => y === "all" || t.year === y; };
const byName = (a, b) => a.name.localeCompare(b.name);

// Simple line icons for the navigation bar.
const ICONS = {
  team: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l7 3v5c0 4.5-3 8.3-7 10-4-1.7-7-5.5-7-10V6z"/><path d="M9 12l2 2 4-4"/></svg>`,
  skills: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.5" fill="currentColor"/></svg>`,
  teams: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="9" cy="8" r="3.2"/><path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6"/><circle cx="17" cy="9" r="2.6"/><path d="M16 14.2c2.9.3 5 2.6 5 5.8"/></svg>`,
  admin: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12M20 18h0"/><circle cx="16" cy="6" r="2"/><circle cx="10" cy="12" r="2"/><circle cx="18" cy="18" r="2"/></svg>`,
  families: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="10" cy="8" r="3.6"/><path d="M3 20c0-3.9 3.1-7 7-7 1.6 0 3 .5 4.2 1.4"/><path d="M15.5 17.5l2 2 4-4"/></svg>`,
  way: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17l-5.9 3.1 1.3-6.6L2.5 8.9l6.6-.8z"/></svg>`,
  me: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="8" r="4"/><path d="M4 21c0-4.4 3.6-8 8-8s8 3.6 8 8"/></svg>`,
};

// The official Google and Microsoft marks for the sign-in buttons.
const LOGO_GOOGLE = `<svg viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/><path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/><path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/><path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/></svg>`;
const LOGO_MICROSOFT = `<svg viewBox="0 0 21 21" aria-hidden="true"><rect x="1" y="1" width="9" height="9" fill="#F25022"/><rect x="11" y="1" width="9" height="9" fill="#7FBA00"/><rect x="1" y="11" width="9" height="9" fill="#00A4EF"/><rect x="11" y="11" width="9" height="9" fill="#FFB900"/></svg>`;

// Club photos live in /img. To use your own, replace those files and keep the same names.
const PHOTOS = { team: "img/hero.jpg", plan: "img/training.jpg", skills: "img/training2.jpg", teams: "img/clubday.jpg", admin: "img/coaches.jpg", me: "img/training2.jpg", way: "img/coaches.jpg", welcome: "img/hero.jpg" };

// A full-width photo header with a dark fade, a big title and optional buttons and tabs.
function banner({ photo, eyebrow = "", title, sub = "", actions = "", tabs = "", small = false }) {
  return `<section class="banner bleed ${small ? "small" : ""}" style="background-image:url('${photo}')">
    <div class="banner-in"><div>${eyebrow ? `<p class="eyebrow">${eyebrow}</p>` : ""}<h1>${title}</h1>${sub ? `<p class="sub">${sub}</p>` : ""}</div>
      ${actions ? `<div class="actions">${actions}</div>` : ""}</div>
    ${tabs}
  </section>`;
}

// ---------------- loading ----------------
async function loadSession() {
  S.profile = null; S.users = null; S.families = null; S.videos = null; S.myRatings = {}; S.teamCache = {}; S.coaches = [];
  if (!S.user) return;
  const [profile, teams, setup] = await Promise.all([B.getProfile(S.user.uid), B.listTeams(), B.getSetup()]);
  S.profile = profile; S.teams = teams; S.setup = setup;
  if (isApproved()) S.coaches = await B.listCoaches();
}
async function refreshBasics() {
  S.teams = await B.listTeams();
  if (S.user) S.profile = await B.getProfile(S.user.uid);
  if (isApproved()) S.coaches = await B.listCoaches();
  S.users = null; S.families = null;
}
// Families waiting for approval and pre-approved emails (coaches and the admin only).
async function ensureFamilies() {
  if (S.families) return S.families;
  const t = familyTeam();
  const [waiting, invites] = await Promise.all([B.listWaitingParents(t), B.listInvites(t)]);
  waiting.sort((a, b) => a.email.localeCompare(b.email)); invites.sort((a, b) => a.email.localeCompare(b.email));
  return (S.families = { waiting, invites });
}
async function ensureVideos() {
  if (S.videos) return;
  const [videos, mine] = await Promise.all([B.listVideos(), B.getMyRatings()]);
  S.videos = videos; S.myRatings = mine || {};
}
async function ensureTeam(teamId) {
  if (S.teamCache[teamId]) return S.teamCache[teamId];
  const [plan, weeks] = await Promise.all([B.getPlan(teamId), B.listWeeks(teamId)]);
  return (S.teamCache[teamId] = { plan, weeks });
}

// ---------------- chrome (header, nav, preview bar) ----------------
function renderChrome() {
  document.title = `${cfg.SITE_TITLE} · ${cfg.CLUB_NAME}`;
  document.getElementById("club").textContent = cfg.CLUB_NAME;
  document.getElementById("site-title").textContent = cfg.SITE_TITLE;
  const nav = document.getElementById("nav");
  const route = location.hash || "#home";
  const links = isApproved()
    ? [["#home", "My team", ICONS.team], ["#skills", "Skills", ICONS.skills], ["#way", "Our way", ICONS.way], ["#teams", "Teams", ICONS.teams], ...(isAdmin() ? [["#admin", "Admin", ICONS.admin]] : S.profile.role === "coach" ? [["#families", "Families", ICONS.families]] : []), ["#me", "Me", ICONS.me]]
    : [];
  nav.innerHTML = links.map(([href, label, icon]) => {
    const active = href === "#home" ? route === "#home" || /^#(team|plan|planedit)-/.test(route) : route.startsWith(href);
    return `<a href="${href}" class="${active ? "active" : ""}"${active ? ` aria-current="page"` : ""}><span class="ico" aria-hidden="true">${icon}</span><span>${label}</span></a>`;
  }).join("");
  document.body.classList.toggle("has-nav", links.length > 0);
  document.getElementById("foot-club").textContent = cfg.CLUB_NAME;
  document.getElementById("foot-note").textContent = `${cfg.SITE_TITLE} · for our coaches, players and parents`;

  const pb = document.getElementById("preview-bar");
  if (B.isPreview) {
    pb.hidden = false;
    pb.innerHTML = `<strong>PREVIEW</strong><span class="pb-note">Sample data and pretend sign-in. Nothing is saved.</span>
      <label>View as <select data-change="previewAs">${B.PREVIEW_PEOPLE.map((p) =>
        `<option value="${p.key}" ${p.key === (S.user?.uid || "") ? "selected" : ""}>${esc(p.label)}</option>`).join("")}</select></label>
      <button class="btn small ghost-light" data-action="previewReset">Reset</button>`;
  }
}

// ---------------- router ----------------
let renderToken = 0;
async function render() {
  const token = ++renderToken;
  renderChrome();
  if (!S.ready) { main.innerHTML = `<div class="loading">Loading…</div>`; return; }
  try {
    let html;
    if (!S.user) html = viewSignedOut();
    else if (!S.profile) html = viewRegister();
    else if (!isApproved()) html = viewPending();
    else {
      // Routes are plain hashes: #home, #team-ID, #plan-ID, #planedit-ID, #teams, #skills, #skills-KEY, #way, #way-KEY, #admin, #families, #me
      const h = location.hash.slice(1);
      if (!h.startsWith("planedit-")) E = null;
      if (h.startsWith("team-")) html = await viewTeam(h.slice(5));
      else if (h.startsWith("plan-")) html = await viewPlan(h.slice(5));
      else if (h.startsWith("planedit-")) html = await viewPlanEdit(h.slice(9));
      else if (h === "skills" || h.startsWith("skills-")) html = await viewSkills(h.startsWith("skills-") ? h.slice(7) : undefined);
      else if (h === "way" || h.startsWith("way-")) html = viewWay();
      else if (h === "teams") html = viewTeams();
      else if (h === "admin" && isAdmin()) html = await viewAdmin();
      else if (h === "families" && (isAdmin() || isCoach())) html = await viewFamilies();
      else if (h === "me") html = await viewMe();
      else html = await viewHome();
    }
    if (token !== renderToken) return;
    main.innerHTML = html;
    if (location.hash.startsWith("#way-")) document.getElementById(location.hash.slice(1))?.scrollIntoView({ block: "start" });
  } catch (e) {
    if (token !== renderToken) return;
    main.innerHTML = `<div class="card"><h2>Something went wrong</h2><p>${esc(e.message || e)}</p><button class="btn" data-action="reload">Try again</button></div>`;
    console.error(e);
  }
}

// ---------------- views ----------------
function viewSignedOut() {
  const g = cfg.SIGN_IN_WITH_GOOGLE !== false || B.isPreview;
  const m = cfg.SIGN_IN_WITH_MICROSOFT || B.isPreview;
  const headline = esc(cfg.HERO_HEADLINE || "Every player. Every week.").replace(/^(.*?\.)\s*(.+)$/, "$1 <em>$2</em>");
  const feature = (n, t, d) => `<div class="feature"><div class="num">${n}</div><h3>${t}</h3><p>${d}</p></div>`;
  return `<div class="landing bleed">
    <section class="hero-photo"><div class="hero-in">
      <p class="eyebrow">${esc(cfg.CLUB_NAME)} · ${esc(cfg.SITE_TITLE)}</p>
      <h1>${headline}</h1>
      <p class="lead">The season plan, this week's training focus and practice videos to try at home, in one place for coaches, players and parents.</p>
      <div class="signin">
        ${g ? `<button class="sso google" data-action="signIn" data-provider="google"><span class="sso-logo">${LOGO_GOOGLE}</span><span class="sso-text">Sign in with Google</span></button>` : ""}
        ${m ? `<button class="sso microsoft" data-action="signIn" data-provider="microsoft"><span class="sso-logo">${LOGO_MICROSOFT}</span><span class="sso-text">Sign in with Microsoft</span></button>` : ""}
      </div>
      <p class="fine signin-note">Club members only. We keep your team, a coach's name, and a family's email until their coach approves them. No children's names, ages or contact details.</p>
    </div></section>
    <section class="features"><div class="features-in">
      ${feature("01", "Season plan", "How we line up, what each position does as the ball moves, and our corners and free kicks.")}
      ${feature("02", "Weekly focus", "What we're working on at training this week, with clips from YouTube, Instagram and Facebook.")}
      ${feature("03", "Practice at home", "Ball mastery, passing, shooting and more, from beginner to advanced, rated by parents.")}
    </div></section>
    <section class="split"><div class="ph" style="background-image:url('img/training.jpg')" role="img" aria-label="A club training session at night"></div>
      <div class="tx"><p class="eyebrow">Built by our coaches</p><h2>One place to go back to all season</h2>
      <p class="muted">Coaches post the plan and the weekly focus. Parents pick their child's team once and see it every time they sign in.</p></div></section>
  </div>`;
}

function viewRegister() {
  const noTeams = S.teams.length === 0;
  const claim = !S.setup ? `<div class="card accent">
      <h2>First-time set-up</h2>
      <p>This site has no administrator yet. If you are the person setting it up, make yourself the administrator now. Only the first person can do this.</p>
      <form data-form="claimAdmin" class="stack">
        <label>Your name (shown to parents as a coach)<input name="name" required maxlength="60" placeholder="e.g. Coach Cuong"></label>
        <button class="btn">Make me the administrator</button>
      </form></div>` : "";
  return `${banner({ photo: PHOTOS.welcome, eyebrow: esc(cfg.CLUB_NAME), title: "Welcome", sub: "One quick step and you're in." })}
  <div class="welcome-card">${claim}<div class="card">
    <h2>Join your team</h2>
    ${noTeams ? `<p>No teams have been set up yet. Please check back once the club administrator has added this season's teams.</p>` : `
    <form data-form="register" class="stack">
      <fieldset class="seg"><legend>I am a…</legend>
        <label><input type="radio" name="role" value="parent" checked data-change="roleToggle"> Parent / carer</label>
        <label><input type="radio" name="role" value="coach" data-change="roleToggle"> Coach</label>
      </fieldset>
      <label>Team (grouped by year)<select name="teamId" required><option value="">Choose your team…</option>${teamOptions("")}</select></label>
      <label class="coach-only" hidden>Your name (shown to parents)<input name="name" maxlength="60" placeholder="e.g. Coach Sam"></label>
      <p class="fine parent-only">Your team's coach or the club administrator lets new families in. If your coach has already added your email, you'll go straight in.</p>
      <p class="fine coach-only" hidden>Coach accounts need the club administrator's approval before you can post.</p>
      <button class="btn">Join team</button>
    </form>`}
    <p class="fine">We store only your role and team (plus your name if you coach). For a family, we also keep the email you signed in with until a coach approves you, so they know who you are; then it's deleted. <a href="#" data-action="signOut">Sign out</a></p>
  </div></div>`;
}

function viewPending() {
  if (S.profile.role === "parent") {
    return `${banner({ photo: PHOTOS.welcome, eyebrow: esc(cfg.CLUB_NAME), title: "Thanks for joining" })}<div class="welcome-card"><div class="card"><h2>Almost there</h2>
    <p>You've asked to join <strong>${esc(teamName(S.profile.teamId))}</strong>. The team's coach or the club administrator will let you in soon. Come back and check again later.</p>
    <p>To speed it up, tell your coach the email you signed in with:<br><strong>${esc(S.profile.email || S.user.email || "")}</strong></p>
    <div class="row"><button class="btn" data-action="reload">Check again</button><button class="btn ghost" data-action="signOut">Sign out</button></div></div>
    <div class="card"><h2>Picked the wrong team?</h2><form data-form="changeTeam" data-keep="1" class="row"><select name="teamId" required>${teamOptions(S.profile.teamId)}</select><button class="btn">Save</button></form>
    <p class="fine">We keep your sign-in email only until you're approved, then it's deleted. <a href="#" data-action="leave">Remove my request</a></p></div></div>`;
  }
  return `${banner({ photo: PHOTOS.welcome, eyebrow: esc(cfg.CLUB_NAME), title: `Thanks, ${esc(myName())}` })}<div class="welcome-card"><div class="card"><h2>Almost there</h2>
    <p>Your coach account for <strong>${esc(teamName(S.profile.teamId))}</strong> is waiting for the club administrator to approve it. You'll be able to post once approved — just come back and refresh.</p>
    <div class="row"><button class="btn" data-action="reload">Check again</button><button class="btn ghost" data-action="signOut">Sign out</button></div></div></div>`;
}

async function familiesNotice() {
  if (!canApproveFamilies()) return "";
  const n = (await ensureFamilies().catch(() => ({ waiting: [] }))).waiting.length;
  return n ? `<a class="notice" href="#families"><strong>${n} ${n === 1 ? "family is" : "families are"} waiting for approval.</strong> <span>Review now →</span></a>` : "";
}

// Next season's team is ready (or this team has finished): offer to move across.
function seasonNotice() {
  const t = teamById(S.profile.teamId);
  if (!t || isAdmin()) return "";
  const copies = copiesOf(t.id);
  if (copies.length) return copies.map((c) => `<div class="notice"><strong>${esc(teamName(c.id))} is set up for next season.</strong>
    <span class="row"><a class="btn small ghost" href="#team-${esc(c.id)}">Have a look</a><button class="btn small" data-action="moveToTeam" data-id="${esc(c.id)}" data-name="${esc(teamName(c.id))}">Move to this team</button></span></div>`).join("");
  if (t.retired) return `<div class="notice"><strong>${esc(teamName(t.id))} has finished for the year.</strong>${S.profile.role === "parent" ? `<a class="btn small" href="#me">Choose this season's team</a>` : `<span>Ask the club administrator to put you on this season's team.</span>`}</div>`;
  return "";
}

async function viewHome() {
  const t = teamById(S.profile.teamId);
  if (t) {
    const [fam, html] = await Promise.all([familiesNotice(), viewTeam(t.id)]);
    const notice = seasonNotice() + fam;
    const i = html.indexOf("</section>") + 10; // show the notice just under the team's photo header
    return notice && i > 9 ? html.slice(0, i) + notice + html.slice(i) : notice + html;
  }
  if (isAdmin()) {
    return `${banner({ photo: PHOTOS.team, eyebrow: "Administrator", title: `Hi ${esc(myName())}`, small: true })}<div class="card"><h2>Get started</h2>
      <p>You're the administrator. ${S.teams.length ? "Pick your own team on the Admin page so it shows here." : "Start by adding this season's teams."}</p>
      <a class="btn" href="#admin">Go to Admin</a></div>`;
  }
  if (S.profile.role === "parent") {
    return `${banner({ photo: PHOTOS.team, title: "Choose your team", small: true })}<div class="card"><h2>Choose your team</h2><p>Your previous team is no longer listed. Please choose your team. Its coach or the club administrator will let you in.</p>
      <form data-form="changeTeam" class="stack"><select name="teamId" required><option value="">Choose…</option>${teamOptions("")}</select><button class="btn">Save</button></form></div>`;
  }
  return `${banner({ photo: PHOTOS.team, title: "No team yet", small: true })}<div class="card"><h2>Your team was removed</h2><p>Please ask the club administrator to set you up on a team.</p></div>`;
}

function linkList(links) {
  const items = (links || []).map((l) => {
    const url = safeUrl(l.url); if (!url) return "";
    const p = platformOf(url), id = youtubeId(url);
    return `<li class="link-item">${id ? `<button class="mini-thumb" data-action="play" data-yt="${esc(id)}" aria-label="Play video"><img src="https://i.ytimg.com/vi/${esc(id)}/mqdefault.jpg" alt="" loading="lazy"><span class="play">▶</span></button>` : ""}
      <a href="${esc(url)}" target="_blank" rel="noopener noreferrer"><span class="badge plat-${p}">${PLATFORM_LABEL[p]}</span> ${esc(l.title || url)}</a></li>`;
  }).join("");
  return items ? `<ul class="links">${items}</ul>` : "";
}

function weekCard(teamId, w, { highlight = false, related = [] } = {}) {
  const edit = canEditTeam(teamId)
    ? `<div class="row end"><button class="btn small ghost" data-action="editWeek" data-team="${esc(teamId)}" data-id="${esc(w.id)}">Edit</button><button class="btn small ghost danger-text" data-action="deleteWeek" data-team="${esc(teamId)}" data-id="${esc(w.id)}">Delete</button></div>` : "";
  const rel = related.length ? `<div class="practice"><h4>Practice at home: top-rated ${esc(skillLabel(w.skill))} videos</h4>
      <div class="video-grid compact">${related.map((v) => videoCard(v, true)).join("")}</div>
      <a href="#skills-${esc(w.skill)}" class="more">See all ${esc(skillLabel(w.skill))} videos →</a></div>` : "";
  const area = PILLARS.find((p) => p.key === PILLAR_OF_SKILL[w.skill]);
  const why = area ? `<p class="fine way-tie">Part of <a href="#way-${esc(area.key)}">${esc(area.title.toLowerCase())}</a> in our Club Development Philosophy.</p>` : "";
  return `<article class="card week ${highlight ? "accent" : ""}">
    <div class="week-head"><span class="when">Week of ${esc(prettyDate(w.weekOf))}</span>${w.skill ? `<span class="chip">${esc(skillLabel(w.skill))}</span>` : ""}</div>
    <h3>${esc(w.title)}</h3>
    ${w.notes ? `<p>${escLines(w.notes)}</p>` : ""}
    ${linkList(w.links)}
    ${why}
    ${rel}
    ${edit}
  </article>`;
}

async function viewTeam(teamId) {
  const t = teamById(teamId);
  if (!t) return `<div class="card"><h2>Team not found</h2><a href="#teams">See all teams</a></div>`;
  const [{ plan, weeks }] = await Promise.all([ensureTeam(teamId), ensureVideos()]);
  const sorted = [...weeks].sort((a, b) => a.weekOf.localeCompare(b.weekOf));
  const thisMonday = mondayOf(todayStr());
  const past = sorted.filter((w) => w.weekOf <= thisMonday);
  const current = past.length ? past[past.length - 1] : sorted.find((w) => w.weekOf > thisMonday);
  const upcoming = sorted.filter((w) => w.weekOf > thisMonday && w !== current);
  const earlier = past.filter((w) => w !== current).reverse();
  const related = (skill) => !skill ? [] : S.videos.filter((v) => v.skill === skill).sort((a, b) => videoScore(b) - videoScore(a)).slice(0, 3);
  const editor = canEditTeam(teamId);

  const copy = canCopyTeam(teamId) ? `<button class="btn ghost" data-action="copyTeam" data-team="${esc(teamId)}">Copy to a new season</button>` : "";
  const prep = preparing(teamId) ? `<div class="notice"><strong>You're getting this team ready for next season.</strong>
    <span class="row"><span class="muted">You're still on ${esc(teamName(S.profile.teamId))}.</span><button class="btn small" data-action="moveToTeam" data-id="${esc(teamId)}" data-name="${esc(teamName(teamId))}">Move to this team now</button></span></div>` : "";
  return `${teamHead(t, "week", editor || copy ? `${editor ? `<button class="btn" data-action="newWeek" data-team="${esc(teamId)}">+ Add a week</button><a class="btn ghost" href="#planedit-${esc(teamId)}">${plan ? "Edit" : "Write"} season plan</a>` : ""}${copy}` : "")}${prep}
    <h2 class="section">${current && current.weekOf <= thisMonday ? "This week" : "Next up"}</h2>
    ${current ? weekCard(teamId, current, { highlight: true, related: related(current.skill) }) : `<div class="card"><p class="muted">No weekly focus posted yet.${editor ? " Tap “Add a week” to post the first one." : ""}</p></div>`}
    ${upcoming.length ? `<h2 class="section">Coming up</h2>${upcoming.map((w) => weekCard(teamId, w)).join("")}` : ""}
    <h2 class="section">Season plan</h2>
    ${planSummary(teamId, plan)}
    <h2 class="section">How we develop players</h2>
    <a class="card way-link" href="#way"><strong>Club Development Philosophy</strong>
      <span class="muted">The five areas every LUSC team works on: ${PILLARS.map((p) => esc(p.title.toLowerCase())).join(", ")}, plus awareness.</span>
      <span class="more">Read it →</span></a>
    ${earlier.length ? `<details class="earlier"><summary>Earlier weeks (${earlier.length})</summary>${earlier.map((w) => weekCard(teamId, w)).join("")}</details>` : ""}`;
}

// The Club Development Philosophy: the same for every team. Words live in philosophy.js.
function viewWay() {
  const skillLinks = (keys) => keys.map((k) => `<a class="chip-btn" href="#skills-${esc(k)}">${esc(skillLabel(k))} videos</a>`).join("");
  const looks = (list) => `<ul class="way-list">${list.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>`;
  const pillar = (p, i) => `<article class="card way-pillar" id="way-${esc(p.key)}">
      <div class="way-num">${String(i + 1).padStart(2, "0")}</div>
      <h3>${esc(p.title)}</h3><p>${esc(p.what)}</p>
      <h4>What we look for</h4>${looks(p.look)}
      <div class="chip-row">${skillLinks(p.skills)}</div></article>`;
  return `${banner({ photo: PHOTOS.way, eyebrow: esc(cfg.CLUB_NAME), title: "Club Development Philosophy", sub: "How we develop junior players, the same at every age and in every team." })}
    <div class="card accent way-aim"><p class="eyebrow">Our aim</p><h3>${esc(AIM.title)}</h3><p>${esc(AIM.text)}</p>
      <div class="way-words">${AIM.words.map(([w, d]) => `<div><strong>${esc(w)}</strong><span>${esc(d)}</span></div>`).join("")}</div></div>
    <h2 class="section">Five areas we develop</h2>
    <nav class="chip-row way-jump" aria-label="Jump to an area">${[...PILLARS, { key: "awareness", title: AWARENESS.title }].map((p) => `<a class="chip-btn" href="#way-${esc(p.key)}">${esc(p.title)}</a>`).join("")}</nav>
    <div class="way-grid">${PILLARS.map(pillar).join("")}</div>
    <article class="card accent way-pillar" id="way-awareness"><p class="eyebrow">In everything we do</p><h3>${esc(AWARENESS.title)}</h3><p>${esc(AWARENESS.what)}</p>
      <h4>What we look for</h4>${looks(AWARENESS.look)}<div class="chip-row">${skillLinks(AWARENESS.skills)}</div></article>
    <h2 class="section">Our focus for 2026</h2>
    <div class="way-grid">${FOCUS_2026.map(([t, d]) => `<div class="card"><h3>${esc(t)}</h3><p>${esc(d)}</p></div>`).join("")}</div>
    <h2 class="section">How we coach</h2>
    <div class="card">${looks(HOW_WE_COACH)}</div>
    <h2 class="section">For parents</h2>
    <div class="card">${looks(FOR_PARENTS)}<a class="more" href="#skills">Go to the skills library →</a></div>
    <h2 class="section">Learn more</h2>
    <div class="card"><ul class="links">${LEARN_MORE.map(([t, u, d]) => `<li class="link-item"><a href="${esc(u)}" target="_blank" rel="noopener noreferrer">${esc(t)}</a> <span class="muted">${esc(d)}</span></li>`).join("")}</ul></div>`;
}

function viewTeams() {
  if (!S.teams.length) return banner({ photo: PHOTOS.teams, title: "Our teams", small: true }) + `<div class="card"><p>No teams yet.</p></div>`;
  const shown = S.teams.filter(inYear("teams"));
  const years = [...new Set(shown.map((t) => t.year))].sort((a, b) => b - a);
  const tile = (t) => {
    const c = coachesOf(t.id).map((x) => esc(x.name)).join(", ");
    const mine = t.id === S.profile.teamId;
    return `<a class="card team-tile ${mine ? "mine" : ""} ${t.retired ? "retired" : ""}" href="#team-${esc(t.id)}">${mine ? `<span class="tag">Your team</span>` : ""}<strong>${esc(t.name)}</strong><span class="muted">${c || "No coach listed"}</span></a>`;
  };
  const open = S.teams.filter((t) => !t.retired).length;
  return banner({ photo: PHOTOS.teams, eyebrow: esc(cfg.CLUB_NAME), title: "Our teams", sub: `${open} team${open === 1 ? "" : "s"} this season and earlier`, small: true }) +
    yearChips("teams") +
    years.map((y) => {
      const list = shown.filter((t) => t.year === y).sort(byName), live = list.filter((t) => !t.retired), old = list.filter((t) => t.retired);
      return `<h2 class="section">${esc(y)} season</h2>` +
        (live.length ? `<div class="team-list">${live.map(tile).join("")}</div>` : `<p class="muted">All of this season's teams have been retired.</p>`) +
        (old.length ? `<details class="earlier"><summary>Retired teams (${old.length})</summary><div class="team-list">${old.map(tile).join("")}</div></details>` : "");
    }).join("");
}

function videoCard(v, compact = false) {
  const url = safeUrl(v.url);
  const p = platformOf(url), id = youtubeId(url);
  const my = S.myRatings[v.id];
  const thumb = id
    ? `<button class="thumb" data-action="play" data-yt="${esc(id)}" aria-label="Play video"><img src="https://i.ytimg.com/vi/${esc(id)}/mqdefault.jpg" alt="" loading="lazy"><span class="play">▶</span></button>`
    : `<a class="thumb plat-${p}" href="${esc(url)}" target="_blank" rel="noopener noreferrer"><span>${PLATFORM_LABEL[p]} ↗</span></a>`;
  const rating = `<div class="rate" role="group" aria-label="Rate this video">${RATINGS.map((r) =>
    `<button class="rate-btn ${my === r.key ? "on" : ""} r-${r.key}" data-action="rate" data-id="${esc(v.id)}" data-value="${r.key}" title="${r.label}">${r.icon}<span class="lbl"> ${r.label}</span> <b>${v[r.key] || 0}</b></button>`).join("")}</div>`;
  return `<article class="video ${compact ? "compact" : ""}">
    ${thumb}
    <div class="video-body">
      <h4><a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(v.title)}</a></h4>
      <div class="chips"><span class="chip">${esc(skillLabel(v.skill))}</span><span class="chip lvl-${esc(v.level)}">${esc(levelLabel(v.level))}</span><span class="badge plat-${p}">${PLATFORM_LABEL[p]}</span></div>
      ${!compact && v.description ? `<p>${escLines(v.description)}</p>` : ""}
      ${rating}
      ${!compact && canEditVideo(v) ? `<div class="row end"><button class="btn small ghost" data-action="editVideo" data-id="${esc(v.id)}">Edit</button><button class="btn small ghost danger-text" data-action="deleteVideo" data-id="${esc(v.id)}">Delete</button></div>` : ""}
    </div></article>`;
}

async function viewSkills(skillFromUrl) {
  await ensureVideos();
  if (skillFromUrl !== undefined) S.filter.skill = SKILLS.some((s) => s.key === skillFromUrl) ? skillFromUrl : "";
  const f = S.filter;
  let list = S.videos.filter((v) => (!f.skill || v.skill === f.skill) && (!f.level || v.level === f.level));
  list.sort(f.sort === "new" ? (a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0) : (a, b) => videoScore(b) - videoScore(a));
  const count = (k) => S.videos.filter((v) => v.skill === k).length;
  return `${banner({ photo: PHOTOS.skills, eyebrow: "Practice at home", title: "Skills library", sub: `Videos to practice with your child. Rate each one so the best rise to the top. <a class="on-dark" href="#way">Why these skills matter →</a>`, actions: isCoach() ? `<button class="btn" data-action="newVideo">+ Add a video</button>` : "" })}
    <div class="filters">
      <div class="chip-row">
        <a href="#skills-all" class="chip-btn ${!f.skill ? "on" : ""}">All (${S.videos.length})</a>
        ${SKILLS.map((s) => `<a href="#skills-${s.key}" class="chip-btn ${f.skill === s.key ? "on" : ""}">${esc(s.label)} (${count(s.key)})</a>`).join("")}
      </div>
      <div class="row">
        <label class="inline">Level <select data-change="filterLevel"><option value="">All levels</option>${LEVELS.map((l) => `<option value="${l.key}" ${f.level === l.key ? "selected" : ""}>${l.label}</option>`).join("")}</select></label>
        <label class="inline">Sort <select data-change="filterSort"><option value="top" ${f.sort === "top" ? "selected" : ""}>Most liked</option><option value="new" ${f.sort === "new" ? "selected" : ""}>Newest</option></select></label>
      </div>
    </div>
    ${list.length ? `<div class="video-grid">${list.map((v) => videoCard(v)).join("")}</div>` : `<div class="card"><p class="muted">No videos here yet.${isCoach() ? " Tap “Add a video” to add the first one." : ""}</p></div>`}`;
}

async function viewAdmin() {
  if (!S.users) S.users = await B.listUsers();
  const pending = S.users.filter((u) => u.role === "coach" && u.status === "pending");
  const coaches = S.users.filter((u) => u.role !== "parent" && u.status === "approved");
  const parentsIn = (teamId) => S.users.filter((u) => u.role === "parent" && u.status === "approved" && u.teamId === teamId).length;
  const fam = await ensureFamilies();
  const shown = S.teams.filter(inYear("admin"));
  const years = [...new Set(shown.map((t) => t.year))].sort((a, b) => b - a);
  const now = new Date();
  const defYear = now.getFullYear() + (now.getMonth() >= 9 ? 1 : 0);
  return `${banner({ photo: PHOTOS.admin, eyebrow: "Club administrator", title: "Admin", sub: pending.length ? `${pending.length} coach${pending.length > 1 ? "es" : ""} waiting for approval` : "Teams, coaches and approvals", small: true })}
    <div class="card"><h2>Your own team</h2>
      <form data-form="adminTeam" class="row"><select name="teamId"><option value="">— none —</option>${teamOptions(S.profile.teamId)}</select><button class="btn">Save</button></form></div>

    <div class="card"><h2>Families</h2>
      <p>${fam.waiting.length ? `<strong>${fam.waiting.length} waiting for approval</strong>` : "Nobody waiting"} · ${fam.invites.length} pre-approved email${fam.invites.length === 1 ? "" : "s"}</p>
      <a class="btn" href="#families">Approve families</a></div>

    <div class="card"><h2>Coaches waiting for approval (${pending.length})</h2>
      ${pending.length ? `<ul class="admin-list">${pending.map((u) => `<li><span><strong>${esc(u.name)}</strong><br><span class="muted">${esc(teamName(u.teamId))}</span></span>
        <span class="row"><button class="btn small" data-action="approve" data-uid="${esc(u.uid)}">Approve</button><button class="btn small ghost danger-text" data-action="removeUser" data-uid="${esc(u.uid)}" data-name="${esc(u.name)}">Reject</button></span></li>`).join("")}</ul>`
        : `<p class="muted">Nobody waiting.</p>`}</div>

    <div class="card"><h2>Coaches (${coaches.length})</h2>
      <ul class="admin-list">${coaches.map((u) => `<li><span><strong>${esc(u.name)}</strong>${u.role === "admin" ? ` <span class="chip">admin</span>` : ""}<br><span class="muted">${esc(teamName(u.teamId))}</span></span>
        ${u.uid !== S.user.uid ? `<button class="btn small ghost danger-text" data-action="removeUser" data-uid="${esc(u.uid)}" data-name="${esc(u.name)}">Remove</button>` : `<span class="muted">you</span>`}</li>`).join("")}</ul></div>

    <div class="card"><h2>Teams</h2>
      <form data-form="createTeam" class="row wrap">
        <input name="name" required maxlength="60" placeholder="Team name, e.g. U10 Lions">
        <input name="year" type="number" required min="2020" max="2100" value="${defYear}" class="year">
        <button class="btn">Add team</button>
      </form>
      <p class="fine">Retire a team when its season is over. It stays readable, but it's hidden from team lists and new families and coaches can't join it. Coaches can copy their team into a new season from their team page.</p>
      ${yearChips("admin")}
      ${years.map((y) => `<h3>${esc(y)}</h3><ul class="admin-list">${shown.filter((t) => t.year === y).sort((a, b) => (!!a.retired - !!b.retired) || byName(a, b)).map((t) =>
        `<li class="${t.retired ? "retired" : ""}"><span><a href="#team-${esc(t.id)}"><strong>${esc(t.name)}</strong></a>${t.retired ? ` <span class="chip">retired</span>` : ""}<br><span class="muted">${coachesOf(t.id).map((c) => esc(c.name)).join(", ") || "no coach"} · ${parentsIn(t.id)} parent${parentsIn(t.id) === 1 ? "" : "s"}</span></span>
        <span class="row">${t.retired
          ? `<button class="btn small ghost" data-action="retireTeam" data-id="${esc(t.id)}" data-name="${esc(teamName(t.id))}" data-on="0">Bring back</button>`
          : `<button class="btn small ghost" data-action="retireTeam" data-id="${esc(t.id)}" data-name="${esc(teamName(t.id))}" data-on="1">Retire</button>`}
        <button class="btn small ghost danger-text" data-action="deleteTeam" data-id="${esc(t.id)}" data-name="${esc(t.name)}">Delete</button></span></li>`).join("")}</ul>`).join("") || `<p class="muted">No teams yet.</p>`}
    </div>
    <p class="fine">Approved parents are counted, not listed: the site doesn't keep their names or emails.</p>`;
}

async function viewFamilies() {
  if (!canApproveFamilies()) {
    return `${banner({ photo: PHOTOS.admin, title: "Families", small: true })}<div class="card"><h2>No team yet</h2><p>Once the club administrator puts you on a team, families waiting to join it will show here.</p></div>`;
  }
  const { waiting, invites } = await ensureFamilies();
  const admin = isAdmin();
  const where = admin ? "any team" : esc(teamName(S.profile.teamId));
  const teamLine = (id) => (admin ? `<br><span class="muted">${esc(teamName(id))}</span>` : "");
  return `${banner({ photo: PHOTOS.admin, eyebrow: admin ? "Club administrator" : esc(teamName(S.profile.teamId)), title: "Families", sub: waiting.length ? `${waiting.length} waiting for approval` : "Approve families and pre-approve emails", small: true })}
    <div class="card"><h2>Waiting for approval (${waiting.length})</h2>
      <p class="muted">Only approve emails you recognise. If you're not sure, ask the family which email they signed in with.</p>
      ${waiting.length ? `<ul class="admin-list">${waiting.map((u) => `<li><span class="email"><strong>${esc(u.email)}</strong>${teamLine(u.teamId)}</span>
        <span class="row"><button class="btn small" data-action="approveParent" data-uid="${esc(u.uid)}">Approve</button><button class="btn small ghost danger-text" data-action="rejectParent" data-uid="${esc(u.uid)}" data-email="${esc(u.email)}">Turn down</button></span></li>`).join("")}</ul>`
        : `<p class="muted">Nobody waiting.</p>`}</div>

    <div class="card"><h2>Pre-approved emails (${invites.length})</h2>
      <p>Add a family's email before they sign in, and they'll join ${admin ? "the team you pick" : `<strong>${where}</strong>`} straight away, with no waiting. Use the email they sign in with (Google or Microsoft).</p>
      <form data-form="addInvite" class="row wrap">
        <input name="email" type="email" required maxlength="120" placeholder="family@example.com" autocomplete="off" autocapitalize="none" spellcheck="false">
        ${admin ? `<select name="teamId" required><option value="">Team…</option>${teamOptions(S.profile.teamId)}</select>` : ""}
        <button class="btn">Pre-approve</button>
      </form>
      ${invites.length ? `<ul class="admin-list">${invites.map((i) => `<li><span class="email"><strong>${esc(i.email)}</strong>${teamLine(i.teamId)}</span>
        <button class="btn small ghost danger-text" data-action="removeInvite" data-email="${esc(i.email)}">Remove</button></li>`).join("")}</ul>`
        : `<p class="muted">No emails pre-approved yet.</p>`}</div>
    <p class="fine">A waiting family's email is kept only until you approve or turn them down. A pre-approved email is kept until that family signs in for the first time, then it's deleted. Microsoft sign-ins don't always confirm the email address, so those families may still wait for approval.</p>`;
}

async function viewMe() {
  await ensureVideos();
  const p = S.profile;
  const roleLabel = { parent: "Parent / carer", coach: "Coach", admin: "Administrator" }[p.role];
  return `${banner({ photo: PHOTOS.me, eyebrow: roleLabel, title: p.name ? esc(p.name) : "My account", sub: esc(teamName(p.teamId)), small: true })}
    <div class="card"><h2>What this site keeps about you</h2>
      <dl class="facts"><dt>Role</dt><dd>${roleLabel}</dd><dt>Team</dt><dd>${esc(teamName(p.teamId))}</dd>${p.name ? `<dt>Name</dt><dd>${esc(p.name)}</dd>` : ""}<dt>Video ratings</dt><dd>${Object.keys(S.myRatings).length || "None yet"}</dd></dl>
      <p class="fine">Your sign-in (Google or Microsoft) is handled by Google's Firebase service, which keeps your email address and sign-in details so you can log in. The club's database above doesn't store them.</p></div>
    ${p.role === "parent" ? `<div class="card"><h2>Change team</h2>
      <p class="fine">${copiesOf(p.teamId).length ? "Moving up with your team? Use the “Move to this team” button on your home page instead, so you don't have to wait." : "Your new team's coach or the club administrator will need to let you in, the same as when you joined."}</p>
      <form data-form="changeTeam" class="row"><select name="teamId" required>${teamOptions(p.teamId)}</select><button class="btn">Ask to join</button></form></div>` : ""}
    <div class="card"><div class="row"><button class="btn ghost" data-action="signOut">Sign out</button>
      ${p.role !== "admin" ? `<button class="btn ghost danger-text" data-action="leave">Remove my registration</button>` : ""}</div></div>`;
}

// ---------------- dialogs (forms) ----------------
function copyTeamForm(teamId) {
  const t = teamById(teamId);
  const coach = !isAdmin();
  return `<form data-form="copyTeam" data-team="${esc(teamId)}" class="dlg-body stack">
    <h2>Copy to a new season</h2>
    <p>Start a new team from ${esc(teamName(teamId))}. You can change anything afterwards.</p>
    <label>Team name for the new season<input name="name" required maxlength="60" value="${esc(t.name)}" placeholder="e.g. U11 Lions"></label>
    <label>Season (year)<input name="year" type="number" required min="${esc(t.year)}" max="2100" value="${esc(t.year + 1)}" class="year"></label>
    <fieldset class="checks"><legend>What to copy</legend>
      <label><input type="checkbox" name="plan" checked> Season plan, formations and set pieces</label>
      <label><input type="checkbox" name="weeks" checked> Weekly posts, moved to the same week next year</label>
    </fieldset>
    ${coach ? `<label class="check"><input type="checkbox" name="moveMe" checked> Move me to the new team now</label>
    <p class="fine">Untick this if you're still finishing this season. You can get the new team ready and move across later. Families on your team will see a button to move across with you.</p>` : `<p class="fine">Coaches and families on ${esc(t.name)} will see a button to move across to the new team.</p>`}
    <p class="err" hidden></p>
    <div class="row end"><button type="button" class="btn ghost" data-action="closeDialog">Cancel</button><button class="btn">Copy team</button></div>
  </form>`;
}

function weekForm(teamId, w) {
  w = w || { weekOf: mondayOf(todayStr()), title: "", skill: "", notes: "", links: [] };
  const links = (w.links && w.links.length ? w.links : [{ title: "", url: "" }]);
  return `<form data-form="week" data-team="${esc(teamId)}" data-id="${esc(w.id || "")}" class="dlg-body stack">
    <h2>${w.id ? "Edit week" : "Add a week"}</h2>
    <label>Which week? (pick any day in it)<input type="date" name="weekOf" required value="${esc(w.weekOf)}"></label>
    <label>This week's focus<input name="title" required maxlength="80" value="${esc(w.title)}" placeholder="e.g. Shooting"></label>
    <label>Skill (links the week to matching home videos)<select name="skill">${skillOptions(w.skill, true)}</select></label>
    <label>Message for parents and players<textarea name="notes" rows="5" maxlength="3000" placeholder="What we're working on and what to try at home">${esc(w.notes)}</textarea></label>
    <fieldset class="links-edit"><legend>Clips to watch (YouTube, Facebook, Instagram…)</legend>
      <div id="link-rows">${links.map(linkRow).join("")}</div>
      <button type="button" class="btn small ghost" data-action="addLinkRow">+ Another link</button>
    </fieldset>
    <p class="err" hidden></p>
    <div class="row end"><button type="button" class="btn ghost" data-action="closeDialog">Cancel</button><button class="btn">Save</button></div>
  </form>`;
}
const linkRow = (l = {}) => `<div class="link-row"><input name="lt" maxlength="100" placeholder="Title (optional)" value="${esc(l.title || "")}"><input name="lu" type="url" placeholder="https://…" value="${esc(l.url || "")}"><button type="button" class="x" data-action="removeLinkRow" aria-label="Remove link">✕</button></div>`;

function videoForm(v) {
  v = v || { title: "", url: "", skill: S.filter.skill || "ballMastery", level: "beginner", description: "" };
  return `<form data-form="video" data-id="${esc(v.id || "")}" class="dlg-body stack">
    <h2>${v.id ? "Edit video" : "Add a video"}</h2>
    <label>Link (YouTube, Facebook, Instagram, TikTok…)<input name="url" type="url" required value="${esc(v.url)}" placeholder="https://…"></label>
    <label>Title<input name="title" required maxlength="120" value="${esc(v.title)}"></label>
    <div class="row wrap"><label>Skill<select name="skill">${skillOptions(v.skill)}</select></label><label>Level<select name="level">${levelOptions(v.level)}</select></label></div>
    <label>Tip for parents (optional)<textarea name="description" rows="3" maxlength="500">${esc(v.description)}</textarea></label>
    <p class="err" hidden></p>
    <div class="row end"><button type="button" class="btn ghost" data-action="closeDialog">Cancel</button><button class="btn">Save</button></div>
  </form>`;
}

// ---------------- season plan ----------------
// A plan has a match format, up to 4 formations and the set plays. Each formation keeps,
// for every square of the ball grid, where each player stands (p) and the area they cover (z).
const TEXT_MAX = 4000, ROLE_MAX = 1500, NOTE_MAX = 1000, FORM_NOTE_MAX = 1500, VIDEO_MAX = 10;
const isObj = (o) => o && typeof o === "object" && !Array.isArray(o);
const blankPlan = () => ({ message: "", goals: "", parentTips: "", format: "", formations: [], setPlays: [], videos: [] });
function normForm(f, format) {
  const src = isObj(f) ? f : {};
  const n = gridSize(format);
  return {
    name: String(src.name || ""),
    formation: parseFormation(src.formation, format) ? src.formation : FORMATS[format].formations[0],
    notes: String(src.notes || ""),
    roles: isObj(src.roles) ? src.roles : {},
    cells: isObj(src.cells) ? src.cells : {},
    rowNotes: Array.from({ length: n }, (_, r) => (Array.isArray(src.rowNotes) && typeof src.rowNotes[r] === "string" ? src.rowNotes[r] : "")),
  };
}
function normPlan(plan) {
  const src = plan || {};
  const p = blankPlan();
  for (const k of ["message", "goals", "parentTips"]) p[k] = String(src[k] || "");
  p.format = FORMATS[src.format] ? src.format : "";
  let forms = Array.isArray(src.formations) ? src.formations : [];
  if (!forms.length && p.format && src.formation) {
    // A plan saved before formations became a list: keep its formation, roles and moment notes.
    const old = Array.isArray(src.phaseNotes) ? src.phaseNotes : [];
    forms = [{ formation: src.formation, roles: src.roles, rowNotes: gridSize(p.format) === 3 ? [old[1], old[2], old[3]] : [] }];
  }
  if (p.format) {
    p.formations = forms.slice(0, MAX_FORMATIONS).map((f) => normForm(f, p.format));
    if (!p.formations.length) p.formations = [normForm({}, p.format)];
  }
  p.setPlays = (Array.isArray(src.setPlays) ? src.setPlays : []).filter(isObj).map((sp) => ({ ...sp, form: Number.isInteger(sp.form) && sp.form >= 0 && sp.form < p.formations.length ? sp.form : 0 }));
  p.videos = (Array.isArray(src.videos) ? src.videos : []).filter(isObj).map((v) => ({ title: String(v.title || ""), url: String(v.url || "") }));
  return p;
}
const positionsOfForm = (format, f) => (format && f ? positionsFor(parseFormation(f.formation, format) || parseFormation(FORMATS[format].formations[0])) : []);
const roleNameOf = (f, pos) => (f.roles[pos.key]?.name || "").trim() || pos.name;
const named = (f, list) => list.map((pos) => ({ ...pos, name: roleNameOf(f, pos) }));
const formTitle = (f, i) => f.name.trim() || `Formation ${i + 1}`;
const doneCells = (f, n) => Object.keys(f.cells).filter((k) => cellRC(k, n) && isObj(f.cells[k]) && (Object.keys(f.cells[k].p || {}).length || Object.keys(f.cells[k].z || {}).length));

function teamHead(t, tab, actions = "") {
  const coaches = coachesOf(t.id);
  const mine = S.profile.teamId === t.id;
  const tabs = `<nav class="tabs" aria-label="Team pages">
      <a href="#team-${esc(t.id)}" class="${tab === "week" ? "on" : ""}">Weekly focus</a>
      <a href="#plan-${esc(t.id)}" class="${tab === "plan" ? "on" : ""}">Season plan</a>
    </nav>`;
  return banner({
    photo: tab === "plan" ? PHOTOS.plan : PHOTOS.team,
    eyebrow: `${esc(t.year)} season${t.retired ? " · retired" : ""}${mine ? " · your team" : ""}`,
    title: esc(t.name),
    sub: coaches.length ? `Coach${coaches.length > 1 ? "es" : ""}: ${coaches.map((c) => esc(c.name)).join(", ")}` : "No coach listed yet",
    actions, tabs,
  });
}

function planSummary(teamId, plan) {
  const editor = canEditTeam(teamId);
  if (!plan) return `<div class="card plan-sum"><p class="muted">The season plan hasn't been posted yet.</p>${editor ? `<a class="btn" href="#planedit-${esc(teamId)}">Write the season plan</a>` : ""}</div>`;
  const p = normPlan(plan);
  const plural = (n, w) => `${n} ${w}${n > 1 ? "s" : ""}`;
  const bits = [
    p.format ? `${esc(p.format)} · ${p.formations.map((f) => esc(f.formation)).join(" / ")}` : "",
    p.setPlays.length ? plural(p.setPlays.length, "set play") : "",
    p.videos.length ? plural(p.videos.length, "video") : "",
  ].filter(Boolean).join(" · ");
  const first = (p.message || p.goals || "").split("\n")[0];
  return `<a class="card plan-sum link-card" href="#plan-${esc(teamId)}">
      <span class="eyebrow">Season plan</span>
      ${first ? `<p>${esc(first.length > 180 ? first.slice(0, 177) + "…" : first)}</p>` : ""}
      ${bits ? `<p class="fine">${bits}</p>` : ""}
      <span class="more">Open the season plan →</span></a>`;
}

async function viewPlan(teamId) {
  const t = teamById(teamId);
  if (!t) return `<div class="card"><h2>Team not found</h2><a href="#teams">See all teams</a></div>`;
  const { plan } = await ensureTeam(teamId);
  const editor = canEditTeam(teamId);
  const head = teamHead(t, "plan", editor ? `<a class="btn" href="#planedit-${esc(teamId)}">${plan ? "Edit" : "Write"} season plan</a>` : "");
  if (!plan) return head + `<div class="card"><p class="muted">The season plan hasn't been posted yet.${editor ? " Tap “Write season plan” to start it." : ""}</p></div>`;
  const p = normPlan(plan);
  if (S.planUI.teamId !== teamId) { S.planUI = { teamId, fi: 0, cell: null, role: null }; S.spUI = {}; }
  const general = [
    p.message ? `<h3>A message from the coaches</h3><p>${escLines(p.message)}</p>` : "",
    p.goals ? `<h3>What we'll work on this season</h3><p>${escLines(p.goals)}</p>` : "",
    p.parentTips ? `<h3>How parents can help</h3><p>${escLines(p.parentTips)}</p>` : "",
  ].join("");

  const others = [...new Set(p.setPlays.filter((sp) => !GROUPED_TYPES.includes(sp.type)).map((sp) => sp.type))];
  const groups = SET_PIECE_GROUPS.map((g) => {
    const cards = g.types.map(([k, short]) => spCardHTML(p, k, short)).join("");
    return cards ? `<h3 class="sp-group-title">${esc(g.label)}</h3><div class="setplays">${cards}</div>` : "";
  }).join("") + (others.length ? `<h3 class="sp-group-title">Other set pieces</h3><div class="setplays">${others.map((k) => spCardHTML(p, k, setPlayType(k).label)).join("")}</div>` : "");
  const plays = groups ? `<h2 class="section">Set pieces</h2>${groups}` : "";

  const videos = p.videos.length ? `<h2 class="section">Videos</h2><article class="card">${linkList(p.videos)}</article>` : "";

  return `${head}
    ${general ? `<article class="card plan">${general}</article>` : ""}
    ${p.formations.length ? `<div id="lineup-wrap">${lineupHTML(p)}</div>` : ""}${plays}${videos}
`;
}

// ---- set pieces: up to 4 variations of each kind, which can be flipped to the other side ----
function spDrawing(p, sp, flip) {
  const f = p.formations[sp.form] || p.formations[0];
  if (!f) return null;
  const type = setPlayType(sp.type);
  let players = setPlayPositions(named(f, positionsOfForm(p.format, f)), sp), ball = sp.ball || type.ball, target = sp.target || null;
  if (flip) { players = players.map((x) => ({ ...x, xy: mirrorXY(x.xy) })); ball = mirrorXY(ball); target = target && mirrorXY(target); }
  return { f, players, ball, target, half: type.half };
}
const sideWords = (ball) => ({ left: "Taken from the left", right: "Taken from the right", middle: "Taken from the middle" })[sideOf(ball)];
function spCardHTML(p, typeKey, short) {
  const list = p.setPlays.filter((sp) => sp.type === typeKey);
  if (!list.length) return "";
  const type = setPlayType(typeKey), ui = (S.spUI ||= {})[typeKey] || { i: 0, flip: false };
  const i = Math.min(ui.i, list.length - 1), sp = list[i], d = spDrawing(p, sp, ui.flip);
  const tabs = list.length > 1 ? `<div class="var-tabs" role="group" aria-label="Variations">${list.map((v, j) =>
    `<button type="button" class="${j === i ? "on" : ""}" data-action="spPick" data-type="${esc(typeKey)}" data-i="${j}">${esc(v.title || `Variation ${j + 1}`)}</button>`).join("")}</div>` : "";
  return `<article class="card setplay" id="spc-${esc(typeKey)}">
    <div class="week-head"><span class="chip">${esc(type.label)}</span>${list.length > 1 ? ` <span class="fine">${list.length} variations</span>` : ""}</div>
    <h3>${esc(sp.title || short)}</h3>
    ${tabs}
    ${d ? `<div class="pitch-wrap half">${pitchSVG({ id: `spv-${typeKey}`, players: d.players, ball: d.ball, target: d.target, half: d.half, showZones: false, label: sp.title || type.label })}</div>
    <div class="row between"><span class="fine">${esc(sideWords(d.ball))}${p.formations.length > 1 ? ` · ${esc(d.f.formation)}` : ""}</span>
      <button type="button" class="btn small ghost" data-action="spFlip" data-type="${esc(typeKey)}" aria-pressed="${ui.flip}">⇄ Flip sides</button></div>` : ""}
    ${sp.notes ? `<p>${escLines(sp.notes)}</p>` : ""}
  </article>`;
}
function redrawSpCard(typeKey) {
  const t = S.teamCache[S.planUI.teamId], card = document.getElementById(`spc-${typeKey}`);
  if (!t || !card) return;
  const p = normPlan(t.plan), g = SET_PIECE_GROUPS.flatMap((x) => x.types).find(([k]) => k === typeKey);
  card.outerHTML = spCardHTML(p, typeKey, g ? g[1] : setPlayType(typeKey).label);
}

// The "How we line up" part of the season plan, for the formation and ball square picked.
function lineupHTML(p) {
  const ui = S.planUI;
  if (!(ui.fi < p.formations.length)) ui.fi = 0;
  const f = p.formations[ui.fi], n = gridSize(p.format);
  if (!cellRC(ui.cell, n)) ui.cell = startCell(n);
  const positions = named(f, positionsOfForm(p.format, f));
  if (!positions.some((x) => x.key === ui.role)) ui.role = null;
  const rc = cellRC(ui.cell, n);
  const players = cellPositions(positions, f.cells, ui.cell, n);
  const sel = positions.find((x) => x.key === ui.role);
  const tabs = p.formations.length > 1 ? `<div class="form-tabs" role="tablist" aria-label="Formations">${p.formations.map((g, i) =>
    `<button type="button" role="tab" aria-selected="${i === ui.fi}" class="${i === ui.fi ? "on" : ""}" data-action="pickForm" data-i="${i}"><b>${esc(g.formation)}</b> ${esc(formTitle(g, i))}</button>`).join("")}</div>` : "";
  return `<h2 class="section">How we line up</h2>
    <article class="card lineup">
      ${tabs}
      <p class="formation"><span class="chip">${esc(p.format)}</span> <strong>${esc(f.formation)}</strong> <span class="muted">(${esc(formationWords(f.formation))})</span></p>
      ${p.formations.length === 1 && f.name.trim() ? `<p><strong>${esc(f.name)}</strong></p>` : ""}
      ${f.notes ? `<p>${escLines(f.notes)}</p>` : ""}
      <p class="fine">Tap a square to move the ball there and see where everyone goes. Tap a player to see the area they cover. We attack up the screen.</p>
      <div class="pitch-wrap">${pitchSVG({ id: "view", players, ball: cellCentre(n, rc[0], rc[1]), tap: true, selected: ui.role, grid: n, cell: ui.cell, ballDrag: true, label: "Team shape" })}</div>
      <div class="phase-note" id="phase-note">${cellNoteHTML(f, n, ui.cell)}</div>
      <div class="role-chips">${positions.map((x) => `<button type="button" class="role-chip ${x.key === ui.role ? "on" : ""}" data-action="pickRole" data-key="${esc(x.key)}"><b>${esc(x.abbr)}</b> ${esc(x.name)}</button>`).join("")}</div>
      <div id="role-detail" class="role-detail" ${sel ? "" : "hidden"}>${sel ? roleDetailHTML(f, sel) : ""}</div>
    </article>
    <details class="card roles-all"><summary>Read every role</summary>
      ${positions.map((x) => `<div class="role-row"><h4><span class="abbr">${esc(x.abbr)}</span> ${esc(x.name)}</h4>${f.roles[x.key]?.text ? `<p>${escLines(f.roles[x.key].text)}</p>` : `<p class="muted">Not written yet.</p>`}</div>`).join("")}
    </details>`;
}
function formationWords(f) {
  const n = f.split("-");
  if (n.length === 2) return `${n[0]} at the back, ${n[1]} up front`;
  if (n.length === 3) return `${n[0]} at the back, ${n[1]} in midfield, ${n[2]} up front`;
  return `${n[0]} at the back, then ${n.slice(1, -1).join(" and ")} in midfield, ${n[n.length - 1]} up front`;
}
function cellNoteHTML(f, n, cell) {
  const rc = cellRC(cell, n) || [0, 0];
  const note = f.rowNotes[rc[0]];
  return `<h4>${esc(cellLabel(n, cell))}</h4>${note ? `<p>${escLines(note)}</p>` : `<p class="muted">No note for this part of the pitch yet.</p>`}`;
}
function roleDetailHTML(f, pos) {
  const text = f.roles[pos.key]?.text;
  return `<h4><span class="abbr">${esc(pos.abbr)}</span> ${esc(pos.name)}</h4>${text ? `<p>${escLines(text)}</p>` : `<p class="muted">The coach hasn't written this role yet.</p>`}`;
}

// Move the ball on the viewer's pitch without redrawing it, so the players glide.
function showCell(cell) {
  const t = S.teamCache[S.planUI.teamId]; if (!t) return;
  const p = normPlan(t.plan), f = p.formations[S.planUI.fi]; if (!f) return;
  const n = gridSize(p.format), rc = cellRC(cell, n); if (!rc) return;
  S.planUI.cell = cell;
  const svg = document.querySelector('svg[data-pitch="view"]');
  if (svg) movePitch(svg, cellPositions(positionsOfForm(p.format, f), f.cells, cell, n), cellCentre(n, rc[0], rc[1]), cell);
  const note = document.getElementById("phase-note"); if (note) note.innerHTML = cellNoteHTML(f, n, cell);
}
function redrawLineup() {
  const t = S.teamCache[S.planUI.teamId], wrap = document.getElementById("lineup-wrap");
  if (t && wrap) wrap.innerHTML = lineupHTML(normPlan(t.plan));
}

// ---- editor ----
let E = null; // the draft being edited: { teamId, plan, fi (formation), cell (ball square), role }
const curForm = () => E.plan.formations[E.fi];
async function viewPlanEdit(teamId) {
  const t = teamById(teamId);
  if (!t) return `<div class="card"><h2>Team not found</h2><a href="#teams">See all teams</a></div>`;
  if (!canEditTeam(teamId)) return `<div class="card"><h2>Only this team's coaches can edit its season plan</h2><a href="#plan-${esc(teamId)}">Back to the season plan</a></div>`;
  if (!E || E.teamId !== teamId) {
    const { plan } = await ensureTeam(teamId);
    const src = JSON.parse(JSON.stringify(plan || {}));
    if (!FORMATS[src.format]) src.format = "7v7";
    E = { teamId, plan: normPlan(src), fi: 0, cell: startCell(gridSize(src.format)), role: null };
  }
  const p = E.plan, fmt = FORMATS[p.format], f = curForm(), n = gridSize(p.format);
  const positions = positionsOfForm(p.format, f).map((x) => ({ ...x, auto: x.name, name: roleNameOf(f, x) }));
  const standard = fmt.formations.includes(f.formation);

  return `${banner({ photo: PHOTOS.plan, eyebrow: `${esc(t.name)} · ${esc(t.year)}`, title: "Edit season plan", sub: "Everything here is for the whole team to read all season. Please don't include children's names or personal details.", small: true })}
  <form data-form="planEdit" class="stack plan-edit" novalidate>
    <article class="card stack">
      <h2>1. General message</h2>
      <label>A message from the coaches<textarea rows="4" maxlength="${TEXT_MAX}" data-bind="message">${esc(p.message)}</textarea></label>
      <label>What we'll work on this season<textarea rows="4" maxlength="${TEXT_MAX}" data-bind="goals">${esc(p.goals)}</textarea></label>
      <label>How parents can help<textarea rows="3" maxlength="${TEXT_MAX}" data-bind="parentTips">${esc(p.parentTips)}</textarea></label>
    </article>

    <article class="card stack">
      <h2>2. Formations</h2>
      <label>Match format<select data-change="planFormat">${Object.keys(FORMATS).map((k) => `<option ${k === p.format ? "selected" : ""}>${k}</option>`).join("")}</select></label>
      <p class="fine">You can set up to ${MAX_FORMATIONS} formations, for example your usual shape and one for when you need a goal. Pick one below to edit it.</p>
      <div class="form-tabs">${p.formations.map((g, i) => `<button type="button" class="${i === E.fi ? "on" : ""}" data-action="edForm" data-i="${i}"><b>${esc(g.formation)}</b> ${esc(formTitle(g, i))}</button>`).join("")}${p.formations.length < MAX_FORMATIONS ? `<button type="button" class="add" data-action="formAdd">+ Add formation</button>` : ""}</div>
      <div class="card inner stack">
        <div class="row wrap">
          <label class="grow">Name<input maxlength="40" data-bind="formations.${E.fi}.name" value="${esc(f.name)}" placeholder="e.g. Our usual shape"></label>
          <label>Formation<select data-change="planFormation">${fmt.formations.map((k) => `<option ${k === f.formation ? "selected" : ""}>${k}</option>`).join("")}<option value="custom" ${standard ? "" : "selected"}>Other…</option></select></label>
          <label ${standard ? "hidden" : ""} class="custom-form">Your formation<input data-change="planCustom" value="${esc(standard ? "" : f.formation)}" placeholder="e.g. 2-2-1-1" inputmode="numeric" maxlength="12"></label>
        </div>
        <p class="fine">Numbers go from the back to the front and don't count the goalkeeper. In ${esc(p.format)} they add up to ${fmt.outfield}.</p>
        <label>When we use it<textarea rows="2" maxlength="${FORM_NOTE_MAX}" data-bind="formations.${E.fi}.notes" placeholder="e.g. Our starting shape most weeks.">${esc(f.notes)}</textarea></label>
        ${p.formations.length > 1 ? `<div class="row end"><button type="button" class="btn small ghost danger-text" data-action="formRemove">Remove this formation</button></div>` : ""}
      </div>
    </article>

    <article class="card stack">
      <h2>3. Where everyone goes as the ball moves</h2>
      <p class="fine">The pitch is split into ${n * n} squares. For each square: tap it to put the ball there, drag players to where they should stand, then pick a player and drag the corners of their yellow box to show the area they cover. Squares you don't change use suggested spots. A yellow dot marks the squares you've set up.</p>
      <div id="shape-ed">${shapeEdHTML()}</div>
    </article>

    <article class="card stack">
      <h2>4. What we expect from each role</h2>
      <p class="fine">For the ${esc(f.formation)}${p.formations.length > 1 ? ` (${esc(formTitle(f, E.fi))})` : ""}. Write in plain words for kids and parents: with the ball, without the ball, and when we lose it. You can rename a role if you call it something else.</p>
      ${positions.map((x) => `<div class="role-edit" data-role-focus="${esc(x.key)}">
        <div class="row wrap"><span class="abbr">${esc(x.abbr)}</span><input aria-label="Role name" maxlength="40" data-bind="formations.${E.fi}.roles.${esc(x.key)}.name" value="${esc(f.roles[x.key]?.name || "")}" placeholder="${esc(x.auto)}"></div>
        <textarea rows="3" maxlength="${ROLE_MAX}" data-bind="formations.${E.fi}.roles.${esc(x.key)}.text" placeholder="What we expect from this player">${esc(f.roles[x.key]?.text || "")}</textarea>
      </div>`).join("")}
    </article>

    <article class="card stack">
      <h2>5. Set pieces</h2>
      <p class="fine">Draw up to ${MAX_VARIATIONS} variations of each set piece. Drag the players, the ball and the target circle. “Flip to the other side” swaps the drawing from left to right.</p>
      ${SET_PIECE_GROUPS.map((g) => `<h3 class="sp-group-title">${esc(g.label)}</h3>${g.types.map(([k, short]) => {
        const items = p.setPlays.map((sp, i) => [sp, i]).filter(([sp]) => sp.type === k);
        return `<div class="sp-group"><h4>${esc(short)} <span class="fine">${items.length} of ${MAX_VARIATIONS}</span></h4>
          ${items.map(([sp, i], j) => spEditHTML(p, sp, i, j + 1)).join("")}
          ${items.length < MAX_VARIATIONS ? `<button type="button" class="btn small ghost" data-action="spAdd" data-type="${k}">+ Add ${items.length ? "a variation" : esc(short.toLowerCase().replace(/s$/, ""))}</button>` : ""}</div>`;
      }).join("")}`).join("")}
      ${p.setPlays.some((sp) => !GROUPED_TYPES.includes(sp.type)) ? `<h3 class="sp-group-title">Other set pieces</h3>${p.setPlays.map((sp, i) => [sp, i]).filter(([sp]) => !GROUPED_TYPES.includes(sp.type)).map(([sp, i], j) => spEditHTML(p, sp, i, j + 1)).join("")}` : ""}
    </article>

    <article class="card stack">
      <h2>6. Videos</h2>
      <p class="fine">Clips the team can come back to all season, from YouTube, Facebook or Instagram. Paste the link and add a short title.</p>
      ${p.videos.map((v, i) => `<div class="link-row"><input maxlength="100" placeholder="Title (optional)" data-bind="videos.${i}.title" value="${esc(v.title)}" aria-label="Video title"><input type="url" placeholder="https://…" data-bind="videos.${i}.url" value="${esc(v.url)}" aria-label="Video link"><button type="button" class="x" data-action="vidRemove" data-i="${i}" aria-label="Remove video">✕</button></div>`).join("")}
      ${p.videos.length < VIDEO_MAX ? `<div class="row"><button type="button" class="btn ghost" data-action="vidAdd">+ Add a video</button></div>` : ""}
    </article>

    <p class="err" hidden></p>
    <div class="save-bar"><a class="btn ghost" href="#plan-${esc(teamId)}" data-action="cancelPlan" data-team="${esc(teamId)}">Cancel</a><button class="btn">Save season plan</button></div>
  </form>`;
}

// The ball grid editor (redrawn on its own when the coach taps or drags, so the rest of the form stays put).
function shapeEdHTML() {
  const p = E.plan, f = curForm(), n = gridSize(p.format);
  if (!cellRC(E.cell, n)) E.cell = startCell(n);
  const rc = cellRC(E.cell, n);
  const positions = named(f, positionsOfForm(p.format, f));
  if (!positions.some((x) => x.key === E.role)) E.role = null;
  const players = cellPositions(positions, f.cells, E.cell, n);
  const done = doneCells(f, n);
  const sel = positions.find((x) => x.key === E.role);
  return `<div class="role-chips tight" aria-label="Pick a player">${positions.map((x) => `<button type="button" class="role-chip ${x.key === E.role ? "on" : ""}" data-action="edRole" data-key="${esc(x.key)}" title="${esc(x.name)}"><b>${esc(x.abbr)}</b></button>`).join("")}</div>
    <div class="pitch-wrap">${pitchSVG({ id: "edit-shape", players, ball: cellCentre(n, rc[0], rc[1]), editable: true, selected: E.role, grid: n, cell: E.cell, done, handles: true, label: "Team shape editor" })}</div>
    <p class="cell-now"><strong>${esc(cellLabel(n, E.cell))}</strong> · ${done.length} of ${n * n} squares set up</p>
    <p class="fine center">${sel ? `Drag the round corners of the ${esc(sel.name)}'s yellow box to set the area they cover. Tap them again to stop.` : "Tap a player, or pick one above, to show and change the area they cover."}</p>
    <label>Note for this row (“${esc(rowLabel(n, rc[0]))}”)<textarea rows="2" maxlength="${NOTE_MAX}" data-bind="formations.${E.fi}.rowNotes.${rc[0]}" placeholder="e.g. Stay calm and pass out. Midfielders come short to help.">${esc(f.rowNotes[rc[0]])}</textarea></label>
    <div class="row wrap"><button type="button" class="btn small ghost" data-action="cellReset" ${done.includes(E.cell) ? "" : "disabled"}>Reset this square to the suggested spots</button></div>`;
}
function refreshShape() { const el = document.getElementById("shape-ed"); if (el && E) el.innerHTML = shapeEdHTML(); }

function setPath(obj, path, value) {
  const parts = path.split(".");
  let o = obj;
  for (let i = 0; i < parts.length - 1; i++) {
    const k = parts[i];
    if (o[k] == null || typeof o[k] !== "object") o[k] = {};
    o = o[k];
  }
  o[parts[parts.length - 1]] = value;
}

function spEditHTML(p, sp, i, num) {
  const type = setPlayType(sp.type), sf = p.formations[sp.form] || p.formations[0];
  const kick = /freeKick/.test(sp.type) ? "Drag the ball to where the free kick is taken." : /corner/.test(sp.type) ? "Drag the ball to the other corner flag, or tap “Flip to the other side”." : "Drag the ball to where the kick is taken.";
  return `<div class="sp-edit card inner">
    <div class="row wrap">
      <label class="grow">Variation ${num}: name<input maxlength="80" data-bind="setPlays.${i}.title" value="${esc(sp.title || "")}" placeholder="e.g. ${/corner/.test(sp.type) ? "Near-post corner" : /freeKick/.test(sp.type) ? "Shot from the edge of the box" : "Short to the left back"}"></label>
      ${p.formations.length > 1 ? `<label>Formation<select data-change="spForm" data-i="${i}">${p.formations.map((g, j) => `<option value="${j}" ${j === sp.form ? "selected" : ""}>${esc(g.formation)} · ${esc(formTitle(g, j))}</option>`).join("")}</select></label>` : ""}
    </div>
    <div class="pitch-wrap half">${pitchSVG({ id: `sp-${i}`, players: setPlayPositions(named(sf, positionsOfForm(p.format, sf)), sp), ball: sp.ball || type.ball, target: sp.target || null, half: type.half, editable: true, showZones: false, label: "Set piece editor" })}</div>
    <p class="fine">${kick}</p>
    <div class="row wrap"><button type="button" class="btn small ghost" data-action="spMirror" data-i="${i}">⇄ Flip to the other side</button>
      <label class="check"><input type="checkbox" data-change="spArrow" data-i="${i}" ${sp.target ? "checked" : ""}> Show where the ball goes</label></div>
    <label>Notes<textarea rows="3" maxlength="1500" data-bind="setPlays.${i}.notes" placeholder="Who goes where, and the signal">${esc(sp.notes || "")}</textarea></label>
    <div class="row end"><button type="button" class="btn small ghost" data-action="spReset" data-i="${i}">Reset positions</button><button type="button" class="btn small ghost danger-text" data-action="spRemove" data-i="${i}">Remove</button></div>
  </div>`;
}

function newSetPlay(typeKey = "cornerFor", form = 0) {
  const t = setPlayType(typeKey);
  return { id: Math.random().toString(36).slice(2, 10), type: t.key, title: "", notes: "", shape: {}, ball: [...t.ball], target: t.target ? [...t.target] : null, form };
}

// Keep only what belongs to each formation, trimmed and rounded.
function cleanPlan(p) {
  const n = gridSize(p.format);
  const pt = (xy) => [Math.round(xy[0] * 10) / 10, Math.round(xy[1] * 10) / 10];
  const okXY = (xy) => Array.isArray(xy) && xy.length === 2 && xy.every((v) => typeof v === "number" && v >= 0 && v <= 100);
  const txt = (s, max) => String(s || "").trim().slice(0, max);
  const keysOf = (f) => new Set(positionsOfForm(p.format, f).map((x) => x.key));
  const formations = p.formations.slice(0, MAX_FORMATIONS).map((f) => {
    const keys = keysOf(f);
    const roles = {};
    for (const k of keys) {
      const r = f.roles[k] || {}, name = txt(r.name, 40), text = txt(r.text, ROLE_MAX);
      if (name || text) roles[k] = { name, text };
    }
    const cells = {};
    for (const [ck, c] of Object.entries(f.cells)) {
      if (!cellRC(ck, n) || !isObj(c)) continue;
      const pos = {}, zone = {};
      for (const k of keys) {
        if (okXY(c.p?.[k])) pos[k] = pt(c.p[k]);
        if (okRect(c.z?.[k])) zone[k] = c.z[k].map((v) => Math.round(v * 10) / 10);
      }
      if (Object.keys(pos).length || Object.keys(zone).length) cells[ck] = { p: pos, z: zone };
    }
    return { name: txt(f.name, 40), formation: f.formation, notes: txt(f.notes, FORM_NOTE_MAX), roles, cells, rowNotes: f.rowNotes.slice(0, n).map((s) => txt(s, NOTE_MAX)) };
  });
  const perType = {};
  const setPlays = p.setPlays.filter((sp) => (perType[sp.type] = (perType[sp.type] || 0) + 1) <= MAX_VARIATIONS).slice(0, 30).map((sp) => {
    const form = sp.form < formations.length ? sp.form : 0;
    const keys = keysOf(p.formations[form]);
    const shape = {};
    for (const k of keys) if (okXY(sp.shape?.[k])) shape[k] = pt(sp.shape[k]);
    const type = setPlayType(sp.type);
    return { id: txt(sp.id, 20), type: type.key, title: txt(sp.title, 80), notes: txt(sp.notes, 1500), shape, ball: okXY(sp.ball) ? pt(sp.ball) : type.ball, target: okXY(sp.target) ? pt(sp.target) : null, form };
  });
  const videos = p.videos.map((v) => ({ title: txt(v.title, 100), url: txt(v.url, 500) })).filter((v) => v.url);
  const bad = videos.find((v) => !safeUrl(v.url));
  if (bad) throw new Error(`This video link needs to start with https:// — ${bad.url}`);
  if (videos.length > VIDEO_MAX) throw new Error(`Please keep it to ${VIDEO_MAX} videos or fewer.`);
  return {
    message: txt(p.message, TEXT_MAX), goals: txt(p.goals, TEXT_MAX), parentTips: txt(p.parentTips, TEXT_MAX),
    format: p.format, formations, setPlays, videos: videos.map((v) => ({ title: v.title, url: safeUrl(v.url) })),
  };
}

function onPitchDrop(pitchId, key, xy, zone) {
  if (pitchId === "view") {
    if (key !== "ball") return;
    const t = S.teamCache[S.planUI.teamId]; if (!t) return;
    showCell(cellAt(gridSize(normPlan(t.plan).format), xy));
    return;
  }
  if (!E) return;
  const p = E.plan;
  if (pitchId === "edit-shape") {
    const f = curForm(), n = gridSize(p.format);
    if (key === "ball") { E.cell = cellAt(n, xy); refreshShape(); return; }
    const c = isObj(f.cells[E.cell]) ? f.cells[E.cell] : (f.cells[E.cell] = {});
    if (key.startsWith("zone:")) (c.z ||= {})[key.slice(5)] = xy;
    else {
      (c.p ||= {})[key] = xy;
      if (zone && okRect(c.z?.[key])) c.z[key] = zone;
      E.role = key;
    }
    refreshShape();
  } else if (pitchId.startsWith("sp-")) {
    const sp = p.setPlays[+pitchId.slice(3)]; if (!sp) return;
    if (key === "ball") sp.ball = xy; else if (key === "target") sp.target = xy; else (sp.shape ||= {})[key] = xy;
  }
}
function onPitchTap(pitchId, key) {
  if (pitchId !== "edit-shape" || !E || key === "ball" || key.startsWith("zc:")) return;
  E.role = E.role === key ? null : key;
  refreshShape();
}

// A new formation starts with suggested spots everywhere.
function setFormation(v) {
  const f = curForm();
  f.formation = v; f.cells = {}; E.role = null;
  E.plan.setPlays.forEach((sp) => { if (sp.form === E.fi) sp.shape = {}; });
  render();
}

// ---------------- actions ----------------
async function afterChange(msg) { if (msg) toast(msg); await render(); }

const actions = {
  reload: async () => { await loadSession(); render(); },
  signIn: async (el) => { try { await B.signIn(el.dataset.provider); } catch (e) { fail(e); } },
  signOut: async () => { await B.signOut(); location.hash = "#home"; },
  closeDialog: () => closeDialog(),
  previewReset: () => { B.previewReset(); },
  play: (el) => {
    const id = el.dataset.yt;
    const wrap = document.createElement("div"); wrap.className = el.classList.contains("mini-thumb") ? "embed mini" : "embed";
    wrap.innerHTML = `<iframe src="https://www.youtube-nocookie.com/embed/${encodeURIComponent(id)}?autoplay=1&rel=0" title="Video" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe>`;
    el.replaceWith(wrap);
  },
  rate: async (el) => {
    const id = el.dataset.id, value = el.dataset.value;
    const v = S.videos.find((x) => x.id === id); if (!v) return;
    const old = S.myRatings[id] || null, next = old === value ? null : value;
    const apply = (from, to) => { if (from) v[from] = Math.max(0, (v[from] || 0) - 1); if (to) v[to] = (v[to] || 0) + 1; if (to) S.myRatings[id] = to; else delete S.myRatings[id]; };
    apply(old, next); render();
    try { await B.rateVideo(id, next, old); } catch (e) { apply(next, old); render(); fail(e); }
  },
  newWeek: (el) => openDialog(weekForm(el.dataset.team)),
  editWeek: (el) => openDialog(weekForm(el.dataset.team, S.teamCache[el.dataset.team].weeks.find((w) => w.id === el.dataset.id))),
  deleteWeek: async (el) => {
    if (!(await confirmBox("Delete this week's post?", "Delete"))) return;
    try { await B.deleteWeek(el.dataset.team, el.dataset.id); delete S.teamCache[el.dataset.team]; afterChange("Week deleted"); } catch (e) { fail(e); }
  },
  addLinkRow: () => document.getElementById("link-rows").insertAdjacentHTML("beforeend", linkRow()),
  removeLinkRow: (el) => el.closest(".link-row").remove(),
  pickRole: (el) => {
    const key = el.dataset.key;
    S.planUI.role = S.planUI.role === key ? null : key;
    const svg = document.querySelector('svg[data-pitch="view"]'); if (svg) highlightRole(svg, S.planUI.role);
    document.querySelectorAll("#lineup-wrap .role-chip").forEach((c) => c.classList.toggle("on", c.dataset.key === S.planUI.role));
    const d = document.getElementById("role-detail"), t = S.teamCache[S.planUI.teamId];
    if (d && t) {
      const p = normPlan(t.plan), f = p.formations[S.planUI.fi];
      const pos = f && positionsOfForm(p.format, f).find((x) => x.key === S.planUI.role);
      d.hidden = !pos; d.innerHTML = pos ? roleDetailHTML(f, { ...pos, name: roleNameOf(f, pos) }) : "";
    }
  },
  pickForm: (el) => { S.planUI.fi = +el.dataset.i; redrawLineup(); },
  ballCell: (el) => {
    if (el.dataset.pitchId === "view") showCell(el.dataset.cell);
    else if (el.dataset.pitchId === "edit-shape" && E) { E.cell = el.dataset.cell; refreshShape(); }
  },
  edRole: (el) => { if (!E) return; E.role = E.role === el.dataset.key ? null : el.dataset.key; refreshShape(); },
  edForm: (el) => { if (!E) return; E.fi = +el.dataset.i; E.role = null; render(); },
  formAdd: () => {
    if (!E || E.plan.formations.length >= MAX_FORMATIONS) return;
    const copy = JSON.parse(JSON.stringify(curForm()));
    copy.name = "";
    E.plan.formations.push(copy); E.fi = E.plan.formations.length - 1; E.role = null;
    render(); toast("Added a copy of the formation. Change it below.");
  },
  formRemove: async () => {
    if (!E || E.plan.formations.length < 2 || !(await confirmBox(`Remove ${formTitle(curForm(), E.fi)} (${curForm().formation})? Its squares and role notes are removed too.`, "Remove"))) return;
    const gone = E.fi;
    E.plan.formations.splice(gone, 1);
    E.plan.setPlays.forEach((sp) => { if (sp.form === gone) { sp.form = 0; sp.shape = {}; } else if (sp.form > gone) sp.form--; });
    E.fi = 0; E.role = null; render();
  },
  cellReset: () => { if (!E) return; delete curForm().cells[E.cell]; refreshShape(); },
  vidAdd: () => { if (!E || E.plan.videos.length >= VIDEO_MAX) return; E.plan.videos.push({ title: "", url: "" }); render(); },
  vidRemove: (el) => { if (!E) return; E.plan.videos.splice(+el.dataset.i, 1); render(); },
  spAdd: (el) => {
    if (!E) return;
    const type = el.dataset.type || "cornerFor";
    if (E.plan.setPlays.filter((sp) => sp.type === type).length >= MAX_VARIATIONS) return;
    E.plan.setPlays.push(newSetPlay(type, E.fi)); render();
  },
  spMirror: (el) => {
    if (!E) return;
    const sp = E.plan.setPlays[+el.dataset.i]; if (!sp) return;
    const d = spDrawing(E.plan, sp, true); if (!d) return;
    sp.shape = Object.fromEntries(d.players.map((x) => [x.key, x.xy]));
    sp.ball = d.ball; sp.target = d.target; render();
  },
  spPick: (el) => { const k = el.dataset.type; S.spUI[k] = { ...(S.spUI[k] || { flip: false }), i: +el.dataset.i }; redrawSpCard(k); },
  spFlip: (el) => { const k = el.dataset.type; const u = S.spUI[k] || { i: 0, flip: false }; S.spUI[k] = { ...u, flip: !u.flip }; redrawSpCard(k); },
  spRemove: async (el) => {
    if (!E || !(await confirmBox("Remove this set play?", "Remove"))) return;
    E.plan.setPlays.splice(+el.dataset.i, 1); render();
  },
  spReset: (el) => { if (!E) return; const sp = E.plan.setPlays[+el.dataset.i]; const n = newSetPlay(sp.type); Object.assign(sp, { shape: {}, ball: n.ball, target: sp.target ? n.target || [50, 50] : null }); render(); },
  cancelPlan: (el) => { E = null; location.hash = `#plan-${el.dataset.team}`; },
  newVideo: () => openDialog(videoForm()),
  editVideo: (el) => openDialog(videoForm(S.videos.find((v) => v.id === el.dataset.id))),
  deleteVideo: async (el) => {
    if (!(await confirmBox("Delete this video from the catalogue?", "Delete"))) return;
    try { await B.deleteVideo(el.dataset.id); S.videos = null; afterChange("Video deleted"); } catch (e) { fail(e); }
  },
  approve: async (el) => {
    try { await B.updateProfile(el.dataset.uid, { status: "approved" }); await refreshBasics(); afterChange("Coach approved"); } catch (e) { fail(e); }
  },
  removeUser: async (el) => {
    if (!(await confirmBox(`Remove ${el.dataset.name}? They'll lose coach access and would need to register again.`))) return;
    try { await B.deleteProfile(el.dataset.uid); await refreshBasics(); afterChange("Removed"); } catch (e) { fail(e); }
  },
  pickYear: (el) => { const y = el.dataset.year; S.years[el.dataset.scope] = y === "all" ? "all" : +y; render(); },
  copyTeam: (el) => openDialog(copyTeamForm(el.dataset.team)),
  retireTeam: async (el) => {
    const on = el.dataset.on === "1";
    if (on && !(await confirmBox(`Retire ${el.dataset.name}? It stays readable, but it's hidden from team lists and new families and coaches can't join it. Its pre-approved emails are removed.`, "Retire team"))) return;
    try { await B.setTeamRetired(el.dataset.id, on); await refreshBasics(); afterChange(on ? "Team retired" : "Team brought back"); } catch (e) { fail(e); }
  },
  moveToTeam: async (el) => {
    if (!(await confirmBox(`Move to ${el.dataset.name}? It becomes your team on the home page. You can still look at your old team from the Teams page.`, "Move"))) return;
    try { await B.changeTeam(el.dataset.id); await refreshBasics(); location.hash = "#home"; afterChange(`Moved to ${el.dataset.name}`); } catch (e) { fail(e); }
  },
  deleteTeam: async (el) => {
    if (!(await confirmBox(`Delete ${el.dataset.name}? Its season plan and weekly posts are deleted too. Parents on this team will be asked to choose a new team.`, "Delete team"))) return;
    try { await B.deleteTeam(el.dataset.id); await refreshBasics(); afterChange("Team deleted"); } catch (e) { fail(e); }
  },
  approveParent: async (el) => {
    try { await B.approveParent(el.dataset.uid); S.families = null; S.users = null; afterChange("Family approved"); } catch (e) { fail(e); }
  },
  rejectParent: async (el) => {
    if (!(await confirmBox(`Turn down ${el.dataset.email}? Their request and email are deleted. They can ask again by signing in.`, "Turn down"))) return;
    try { await B.rejectParent(el.dataset.uid); S.families = null; afterChange("Request turned down"); } catch (e) { fail(e); }
  },
  removeInvite: async (el) => {
    if (!(await confirmBox(`Remove ${el.dataset.email} from the pre-approved list?`, "Remove"))) return;
    try { await B.removeInvite(el.dataset.email); S.families = null; afterChange("Removed"); } catch (e) { fail(e); }
  },
  leave: async () => {
    if (!(await confirmBox("Remove your registration? Your team choice and ratings are deleted. You can join again any time."))) return;
    try { await B.deleteProfile(S.user.uid); await loadSession(); location.hash = "#home"; afterChange("Registration removed"); } catch (e) { fail(e); }
  },
};

const changes = {
  previewAs: (el) => { location.hash = "#home"; B.previewSwitch(el.value); },
  roleToggle: (el) => {
    const coach = el.form.elements["role"].value === "coach";
    el.form.querySelectorAll(".coach-only").forEach((n) => (n.hidden = !coach));
    el.form.querySelectorAll(".parent-only").forEach((n) => (n.hidden = coach));
    el.form.elements["name"].required = coach;
  },
  filterLevel: (el) => { S.filter.level = el.value; render(); },
  filterSort: (el) => { S.filter.sort = el.value; render(); },
  planFormat: (el) => {
    if (!E || !FORMATS[el.value]) return;
    E.plan.format = el.value;
    E.plan.formations = E.plan.formations.map((f) => normForm({ ...f, formation: "", cells: {}, rowNotes: [] }, el.value));
    E.plan.setPlays.forEach((sp) => (sp.shape = {}));
    E.cell = startCell(gridSize(el.value)); E.role = null;
    toast("Positions reset for the new format"); render();
  },
  planFormation: (el) => {
    if (!E) return;
    if (el.value === "custom") { const c = el.form.querySelector(".custom-form"); c.hidden = false; c.querySelector("input").focus(); return; }
    setFormation(el.value);
  },
  planCustom: (el) => {
    if (!E) return;
    const v = el.value.replace(/\s/g, "");
    if (!parseFormation(v, E.plan.format)) { toast(`Use numbers like 2-2-1-1 that add up to ${FORMATS[E.plan.format].outfield} for ${E.plan.format}.`, true); return; }
    setFormation(v);
  },
  spForm: (el) => {
    if (!E) return;
    const sp = E.plan.setPlays[+el.dataset.i]; sp.form = +el.value; sp.shape = {};
    render();
  },
  spType: (el) => {
    if (!E) return;
    const sp = E.plan.setPlays[+el.dataset.i], n = newSetPlay(el.value);
    Object.assign(sp, { type: n.type, shape: {}, ball: n.ball, target: n.target });
    render();
  },
  spArrow: (el) => {
    if (!E) return;
    const sp = E.plan.setPlays[+el.dataset.i];
    sp.target = el.checked ? (setPlayType(sp.type).target || [50, 50]) : null;
    render();
  },
};

const forms = {
  claimAdmin: async (f) => { await B.claimAdmin(f.elements["name"].value.trim()); await loadSession(); location.hash = "#admin"; toast("You're the administrator. Add your teams next."); },
  register: async (f) => {
    const role = f.elements["role"].value, teamId = f.elements["teamId"].value, name = f.elements["name"].value.trim();
    if (role === "coach" && !name) throw new Error("Please type your name.");
    const r = await B.createProfile({ role, teamId, name });
    await loadSession(); location.hash = "#home";
    toast(r?.invited ? `You were pre-approved. Welcome to ${teamName(r.teamId)}!` : "Thanks! Waiting for approval.");
  },
  changeTeam: async (f) => {
    const teamId = f.elements["teamId"].value, p = S.profile;
    if (teamId === p.teamId) return;
    const copy = teamById(teamId)?.copiedFrom === p.teamId && !teamById(teamId)?.retired;
    const rejoin = p.role === "parent" && p.status === "approved" && !copy && !f.dataset.keep;
    if (rejoin && !(await confirmBox(`Ask to join ${teamName(teamId)}? You'll wait for its coach or the club administrator to let you in, and your sign-in email is kept until they do.`, "Ask to join"))) return;
    await B.changeTeam(teamId, { rejoin }); await loadSession(); location.hash = "#home"; toast(rejoin ? "Asked to join. Waiting for approval." : "Team updated");
  },
  copyTeam: async (f) => {
    const from = f.dataset.team, name = f.elements["name"].value.trim(), year = parseInt(f.elements["year"].value, 10);
    const old = teamById(from);
    if (!name) throw new Error("Please type a team name.");
    if (!(year >= old.year && year <= 2100)) throw new Error(`Please pick ${old.year} or a later year.`);
    if (S.teams.some((t) => t.year === year && t.name.toLowerCase() === name.toLowerCase())) throw new Error("That team already exists for that year.");
    const moveMe = !isAdmin() && !!f.elements["moveMe"]?.checked;
    const id = await B.copyTeam(from, { name, year, plan: f.elements["plan"].checked, weeks: f.elements["weeks"].checked, moveMe });
    await refreshBasics(); S.teamCache = {}; closeDialog();
    location.hash = moveMe ? "#home" : `#team-${id}`;
    toast(`${name} (${year}) is ready`);
  },
  addInvite: async (f) => {
    const email = f.elements["email"].value.trim().toLowerCase();
    const teamId = isAdmin() ? f.elements["teamId"].value : S.profile.teamId;
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) throw new Error("That doesn't look like an email address.");
    if (!teamId) throw new Error("Please choose a team.");
    await B.addInvite(email, teamId); S.families = null; f.reset(); render(); toast("Pre-approved");
  },
  adminTeam: async (f) => { await B.updateProfile(S.user.uid, { teamId: f.elements["teamId"].value }); await refreshBasics(); toast("Saved"); },
  createTeam: async (f) => {
    const name = f.elements["name"].value.trim(), year = parseInt(f.elements["year"].value, 10);
    if (S.teams.some((t) => t.year === year && t.name.toLowerCase() === name.toLowerCase())) throw new Error("That team already exists for that year.");
    await B.createTeam({ name, year }); await refreshBasics(); toast("Team added");
  },
  planEdit: async () => {
    if (!E) return;
    const teamId = E.teamId;
    await B.savePlan(teamId, cleanPlan(E.plan));
    delete S.teamCache[teamId]; E = null;
    location.hash = `#plan-${teamId}`; toast("Season plan saved");
  },
  week: async (f) => {
    const teamId = f.dataset.team, id = f.dataset.id || null;
    const links = [...f.querySelectorAll(".link-row")].map((r) => ({ title: r.querySelector("[name=lt]").value.trim(), url: r.querySelector("[name=lu]").value.trim() })).filter((l) => l.url);
    const bad = links.find((l) => !safeUrl(l.url));
    if (bad) throw new Error(`This link needs to start with https:// — ${bad.url}`);
    if (links.length > 12) throw new Error("Please keep it to 12 links or fewer.");
    await B.saveWeek(teamId, id, { weekOf: mondayOf(f.elements["weekOf"].value), title: f.elements["title"].value.trim(), skill: f.elements["skill"].value, notes: f.elements["notes"].value.trim(), links: links.map((l) => ({ title: l.title, url: safeUrl(l.url) })) });
    delete S.teamCache[teamId]; closeDialog(); toast("Week saved");
  },
  video: async (f) => {
    const url = safeUrl(f.elements["url"].value);
    if (!url) throw new Error("The link needs to start with https://");
    await B.saveVideo(f.dataset.id || null, { title: f.elements["title"].value.trim(), url, skill: f.elements["skill"].value, level: f.elements["level"].value, description: f.elements["description"].value.trim() });
    S.videos = null; closeDialog(); toast("Video saved");
  },
};

document.addEventListener("click", (e) => {
  const el = e.target.closest("[data-action]");
  if (!el || !actions[el.dataset.action]) return;
  e.preventDefault();
  actions[el.dataset.action](el);
});
document.addEventListener("change", (e) => {
  const el = e.target.closest("[data-change]");
  if (el && changes[el.dataset.change]) changes[el.dataset.change](el);
});
document.addEventListener("submit", async (e) => {
  const f = e.target.closest("form[data-form]");
  if (!f || !forms[f.dataset.form]) return;
  e.preventDefault();
  const btn = f.querySelector("button:not([type=button])"); if (btn) btn.disabled = true;
  const err = f.querySelector(".err");
  try { await forms[f.dataset.form](f); await render(); }
  catch (ex) { if (err) { err.textContent = ex.message; err.hidden = false; } else fail(ex); }
  finally { if (btn) btn.disabled = false; }
});
// Typing in the season plan editor goes straight into the draft.
document.addEventListener("input", (e) => {
  const el = e.target;
  if (el.dataset?.bind && E) setPath(E.plan, el.dataset.bind, el.value);
});
// Typing a role's text picks that player on the shape pitch.
document.addEventListener("focusin", (e) => {
  const box = e.target.closest?.("[data-role-focus]");
  if (box && E && E.role !== box.dataset.roleFocus) { E.role = box.dataset.roleFocus; refreshShape(); }
});
enablePitchDrag(onPitchDrop, onPitchTap);
// Hide thumbnails that fail to load.
document.addEventListener("error", (e) => { if (e.target.tagName === "IMG") e.target.remove(); }, true);
window.addEventListener("hashchange", () => { window.scrollTo(0, 0); render(); });

render();
B.onAuth(async (user) => {
  S.user = user;
  try { await loadSession(); } catch (e) { fail(e); }
  S.ready = true;
  render();
});
