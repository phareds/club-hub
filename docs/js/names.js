// Children's names never go to any AI. Before anything is sent, every child's name the site knows
// is swapped for "the player". The club's helper on Cloudflare does the same again as a second check
// (worker/club-ai-worker.js has a copy of this code: keep the two the same).

// Names that are also everyday English words are only matched when they start with a capital letter,
// so "Will is in goal" is caught but "we will press" is left alone.
const WORDS = new Set(("will may grace hope rose mark bill jack max sunny ray faith joy june april august art pat sue rob " +
  "bob dawn eve ivy lily daisy holly hunter mason chase hunter reed river rocky sky storm summer autumn winter penny ruby " +
  "amber pearl jade crystal brook cliff dale glen heath lane miles sage scout shepherd skip sonny tad wade woody pip bud " +
  "drew gene guy hazel harmony honey iris jay jewel kit lark lucky melody misty olive poppy robin rusty sandy " +
  "sterling stone taylor tucker victory violet willow wren").split(" "));

const escRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// Every name to look for: the full name, and each word in it of 3 letters or more.
export function nameList(names) {
  const out = new Set();
  for (const raw of names || []) {
    const full = String(raw || "").replace(/\s+/g, " ").trim();
    if (full.length < 2) continue;
    const plain = full.normalize("NFD").replace(/[\u0300-\u036f]/g, ""); // "Zoë" is also caught as "Zoe"
    for (const n of new Set([full, plain])) {
      out.add(n);
      for (const w of n.split(/[\s-]+/)) if (w.length >= 3) out.add(w);
    }
  }
  // Longest first, so "Johnny Smith" is replaced before "Johnny".
  return [...out].sort((a, b) => b.length - a.length);
}

// One pattern that finds any of the names as a whole word, in any letter case.
// (For names that are everyday words, the capital letter is checked after matching.)
function patternFor(list) {
  if (!list.length) return null;
  return new RegExp(`(?<![\\p{L}\\p{N}])(?:${list.map(escRe).join("|")})(?![\\p{L}\\p{N}])`, "giu");
}

// Swap the names in one piece of text. Returns { text, count }.
export function scrubText(text, list, re = patternFor(list)) {
  const s = String(text ?? "");
  if (!re) return { text: s, count: 0 };
  let count = 0;
  const out = s.replace(re, (m) => {
    const lower = m.toLowerCase();
    if (WORDS.has(lower) && m[0] === m[0].toLowerCase()) return m; // "will", not "Will"
    count++;
    return "the player";
  });
  return { text: out, count };
}

// Swap the names in every string inside a value (text, lists and objects). Returns { value, count }.
export function scrubDeep(value, names) {
  const list = nameList(names), re = patternFor(list);
  let count = 0;
  const walk = (v, depth) => {
    if (depth > 20) return v;
    if (typeof v === "string") { const r = scrubText(v, list, re); count += r.count; return r.text; }
    if (Array.isArray(v)) return v.map((x) => walk(x, depth + 1));
    if (v && typeof v === "object") { const o = {}; for (const [k, x] of Object.entries(v)) o[k] = walk(x, depth + 1); return o; }
    return v;
  };
  return { value: walk(value, 0), count };
}
