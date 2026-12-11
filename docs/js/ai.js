// AI help with the coach's own key for Claude, ChatGPT or Gemini, kept only in this browser.
// Keys are never sent to the club's database. Each request goes straight from the coach's
// browser to the AI company and is billed to the coach's own account there.
import { SKILLS } from "./util.js";
import { SECONDARY } from "./starter.js";

export const AI_MAX_WEEKS = 10;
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
let club = { on: false, url: "", perCoach: 0, getToken: async () => "" };
export function setClubAI(c) { club = { ...club, ...c }; }
// The helper must be a Cloudflare worker address, so a coach's sign-in is never sent anywhere else.
export const HELPER_URL = /^https:\/\/[A-Za-z0-9-]+\.[A-Za-z0-9-]+\.workers\.dev\/?$/;
const helper = () => { if (!HELPER_URL.test(club.url || "")) throw new Error("The Club AI helper's address doesn't look right. Please tell the club administrator."); return club.url.replace(/\/+$/, ""); };
export const clubOn = () => !!(club.on && club.url);
export const clubLimit = () => club.perCoach;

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
export const canAsk = () => { const p = activeProvider(); return p === "club" || !!keyFor(p); };
export const aiName = (p = activeProvider()) => (p === "club" ? "Club AI" : PROVIDERS[p]?.name || "AI");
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

const SKILL_KEYS = SKILLS.map((s) => s.key);
const SECOND_KEYS = SECONDARY.map((s) => s.key);

// What the AI must send back. The site reads this and turns it into weekly focus posts.
export const PLAN_SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["weeks"],
  properties: {
    weeks: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["title", "sessions", "parentMessage", "homePractice"],
        properties: {
          title: { type: "string", description: "Headline for the week, under 60 characters" },
          parentMessage: { type: "string", description: "Two or three friendly sentences for parents about this week" },
          homePractice: { type: "string", description: "One simple thing to practice at home with a ball, one sentence" },
          sessions: {
            type: "array",
            items: {
              type: "object",
              additionalProperties: false,
              required: ["name", "mainSkill", "alsoWorkOn", "focus", "plan"],
              properties: {
                name: { type: "string", description: "Training 1, Training 2 or Training 3" },
                mainSkill: { type: "string", enum: SKILL_KEYS },
                alsoWorkOn: { type: "string", enum: [...SECOND_KEYS, ""] },
                focus: { type: "string", description: "The session's focus, under 70 characters" },
                plan: { type: "string", description: "Play, Practice, Play outline with minutes, under 550 characters" },
              },
            },
          },
        },
      },
    },
  },
};

export function buildAiPrompt({ teamName, age, format, levelLabel, weeks, perWeek, request, players = 12, minutes = 60 }) {
  const system = `You are an experienced junior football (soccer) coach in Australia who writes training plans for volunteer coaches at La Trobe University Soccer Club.
Use the club's Play, Practice, Play format for every session: a short game to start (Play), one to three drills or a mini-game on the session's skill (Practice), and a game to finish (Play).
Keep everything age-appropriate, fun and safe, with lots of touches on the ball and no long lines or laps.
Write in Australian English, but always spell "practice" with a c.
Reply only with JSON that matches the schema you are given. Do not include children's names or any personal details.`;
  const user = `Please plan ${weeks} week${weeks > 1 ? "s" : ""} of training for ${teamName}.

About the team:
- Age group: ${age}, playing ${format}
- Level: ${levelLabel}
- About ${players} players, ${minutes}-minute sessions
- ${perWeek} training session${perWeek > 1 ? "s" : ""} a week

What the coach asked for:
${(request || "").trim() || "A balanced plan across the main skills."}

How to fill in the reply:
- Give exactly ${weeks} weeks, in order, with exactly ${perWeek} session${perWeek > 1 ? "s" : ""} in each week, named Training 1${perWeek > 1 ? `, Training 2${perWeek > 2 ? " and Training 3" : ""}` : ""}.
- mainSkill must be one of: ${SKILL_KEYS.join(", ")}.
- alsoWorkOn is a second focus that the drills should also build, one of: ${SECOND_KEYS.join(", ")}, or "" for none.
- plan is the Play, Practice, Play outline with minutes for each part, under 550 characters.
- Follow any order of skills the coach gave, week by week and session by session.`;
  return { system, user };
}

// One block of text that a coach can paste into any AI chat, if they have no key.
export function copyablePrompt(p) {
  const { system, user } = buildAiPrompt(p);
  return `${system}\n\n${user}\n\nReply with JSON only, in this shape:\n${JSON.stringify(PLAN_SCHEMA, null, 1)}`;
}

// Ask the coach's chosen AI with their own key. Give a schema to get JSON back, or none for plain text.
export async function askAI({ system, user, schema = null, maxTokens = 16000, provider = activeProvider() }) {
  if (provider === "club") return askClub({ system, user, schema });
  const P = PROVIDERS[provider], apiKey = keyFor(provider), model = modelFor(provider);
  if (!P) throw new Error("Choose an AI in AI settings first.");
  if (!apiKey) throw new Error(`Add your ${P.company} API key in AI settings first.`);
  const run = { claude: askClaude, openai: askOpenAI, gemini: askGemini }[provider];
  return run({ apiKey, model, system, user, schema, maxTokens, P });
}

// Club AI: the club's helper checks the coach's sign-in and daily limit, then asks Claude with the club's key.
async function askClub({ system, user, schema }) {
  if (!clubOn()) throw new Error("Club AI is switched off. Add your own key in AI settings instead.");
  const base = helper();
  const token = await club.getToken();
  if (!token) throw new Error("Please sign in again, then try again.");
  let res;
  try {
    res = await fetch(`${base}/ask`, { method: "POST", headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify({ user, system: String(system || "").slice(0, 2000), ...(schema ? { schema } : {}) }) });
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
async function askClaude({ apiKey, model, system, user, schema, maxTokens, P }) {
  const headers = { "x-api-key": apiKey, "anthropic-version": "2023-06-01", "anthropic-dangerous-direct-browser-access": "true" };
  const body = {
    model, max_tokens: maxTokens, system,
    messages: [{ role: "user", content: user }],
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
async function askOpenAI({ apiKey, model, system, user, schema, maxTokens, P }) {
  const data = await postJson(P, "https://api.openai.com/v1/responses", { Authorization: `Bearer ${apiKey}` }, {
    model, instructions: system, input: user, max_output_tokens: maxTokens,
    ...(schema ? { text: { format: { type: "json_schema", name: "club_hub_reply", strict: true, schema } } } : {}),
  });
  const parts = (data.output || []).filter((o) => o?.type === "message").flatMap((o) => o.content || []);
  if (parts.some((c) => c?.type === "refusal")) throw new Error("The AI declined this request. Try rewording it.");
  if (data.status === "incomplete") throw new Error(data.incomplete_details?.reason === "max_output_tokens" ? "The answer was too long to finish. Try asking for less." : "The AI stopped before finishing. Try rewording it.");
  return parts.filter((c) => c?.type === "output_text").map((c) => c.text).join("");
}

// Gemini, through Google's Gemini API.
async function askGemini({ apiKey, model, system, user, schema, maxTokens, P }) {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;
  const body = (withSchema) => ({
    systemInstruction: { parts: [{ text: system }] },
    contents: [{ role: "user", parts: [{ text: withSchema || !schema ? user : `${user}\n\nReply with JSON only, in this shape:\n${JSON.stringify(schema)}` }] }],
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

// A season plan from the coach's chosen AI, checked and ready to review.
export async function askForPlan(p) {
  const { system, user } = buildAiPrompt(p);
  const text = await askAI({ system, user, schema: PLAN_SCHEMA });
  return readPlanReply(text);
}

// Turn the AI's reply (from the key or pasted in) into a plain object, or explain what's wrong.
export function readPlanReply(text) {
  const t = String(text || "").trim();
  const start = t.indexOf("{"), end = t.lastIndexOf("}");
  if (start < 0 || end <= start) throw new Error("That reply doesn't contain a plan. Copy the whole reply, including the { and } at each end.");
  let data;
  try { data = JSON.parse(t.slice(start, end + 1)); }
  catch { throw new Error("That reply isn't in the right format. Ask the AI to reply with the JSON only, then paste it again."); }
  if (!data || !Array.isArray(data.weeks) || !data.weeks.length) throw new Error("That reply has no weeks in it.");
  return data;
}

// Check every field and make weekly focus posts the database accepts.
// Dates come from the coach's first week, never from the AI.
export function planToWeeks(data, firstMonday, addDays, { weeks = AI_MAX_WEEKS, perWeek = 3, labelOf = (k) => k } = {}) {
  const str = (v, n) => (typeof v === "string" ? v.trim().slice(0, n) : "");
  return data.weeks.slice(0, Math.min(weeks, AI_MAX_WEEKS)).map((w, i) => {
    const sessions = (Array.isArray(w?.sessions) ? w.sessions : []).slice(0, Math.min(3, perWeek)).map((x, j) => {
      const skill = SKILL_KEYS.includes(x?.mainSkill) ? x.mainSkill : "";
      const skill2 = SECOND_KEYS.includes(x?.alsoWorkOn) ? x.alsoWorkOn : "";
      return { name: str(x?.name, 30) || `Training ${j + 1}`, focus: str(x?.focus, 80), skill, ...(skill2 ? { skill2 } : {}), notes: str(x?.plan, 600) };
    }).filter((x) => x.focus || x.skill || x.notes);
    const skills = [...new Set(sessions.map((x) => x.skill).filter(Boolean))];
    const title = str(w?.title, 80) || skills.map((k, n) => (n ? labelOf(k).toLowerCase() : labelOf(k))).join(" and ") || `Week ${i + 1}`;
    const home = str(w?.homePractice, 400);
    const notes = [str(w?.parentMessage, 2400), home ? `Practice at home: ${home}` : ""].filter(Boolean).join("\n\n").slice(0, 3000);
    return { weekOf: addDays(firstMonday, i * 7), title, skill: skills[0] || "", sessions, notes, links: [] };
  });
}
