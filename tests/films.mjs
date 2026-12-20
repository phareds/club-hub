// Formation videos: the club's 12 videos are valid and 60 to 90 seconds long, and the video maker
// copies, changes (with a pretend AI), saves and deletes videos. Run: node tests/films.mjs docs
// Needs no browser: the parts that draw on the page aren't used here.
const root = new URL(`../${process.argv[2] || "docs"}/js/`, import.meta.url).href;
globalThis.document = { getElementById: () => null, querySelector: () => null, querySelectorAll: () => [] };
const F = await import(root + "films.js");
const { CLUB_FILMS, clubFilmFor } = await import(root + "filmlib.js");
const S = await import(root + "filmstudio.js");
const errs = [];
const ok = (c, m) => { if (!c) errs.push(m); };

const want = { "7v7": ["2-3-1", "3-2-1", "2-2-2"], "9v9": ["4-3-1", "3-3-2", "3-2-3", "3-4-1"], "11v11": ["4-4-2", "4-1-2-1-2", "4-3-3", "3-5-2", "4-2-3-1"] };
for (const [fmt, list] of Object.entries(want)) for (const f of list) ok(clubFilmFor(fmt, f), `no club video for ${fmt} ${f}`);
ok(CLUB_FILMS.length === 12, `expected 12 club videos, got ${CLUB_FILMS.length}`);
for (const x of CLUB_FILMS) {
  const secs = F.filmSecs(x.film);
  ok(secs >= 60 && secs <= 90, `${x.name} runs ${secs} s`);
  ok(JSON.stringify(x.film).length < F.FILM_MAX.text, `${x.name} is too long to save`);
  ok(x.film.scenes.every((s) => s.say && s.head), `${x.name} has a part with no words`);
  ok(F.resolveFilm(x.film).length === x.film.scenes.length, `${x.name} doesn't resolve`);
}
// cleaning: unknown keys and bad values are dropped, numbers kept in range
const c = F.cleanFilm({ format: "7v7", formation: "2-3-1", scenes: [{ head: "A", say: "b", pos: { l0p0: [120, -5], nope: [1, 1] }, arrows: [{ k: "zap", a: "gk", b: "l0p0" }], zones: [{ r: [0, 0, 1, 1] }] }] });
ok(c && c.scenes[0].pos.l0p0[0] === 100 && c.scenes[0].pos.l0p0[1] === 0 && !c.scenes[0].pos.nope, "positions not cleaned");
ok(c.scenes[0].arrows[0].k === "pass" && !c.scenes[0].zones, "arrows or zones not cleaned");
ok(F.cleanFilm({ format: "7v7", formation: "4-4-2", scenes: [{ head: "x", say: "y" }] }) === null, "a formation that isn't 7v7 was accepted");
ok(F.cleanFilm("<script>") === null, "junk text was accepted");
// spoken words: formations are read as numbers, captions keep the digits
const sw = F.sayWords("The 2-3-1 is great, a 4v2!");
ok(sw.speech === "The two three one is great, a four v two!" && sw.words[1] === "2-3-1", `spoken text wrong: ${sw.speech}`);

// the video maker, with a pretend AI and a pretend save
let saved = null, asked = null;
const reply = { summary: "Changed it.", film: JSON.stringify({ title: "New", scenes: [{ head: "One", say: "Hello team.", pos: { l2p0: [50, 40] } }, { head: "Two", say: "Again." }] }) };
S.setStudioHost({ save: async (t, fi, form, films) => { saved = { t, fi, form, films }; }, ask: async (o) => { asked = o; return JSON.stringify(reply); }, canAsk: () => true, aiName: () => "Club AI", preview: false, toast() {}, confirm: async () => true });
const html = S.openStudio({ teamId: "t1", format: "7v7", formations: [{ formation: "2-3-1", name: "Usual", films: [], moments: ["General play"] }] });
ok(html.includes("Club video") && html.includes("Make my own version"), "club video not listed");
const T = S._studioTest;
await T.act("copyClub");
ok(T.state().draft?.from === "club:7v7:2-3-1", "copy of the club video lost where it came from");
T.state().ask = "Make the striker drop deeper";
await T.act("aiChange");
ok(T.state().draft.scenes.length === 2 && T.state().undo, "AI change not applied");
ok(asked && asked.system.length <= 2000 && asked.user.length <= 7600, "AI request too long");
ok(asked.user.includes("gk = Goalkeeper") && asked.user.includes("ogk ="), "AI request is missing the keys");
await T.act("undo");
ok(T.state().draft.scenes.length === clubFilmFor("7v7", "2-3-1").film.scenes.length, "undo didn't put it back");
await T.act("save");
ok(saved?.films.length === 1 && saved.films[0].from === "club:7v7:2-3-1", "save didn't send the video");
await T.act("newOpen"); T.state().new.where = "Defending in a low block"; await T.act("starter");
ok(F.cleanFilm(T.state().draft), "low block starting plan isn't valid");
await T.act("save");
ok(saved.films.length === 2, "second video not saved");
await T.act("del", { dataset: { id: saved.films[0].id } });
ok(saved.films.length === 1, "delete didn't remove the video");
// bad AI answers are refused with a message, and the draft stays
reply.film = "not json";
await T.act("edit", { dataset: { id: saved.films[0].id } });
const before = JSON.stringify(T.state().draft);
T.state().ask = "anything"; await T.act("aiChange");
ok(/couldn't be turned into a video/.test(T.state().msg) && JSON.stringify(T.state().draft) === before, "a bad AI answer changed the draft");

console.log(errs.length ? "ERRORS\n" + errs.join("\n") : "ERRORS []");
process.exitCode = errs.length ? 1 : 0;
