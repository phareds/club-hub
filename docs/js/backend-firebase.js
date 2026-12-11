// Real backend: Firebase sign-in (Google / Microsoft) and the club's private
// database (people, teams, season plans, weekly posts, videos and ratings).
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
// Club AI: the administrator's switch, helper address and daily limits. The key itself lives only in the helper.
export async function getAiConfig() {
  try { const s = await F.getDoc(F.doc(db, "config", "ai")); return s.exists() ? s.data() : null; } catch { return null; }
}
export const saveAiConfig = ({ enabled, url, perCoach, perDay }) =>
  F.setDoc(F.doc(db, "config", "ai"), { enabled, url, perCoach, perDay, updatedAt: F.serverTimestamp() });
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
// Copy a team into a new season: the new team, optionally its season plan and weekly posts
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
  // Remove the team's season plan, weekly posts and pre-approved emails too, then the team.
  const [weeks, invites] = await Promise.all([
    F.getDocs(F.collection(db, "teams", teamId, "weeks")),
    F.getDocs(F.query(F.collection(db, "invites"), F.where("teamId", "==", teamId))),
  ]);
  const refs = [...weeks.docs.map((d) => d.ref), ...invites.docs.map((d) => d.ref), F.doc(db, "teams", teamId, "plan", "current")];
  for (let i = 0; i < refs.length; i += 400) {
    const b = F.writeBatch(db);
    refs.slice(i, i + 400).forEach((r) => b.delete(r));
    await b.commit();
  }
  await F.deleteDoc(F.doc(db, "teams", teamId));
}

// ---------- season plan & weekly posts (private: club members only) ----------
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

// ---------- skills library & ratings (private: club members only) ----------
export async function listVideos() {
  const [list, stats] = await Promise.all([
    F.getDocs(F.collection(db, "videos")).then(toList),
    F.getDocs(F.collection(db, "videoStats")).then(toList),
  ]);
  const count = Object.fromEntries(stats.map((s) => [s.id, s]));
  return list.filter((v) => httpsOnly(v.url)).map((v) => ({
    id: v.id, title: String(v.title || ""), url: httpsOnly(v.url), skill: String(v.skill || ""),
    level: String(v.level || ""), description: String(v.description || ""),
    createdAt: { seconds: v.createdAt?.seconds || 0 },
    good: count[v.id]?.good || 0, ok: count[v.id]?.ok || 0, notUseful: count[v.id]?.notUseful || 0,
  }));
}
export async function saveVideo(id, data) {
  const { title, url, skill, level, description } = data;
  const body = { title, url, skill, level, description };
  if (id) await F.updateDoc(F.doc(db, "videos", id), body);
  else await F.addDoc(F.collection(db, "videos"), { ...body, createdAt: F.serverTimestamp() });
}
export async function deleteVideo(id) {
  const b = F.writeBatch(db);
  b.delete(F.doc(db, "videos", id));
  b.delete(F.doc(db, "videoStats", id));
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
    createdBy: String(x.createdBy || ""), updatedAt: x.updatedAt?.seconds || 0,
  })).filter((x) => x.title);
}
export async function saveLibraryItem(id, { kind, title, skill, ages, minutes, setup, steps, points, link }) {
  const body = { kind, title, skill, ages, minutes, setup, steps, points, link: link || "", updatedAt: F.serverTimestamp() };
  if (id) await F.updateDoc(F.doc(db, "library", id), body);
  else await F.addDoc(F.collection(db, "library"), { ...body, createdBy: me().uid, createdAt: F.serverTimestamp() });
}
export const deleteLibraryItem = (id) => F.deleteDoc(F.doc(db, "library", id));
