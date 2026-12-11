// Checks the own-key Claude path: plain fetch to Anthropic, the key goes only there, and the fallback retry.
const root = process.argv[2];
const store = {}; globalThis.localStorage = { getItem: (k) => store[k] ?? null, setItem: (k, v) => (store[k] = String(v)), removeItem: (k) => delete store[k] };
const calls = []; let first400 = true;
globalThis.fetch = async (url, o = {}) => { calls.push({ url: String(url), h: o.headers, b: JSON.parse(o.body) });
  if (o.headers["anthropic-beta"] && first400) return new Response(JSON.stringify({ error: { message: "unknown beta" } }), { status: 400 });
  return new Response(JSON.stringify({ stop_reason: "end_turn", content: [{ type: "text", text: "hello" }] }), { status: 200 }); };
const AI = await import(root + "/js/ai.js");
AI.saveKey?.("claude", "sk-ant-api03-" + "x".repeat(80));
AI.setProvider("claude");
const r1 = await AI.askAI({ system: "s", user: "u" });
console.log("answer", r1, "| calls", calls.length, "| all to anthropic", calls.every((c) => c.url === "https://api.anthropic.com/v1/messages"),
  "| 1st beta", calls[0].h["anthropic-beta"], calls[0].b.fallbacks, "| 2nd no beta", !calls[1].h["anthropic-beta"] && !calls[1].b.fallbacks,
  "| browser hdr", calls[0].h["anthropic-dangerous-direct-browser-access"]);
first400 = false; calls.length = 0;
await AI.askAI({ system: "s", user: "u" }); console.log("one call when beta ok:", calls.length);
globalThis.fetch = async () => new Response(JSON.stringify({ error: { message: "invalid x-api-key" } }), { status: 401 });
try { await AI.askAI({ system: "s", user: "u" }); } catch (e) { console.log("401 ->", e.message); }
AI.setClubAI({ on: true, url: "https://evil.example.com", getToken: async () => "TOKEN" }); AI.setProvider("club");
let sent = false; globalThis.fetch = async () => { sent = true; return new Response("{}"); };
try { await AI.askAI({ system: "s", user: "u" }); } catch (e) { console.log("bad helper ->", e.message, "| token sent:", sent); }
console.log("helper re ok:", AI.HELPER_URL.test("https://lusc-club-ai.example.workers.dev"), AI.HELPER_URL.test("https://x.workers.dev.evil.com"), AI.HELPER_URL.test("https://a.b.workers.dev/../x"));
