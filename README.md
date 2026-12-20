# LUSC Club Hub

A mobile-friendly site for the club's coaches and parents: a getting-started guide for new coaches (month-by-month plan, weekly training, Train at home) that they can skip and come back to, Team Foundations (message, a month-by-month plan, up to 4 formations, a ball grid where the coach sets where each player stands and the area they cover for every square, attacking and defending set pieces with up to 4 variations each and a flip button, and videos), weekly training focus (up to 3 training sessions a week, each with a main skill and an "also work on" skill) with clips, a rated skills video library, a quick start that fills in starter content by age group and level and lets the coach choose how many weeks and the skills for each session, weeks that can be dragged into a different order, a shared library of drills and session plans, Team Foundations templates other coaches can copy, positions that can be renamed on the ball grid and can show the first name of the child who plays there (never sent to the AI), Train at home playlists of videos and links where the coach says what to look for in each one (only that team can see them), AI boxes for the Team Foundations, months, positions and weekly sessions where a coach types or speaks and checks every suggestion before it's saved (Club AI, or the coach's own Claude, ChatGPT or Gemini key kept only in their browser), "All levels" wherever levels are chosen, a Mindset skill, adding a whole YouTube playlist with AI suggesting each video's skill and level, AI prompts, and coaches who can be on several teams (up to 5 coaches per team).

- **Start here:** `SETUP-GUIDE.md` (step by step, all in the browser, no commands).
- **The only file you edit:** `docs/js/config.js`.
- **The website:** the `docs` folder, served by GitHub Pages ("Deploy from a branch", folder `/docs`).
- **Club content:** kept private in Cloud Firestore: Team Foundations (`teams/<team>/plan/current`), weekly posts (`teams/<team>/weeks/`), the skills library (`videos/`), rating counts (`videoStats/`) and each person's ratings (`myRatings/`) and pre-approved family emails (`invites/`) and the coaches' drills and session plans (`library/`). Only signed-in, approved club members can read it. A team's Celebrations (players' birthdays as a first name and day only, team milestones and awards, `teams/<team>/cheers/`) are kept like the names on positions: only that team's coaches and families, and the administrator, can read them, and the administrator switches the tab on in Club settings.
- **Database security rules:** `firestore.rules` (paste into Firebase console > Firestore > Rules).
- **Club AI helper:** `worker/club-ai-worker.js`, a Cloudflare Worker that holds the club's Anthropic key out of sight, lets in only approved coaches and administrators, takes out children's names saved on the team's positions before anything reaches Claude, and stops at any daily or monthly limits the admin sets. It also reads YouTube playlists for coaches (SETUP-GUIDE.md, Part 14).
- **Preview mode:** until config.js has real Firebase values, the site runs with sample data and pretend sign-in. Add `?preview` to the address to see it any time.

Built with plain HTML, CSS and JavaScript (no build step), Firebase Authentication (Google and Microsoft), Cloud Firestore and GitHub Pages. `firebase.json` is kept in case you'd rather host on Firebase Hosting instead.

`tests/rules.test.mjs` checks the security rules (237 checks) in Firebase's local emulator (for a developer; not needed to run the site).

## Fonts and photos

- Fonts: Anton and Inter, both under the SIL Open Font License 1.1, stored in `docs/fonts` so the site loads no outside font service.
- Photos in `docs/img` are the club's own. Check photo consent before going live (SETUP-GUIDE.md, Part 13).
