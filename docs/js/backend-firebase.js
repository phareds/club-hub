// Real backend: Firebase sign-in (Google / Microsoft) and the club's private
// database (people, teams, Team Foundations, weekly posts, videos and ratings).
// Only signed-in club members can read it; the security rules in
// firestore.rules enforce that on Google's servers.
// Loaded only when js/config.js holds real Firebase settings.
import { firebaseConfig } from "./config.js";

const V = "10.14.1";
const { initializeApp } = await import(`https://www.gstatic.com/firebasejs/${V}/firebase-app.js`);
const A = await import(`https://www.gstatic.com/firebasejs/${V}/firebase-auth.js`);
const F = await import(`https://www.gstatic.com/firebasejs/${V}/firebase-firestore.js`);

const app = initializeApp(firebaseConfig);
const auth = A.getAuth(app);
const db = F.getFirestore(app);

const toList = (snap) => snap.docs.map((d) => ({ id: d.id, ...d.data() }));
const me = () => auth.currentUser;

export const isPreview = false;

export function onAuth(cb) {
  A.getRedirectResult(auth).catch(() => {});
  A.onAuthStateChanged(auth, (u) => cb(u ? { uid: u.uid, displayName: u.displayName || "", email: u.email || "" } : null));
}

export async function signIn(which) {
  let provider;
  if (which === "microsoft") {
    provider = new A.OAuthProvider("microsoft.com");
    provider.setCustomParameters({ prompt: "select_account" });
  } else {
    provider = new A.GoogleAuthProvider();
    provider.setCustomParameters({ prompt: "select_account" });
  }
  try {
    await A.signInWithPopup(auth, provider);
  } catch (e) {
    if (e.code === "auth/popup-blocked" || e.code === "auth/operation-not-supported-in-this-environment") {
      return A.signInWithRedirect(auth, provider);
    }
    if (e.code === "auth/account-exists-with-different-credential") {
      throw new Error("You've signed in before with the other button (Google or Microsoft). Please use that one.");
    }
    if (e.code === "auth/popup-closed-by-user" || e.code === "auth/cancelled-popup-request") return;
    throw e;
  }
}
export const signOut = () => A.signOut(auth);

// ---------- set-up & profiles ----------
export async function getSetup() {
  const s = await F.getDoc(F.doc(db, "config", "setup"));
  return s.exists() ? s.data() : null;
}
// Club AI: the administrator's switch, helper address and limits (0 means "No limit set"). The key itself lives only in the helper.
export async function getAiConfig() {
  try { const s = await F.getDoc(F.doc(db, "config", "ai")); return s.exists() ? s.data() : null; } catch { return null; }
}
export const saveAiConfig = ({ enabled, url, coachDay = 0, clubDay = 0, clubMonth = 0 }) =>
  F.setDoc(F.doc(db, "config", "ai"), { enabled, url, coachDay, clubDay, clubMonth, updatedAt: F.serverTimestamp() });
// A short-lived sign-in token, so the Club AI helper can check who is asking.
export const idToken = () => (me() ? me().getIdToken() : Promise.resolve(""));

export async function claimAdmin(name) {
  const b = F.writeBatch(db);
  b.set(F.doc(db, "users", me().uid), { role: "admin", status: "approved", teamId: "", name, createdAt: F.serverTimestamp() });
  b.set(F.doc(db, "config", "setup"), { adminUid: me().uid, createdAt: F.serverTimestamp() });
  await b.commit();
}
export async function getProfile(uid) {
  const s = await F.getDoc(F.doc(db, "users", uid));
  return s.exists() ? { uid, ...s.data() } : null;
}
export async function createProfile({ role, teamId, name }) {
  const ref = F.doc(db, "users", me().uid);
  if (role === "coach") {
    await F.setDoc(ref, { role: "coach", status: "pending", teamId, name, createdAt: F.serverTimestamp() });
    return { status: "pending", teamId };
  }
  const email = (me().email || "").toLowerCase();
  if (!email) throw new Error("Your sign-in didn't share an email address, so a coach can't recognise you. Please sign in with another account.");
  // Pre-approved by a coach or the admin? Then join their team straight away.
  const inv = me().emailVerified ? await F.getDoc(F.doc(db, "invites", email)).catch(() => null) : null;
  if (inv?.exists()) {
    const b = F.writeBatch(db);
    b.set(ref, { role: "parent", status: "approved", teamId: inv.data().teamId, createdAt: F.serverTimestamp() });
    b.delete(inv.ref);
    await b.commit();
    return { status: "approved", teamId: inv.data().teamId, invited: true };
  }
  await F.setDoc(ref, { role: "parent", status: "pending", teamId, email: me().email, createdAt: F.serverTimestamp() });
  return { status: "pending", teamId };
}
export const updateProfile = (uid, patch) => F.updateDoc(F.doc(db, "users", uid), patch);
export async function deleteProfile(uid) {
  // Remove the profile and, when it's your own, your video votes, in one save.
  const b = F.writeBatch(db);
  b.delete(F.doc(db, "users", uid));
  if (uid === me().uid) b.delete(F.doc(db, "myRatings", uid));
  await b.commit();
}
export async function listCoaches() {
  const [c, a] = await Promise.all([
    F.getDocs(F.query(F.collection(db, "users"), F.where("role", "==", "coach"))),
    F.getDocs(F.query(F.collection(db, "users"), F.where("role", "==", "admin"))),
  ]);
  return [...toList(c), ...toList(a)].map((u) => ({ ...u, uid: u.id }));
}
// ---------- families waiting, and pre-approved emails ----------
export async function listWaitingParents(teamId) {
  const c = [F.where("role", "==", "parent"), F.where("status", "==", "pending")];
  if (teamId) c.push(F.where("teamId", "==", teamId));
  return toList(await F.getDocs(F.query(F.collection(db, "users"), ...c))).map((u) => ({ uid: u.id, teamId: u.teamId, email: u.email || "" }));
}
export const approveParent = (uid) => F.updateDoc(F.doc(db, "users", uid), { status: "approved", email: F.deleteField() });
export const rejectParent = (uid) => F.deleteDoc(F.doc(db, "users", uid));
export async function listInvites(teamId) {
  const q = teamId ? F.query(F.collection(db, "invites"), F.where("teamId", "==", teamId)) : F.collection(db, "invites");
  return toList(await F.getDocs(q)).map((i) => ({ email: i.id, teamId: i.teamId }));
}
export async function addInvite(email, teamId) {
  const ref = F.doc(db, "invites", email.trim().toLowerCase());
  try {
    await F.setDoc(ref, { teamId, createdAt: F.serverTimestamp() });
  } catch (e) {
    if ((await F.getDoc(ref).catch(() => null))?.exists()) throw new Error("That email is already on the list.");
    throw e;
  }
}
export const removeInvite = (email) => F.deleteDoc(F.doc(db, "invites", email));

export async function listUsers() {
  return toList(await F.getDocs(F.collection(db, "users"))).map((u) => ({ ...u, uid: u.id }));
}

// ---------- teams ----------
export async function listTeams() {
  return toList(await F.getDocs(F.collection(db, "teams")));
}
export const createTeam = ({ name, year }) =>
  F.addDoc(F.collection(db, "teams"), { name, year, createdAt: F.serverTimestamp() });
// Retire a team (it stays readable but is hidden from team lists and takes no new people), or bring it back.
// Retiring also clears that team's pre-approved emails.
export async function setTeamRetired(teamId, retired) {
  const b = F.writeBatch(db);
  if (retired) (await F.getDocs(F.query(F.collection(db, "invites"), F.where("teamId", "==", teamId)))).docs.forEach((d) => b.delete(d.ref));
  b.update(F.doc(db, "teams", teamId), { retired: !!retired });
  await b.commit();
}
// Copy a team into a new season: the new team, optionally its Team Foundations and weekly posts
// (moved forward to the same week of the new year), then optionally move me across.
export async function copyTeam(fromId, { name, year, plan, weeks, moveMe }) {
  const from = await F.getDoc(F.doc(db, "teams", fromId));
  if (!from.exists()) throw new Error("That team no longer exists.");
  const ref = F.doc(F.collection(db, "teams"));
  const first = F.writeBatch(db);
  first.set(ref, { name, year, copiedFrom: fromId, createdBy: me().uid, createdAt: F.serverTimestamp() });
  if (plan) {
    const p = await getPlan(fromId);
    if (p) first.set(planRef(ref.id), { ...noName(p), updatedAt: F.serverTimestamp() });
  }
  await first.commit();
  if (weeks) {
    const shift = 364 * Math.max(0, year - (from.data().year || year));
    const list = (await listWeeks(fromId)).slice(0, 200);
    for (let i = 0; i < list.length; i += 20) {
      const b = F.writeBatch(db);
      list.slice(i, i + 20).forEach(({ id, ...w }) =>
        b.set(F.doc(F.collection(db, "teams", ref.id, "weeks")), { ...noName(w), weekOf: addDays(w.weekOf, shift), updatedAt: F.serverTimestamp() }));
      await b.commit();
    }
  }
  if (moveMe) await F.updateDoc(F.doc(db, "users", me().uid), { teamId: ref.id });
  return ref.id;
}
// Change my team. An approved family joining an unrelated team waits for that team's coach again.
export async function changeTeam(teamId, { rejoin = false } = {}) {
  const patch = rejoin ? { teamId, status: "pending", email: me().email || "" } : { teamId };
  if (rejoin && !patch.email) throw new Error("Your sign-in didn't share an email address, so a coach can't recognise you.");
  await F.updateDoc(F.doc(db, "users", me().uid), patch);
}
const addDays = (ymd, n) => { const d = new Date(ymd + "T12:00:00Z"); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
export async function deleteTeam(teamId) {
  // Remove the Team Foundations, weekly posts and pre-approved emails too, then the team.
  const [weeks, invites, home, matches, ladders, cheers, events] = await Promise.all([
    F.getDocs(F.collection(db, "teams", teamId, "weeks")),
    F.getDocs(F.query(F.collection(db, "invites"), F.where("teamId", "==", teamId))),
    F.getDocs(F.collection(db, "teams", teamId, "home")).catch(() => ({ docs: [] })),
    F.getDocs(F.collection(db, "teams", teamId, "matches")).catch(() => ({ docs: [] })),
    F.getDocs(F.collection(db, "teams", teamId, "ladders")).catch(() => ({ docs: [] })),
    F.getDocs(F.collection(db, "teams", teamId, "cheers")).catch(() => ({ docs: [] })),
    F.getDocs(F.collection(db, "teams", teamId, "events")).catch(() => ({ docs: [] })),
  ]);
  const refs = [...weeks.docs.map((d) => d.ref), ...invites.docs.map((d) => d.ref), ...home.docs.map((d) => d.ref), ...matches.docs.map((d) => d.ref), ...ladders.docs.map((d) => d.ref), ...cheers.docs.map((d) => d.ref), ...events.docs.map((d) => d.ref), F.doc(db, "teams", teamId, "plan", "current"), F.doc(db, "teams", teamId, "lineup", "current")];
  for (let i = 0; i < refs.length; i += 400) {
    const b = F.writeBatch(db);
    refs.slice(i, i + 400).forEach((r) => b.delete(r));
    await b.commit();
  }
  await F.deleteDoc(F.doc(db, "teams", teamId));
}

// ---------- Team Foundations & weekly posts (private: club members only) ----------
const httpsOnly = (u) => { try { const x = new URL(String(u)); return x.protocol === "https:" ? x.href : ""; } catch { return ""; } };
const cleanLinks = (list) => (Array.isArray(list) ? list : []).map((l) => ({ title: String(l?.title || ""), url: httpsOnly(l?.url) })).filter((l) => l.url);
const noName = ({ updatedBy, updatedAt, createdAt, id, ...rest }) => rest; // coaches' names are never stored with content
const planRef = (teamId) => F.doc(db, "teams", teamId, "plan", "current");

export async function getPlan(teamId) {
  const s = await F.getDoc(planRef(teamId));
  if (!s.exists()) return null;
  const { updatedAt, ...p } = s.data();
  return { ...p, videos: cleanLinks(p.videos) };
}
export const savePlan = (teamId, data) =>
  F.setDoc(planRef(teamId), { ...noName(data), updatedAt: F.serverTimestamp() });

// Which child plays each position. Kept apart from the plan so it is never copied into a template
// or another team, and only this team's coaches and parents can read it. Never sent to the AI helper.
const lineupRef = (teamId) => F.doc(db, "teams", teamId, "lineup", "current");
export const cleanLineup = (players) => (Array.isArray(players) ? players : []).slice(0, 4).map((m) => {
  const out = {};
  if (m && typeof m === "object") for (const [k, v] of Object.entries(m)) {
    const n = String(v ?? "").replace(/\s+/g, " ").trim().slice(0, 30);
    if (n && /^[a-z0-9_-]{1,20}$/i.test(k)) out[k] = n;
  }
  return out;
});
export async function getLineup(teamId) {
  const s = await F.getDoc(lineupRef(teamId));
  return s.exists() ? cleanLineup(s.data().players) : [];
}
export const saveLineup = (teamId, players) =>
  F.setDoc(lineupRef(teamId), { players: cleanLineup(players), updatedAt: F.serverTimestamp() });

export async function listWeeks(teamId) {
  const snap = await F.getDocs(F.collection(db, "teams", teamId, "weeks"));
  return toList(snap)
    .filter((w) => typeof w.weekOf === "string" && /^\d{4}-\d{2}-\d{2}$/.test(w.weekOf))
    .map(({ updatedAt, ...w }) => ({ ...w, title: String(w.title || ""), notes: String(w.notes || ""), links: cleanLinks(w.links) }));
}
export async function saveWeek(teamId, id, data) {
  const body = { ...noName(data), updatedAt: F.serverTimestamp() };
  if (id) await F.setDoc(F.doc(db, "teams", teamId, "weeks", id), body);
  else await F.addDoc(F.collection(db, "teams", teamId, "weeks"), body);
}
export const deleteWeek = (teamId, id) => F.deleteDoc(F.doc(db, "teams", teamId, "weeks", id));

// Train at home: playlists of videos and links for players to practise with at home. Only this team's
// coaches and parents (and the admin) can read them.
const oneLine = (t, n) => String(t ?? "").replace(/\s+/g, " ").trim().slice(0, n);
export const cleanHome = (d) => ({
  title: oneLine(d?.title, 80), skill: typeof d?.skill === "string" ? d.skill : "",
  intro: String(d?.intro ?? "").trim().slice(0, 1500),
  items: (Array.isArray(d?.items) ? d.items : []).map((x) => ({ title: oneLine(x?.title, 120), url: httpsOnly(x?.url).slice(0, 500), note: String(x?.note ?? "").trim().slice(0, 1000) })).filter((x) => x.url).slice(0, 30),
  order: Number.isInteger(d?.order) && d.order >= 0 && d.order <= 999 ? d.order : 0,
});
export async function listHome(teamId) {
  const snap = await F.getDocs(F.collection(db, "teams", teamId, "home"));
  return toList(snap).map(({ id, ...d }) => ({ id, ...cleanHome(d) })).filter((d) => d.title);
}
export async function saveHome(teamId, id, data) {
  const body = { ...cleanHome(data), updatedAt: F.serverTimestamp() };
  if (id) await F.setDoc(F.doc(db, "teams", teamId, "home", id), body);
  else await F.addDoc(F.collection(db, "teams", teamId, "home"), body);
}
export const deleteHome = (teamId, id) => F.deleteDoc(F.doc(db, "teams", teamId, "home", id));

// ---------- skills library & ratings (private: club members only) ----------
// Individual or team, kept only when the coach picked one.
const WHO_KEYS = ["solo", "team"];
const whoPart = (v) => (WHO_KEYS.includes(v.who) ? { who: v.who } : {});
export async function listVideos() {
  const [list, stats] = await Promise.all([
    F.getDocs(F.collection(db, "videos")).then(toList),
    F.getDocs(F.collection(db, "videoStats")).then(toList),
  ]);
  const count = Object.fromEntries(stats.map((s) => [s.id, s]));
  return list.filter((v) => httpsOnly(v.url)).map((v) => ({
    id: v.id, title: String(v.title || ""), url: httpsOnly(v.url), skill: String(v.skill || ""),
    level: String(v.level || ""), description: String(v.description || ""), who: WHO_KEYS.includes(v.who) ? v.who : "",
    createdAt: { seconds: v.createdAt?.seconds || 0 },
    good: count[v.id]?.good || 0, ok: count[v.id]?.ok || 0, notUseful: count[v.id]?.notUseful || 0,
  }));
}
export async function saveVideo(id, data) {
  const { title, url, skill, level, description } = data, who = WHO_KEYS.includes(data.who) ? data.who : "";
  const body = { title, url, skill, level, description };
  if (id) await F.updateDoc(F.doc(db, "videos", id), { ...body, who: who || F.deleteField() });
  else await F.addDoc(F.collection(db, "videos"), { ...body, ...(who ? { who } : {}), createdAt: F.serverTimestamp() });
}
export async function deleteVideo(id) {
  const b = F.writeBatch(db);
  b.delete(F.doc(db, "videos", id));
  b.delete(F.doc(db, "videoStats", id));
  await b.commit();
}
// ---------- flagged videos (14 Dec 2026) ----------
// Anyone signed in can flag a Skills video. A flag is kept as videoFlags/{videoId}_{uid}: it says which video and why,
// never the person's name. Only the administrator reads all flags; each person can read their own.
// Hiding a video moves it to hiddenVideos (administrator only) for up to 30 days; nobody else sees it there.
const FLAG_REASONS = ["children", "notSoccer", "broken", "other"];
const cleanFlag = (f) => ({ id: f.id, videoId: String(f.videoId || ""), reason: FLAG_REASONS.includes(f.reason) ? f.reason : "other",
  note: String(f.note || "").slice(0, 200), at: { seconds: f.at?.seconds || 0 } });
export async function flagVideo(videoId, reason, note = "") {
  const uid = me().uid;
  await F.setDoc(F.doc(db, "videoFlags", `${videoId}_${uid}`), { videoId, by: uid, reason, note: String(note).slice(0, 200), at: F.serverTimestamp() });
}
export async function listMyFlags() {
  const snap = await F.getDocs(F.query(F.collection(db, "videoFlags"), F.where("by", "==", me().uid)));
  return toList(snap).map((f) => String(f.videoId || ""));
}
export const listFlags = async () => toList(await F.getDocs(F.collection(db, "videoFlags"))).map(cleanFlag);
export async function listHiddenVideos() {
  return toList(await F.getDocs(F.collection(db, "hiddenVideos"))).map((v) => ({
    id: v.id, title: String(v.title || ""), url: httpsOnly(v.url), skill: String(v.skill || ""), level: String(v.level || ""),
    description: String(v.description || ""), who: WHO_KEYS.includes(v.who) ? v.who : "", hiddenAt: { seconds: v.hiddenAt?.seconds || 0 }, hiddenUntil: { seconds: v.hiddenUntil?.seconds || 0 },
  }));
}
// Hide a video from everyone for `days` days (1 to 30). Its ratings are kept for when it comes back.
export async function hideVideo(id, days) {
  const s = await F.getDoc(F.doc(db, "videos", id));
  if (!s.exists()) throw new Error("This video isn't in the Skills library any more.");
  const v = s.data(), d = Math.min(30, Math.max(1, Math.round(days)));
  const b = F.writeBatch(db);
  b.set(F.doc(db, "hiddenVideos", id), { title: v.title, url: v.url, skill: v.skill, level: v.level, description: v.description || "", ...whoPart(v), createdAt: v.createdAt,
    hiddenAt: F.serverTimestamp(), hiddenUntil: F.Timestamp.fromMillis(Date.now() + d * 86400000 - 60000) });
  b.delete(F.doc(db, "videos", id));
  await b.commit();
}
// Put a video back for everyone and clear its flags.
export async function reinstateVideo(id, flagIds = []) {
  const b = F.writeBatch(db);
  const h = await F.getDoc(F.doc(db, "hiddenVideos", id));
  if (h.exists()) {
    const v = h.data();
    b.set(F.doc(db, "videos", id), { title: v.title, url: v.url, skill: v.skill, level: v.level, description: v.description || "", ...whoPart(v), createdAt: v.createdAt });
    b.delete(F.doc(db, "hiddenVideos", id));
  }
  for (const f of flagIds) b.delete(F.doc(db, "videoFlags", f));
  await b.commit();
}
// Delete a video for good, wherever it is, with its ratings and flags.
export async function removeVideo(id, flagIds = []) {
  const b = F.writeBatch(db);
  b.delete(F.doc(db, "videos", id));
  b.delete(F.doc(db, "hiddenVideos", id));
  b.delete(F.doc(db, "videoStats", id));
  for (const f of flagIds) b.delete(F.doc(db, "videoFlags", f));
  await b.commit();
}
export async function clearFlags(flagIds = []) {
  const b = F.writeBatch(db);
  for (const f of flagIds) b.delete(F.doc(db, "videoFlags", f));
  await b.commit();
}
export async function getMyRatings() {
  const s = await F.getDoc(F.doc(db, "myRatings", me().uid));
  const d = s.exists() ? s.data() : {};
  delete d.last;
  return d;
}
export async function rateVideo(videoId, newValue, oldValue) {
  if (newValue === oldValue) return;
  const b = F.writeBatch(db);
  b.set(F.doc(db, "myRatings", me().uid), { [videoId]: newValue || F.deleteField(), last: videoId }, { merge: true });
  const change = {};
  if (oldValue) change[oldValue] = F.increment(-1);
  if (newValue) change[newValue] = F.increment(1);
  b.set(F.doc(db, "videoStats", videoId), change, { merge: true });
  await b.commit();
}

// ---------- drills and session plans (private: approved coaches and the administrator only) ----------
// The coach who shared one is kept as their user id, so the page can show their name from the coaches list.
const AGE_KEYS = ["U7", "U8", "U9", "U10", "U11", "U12", "U13", "U14", "U15", "U16", "U17", "U18"];
export async function listLibrary() {
  return toList(await F.getDocs(F.collection(db, "library"))).map((x) => ({
    id: x.id, kind: x.kind === "plan" ? "plan" : "drill", title: String(x.title || ""), skill: String(x.skill || ""),
    ages: Array.isArray(x.ages) ? x.ages.filter((a) => AGE_KEYS.includes(a)) : [],
    minutes: Number.isInteger(x.minutes) ? x.minutes : 0,
    setup: String(x.setup || ""), steps: String(x.steps || ""), points: String(x.points || ""), link: httpsOnly(x.link || ""),
    board: typeof x.board === "string" ? x.board.slice(0, 20000) : "",
    createdBy: String(x.createdBy || ""), updatedAt: x.updatedAt?.seconds || 0,
  })).filter((x) => x.title);
}
export async function saveLibraryItem(id, { kind, title, skill, ages, minutes, setup, steps, points, link, board }) {
  const body = { kind, title, skill, ages, minutes, setup, steps, points, link: link || "", board: typeof board === "string" ? board.slice(0, 20000) : "", updatedAt: F.serverTimestamp() };
  if (id) await F.updateDoc(F.doc(db, "library", id), body);
  else await F.addDoc(F.collection(db, "library"), { ...body, createdBy: me().uid, createdAt: F.serverTimestamp() });
}
export const deleteLibraryItem = (id) => F.deleteDoc(F.doc(db, "library", id));

// ---------- optional features (the administrator switches them on in Club settings) ----------
export async function getFeatures() {
  const s = await F.getDoc(F.doc(db, "config", "features")).catch(() => null);
  const d = s?.exists() ? s.data() : {};
  // The ladder starts on: only an explicit "off" hides it.
  // Links to sites that need an account (Facebook, Instagram and the like) start off.
  // Celebrations (players' birthdays, milestones and awards) start off.
  return { noticeboard: d.noticeboard === true, matches: d.matches === true, ladder: d.ladder !== false, socialLinks: d.socialLinks === true, celebrate: d.celebrate === true };
}
export const saveFeatures = ({ noticeboard, matches, ladder, socialLinks, celebrate }) =>
  F.setDoc(F.doc(db, "config", "features"), { noticeboard: !!noticeboard, matches: !!matches, ladder: ladder !== false, socialLinks: !!socialLinks, celebrate: !!celebrate, updatedAt: F.serverTimestamp() });

// ---------- a team's ladder links, one document for each year ----------
export async function listLadders(teamId) {
  const s = await F.getDocs(F.collection(db, "teams", teamId, "ladders"));
  return s.docs.map((d) => ({ year: d.data().year, url: d.data().url || "", note: d.data().note || "" }));
}
export const saveLadder = (teamId, year, { url, note }) =>
  F.setDoc(F.doc(db, "teams", teamId, "ladders", String(year)), { year, url, note: note || "", updatedAt: F.serverTimestamp() });
export const deleteLadder = (teamId, year) => F.deleteDoc(F.doc(db, "teams", teamId, "ladders", String(year)));

// ---------- coaches' noticeboard (private: approved coaches and the administrator only) ----------
// Each post keeps who wrote it as their user id, so the page shows their name from the coaches list.
const secs = (t) => t?.seconds || 0;
export async function listBoard() {
  const [posts, replies] = await Promise.all([
    F.getDocs(F.collection(db, "board")),
    F.getDocs(F.collectionGroup(db, "replies")).catch(() => ({ docs: [] })),
  ]);
  const byPost = {};
  for (const d of replies.docs) {
    const postId = d.ref.parent.parent?.id, r = d.data();
    if (!postId || d.ref.parent.parent.parent.id !== "board") continue;
    (byPost[postId] ||= []).push({ id: d.id, body: String(r.body || ""), createdBy: String(r.createdBy || ""), createdAt: secs(r.createdAt) });
  }
  return posts.docs.map((d) => { const p = d.data(); return {
    id: d.id, topic: String(p.topic || "General"), title: String(p.title || ""), body: String(p.body || ""), pinned: p.pinned === true,
    createdBy: String(p.createdBy || ""), createdAt: secs(p.createdAt), editedAt: secs(p.editedAt) === secs(p.createdAt) ? 0 : secs(p.editedAt),
    replies: (byPost[d.id] || []).sort((a, b) => a.createdAt - b.createdAt),
  }; }).filter((p) => p.title);
}
export async function saveBoardPost(id, { topic, title, body, pinned }) {
  if (id) await F.updateDoc(F.doc(db, "board", id), { topic, title, body, editedAt: F.serverTimestamp() });
  else await F.addDoc(F.collection(db, "board"), { topic, title, body, pinned: !!pinned, createdBy: me().uid, createdAt: F.serverTimestamp(), editedAt: F.serverTimestamp() });
}
export const pinBoardPost = (id, pinned) => F.updateDoc(F.doc(db, "board", id), { pinned: !!pinned });
export async function deleteBoardPost(id) {
  const replies = await F.getDocs(F.collection(db, "board", id, "replies"));
  const refs = [...replies.docs.map((d) => d.ref), F.doc(db, "board", id)];
  for (let i = 0; i < refs.length; i += 400) { const b = F.writeBatch(db); refs.slice(i, i + 400).forEach((r) => b.delete(r)); await b.commit(); }
}
export const addBoardReply = (postId, body) =>
  F.addDoc(F.collection(db, "board", postId, "replies"), { body, createdBy: me().uid, createdAt: F.serverTimestamp() });
export const deleteBoardReply = (postId, id) => F.deleteDoc(F.doc(db, "board", postId, "replies", id));

// ---------- a team's matches (club members read; the team's coaches and the administrator change them) ----------
const MATCH_KEYS = ["date", "time", "opponent", "homeAway", "ground", "address", "round", "notes"];
export async function listMatches(teamId) {
  return toList(await F.getDocs(F.collection(db, "teams", teamId, "matches"))).map((m) => ({
    id: m.id, ...Object.fromEntries(MATCH_KEYS.map((k) => [k, String(m[k] || "")])), videos: cleanLinks(m.videos),
  })).filter((m) => /^\d{4}-\d{2}-\d{2}$/.test(m.date));
}
export async function saveMatch(teamId, id, data) {
  const body = { ...Object.fromEntries(MATCH_KEYS.map((k) => [k, String(data[k] || "")])), videos: cleanLinks(data.videos), updatedAt: F.serverTimestamp() };
  if (id) await F.setDoc(F.doc(db, "teams", teamId, "matches", id), body);
  else await F.addDoc(F.collection(db, "teams", teamId, "matches"), body);
}
export const deleteMatch = (teamId, id) => F.deleteDoc(F.doc(db, "teams", teamId, "matches", id));

// ---------- a team's celebrations: birthdays, milestones and awards ----------
// Only this team's coaches and families, and the administrator, can read them (see firestore.rules).
// A birthday is a first name and a day of the year ("MM-DD"), never the year of birth.
const CHEER_KEYS = { goal: ["date", "title", "note"], birthday: ["name", "md"], milestone: ["date", "title", "who", "note"], award: ["date", "award", "title", "who", "note"] };
// Each time the team reached a goal: the date, who it was against and a few words.
const cleanHits = (hits) => (Array.isArray(hits) ? hits : []).slice(0, 60).map((h) => ({ date: String(h?.date || ""), vs: String(h?.vs || "").slice(0, 80), note: String(h?.note || "").slice(0, 200) }))
  .filter((h) => /^\d{4}-\d{2}-\d{2}$/.test(h.date));
export async function listCheers(teamId) {
  return toList(await F.getDocs(F.collection(db, "teams", teamId, "cheers")))
    .filter((c) => CHEER_KEYS[c.kind])
    .map((c) => ({ id: c.id, kind: c.kind, ...Object.fromEntries(CHEER_KEYS[c.kind].map((k) => [k, String(c[k] || "")])), ...(c.kind === "goal" ? { hits: cleanHits(c.hits) } : {}) }));
}
export async function saveCheer(teamId, id, data) {
  const keys = CHEER_KEYS[data?.kind];
  if (!keys) throw new Error("That isn't a birthday, milestone or award.");
  const body = { kind: data.kind, ...Object.fromEntries(keys.map((k) => [k, String(data[k] || "")])), ...(data.kind === "goal" ? { hits: cleanHits(data.hits) } : {}), updatedAt: F.serverTimestamp() };
  if (id) await F.setDoc(F.doc(db, "teams", teamId, "cheers", id), body);
  else await F.addDoc(F.collection(db, "teams", teamId, "cheers"), body);
}
export const deleteCheer = (teamId, id) => F.deleteDoc(F.doc(db, "teams", teamId, "cheers", id));

// ---------- a team's calendar events (training changes, team days and the like) ----------
// Only this team's coaches and families, and the administrator, can read them (see firestore.rules).
const EVENT_KEYS = ["date", "time", "kind", "title", "place", "note"];
export async function listEvents(teamId) {
  return toList(await F.getDocs(F.collection(db, "teams", teamId, "events")))
    .map((e) => ({ id: e.id, ...Object.fromEntries(EVENT_KEYS.map((k) => [k, String(e[k] || "")])) }))
    .filter((e) => /^\d{4}-\d{2}-\d{2}$/.test(e.date));
}
export async function saveEvent(teamId, id, data) {
  const body = { ...Object.fromEntries(EVENT_KEYS.map((k) => [k, String(data[k] || "")])), updatedAt: F.serverTimestamp() };
  if (id) await F.setDoc(F.doc(db, "teams", teamId, "events", id), body);
  else await F.addDoc(F.collection(db, "teams", teamId, "events"), body);
}
export const deleteEvent = (teamId, id) => F.deleteDoc(F.doc(db, "teams", teamId, "events", id));
