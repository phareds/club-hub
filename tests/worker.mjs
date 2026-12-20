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
show("health", await call("/", { method: "GET" }));
show("preflight", (await W.fetch(new Request("https://h/ask", { method: "OPTIONS" }), env)).status);
show("no token", await call("/ask", { body: { user: "hi" } }));
show("bad sig", await call("/ask", { t: (await tok("coach1")).slice(0, -6) + "AAAAAA", body: { user: "hi" } }));
const other = await subtle.generateKey({ name: "RSASSA-PKCS1-v1_5", modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: "SHA-256" }, true, ["sign"]);
show("forged key", await call("/ask", { t: await tok("coach1", {}, other.privateKey), body: { user: "hi" } }));
show("wrong project", await call("/ask", { t: await tok("coach1", { aud: "evil" }), body: { user: "hi" } }));
show("expired", await call("/ask", { t: await tok("coach1", { exp: now - 10 }), body: { user: "hi" } }));
show("other origin", await call("/ask", { t: await tok("coach1"), body: { user: "hi" }, origin: "https://evil.example" }));
show("parent", await call("/ask", { t: await tok("parent1"), body: { user: "hi" } }));
show("pending coach", await call("/ask", { t: await tok("pend"), body: { user: "hi" } }));
show("stranger", await call("/ask", { t: await tok("nobody"), body: { user: "hi" } }));
cfg = { enabled: false, coachDay: 2, clubDay: 3 }; show("switched off", await call("/ask", { t: await tok("coach1"), body: { user: "hi" } }));
cfg = null; show("no config", await call("/ask", { t: await tok("coach1"), body: { user: "hi" } }));
cfg = { enabled: true, coachDay: 2, clubDay: 3 };
show("too long", await call("/ask", { t: await tok("coach1"), body: { user: "x".repeat(16000) } }));
show("bad schema", await call("/ask", { t: await tok("coach1"), body: { user: "hi", schema: "x" } }));
show("coach ok 1", await call("/ask", { t: await tok("coach1"), body: { user: "Plan please", system: "extra", schema: { type: "object", properties: {} } } }));
const baseFetch = globalThis.fetch;
console.log("anthropic call", JSON.stringify({ key: anth[0].h["x-api-key"], model: anth[0].b.model, fmt: anth[0].b.output_config.format?.type, extraInSystem: anth[0].b.system.includes("extra"), extraInUser: anth[0].b.messages[0].content.startsWith("Guidance from the Club Hub page:\nextra"), max: anth[0].b.max_tokens }));
show("coach ok 2", await call("/ask", { t: await tok("coach1"), body: { user: "again" } }));
show("coach over limit", await call("/ask", { t: await tok("coach1"), body: { user: "again" } }));
show("admin ok", await call("/ask", { t: await tok("admin1"), body: { user: "x" } }));
show("club over limit", await call("/ask", { t: await tok("admin1"), body: { user: "x" } }));
show("usage coach", await call("/usage", { method: "GET", t: await tok("coach1") }));
show("usage admin", await call("/usage", { method: "GET", t: await tok("admin1") }));
cfg = { enabled: true, coachDay: 999, clubDay: 9999, clubMonth: 999999 }; kv.clear();
show("hard caps", await call("/usage", { method: "GET", t: await tok("admin1") }));
show("anthropic calls", anth.length);
globalThis.fetch = ((f) => async (u, o) => String(u).includes("anthropic") ? new Response(JSON.stringify({ error: { message: "Your credit balance is too low" } }), { status: 400 }) : f(u, o))(globalThis.fetch);
show("no credit", await call("/ask", { t: await tok("coach1"), body: { user: "x" } }));
delete env.ANTHROPIC_API_KEY; show("no key", await call("/ask", { t: await tok("coach1"), body: { user: "x" } }));

env.ANTHROPIC_API_KEY = "sk-ant-test";
globalThis.fetch = ((f) => async (u, o) => String(u).includes("anthropic") ? new Response(JSON.stringify({ stop_reason: "end_turn", content: [{ type: "text", text: "ok" }] }), { status: 200 }) : f(u, o))(globalThis.fetch);
kv.clear(); cfg = { enabled: true, coachDay: 50, clubDay: 200 };
const huge = await W.fetch(new Request("https://h/ask", { method: "POST", headers: { Authorization: "Bearer " + await tok("coach1"), Origin: "https://phareds.github.io", "Content-Type": "application/json" }, body: JSON.stringify({ user: "hi", pad: "x".repeat(9100000) }) }), env);
show("huge body", huge.status);
let n = 0; env.BURST = { limit: async () => ({ success: ++n <= 4 }) };
const burst = []; for (let i = 0; i < 6; i++) burst.push((await call("/ask", { t: await tok("coach1"), body: { user: "b" } }))[0]);
show("burst", burst);
// YouTube playlists
delete env.BURST;
const tc = await tok("coach1");
show("playlist feed", await call("/playlist?list=PLabcdefghij", { method: "GET", t: tc }));
show("playlist bad id", await call("/playlist?list=a%22b", { method: "GET", t: tc }));
show("playlist missing", await call("/playlist?list=PLNOPEabcdef", { method: "GET", t: tc }));
show("playlist parent", (await call("/playlist?list=PLabcdefghij", { method: "GET", t: await tok("parent1") })).slice(0, 2));
show("playlist no token", (await call("/playlist?list=PLabcdefghij", { method: "GET" })).slice(0, 2));
const cfgWas = cfg; cfg = { enabled: false, coachDay: 2, clubDay: 3 };
show("playlist club off", (await call("/playlist?list=PLabcdefghij", { method: "GET", t: tc })).slice(0, 2).map((x) => (typeof x === "object" ? x.videos?.length : x)));
cfg = cfgWas;
env.YOUTUBE_API_KEY = "yt-test";
const big = await call("/playlist?list=PLabcdefghij", { method: "GET", t: tc });
show("playlist api", { status: big[0], n: big[1].videos.length, complete: big[1].complete, source: big[1].source, pages: ytCalls.join(","), noDeleted: !big[1].videos.some((v) => /Deleted/.test(v.title)) });

// No limit set (0 or missing), daily and monthly limits
kv.clear(); anth.length = 0; delete env.BURST;
cfg = { enabled: true, coachDay: 0, clubDay: 0, clubMonth: 0 };
show("unset no BURST usage", (await call("/usage", { method: "GET", t: await tok("admin1") }))[1]);
kv.set(`coach:${new Date().toLocaleDateString("en-CA", { timeZone: "Australia/Melbourne" })}:coach1`, "500");
show("unset no BURST: hard cap", (await call("/ask", { t: await tok("coach1"), body: { user: "n" } })).slice(0, 2));
kv.clear(); let m = 0; env.BURST = { limit: async () => ({ success: ++m <= 4 }) };
kv.set(`coach:${new Date().toLocaleDateString("en-CA", { timeZone: "Australia/Melbourne" })}:coach1`, "900");
const nl = []; for (let i = 0; i < 6; i++) { const r = await call("/ask", { t: await tok("coach1"), body: { user: "n" } }); nl.push([r[0], r[1]?.left === null ? "no limit" : r[1]?.left ?? r[1]?.error?.slice(0, 20)]); }
show("unset with BURST", nl);
show("unset usage coach", (await call("/usage", { method: "GET", t: await tok("coach1") }))[1]);
show("unset usage admin", (await call("/usage", { method: "GET", t: await tok("admin1") }))[1]);
const mon = new Date().toLocaleDateString("en-CA", { timeZone: "Australia/Melbourne" }).slice(0, 7);
show("month counted", kv.get(`month:${mon}`));
cfg = { enabled: true, coachDay: 0, clubDay: 0, clubMonth: 10 }; kv.set(`month:${mon}`, "10"); m = 0;
show("month limit", (await call("/ask", { t: await tok("coach1"), body: { user: "n" } })).slice(0, 2));
cfg = { enabled: true, coachDay: 1, clubDay: 0, clubMonth: 0 }; kv.clear(); m = 0;
const one = []; for (let i = 0; i < 2; i++) one.push((await call("/ask", { t: await tok("coach1"), body: { user: "n" } }))[0]);
show("coach limit 1", one);
cfg = { enabled: true, coachDay: "5", clubDay: -3, clubMonth: 2.5, perCoach: 1, noLimit: true }; kv.clear(); m = 0;
show("bad values = unset", (await call("/usage", { method: "GET", t: await tok("admin1") }))[1]);

// Children's names never reach the AI
globalThis.fetch = baseFetch; cfg = { enabled: true, coachDay: 0, clubDay: 0, clubMonth: 0 }; kv.clear(); m = 0; delete env.BURST; anth.length = 0; lineupReads.length = 0;
const say = "Johnny in goal, JOHNNY again, johnny's boots. Will is up front and we will press. Zoe, Zoë and Leo. Priya on the wing. Mia is not ours. Oscar too.";
const r1 = await call("/ask", { t: await tok("coach1"), body: { user: say, system: "Johnny is the keeper", schema: { type: "object", properties: { a: { type: "string", description: "about Priya" } } }, teamId: "t9" } });
const sent = JSON.stringify(anth.at(-1)?.b || {});
show("names ask", { status: r1[0], read: lineupReads.join(","), leaks: (sent.match(/johnny|zo[eë]|priya|\bleo\b/gi) || []).concat(sent.match(/\bWill\b/g) || []), keepsWord: sent.includes("we will press"), mia: sent.includes("Mia"), oscar: sent.includes("Oscar") });
show("names text", anth.at(-1).b.messages[0].content);
show("names schema", anth.at(-1).b.output_config.format.schema.properties.a.description);
// an approved admin's page team is read with the admin's own token
lineupReads.length = 0; await call("/ask", { t: await tok("admin1"), body: { user: "Oscar and Mia", teamId: "t9" } });
show("admin names", { read: lineupReads.join(","), text: anth.at(-1).b.messages[0].content });
// a bad teamId is ignored; a failing lineup read stops the request rather than risk a name
lineupReads.length = 0; await call("/ask", { t: await tok("coach1"), body: { user: "x", teamId: "../../users/admin1" } });
show("bad teamId", lineupReads.join(","));
const realF = globalThis.fetch; globalThis.fetch = async (u, o) => (/lineup/.test(String(u)) ? new Response("{}", { status: 500 }) : realF(u, o));
const n0 = anth.length; show("lineup read fails", [...(await call("/ask", { t: await tok("coach1"), body: { user: "Johnny" } })).slice(0, 2), "anthropic called:", anth.length > n0]);
globalThis.fetch = realF;

// ---------- reading a web page for a drill ----------
const pageHits = [];
const realF2 = globalThis.fetch;
globalThis.fetch = async (u, o = {}) => {
  u = String(u);
  if (!/coachsite|redir|instagram|bigpage|pdfsite|youtube\.com\/watch|slowsite/.test(u)) return realF2(u, o);
  pageHits.push(u);
  if (o.redirect !== "manual") return new Response("must not follow redirects automatically", { status: 500 });
  if (u.includes("redir.com.au/one")) return new Response("", { status: 302, headers: { Location: "https://coachsite.com.au/drill" } });
  if (u.includes("redir.com.au/private")) return new Response("", { status: 302, headers: { Location: "https://127.0.0.1/admin" } });
  if (u.includes("redir.com.au/http")) return new Response("", { status: 301, headers: { Location: "http://coachsite.com.au/drill" } });
  if (u.includes("instagram")) return new Response("", { status: 403 });
  if (u.includes("pdfsite")) return new Response("%PDF", { status: 200, headers: { "Content-Type": "application/pdf" } });
  if (u.includes("bigpage")) return new Response("<p>" + "word ".repeat(600000) + "</p>", { status: 200, headers: { "Content-Type": "text/html" } });
  if (u.includes("youtube.com/watch")) return new Response(`<html><head><meta property="og:title" content="Rondo 4v1 &amp; more"></head><script>var x={"shortDescription":"Set up a 10 by 10 square.\\nFour attackers keep the ball from one defender."}</script></html>`, { status: 200, headers: { "Content-Type": "text/html; charset=utf-8" } });
  return new Response(`<html><head><title>Gates game</title><meta name="description" content="A dribbling game"><script>alert("x")</script><style>p{}</style></head><body><nav>Menu Home</nav><h1>Gates game</h1><p>Set up 6 cone gates in a 20m square.</p><p>Players dribble through as many gates as they can in 60 seconds.</p><footer>Copyright</footer></body></html>`, { status: 200, headers: { "Content-Type": "text/html" } });
};
const pg = async (link, who = "coach1") => { const r = await W.fetch(new Request("https://helper.example/page?url=" + encodeURIComponent(link), { method: "GET", headers: { Authorization: "Bearer " + (await tok(who)), Origin: "https://phareds.github.io" } }), env); return [r.status, await r.json().catch(() => null)]; };
{ const [s, d] = await pg("https://coachsite.com.au/drill"); show("page ok", [s, d.title, d.description, d.text.includes("cone gates"), /alert|Menu|Copyright/.test(d.text)]); }
show("page parent", (await pg("https://coachsite.com.au/drill", "parent1"))[0]);
show("page http", await pg("http://coachsite.com.au/drill"));
show("page ip", await pg("https://127.0.0.1/x"));
show("page ip6", (await pg("https://[::1]/x"))[0]);
show("page localhost", (await pg("https://localhost/x"))[0]);
show("page .internal", (await pg("https://db.corp.internal/x"))[0]);
show("page port", (await pg("https://coachsite.com.au:8443/x"))[0]);
show("page creds", (await pg("https://a:b@coachsite.com.au/x"))[0]);
show("page file", (await pg("file:///etc/passwd"))[0]);
{ const [s, d] = await pg("https://redir.com.au/one"); show("page redirect ok", [s, d?.title]); }
show("page redirect to IP", await pg("https://redir.com.au/private"));
show("page redirect to http", (await pg("https://redir.com.au/http"))[0]);
show("page social", await pg("https://www.instagram.com/p/abc/"));
show("page pdf", await pg("https://pdfsite.com.au/a.pdf"));
{ const [s, d] = await pg("https://bigpage.com.au/"); show("page big", [s, d.text.length]); }
{ const [s, d] = await pg("https://www.youtube.com/watch?v=abcdefghijk"); show("page youtube", [s, d.title, d.description]); }
show("no private fetches", pageHits.filter((u) => /127\.0\.0\.1|localhost|internal|::1|http:\/\//.test(u)));
globalThis.fetch = realF2;
