// AI help with the coach's own key for Claude, ChatGPT or Gemini, kept only in this browser.
// Keys are never sent to the club's database. Each request goes straight from the coach's
// browser to the AI company and is billed to the coach's own account there.

import { scrubDeep } from "./names.js";

export const PROVIDERS = {
  claude: { name: "Claude", company: "Anthropic", label: "Claude (Anthropic)", model: "claude-opus-5-5", keyStart: "sk-ant-", keyUrl: "https://console.anthropic.com/settings/keys", keySite: "console.anthropic.com" },
  openai: { name: "ChatGPT", company: "OpenAI", label: "ChatGPT (OpenAI)", model: "gpt-6.2-sol", keyStart: "sk-", keyUrl: "https://platform.openai.com/api-keys", keySite: "platform.openai.com" },
  gemini: { name: "Gemini", company: "Google", label: "Gemini (Google)", model: "gemini-3.8-flash", keyStart: "AIza", keyUrl: "https://aistudio.google.com/apikey", keySite: "aistudio.google.com" },
};
export const PROVIDER_KEYS = Object.keys(PROVIDERS);
export const AI_MODEL = PROVIDERS.claude.model;

const STORE = "lusc-ai", OLD_KEY = "lusc-ai-key";
function load() {
  let s = {};
  try { s = JSON.parse(localStorage.getItem(STORE) || "{}") || {}; } catch {}
  s = { provider: PROVIDERS[s.provider] || s.provider === "club" ? s.provider : "", keys: { ...(s.keys || {}) }, models: { ...(s.models || {}) } };
  try { // A key saved before there was a choice of AI was always a Claude key.
    const old = localStorage.getItem(OLD_KEY);
    if (old) { if (!s.keys.claude) s.keys.claude = old; localStorage.removeItem(OLD_KEY); localStorage.setItem(STORE, JSON.stringify(s)); }
  } catch {}
  return s;
}
function store(s) { try { localStorage.setItem(STORE, JSON.stringify(s)); } catch {} }

// Club AI: one key for the whole club, kept in the club's helper and never in this website.
let club = { on: false, url: "", coachDay: 0, getToken: async () => "" };
export function setClubAI(c) { club = { ...club, ...c }; }
// The helper must be a Cloudflare worker address, so a coach's sign-in is never sent anywhere else.
export const HELPER_URL = /^https:\/\/[A-Za-z0-9-]+\.[A-Za-z0-9-]+\.workers\.dev\/?$/;
const helper = () => { if (!HELPER_URL.test(club.url || "")) throw new Error("The Club AI helper's address doesn't look right. Please tell the club administrator."); return club.url.replace(/\/+$/, ""); };
export const clubOn = () => !!(club.on && club.url);
// Each coach's daily limit, or 0 when the administrator hasn't set one.
export const clubLimit = () => (Number.isInteger(club.coachDay) && club.coachDay > 0 ? club.coachDay : 0);
// How much Club AI each coach can use, in words: "up to 15 requests a day" or "with no daily limit set".
export const clubAllowance = () => (clubLimit() ? `up to ${clubLimit()} requests a day` : "with no daily limit set");

export function aiSettings() { return load(); }
// The AI the coach picked in AI settings (it may still need a key).
export const chosenProvider = () => { const p = load().provider; return p === "club" ? (clubOn() ? "club" : "claude") : PROVIDERS[p] ? p : clubOn() ? "club" : "claude"; };
// The AI that answers right now: the coach's pick if it's ready, otherwise Club AI if it's on.
export function activeProvider() {
  const s = load(), p = s.provider;
  if (p === "club" && clubOn()) return "club";
  if (PROVIDERS[p] && s.keys[p]) return p;
  if (clubOn()) return "club";
  return PROVIDERS[p] ? p : "claude";
}
// Preview mode only: a made-up answer stands in for the AI, which the preview can't reach.
let demo = null;
export const setDemoAI = (fn) => { demo = typeof fn === "function" ? fn : null; };
const realReady = () => { const p = activeProvider(); return p === "club" || !!keyFor(p); };
export const demoAI = () => !!demo && !realReady();
export const canAsk = () => realReady();
export const aiName = (p = activeProvider()) => (demoAI() ? "the sample AI" : p === "club" ? "Club AI" : PROVIDERS[p]?.name || "AI");
export const keyFor = (p = activeProvider()) => (PROVIDERS[p] ? load().keys[p] || "" : "");
export const modelFor = (p = activeProvider()) => (PROVIDERS[p] ? load().models[p] || PROVIDERS[p].model : "");
export const savedKey = () => keyFor();
export function setProvider(p) { if (!PROVIDERS[p] && p !== "club") return; const s = load(); s.provider = p; store(s); }
export function saveKey(p, k) { if (!PROVIDERS[p]) return; const s = load(); s.keys[p] = String(k).trim(); store(s); }
export function forgetKey(p = activeProvider()) { const s = load(); delete s.keys[p]; store(s); }
export function forgetAll() { try { localStorage.removeItem(STORE); localStorage.removeItem(OLD_KEY); } catch {} }
export function setModel(p, m) {
  if (!PROVIDERS[p]) return;
  const s = load(), v = String(m || "").trim().replace(/^models\//, "");
  if (!v || v === PROVIDERS[p].model) delete s.models[p]; else s.models[p] = v;
  store(s);
}
// Why a key or model name can't be right, or "" if it looks fine.
export function checkKey(p, k) {
  const v = String(k || "").trim(), P = PROVIDERS[p];
  if (!P) return "Choose an AI first.";
  if (!v) return `Paste your ${P.company} API key first.`;
  if (p === "openai" && v.startsWith("sk-ant-")) return "That's an Anthropic (Claude) key. Choose Claude, or paste an OpenAI key.";
  if (p === "claude" && /^sk-(proj-)?[A-Za-z0-9_-]{20,}$/.test(v) && !v.startsWith("sk-ant-")) return "That looks like an OpenAI (ChatGPT) key. Choose ChatGPT, or paste an Anthropic key.";
  const ok = { claude: /^sk-ant-[A-Za-z0-9_-]{20,}$/, openai: /^sk-[A-Za-z0-9_-]{20,}$/, gemini: /^AIza[0-9A-Za-z_-]{30,}$/ }[p];
  return ok.test(v) ? "" : `That doesn't look like ${/^[AEIOU]/.test(P.company) ? "an" : "a"} ${P.company} API key. It starts with ${P.keyStart}`;
}
export const checkModel = (m) => (!String(m || "").trim() || /^[A-Za-z0-9][A-Za-z0-9._:\/-]{1,79}$/.test(String(m).trim()) ? "" : "That model name has characters a model name can't have.");
// Show only the end of a key, so it can be recognised without being on screen.
export const keyHint = (k) => (k ? `…${k.slice(-4)}` : "");

// Ask the coach's chosen AI with their own key. Give a schema to get JSON back, or none for plain text.
// Children's names never go to any AI. The site tells this file every child's name it knows (setNameGuard),
// and askAI swaps each one for "the player" in everything it sends, whichever AI is used.
let guard = () => [];
let removed = 0;
export const setNameGuard = (fn) => { guard = typeof fn === "function" ? fn : () => []; };
// How many names the last request had removed, so the page can tell the coach.
export const namesRemoved = () => removed;
function scrubbed(parts) {
  let names = [];
  try { names = guard() || []; } catch {}
  const r = scrubDeep(parts, names);
  removed = r.count;
  return r.value;
}

// pics: pictures for the AI to look at, [{ media_type, data }] with data in base64 (up to 4).
// video: a YouTube video's id. Club AI and Claude or ChatGPT with the coach's own key look at a few
// still pictures YouTube makes from the video; Gemini with the coach's own key watches the video itself.
export const PICS_MAX = 4;
const PIC_TYPES = ["image/jpeg", "image/png", "image/gif", "image/webp"];
const okPics = (pics) => (Array.isArray(pics) ? pics : []).filter((p) => p && PIC_TYPES.includes(p.media_type) && typeof p.data === "string" && /^[A-Za-z0-9+/]+=*$/.test(p.data) && p.data.length <= 2000000).slice(0, PICS_MAX);
export const YT_ID = /^[A-Za-z0-9_-]{11}$/;
// A sign on screen while an AI request runs (20 Dec 2026), so a coach on a phone can see that it's working,
// wherever they have scrolled to. It shows how long it has been going, then says when it's done.
let busyN = 0, busyT0 = 0, busyTimer = 0, busyName = "Club AI";
function busyEl() {
  if (typeof document === "undefined" || !document.body) return null;
  let el = document.getElementById("ai-busy");
  if (!el) {
    el = document.createElement("div"); el.id = "ai-busy"; el.className = "ai-busy";
    el.setAttribute("role", "status"); el.setAttribute("aria-live", "polite");
    el.innerHTML = `<span class="ai-busy-bar" aria-hidden="true"></span><span class="ai-busy-pill"><span class="ai-orb" aria-hidden="true"></span><span class="ai-busy-tx"><strong></strong><span class="ai-busy-sub"></span></span></span>`;
    document.body.appendChild(el);
  }
  return el;
}
function busyPaint() {
  const el = busyEl(); if (!el) return;
  const s = Math.round((Date.now() - busyT0) / 1000);
  el.querySelector("strong").textContent = `${busyName} is working`;
  el.querySelector(".ai-busy-sub").textContent = s < 3 ? "Sending your request…" : s < 25 ? `Thinking it through · ${s}s` : `Still working · ${s}s. Big changes can take a minute.`;
}
function busyStart(name) {
  busyN++;
  if (busyN > 1) return;
  busyT0 = Date.now(); busyName = name;
  const el = busyEl(); if (!el) return;
  clearTimeout(el._hide); el.classList.remove("done", "failed"); el.classList.add("show");
  busyPaint(); clearInterval(busyTimer); busyTimer = setInterval(busyPaint, 1000);
}
function busyEnd(ok) {
  busyN = Math.max(0, busyN - 1);
  if (busyN) return;
  clearInterval(busyTimer);
  const el = busyEl(); if (!el) return;
  el.querySelector("strong").textContent = ok ? `${busyName} is done` : `${busyName} stopped`;
  el.querySelector(".ai-busy-sub").textContent = ok ? "Its answer is on the page." : "The page says what went wrong.";
  el.classList.add(ok ? "done" : "failed");
  el._hide = setTimeout(() => el.classList.remove("show", "done", "failed"), ok ? 2200 : 3500);
}
async function withBusy(name, run) {
  busyStart(name);
  let ok = false;
  try { const r = await run(); ok = true; return r; } finally { busyEnd(ok); }
}
const busyLabel = (p) => (demoAI() ? "The sample AI" : p === "club" ? "Club AI" : PROVIDERS[p]?.name || "The AI");
export function askAI(o = {}) { return withBusy(busyLabel(o.provider || activeProvider()), () => askAIRun(o)); }
async function askAIRun({ system, user, schema = null, maxTokens = 16000, provider = activeProvider(), teamId = "", pics = [], video = "" }) {
  ({ system, user, schema } = scrubbed({ system, user, schema }));
  pics = okPics(pics); video = YT_ID.test(String(video || "")) ? video : "";
  if (demoAI()) return demo({ system, user, schema, pics, video });
  if (provider === "club") return askClub({ system, user, schema, teamId, pics, video });
  const P = PROVIDERS[provider], apiKey = keyFor(provider), model = modelFor(provider);
  if (!P) throw new Error("Choose an AI in AI settings first.");
  if (!apiKey) throw new Error(`Add your ${P.company} API key in AI settings first.`);
  const run = { claude: askClaude, openai: askOpenAI, gemini: askGemini }[provider];
  if (video && provider !== "gemini") pics = [...pics, ...(await ytFrames(video))].slice(0, PICS_MAX + 4);
  return run({ apiKey, model, system, user, schema, maxTokens, P, pics, video: provider === "gemini" ? video : "" });
}

// Club AI: the club's helper checks the coach's sign-in and daily limit, then asks Claude with the club's key.
async function askClub({ system, user, schema, teamId, pics = [], video = "" }) {
  if (!clubOn()) throw new Error("Club AI is switched off. Add your own key in AI settings instead.");
  const base = helper();
  const token = await club.getToken();
  if (!token) throw new Error("Please sign in again, then try again.");
  let res;
  try {
    res = await fetch(`${base}/ask`, { method: "POST", headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify({ user, system: String(system || "").slice(0, 2000), ...(schema ? { schema } : {}), ...(/^[A-Za-z0-9_-]{1,64}$/.test(String(teamId || "")) ? { teamId } : {}),
        ...(pics.length ? { pics } : {}), ...(video ? { youtube: video } : {}) }) });
  } catch { throw new Error("Couldn't reach Club AI. Check your internet connection and try again."); }
  let data = null;
  try { data = await res.json(); } catch {}
  if (!res.ok) throw new Error(typeof data?.error === "string" ? data.error.slice(0, 300) : "Club AI couldn't answer just now. Please try again.");
  return String(data?.text || "");
}
// How much Club AI this person has used today (and the club's total, for the administrator).
export async function clubUsage() {
  if (!club.url) throw new Error("Add the helper's address first.");
  const base = helper();
  const token = await club.getToken();
  let res;
  try { res = await fetch(`${base}/usage`, { headers: { Authorization: `Bearer ${token}` } }); }
  catch { throw new Error("Couldn't reach the helper. Check its address."); }
  let data = null;
  try { data = await res.json(); } catch {}
  if (!res.ok) throw new Error(typeof data?.error === "string" ? data.error.slice(0, 300) : "The helper didn't answer properly. Check its address.");
  return data;
}

// The videos in a YouTube playlist, read by the club's helper (YouTube doesn't let a website read them directly).
// Works whenever the helper's address is set, even with Club AI switched off, and uses no AI requests.
export const playlistReady = () => !!club.url;
export function clubPlaylist(list) { return withBusy("Club AI", () => clubPlaylistRun(list)); }
async function clubPlaylistRun(list) {
  if (!club.url) throw new Error("Adding a playlist uses the club's helper, which the club administrator hasn't set up yet.");
  const base = helper();
  const token = await club.getToken();
  if (!token) throw new Error("Please sign in again, then try again.");
  let res;
  try { res = await fetch(`${base}/playlist?list=${encodeURIComponent(list)}`, { headers: { Authorization: `Bearer ${token}` } }); }
  catch { throw new Error("Couldn't reach the club's helper. Check your internet connection and try again."); }
  let data = null;
  try { data = await res.json(); } catch {}
  if (!res.ok) throw new Error(typeof data?.error === "string" ? data.error.slice(0, 300) : "Couldn't read that playlist just now. Please try again.");
  const videos = (Array.isArray(data?.videos) ? data.videos : [])
    .map((v) => ({ id: String(v?.id || ""), title: String(v?.title || "").replace(/\s+/g, " ").trim().slice(0, 120) }))
    .filter((v) => /^[A-Za-z0-9_-]{11}$/.test(v.id) && v.title);
  return { videos, complete: data?.complete !== false };
}

// The words on a public web page, read by the club's helper (a website can't read other sites directly).
// The helper only reads public https pages. Uses no AI requests.
export function clubPage(link) { return withBusy("Club AI", () => clubPageRun(link)); }
async function clubPageRun(link) {
  if (!club.url) throw new Error("Reading a link uses the club's helper, which the club administrator hasn't set up yet. You can upload a document instead.");
  const base = helper();
  const token = await club.getToken();
  if (!token) throw new Error("Please sign in again, then try again.");
  let res;
  try { res = await fetch(`${base}/page?url=${encodeURIComponent(link)}`, { headers: { Authorization: `Bearer ${token}` } }); }
  catch { throw new Error("Couldn't reach the club's helper. Check your internet connection and try again."); }
  let data = null;
  try { data = await res.json(); } catch {}
  if (!res.ok) throw new Error(typeof data?.error === "string" ? data.error.slice(0, 300) : "Couldn't read that page just now. Please try again.");
  const s = (v, n) => String(v || "").slice(0, n);
  return { site: s(data?.site, 120), title: s(data?.title, 300), description: s(data?.description, 5000), text: s(data?.text, 12000), social: data?.social === true };
}

// A few still pictures YouTube makes from every video: its cover and three from through the video.
// Read straight from YouTube's picture site; any that can't be read are left out.
export const YT_FRAMES = ["hqdefault", "hq1", "hq2", "hq3"];
async function ytFrames(id) {
  const got = await Promise.all(YT_FRAMES.map(async (f) => {
    try {
      const r = await fetch(`https://i.ytimg.com/vi/${id}/${f}.jpg`, { credentials: "omit", referrerPolicy: "no-referrer" });
      if (!r.ok || !/^image\/jpeg/.test(r.headers.get("Content-Type") || "image/jpeg")) return null;
      const b = new Uint8Array(await r.arrayBuffer());
      if (b.length < 2000 || b.length > 1500000) return null; // YouTube's tiny grey "no picture" image is under 2 KB
      let s = ""; for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode.apply(null, b.subarray(i, i + 8192));
      return { media_type: "image/jpeg", data: btoa(s) };
    } catch { return null; }
  }));
  return got.filter(Boolean);
}

// The same plain-English messages for every AI company's errors.
function httpError(P, status, msg = "") {
  const m = String(msg || "").slice(0, 300);
  if (status === 401 || /api[_ ]?key.*(invalid|not valid)|invalid.*api[_ ]?key/i.test(m)) return new Error(`${P.company} didn't accept this API key. Check it in AI settings and save it again.`);
  if (status === 403) return new Error(`This API key isn't allowed to do this. Check your ${P.company} account.`);
  if (status === 404) return new Error(`${P.company} doesn't know that model. Check the model name in AI settings, or clear it to use the usual one.`);
  if (status === 429) return new Error(`Your ${P.company} account is over its limit right now. Wait a minute, or check your credit balance.`);
  if (status === 400) return new Error(`${P.company} couldn't run this request${m ? `: ${m}` : "."}`);
  return new Error(`${P.company} had a problem with this request. Please try again.`);
}
async function postJson(P, url, headers, body) {
  let res;
  try { res = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json", ...headers }, body: JSON.stringify(body) }); }
  catch { throw new Error(`Couldn't reach ${P.company}. Check your internet connection and try again.`); }
  let data = null;
  try { data = await res.json(); } catch {}
  if (!res.ok) { const e = httpError(P, res.status, data?.error?.message); e.status = res.status; throw e; }
  return data || {};
}

// Claude, straight to Anthropic's API (no outside script is loaded, so nothing else ever sees the key).
async function askClaude({ apiKey, model, system, user, schema, maxTokens, P, pics = [] }) {
  const headers = { "x-api-key": apiKey, "anthropic-version": "2023-06-01", "anthropic-dangerous-direct-browser-access": "true" };
  const body = {
    model, max_tokens: maxTokens, system,
    messages: [{ role: "user", content: pics.length ? [...pics.map((p) => ({ type: "image", source: { type: "base64", media_type: p.media_type, data: p.data } })), { type: "text", text: user }] : user }],
    output_config: { effort: "medium", ...(schema ? { format: { type: "json_schema", schema } } : {}) },
  };
  let res;
  try {
    // If the model declines, Anthropic can retry on another Claude model by itself.
    res = await postJson(P, "https://api.anthropic.com/v1/messages", { ...headers, "anthropic-beta": "server-side-fallback-2026-07-01" }, { ...body, fallbacks: "default" });
  } catch (e) {
    if (e.status !== 400) throw e;
    res = await postJson(P, "https://api.anthropic.com/v1/messages", headers, body);
  }
  if (res.stop_reason === "refusal") throw new Error("The AI declined this request. Try rewording it.");
  if (res.stop_reason === "max_tokens") throw new Error("The answer was too long to finish. Try asking for less.");
  return (res.content || []).filter((b) => b.type === "text").map((b) => b.text).join("");
}

// ChatGPT, through OpenAI's Responses API.
async function askOpenAI({ apiKey, model, system, user, schema, maxTokens, P, pics = [] }) {
  const input = pics.length ? [{ role: "user", content: [...pics.map((p) => ({ type: "input_image", image_url: `data:${p.media_type};base64,${p.data}` })), { type: "input_text", text: user }] }] : user;
  const data = await postJson(P, "https://api.openai.com/v1/responses", { Authorization: `Bearer ${apiKey}` }, {
    model, instructions: system, input, max_output_tokens: maxTokens,
    ...(schema ? { text: { format: { type: "json_schema", name: "club_hub_reply", strict: true, schema } } } : {}),
  });
  const parts = (data.output || []).filter((o) => o?.type === "message").flatMap((o) => o.content || []);
  if (parts.some((c) => c?.type === "refusal")) throw new Error("The AI declined this request. Try rewording it.");
  if (data.status === "incomplete") throw new Error(data.incomplete_details?.reason === "max_output_tokens" ? "The answer was too long to finish. Try asking for less." : "The AI stopped before finishing. Try rewording it.");
  return parts.filter((c) => c?.type === "output_text").map((c) => c.text).join("");
}

// Gemini, through Google's Gemini API.
async function askGemini({ apiKey, model, system, user, schema, maxTokens, P, pics = [], video = "" }) {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;
  const body = (withSchema) => ({
    systemInstruction: { parts: [{ text: system }] },
    contents: [{ role: "user", parts: [
      ...(video ? [{ fileData: { fileUri: `https://www.youtube.com/watch?v=${video}` } }] : []),
      ...pics.map((p) => ({ inlineData: { mimeType: p.media_type, data: p.data } })),
      { text: withSchema || !schema ? user : `${user}\n\nReply with JSON only, in this shape:\n${JSON.stringify(schema)}` }] }],
    generationConfig: { maxOutputTokens: maxTokens, ...(schema ? { responseMimeType: "application/json", ...(withSchema ? { responseJsonSchema: schema } : {}) } : {}) },
  });
  let data;
  try { data = await postJson(P, url, { "x-goog-api-key": apiKey }, body(true)); }
  catch (e) {
    // Some Gemini models don't take a schema; ask again with the shape written into the request.
    if (!schema || e.status !== 400 || /API key/i.test(e.message)) throw e;
    data = await postJson(P, url, { "x-goog-api-key": apiKey }, body(false));
  }
  if (data.promptFeedback?.blockReason) throw new Error("The AI declined this request. Try rewording it.");
  const c = data.candidates?.[0];
  if (!c) throw new Error("The AI sent back an empty answer. Please try again.");
  if (c.finishReason === "MAX_TOKENS") throw new Error("The answer was too long to finish. Try asking for less.");
  if (["SAFETY", "RECITATION", "PROHIBITED_CONTENT", "BLOCKLIST"].includes(c.finishReason)) throw new Error("The AI declined this request. Try rewording it.");
  return (c.content?.parts || []).filter((x) => !x.thought).map((x) => x.text || "").join("");
}
