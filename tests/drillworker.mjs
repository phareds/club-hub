const W = (await import("/home/user/site/worker/club-ai-worker.js")).default;
const { subtle } = crypto;
const kp = await subtle.generateKey({ name: "RSASSA-PKCS1-v1_5", modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: "SHA-256" }, true, ["sign", "verify"]);
const pub = { ...(await subtle.exportKey("jwk", kp.publicKey)), kid: "k1", alg: "RS256", use: "sig" };
const enc = (o) => Buffer.from(JSON.stringify(o)).toString("base64url");
const now = Math.floor(Date.now() / 1000);
async function tok(sub, over = {}, key = kp.privateKey) {
  const h = enc({ alg: "RS256", kid: "k1" }), p = enc({ aud: "lusc-club-hub", iss: "https://securetoken.google.com/lusc-club-hub", sub, iat: now, auth_time: now, exp: now + 3600, ...over });
  const sig = Buffer.from(await subtle.sign("RSASSA-PKCS1-v1_5", key, new TextEncoder().encode(`${h}.${p}`))).toString("base64url");
  return `${h}.${p}.${sig}`;
}
const users = { coach1: { role: "coach", status: "approved", teamId: "t2", teamIds: ["t2", "t3"] }, admin1: { role: "admin", status: "approved", teamId: "t1" }, parent1: { role: "parent", status: "approved", teamId: "t1" }, pend: { role: "coach", status: "pending" } };
let cfg = { enabled: true, coachDay: 2, clubDay: 3 };
// The children's names stored on each team's positions. The mock follows the club's rules: only the
// team's own members (and the admin) can read them.
const lineups = { t1: [{ gk: "Mia" }], t2: [{ gk: "Johnny", l0p0: "Will", l0p1: "Zoë" }, { gk: "Leo" }], t3: [{ l1p1: "Priya" }], t9: [{ gk: "Oscar" }] };
const subOf = (auth) => { try { return JSON.parse(Buffer.from(auth.split(" ")[1].split(".")[1], "base64url")).sub; } catch { return ""; } };
let anth = [];
const val = (v) => (typeof v === "string" ? { stringValue: v } : typeof v === "boolean" ? { booleanValue: v } : Array.isArray(v) ? { arrayValue: { values: v.map(val) } } : v && typeof v === "object" ? { mapValue: { fields: Object.fromEntries(Object.entries(v).map(([k, x]) => [k, val(x)])) } } : { integerValue: String(v) });
const fv = (o) => ({ fields: Object.fromEntries(Object.entries(o).map(([k, v]) => [k, val(v)])) });
const lineupReads = [];
globalThis.fetch = async (url, opt = {}) => {
  url = String(url);
  const J = (s, d) => new Response(JSON.stringify(d), { status: s });
  if (url.includes("securetoken@system")) return J(200, { keys: [pub] });
  if (url.includes("firestore")) {
    const auth = opt.headers?.Authorization || ""; if (!auth) return J(403, {});
    if (url.endsWith("/config/ai")) return cfg ? J(200, fv(cfg)) : J(404, {});
    const lm = /\/teams\/([^/]+)\/lineup\/current$/.exec(url);
    if (lm) {
      const me = users[subOf(auth)], t = lm[1]; lineupReads.push(t);
      const ok = me && me.status === "approved" && (me.role === "admin" || me.teamId === t || (me.teamIds || []).includes(t));
      return !ok ? J(403, {}) : lineups[t] ? J(200, fv({ players: lineups[t] })) : J(404, {});
    }
    const id = url.split("/users/")[1]; return users[id] ? J(200, fv(users[id])) : J(404, {});
  }
  if (url.includes("anthropic")) { const b = JSON.parse(opt.body); anth.push({ b, h: opt.headers }); return J(200, { stop_reason: "end_turn", content: [{ type: "text", text: "Here you go" }] }); }
  if (url.includes("feeds/videos.xml")) {
    if (url.includes("NOPE")) return new Response("", { status: 404 });
    const e = (id, t) => `<entry><id>yt:video:${id}</id><yt:videoId>${id}</yt:videoId><title>${t}</title></entry>`;
    return new Response(`<feed><title>Playlist</title>${e("aaaaaaaaaa1", "Toe taps &amp; sole rolls")}${e("bbbbbbbbbb2", "&lt;img src=x onerror=alert(1)&gt; 1v1 moves")}${e("cccccccccc3", "Private video")}${e("bad", "Bad id")}</feed>`, { status: 200 });
  }
  if (url.includes("youtube/v3/playlistItems")) {
    const u = new URL(url); ytCalls.push(u.searchParams.get("pageToken") || "first");
    const page = +(u.searchParams.get("pageToken") || 0);
    const items = Array.from({ length: 50 }, (_, i) => ({ snippet: { title: i === 3 ? "Deleted video" : `Video ${page * 50 + i}`, resourceId: { videoId: String(page * 50 + i).padStart(11, "x") } } }));
    return J(200, { items, ...(page < 4 ? { nextPageToken: String(page + 1) } : {}) });
  }
  return J(500, {});
};
const ytCalls = [];
const kv = new Map(); const env = { ANTHROPIC_API_KEY: "sk-ant-test", USAGE: { get: async (k) => kv.get(k) ?? null, put: async (k, v) => kv.set(k, v) } };
const call = async (path, { method = "POST", t, body, origin = "https://phareds.github.io" } = {}) => {
  const r = await W.fetch(new Request("https://helper.example" + path, { method, headers: { ...(t ? { Authorization: "Bearer " + t } : {}), ...(origin ? { Origin: origin } : {}), "Content-Type": "application/json" }, body: body ? JSON.stringify(body) : undefined }), env);
  return [r.status, await r.json().catch(() => null), r.headers.get("Access-Control-Allow-Origin")];
};
const show = (n, x) => console.log(n.padEnd(22), JSON.stringify(x));
// ---- a drill from a photo, a slide or a YouTube video: pictures go to Claude ----
const jpeg = (n) => new Uint8Array(n).fill(65);
const frames = [];
const f0 = globalThis.fetch;
globalThis.fetch = async (u, o = {}) => {
  u = String(u);
  if (u.startsWith("https://i.ytimg.com/")) {
    frames.push(u);
    if (o.redirect !== "error") return new Response("must refuse redirects", { status: 500 });
    if (u.includes("/hq3.jpg")) return new Response("", { status: 404 });
    if (u.includes("/hq2.jpg")) return new Response(jpeg(500), { status: 200, headers: { "Content-Type": "image/jpeg" } }); // grey "no picture"
    return new Response(jpeg(5000), { status: 200, headers: { "Content-Type": "image/jpeg" } });
  }
  return f0(u, o);
};
const pic = { media_type: "image/jpeg", data: Buffer.from(jpeg(3000)).toString("base64") };
const last = () => anth.at(-1)?.b;
cfg = { enabled: true, coachDay: 50, clubDay: 200 };
{
  const r = await call("/ask", { t: await tok("coach1"), body: { user: "Draw this drill. Johnny is the defender.", pics: [pic], schema: { type: "object", properties: {} } } });
  const c = last().messages[0].content;
  show("photo ok", [r[0], Array.isArray(c), c.filter((x) => x.type === "image").length, c.at(-1).type, c.at(-1).text.includes("Johnny")]);
}
{
  const before = frames.length;
  const r = await call("/ask", { t: await tok("coach1"), body: { user: "From this video", youtube: "abcdefghijk" } });
  const c = last().messages[0].content;
  show("youtube frames", [r[0], frames.slice(before).map((u) => u.replace("https://i.ytimg.com/vi/", "")), c.filter((x) => x.type === "image").length]);
}
{
  const r = await call("/ask", { t: await tok("coach1"), body: { user: "From this video", youtube: "../../evil" } });
  show("bad video id ignored", [r[0], typeof last().messages[0].content === "string"]);
}
const used = () => [...kv.entries()].filter(([k]) => k.startsWith("coach:")).map(([, v]) => v).join(",");
const u0 = used();
show("too many pics", (await call("/ask", { t: await tok("coach1"), body: { user: "x", pics: [pic, pic, pic, pic, pic] } }))[0]);
show("bad pic type", (await call("/ask", { t: await tok("coach1"), body: { user: "x", pics: [{ media_type: "image/svg+xml", data: pic.data }] } }))[0]);
show("bad base64", (await call("/ask", { t: await tok("coach1"), body: { user: "x", pics: [{ media_type: "image/png", data: "<script>" }] } }))[0]);
show("pic too big", (await call("/ask", { t: await tok("coach1"), body: { user: "x", pics: [{ media_type: "image/png", data: "A".repeat(2000004) }] } }))[0]);
show("pics not array", (await call("/ask", { t: await tok("coach1"), body: { user: "x", pics: "abc" } }))[0]);
show("refused ones not counted", u0 === used());
show("4 pics ok", (await call("/ask", { t: await tok("coach1"), body: { user: "x", pics: [pic, pic, pic, pic] } }))[0]);
show("long words ok", (await call("/ask", { t: await tok("coach1"), body: { user: "w".repeat(14500) } }))[0]);
show("parent can't send pics", (await call("/ask", { t: await tok("parent1"), body: { user: "x", pics: [pic] } }))[0]);
// Claude can't read a picture
globalThis.fetch = async (u, o) => (String(u).includes("anthropic") ? new Response(JSON.stringify({ type: "error", error: { message: "Could not process image" } }), { status: 400 }) : f0(u, o));
show("bad picture message", await call("/ask", { t: await tok("coach1"), body: { user: "x", pics: [pic] } }));
console.log("frames only from i.ytimg.com", frames.every((u) => /^https:\/\/i\.ytimg\.com\/vi\/abcdefghijk\/(hqdefault|hq1|hq2|hq3)\.jpg$/.test(u)));
