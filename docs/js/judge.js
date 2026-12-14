// A quick, offline first look at a saved post: is it a soccer video, and which skill does it seem to teach?
// It only reads what the export gives us (the caption, the account or page name and the link), so it's a
// suggestion for the coach to check, never a decision. Nothing here is sent anywhere.

const SOCCER = /football|soccer|futbol|fútbol|futebol|futsal|sepak ?bola|calcio|voetbal|fussball|fußball|サッカー|フットサル|ドリブル|⚽|\bgoal(ie|keeper|s)?\b|\bkeeper\b|\bgk\b|striker|\brondos?\b|dribbl|tekkers|joga bonito|\bpitch\b|\b[1-9] ?v ?[1-9]\b|\bu ?\d{1,2}s?\b|academy|\bfc\b|\bafc\b|\buefa\b|\bfifa\b|premier league|champions league|bundesliga|serie a|la ?liga|\bmls\b|\busmnt\b|socceroos|matildas|liverpool|arsenal|chelsea|tottenham|man(chester)? (united|city)|barcelona|real madrid|ajax|ac milan|newcastle|crystal palace|villarreal|la masia|messi|mbapp[eé]|haaland|busquets|bergkamp|coerver|persianball|rondos academy|grassroots|the18|\b442\b|golazo|kickinglab|jonerfootball|fit_?4_?football|regate|ball mastery|juggl|first touch|laces|free ?kick|penalt|yamal|frimpong|salah|ronaldo|neymar|youth ?cup|kopfan|super league|men in blazers|overlap|anfield|keane|eurofoot|\bjfc\b|tacticalboard|freestyl|grimaldiball|\b433\b/i;
// Words about technique that only make sense on a ball: a caption with these is about soccer even if it never says so.
const TECHNIQUE = /opponent|strike|shot|shoot|pass(ing|es)?\b|dribbl|defender|receiv|rondo|tiqui|tiki|feint|juggl|saves\b|plant foot|standing foot|combinations|transition|first touch|with the ball|scor(e|ing)/i;
// Page names that read as a coach or a training page. Only trusted for a post the coach saved in a soccer collection.
const COACH_PAGE = /coach|training|trainer|academy|skill|elite|player|footy|development/i;

// Clearly another sport, a business, or nothing to do with sport.
const NOT_SOCCER = [
  [/golf|bunker shot|rotaryswing/i, "It's about golf"],
  [/\bnba\b|basketball/i, "It's about basketball"],
  [/49ers|\bnfl\b/i, "It's about American football"],
  [/sydney swans|\bafl\b/i, "It's about Aussie rules"],
  [/cycling|gravel|\bbike\b|bikeco/i, "It's about cycling"],
  [/\bxero\b|partner program/i, "It's a business advert"],
  [/chatgpt|\bguidde\b|typemedia/i, "It's about tech or work"],
  [/\byoto\b|imperfectbusymom|women.s health/i, "It's a parenting or lifestyle post"],
  [/steven bartlett|stickman roast|themusicverse|\bnews\b|7news|lemmy creations/i, "It's news, comedy or a podcast"],
  [/wager|betting/i, "It's about betting"],
  [/kenzokicks/i, "It's about sneakers"],
];
// General fitness and speed pages: useful, but not soccer itself.
const FITNESS = /run(ning)? fast|natural born running|scientifically ?faster|optimum athletics|pure performance|pure athlete|gym and fitness|hi fitness|abi mills|bar raising fitness|bigmazfitness|university of athletes|high performance|elevate ?performance|rc performance|pivot sports|speed training/i;
const NOTICE = /schedule|スケジュール|募集|sign ?ups?|retreat|free trial|\$\d|save \d+%|special price|discount/i;

// Most specific first: the first match wins.
const SKILL_HINTS = [
  ["futsal", /futsal|フットサル|f[uú]tbol sala/i],
  ["fullSession", /\bsession plan|full session|whole session|session\b|sessions\b/i],
  ["goalkeeping", /goal ?keep|goalie|\bkeeper|\bgk\b|great saves/i],
  ["defending", /defend|tackl|press(ing)?\b|win the ball|take away/i],
  ["shooting", /shoot|shot|strike|striker|finish|laces|curl|volley|free ?kick|scor|plant foot|standing foot|swing/i],
  ["firstTouch", /first touch|receiv|back to (the )?defender|control/i],
  ["passing", /pass|rondo|possession|one.touch/i],
  ["dribbling", /dribbl|ドリブル|1 ?v ?1|feint|beat (a|the|your) (defender|man)|skill move|cut in|outside.inside|joga bonito|regate|elastico|step ?over/i],
  ["ballMastery", /ball mastery|juggl|touches|tekkers|coerver|persianball|garage lab|wall/i],
  ["patterns", /rotation|position(al)? game|creating space|tiqui|tiki|build.?up|third man|overlap|pattern|art of/i],
  ["formation", /formation|shape|structure|9v9|7v7|positions?\b/i],
  ["fitness", /speed|sprint|agility|strength|fitness|snack|diet|hill|physical|athletic|run fast|lateral/i],
  ["mindset", /mindset|confiden|talk(ing)? on the pitch|growth|attitude|aggressive|brave|scout/i],
  ["motivation", /motivat|motovation|inspir|persist|journey|willing|never give up|leave it on|work hard|consisten|built different|relentless/i],
  ["fun", /\bgame\b|fun|noughts|race/i],
  ["fullDrill", /drill|set ?up|teams? of|players? (work|stand)|grid|square|gates/i],
];
// Pages whose name says what they teach, for posts that came through with no caption.
const PAGE_HINTS = [
  ["passing", /rondos academy/i],
  ["ballMastery", /coerver|persianball|fdb.?soccer|ball mastery/i],
  ["shooting", /golden ?boot|striker/i],
  ["goalkeeping", /goalkeep|keeper/i],
  ["futsal", /futsal/i],
  ["fullDrill", /drills|grassroots coaching|flash academy|session plans/i],
  ["fitness", FITNESS],
];

export function judgeSave(it, inSoccerList = false) {
  const title = String(it?.about || it?.title || ""), who = String(it?.account || ""), url = String(it?.url || "");
  const text = `${title} ${who}`;
  const hint = (list, s) => (list.find(([, re]) => re.test(s)) || [""])[0];
  const skill = hint(SKILL_HINTS, title) || hint(PAGE_HINTS, who) || hint(SKILL_HINTS, who);
  const bad = NOT_SOCCER.find(([re]) => re.test(text));
  if (bad && !SOCCER.test(title)) return { verdict: "not", why: bad[1], skill: "" };
  let host = "";
  try { host = new URL(url).hostname.replace(/^www\./, ""); } catch { /* not a link */ }
  const social = /(^|\.)(instagram\.com|facebook\.com|fb\.watch)$/i.test(host);
  const soccerish = SOCCER.test(text) || TECHNIQUE.test(title);
  if (FITNESS.test(text) && !soccerish) return { verdict: "check", why: "General speed or fitness training, not soccer itself", skill: "fitness" };
  if (NOTICE.test(title) && !/drill|game|shot|pass/i.test(title.replace(NOTICE, ""))) return { verdict: "check", why: "Looks like an announcement or advert, not a training video", skill };
  if (!social) return { verdict: "check", why: "A link to a website, not a video", skill };
  if (soccerish || (inSoccerList && COACH_PAGE.test(who))) return { verdict: "soccer", why: "", skill };
  if (!title.trim()) return { verdict: "check", why: who ? "Only the page name came through, and it doesn't say soccer" : "Facebook didn't include a caption or page name", skill };
  return { verdict: "check", why: "The caption doesn't mention soccer", skill };
}

export const isSoccerCollection = (name) => /soccer|football|futsal|footy|drills?/i.test(String(name || ""));
