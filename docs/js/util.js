// Small shared helpers: skills, levels, safe text, links and dates.

export const SKILLS = [
  { key: "ballMastery", label: "Ball mastery" },
  { key: "dribbling", label: "Dribbling" },
  { key: "firstTouch", label: "First touch" },
  { key: "passing", label: "Passing" },
  { key: "shooting", label: "Shooting" },
  { key: "defending", label: "Defending" },
  { key: "goalkeeping", label: "Goalkeeping" },
  { key: "fitness", label: "Fitness & agility" },
  { key: "fun", label: "Fun games" },
  { key: "patterns", label: "Patterns of play" },
  { key: "formation", label: "Formation and structure" },
  { key: "mindset", label: "Mindset" },
  { key: "motivation", label: "Motivation" },
  { key: "futsal", label: "Futsal" },
  { key: "fullDrill", label: "Full drill" },
  { key: "fullSession", label: "Full session" },
];
// Individual or team: can one player practise it alone, or does it need two or more?
// A video the coach hasn't labelled takes the usual answer for its skill, where there is one.
export const WHO = [
  { key: "solo", label: "Individual", hint: "One player can practise it alone" },
  { key: "team", label: "Team", hint: "Needs 2 or more players, good for team training" },
];
const WHO_BY_SKILL = { ballMastery: "solo", dribbling: "solo", fitness: "solo", mindset: "solo", motivation: "solo", patterns: "team", formation: "team", fullDrill: "team", fullSession: "team", fun: "team" };
export const whoOf = (v) => (WHO.some((w) => w.key === v?.who) ? v.who : WHO_BY_SKILL[v?.skill] || "");
export const whoLabel = (k) => (WHO.find((w) => w.key === k) || {}).label || "";
export const LEVELS = [
  { key: "beginner", label: "Beginner" },
  { key: "intermediate", label: "Intermediate" },
  { key: "advanced", label: "Advanced" },
  { key: "all", label: "All levels" },
];
export const RATINGS = [
  { key: "good", label: "Good", icon: "👍" },
  { key: "ok", label: "OK", icon: "👌" },
  { key: "notUseful", label: "Not useful", icon: "👎" },
];

export const skillLabel = (k) => (SKILLS.find((s) => s.key === k) || {}).label || "";
export const levelLabel = (k) => (LEVELS.find((s) => s.key === k) || {}).label || "";

// Escape any text typed by people before it goes on the page.
export function esc(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}
// Escaped text with line breaks kept.
export const escLines = (v) => esc(v).replace(/\n/g, "<br>");

// Only allow normal web links (https://...).
export function safeUrl(url) {
  try {
    const u = new URL(String(url).trim());
    return u.protocol === "https:" ? u.href : "";
  } catch { return ""; }
}

export function platformOf(url) {
  const h = (() => { try { return new URL(url).hostname.toLowerCase(); } catch { return ""; } })();
  if (h.includes("youtube.com") || h === "youtu.be") return "youtube";
  if (h.includes("facebook.com") || h === "fb.watch") return "facebook";
  if (h.includes("instagram.com")) return "instagram";
  if (h.includes("tiktok.com")) return "tiktok";
  return "web";
}
// Sites where you need an account to watch a video. The club keeps links to these switched off unless the
// administrator turns them on in Club settings. YouTube, Vimeo and other open sites always work.
const ACCOUNT_HOSTS = ["facebook.com", "fb.com", "fb.watch", "instagram.com", "instagr.am", "tiktok.com", "threads.net", "threads.com", "x.com", "twitter.com", "snapchat.com", "linkedin.com"];
export function needsAccount(url) {
  const h = (() => { try { return new URL(String(url).trim()).hostname.toLowerCase().replace(/\.$/, ""); } catch { return ""; } })();
  return !!h && ACCOUNT_HOSTS.some((d) => h === d || h.endsWith("." + d));
}
export const PLATFORM_LABEL = { youtube: "YouTube", facebook: "Facebook", instagram: "Instagram", tiktok: "TikTok", web: "Web" };

export function youtubeId(url) {
  try {
    const u = new URL(url);
    const h = u.hostname.replace(/^www\.|^m\./, "");
    let id = "";
    if (h === "youtu.be") id = u.pathname.slice(1);
    else if (h.endsWith("youtube.com")) {
      if (u.searchParams.get("v")) id = u.searchParams.get("v");
      else {
        const m = u.pathname.match(/^\/(shorts|embed|live)\/([^/?#]+)/);
        if (m) id = m[2];
      }
    }
    return /^[A-Za-z0-9_-]{6,20}$/.test(id) ? id : "";
  } catch { return ""; }
}

// Dates are stored as "YYYY-MM-DD" strings.
export function todayStr() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
export function mondayOf(dateStr) {
  const [y, m, d] = dateStr.split("-").map(Number);
  const dt = new Date(y, m - 1, d);
  const shift = (dt.getDay() + 6) % 7;
  dt.setDate(dt.getDate() - shift);
  return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, "0")}-${String(dt.getDate()).padStart(2, "0")}`;
}
export function addDays(dateStr, n) {
  const [y, m, d] = dateStr.split("-").map(Number);
  const dt = new Date(y, m - 1, d + n);
  return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, "0")}-${String(dt.getDate()).padStart(2, "0")}`;
}
export function prettyDate(dateStr) {
  if (!dateStr) return "";
  const [y, m, d] = dateStr.split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString("en-AU", { weekday: "short", day: "numeric", month: "short", year: "numeric" });
}

// Higher is better: Good counts most, Not useful pulls a video down.
export function videoScore(v) {
  return (v.good || 0) * 2 + (v.ok || 0) - (v.notUseful || 0) * 2;
}
