# LUSC Club Hub

A mobile-friendly site for the club's coaches and parents: a season plan (message, up to 4 formations, a ball grid where the coach sets where each player stands and the area they cover for every square, attacking and defending set pieces with up to 4 variations each and a flip button, and videos), weekly training focus with clips, and a rated skills video library.

- **Start here:** `SETUP-GUIDE.md` (step by step, all in the browser, no commands).
- **The only file you edit:** `docs/js/config.js`.
- **The website:** the `docs` folder, served by GitHub Pages ("Deploy from a branch", folder `/docs`).
- **Club content:** kept private in Cloud Firestore: season plans (`teams/<team>/plan/current`), weekly posts (`teams/<team>/weeks/`), the skills library (`videos/`), rating counts (`videoStats/`) and each person's ratings (`myRatings/`) and pre-approved family emails (`invites/`). Only signed-in, approved club members can read it.
- **Database security rules:** `firestore.rules` (paste into Firebase console > Firestore > Rules).
- **Preview mode:** until config.js has real Firebase values, the site runs with sample data and pretend sign-in. Add `?preview` to the address to see it any time.

Built with plain HTML, CSS and JavaScript (no build step), Firebase Authentication (Google and Microsoft), Cloud Firestore and GitHub Pages. `firebase.json` is kept in case you'd rather host on Firebase Hosting instead.

`tests/rules.test.mjs` checks the security rules (163 checks) in Firebase's local emulator (for a developer; not needed to run the site).

## Fonts and photos

- Fonts: Anton and Inter, both under the SIL Open Font License 1.1, stored in `docs/fonts` so the site loads no outside font service.
- Photos in `docs/img` are the club's own. Check photo consent before going live (SETUP-GUIDE.md, Part 13).
