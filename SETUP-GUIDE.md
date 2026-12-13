# LUSC Club Hub: step-by-step setup guide

This guide takes you from the downloaded files to a live website your coaches and parents can open on their phones. Follow the parts in order. Each step says exactly what to click or type. There are no commands to type: everything happens in your web browser. Allow about an hour the first time.

**How it fits together**

- **GitHub** holds the website's own files (the pages, code and club photos). Its free **GitHub Pages** service puts the site online and updates it by itself a minute or two after you change a file.
- **Google Firebase** handles sign-in (Google or Microsoft) and keeps the club's private database: who belongs to which team, coach and family approval, Team Foundations, weekly posts, the skills video list and video ratings.
- Coaches edit the content on the site itself, and everyone sees the change straight away. Everyone signs in with Google (or Microsoft), and nobody needs a GitHub account except you.

**What it costs:** nothing. Firebase's free "Spark" plan needs no credit card. It includes sign-in for up to 50,000 people a month, and a database allowance of 50,000 reads and 20,000 writes a day. GitHub Pages is free for a public repository, with room for a 1 GB site and about 100 GB of visits a month. This site is about 1 MB.

**One thing to know first:** on GitHub's free plan the repository that holds the website must be **public**, so anyone who finds it can read the website's code and see the club photos. The club's content is not there: Team Foundations, weekly posts and the video list live in the private database, and only signed-in, approved club members can read them. Even so, please keep children's names and personal details out of everything coaches write. The edit screens remind coaches of this.

**What you need:** a computer (Mac or Windows) and a Google account. Use accounts the club can keep long term, such as a club Gmail, so the site isn't tied to one person.

---

## Part 1. Put the files on your computer

1. Download **club-coaching-site.zip** from our chat.
2. Find it in your **Downloads** folder and double-click it. A folder called **club-coaching-site** appears.
3. Move that folder into your **Documents** folder (drag it onto "Documents" in the sidebar).

Inside you'll see a `docs` folder (the website itself), `firestore.rules` (the database's security rules) and this guide.

---

## Part 2. Create the Firebase project

1. Go to **https://console.firebase.google.com** and sign in with your Google account.
2. Click **Create a project** (or **Add project**).
3. Project name: type `lusc-club-hub` (or anything you like). Under the box, Firebase shows a **project ID** such as `lusc-club-hub-1a2b3`. **Write this project ID down.**
4. Tick the box to accept the Firebase terms if asked, then click **Continue**.
5. When it asks about **Google Analytics**, switch it **off**, then click **Create project**.
6. Wait about 30 seconds, then click **Continue**.

---

## Part 3. Connect the website to Firebase

1. On the project's home page, find **"Get started by adding Firebase to your app"** and click the **Web** icon, which looks like `</>`.
2. App nickname: type `LUSC Club Hub`.
3. Leave **Also set up Firebase Hosting** unticked (GitHub hosts the site instead).
4. Click **Register app**.
5. Firebase shows a box of code containing `const firebaseConfig = { ... }`. Leave this page open.
6. Now open the settings file on your computer:
   - **Mac:** in Finder, go to Documents > club-coaching-site > docs > js. Right-click **config.js** > **Open With** > **TextEdit**.
   - **Windows:** in File Explorer, go to Documents > club-coaching-site > docs > js. Right-click **config.js** > **Open with** > **Notepad**.
7. In config.js, replace each `PASTE_...` value in the `firebaseConfig` part with the matching value from the Firebase page. Copy only the text **between the quote marks**, and keep the quote marks. For example:

   ```
   apiKey: "AIzaSyB...whatever Firebase shows...",
   authDomain: "lusc-club-hub-1a2b3.firebaseapp.com",
   projectId: "lusc-club-hub-1a2b3",
   storageBucket: "lusc-club-hub-1a2b3.firebasestorage.app",
   messagingSenderId: "123456789012",
   appId: "1:123456789012:web:abc123...",
   ```

8. Save the file (**Cmd+S** on Mac, **Ctrl+S** on Windows) and close it. On Mac, if TextEdit asks about the file type, keep it as `.js`.
9. Back in Firebase, click **Continue to console**.

> The apiKey isn't a secret. It only identifies your project, and the security rules (Part 5) are what protect the data.

---

## Part 4. Turn on Google sign-in

1. In the Firebase console's left menu, click **Authentication** (it may sit under **Build** or **Security**).
2. Click **Get started**.
3. On the **Sign-in method** tab, click **Google**.
4. Switch **Enable** on.
5. "Support email for project": pick your email from the list.
6. Click **Save**.

---

## Part 5. Create the database and add its security rules

1. In the left menu, click **Firestore Database** (under **Build** or **Databases**).
2. Click **Create database**.
3. If it asks for an edition, choose **Standard**.
4. Location: choose **australia-southeast2 (Melbourne)**. This can't be changed later.
5. Choose **Start in production mode**, then click **Create**.
6. When the database opens, click the **Rules** tab at the top.
7. Click inside the big text box, press **Cmd+A** (Mac) or **Ctrl+A** (Windows) to select everything, and press **Delete**.
8. On your computer, open **firestore.rules** from the club-coaching-site folder with TextEdit or Notepad (right-click > Open With, as in Part 3). Select everything (**Cmd+A** or **Ctrl+A**) and copy it (**Cmd+C** or **Ctrl+C**).
9. Back in Firebase, click inside the empty box and paste (**Cmd+V** or **Ctrl+V**).
10. Click **Publish**. It should say the rules were published, with no red errors.

---

## Part 6. Put the site on GitHub

### 6a. Create a free GitHub account

1. Go to **https://github.com/signup**.
2. Use the club's email if it has one. Pick a short user name, such as `lusc-club-hub`. **Write the user name down.** It becomes part of the site's address.
3. Follow GitHub's steps, including the email check. Choose the **Free** plan if asked.

### 6b. Create the repository (the site's home on GitHub)

1. Signed in to GitHub, click the **+** at the top right, then **New repository**.
2. Repository name: type `club-hub`.
3. Choose **Public**.
4. Tick **Add a README file**.
5. Click **Create repository**.

### 6c. Upload the website

1. On your repository's page on GitHub, click **Add file** > **Upload files**.
2. Open your club-coaching-site folder on your computer. Drag the whole **docs** folder (the folder itself, not the files inside it) onto the GitHub page where it says to drag files.
3. Wait until GitHub lists all the files (19 of them). They should start with `docs/`.
4. Scroll down and click **Commit changes**.

### 6d. Turn on GitHub Pages

1. On the repository page, click **Settings** (the tab with the gear, near the top).
2. In the left menu, click **Pages**.
3. Under **Build and deployment**, set **Source** to **Deploy from a branch**.
4. Under **Branch**, choose **main**, then change the folder from `/ (root)` to **/docs**. Click **Save**.
5. Wait one or two minutes, then refresh the page. It shows **"Your site is live at"** and an address like `https://lusc-club-hub.github.io/club-hub/`. **That's your website's address.**

---

## Part 7. Let sign-in work on your site's address

Firebase only allows sign-in from web addresses you list. Add yours:

1. In the Firebase console, open **Authentication**, then the **Settings** tab.
2. Click **Authorized domains**, then **Add domain**.
3. Type your GitHub address without the `https://` and without anything after `.io`, for example `lusc-club-hub.github.io`, and click **Add**.

---

## Part 8. Make yourself the administrator (do this straight away)

The first person to sign in to a brand-new site can claim the administrator role, so do this as soon as Part 7 is done, before you share the link with anyone.

1. Open your website's address in a browser.
2. Click **Sign in with Google** and choose your account.
3. You'll see a **First-time set-up** card. Type your name as parents should see it (for example "Coach Sam") and click **Make me the administrator**.
4. The **Admin** page opens. Under **Teams**, add each team: type the name (for example `U10 Lions`), check the year, click **Add team**.
5. At the top of the Admin page, under **Your own team**, pick your team and click **Save**.

---

## Part 9. Bring in coaches and parents

Send everyone the website's address. On a phone they can use **Share > Add to Home Screen** so it opens like an app.

- **Parents:** sign in, choose **Parent / carer**, pick their team, tap **Join team**. They then wait until their team's coach or you let them in. The waiting page shows the email they signed in with, so they can tell their coach.
- **Coaches:** sign in, choose **Coach**, pick their team and type their name. They then wait for you.
- **You:** open **Admin**. Under **Coaches waiting for approval**, tap **Approve** (or **Reject**).

### Coaches on more than one team

A coach can coach several teams, and each team can have up to 5 coaches.

- **A coach asks:** on the **Me** page, under **Coach another team**, they pick a team and tap **Ask to join**. Each team shows how many coaches it has, and full teams can't be picked.
- **You approve:** the request shows on **Admin** under **Coaches asking to join another team**. Tap **Approve** or **Decline**.
- **You set it directly:** in **Admin** > **Coaches**, tap **Teams** next to a coach and tick every team they coach.
- A coach on several teams sees a row of team buttons on their home page to switch between them. On **Me** they can pick their **home** team (the one that opens first) or **Stop coaching** a team.

### Letting families in

Approved coaches see a **Families** button at the bottom of the screen. You reach the same page from the **Families** card on the Admin page. A coach sees only their own team; you see every team.

- When a family is waiting, coaches see a notice on their team page: "1 family is waiting for approval". Tap it.
- Under **Waiting for approval**, each family shows as the email they signed in with. Tap **Approve** if you recognise it, or **Turn down** if you don't. If you're not sure, ask the family which email they used.
- Once approved, the family's email is deleted from the club database and they can read the plans.

### Pre-approving families, so they don't have to wait

If you already have a family's email (for example from registration), add it before they sign in:

1. Open **Families**.
2. Under **Pre-approved emails**, type the email they'll sign in with. As the admin you also pick the team.
3. Tap **Pre-approve**.

When that family signs in for the first time and taps **Join team**, they go straight into that team, and the email is deleted from the list. To take an email off the list before then, tap **Remove** next to it.

Pre-approval works with Google sign-in. Microsoft sign-ins don't always confirm the email address, so a family using Microsoft may still wait for approval.

To remove a coach later, tap **Remove** next to their name in Admin. They can't read or change anything after that. To remove a team, tap **Delete** next to it in Admin; its Team Foundations, weekly posts and pre-approved emails are deleted too.

### A new season

**Copying a team into the new year.** A coach opens their team page and taps **Copy to a new season**. They type the new team name (for example `U11 Lions`) and year, and choose what to bring across: the Team Foundations (with formations and set pieces) and the weekly posts. Weekly posts move to the same week next year, so the coach only needs to adjust them. You can copy any team the same way.

- A coach can move straight to the new team, or untick **Move me to the new team now** to keep running this season while they get next season ready. They move later with the button on their home page.
- Families and coaches on the old team see a **Move to this team** button on their home page. Moving across this way doesn't need approving again.
- A family who picks a completely different team on the **Me** page waits for that team's coach to approve them, the same as when they joined.

**Retiring last year's teams.** In **Admin** > **Teams**, tap **Retire** next to a team once its season is over. A retired team stays readable, so families can still look back at it, but it's hidden from team lists and nobody new can join it. Its pre-approved emails are removed. Tap **Bring back** to undo this. Use **Delete** only if you want the team and everything in it gone for good.

**Viewing teams by year.** The **Teams** page and the Admin **Teams** list have a row of season buttons, so you can show one year at a time. Retired teams sit in a folded **Retired teams** list under each year.

---

## Part 10. How a coach edits content

Approved coaches see **Edit** and **+ Add** buttons for their own team. The admin can edit every team.

**Team Foundations**

1. Open **My team** and tap **Edit Team Foundations** (or **Write Team Foundations**).
2. Make the changes:
   - **General message:** type in the boxes.
   - **Month by month:** under the season outline, each month (March to September to start) has a focus and a box for what the team will work on. **+ Add a month** and **+ Add an earlier month** add more (up to 12), and **Remove** takes one away. Months left empty aren't saved. The Team Foundations shows them as **The season, month by month**, and the team page shows **This month**.
   - **Formations:** pick the match format, then up to 4 formations. Each formation can have up to 3 videos (YouTube, Facebook, Instagram, TikTok or any web page starting with https://).
   - **Ball positions (part 3):** each formation has tabs for ball positions. Every team starts with three: **Our goal kick**, **Their goal kick** and **General play**. **+ Add a ball position** adds more (up to 8), such as "Our corner" or "Their throw-in", as the season goes on. For each tab: name it, drag the ball to where it is, drag players to where they should stand, tap a player to show their area (the yellow box) and drag its corners, then write what each player does in the box under their name. Each tab can have up to 3 videos. **Any square** sets up the other squares, which have no tab. On the Team Foundations page, families tap a tab to see where everyone goes and what each player does, and tapping a player shows that tab's instruction first.
   - **Set pieces:** under Attacking and Defending, tap **+ Add** for corners, free kicks or goal kicks (up to 4 variations each). Drag the players, the ball and the target circle. **⇄ Flip to the other side** swaps the drawing from left to right. Each kind of set piece (our corners, their free kicks and so on) can have up to 3 videos.
   - **Videos (part 6):** up to 10 links and short titles for the whole season.
3. Save as you go: each part has its own **Save part 1**, **Save part 2** (and so on) button at its end. It saves only that part, and you stay on the page to carry on with the next one. Each part shows **Changes not saved yet** until you save it, then **✓ Saved**.
   - If you change the match format or a formation in part 2, saving part 2 also saves parts 3 to 5, because where everyone stands depends on the formation.
   - **Save everything and close** at the bottom saves every part at once and takes you back to the Team Foundations page. **Close** asks first if anything isn't saved.

Everyone sees the change straight away (they may need to reopen the page).

**Getting started guide:** new coaches see a card on their home page, **Getting started: 0 of 4 done**, and the guide is always in **Coach > Getting started guide**. It has four steps:

1. **Your Team Foundations** opens the Team Foundations at the top: goals, a note for parents and the team's format.
2. **Your season, month by month** opens the Team Foundations at the months.
3. **Your weekly training** adds a week, or plans several at once. The club's drills and session plans are in each session of the week form.
4. **Train at home** starts a playlist (below).

Coaches can start the guide at any time, **Skip for now** on any step and come **Back to this step** later. A step shows as done once the team has it, so a coach who did it another way doesn't have to do it again. **Hide** takes the card off their home page. What a coach skipped or hid is kept in their own browser only.

**Train at home:** a tab on each team's pages. A coach makes playlists of videos and links for the kids to practise with at home: a name, an optional skill, a few words on what it's for, and up to 30 links. For each link, the coach types or taps **🎤 Speak** and says what the kids should look for, and the words become text they can change. **+ Add a YouTube playlist** fills in the links from a playlist (using the Club AI helper, Part 14). Only that team's coaches and approved parents, and you, can see the playlists. The site won't save a playlist that has a child's name from the team's positions in it.

**Weekly post:** on **My team**, tap **+ Add a week** (or **Edit** on a week), fill it in and tap **Save**. Each week has a box for each training session (most teams train twice a week), so each session can have its own focus and skill. Leave a session empty if you don't need it.

**Getting started quickly:** the **Coach** button opens the coaches' corner.

- **Quick start** asks a team's age group and level, then fills in starter Team Foundations, formations and set pieces. For the weekly focus, the coach picks how many weeks (1 to 10, 4 to start), how many training sessions a week (1 to 3), and either "Let the Club Hub decide" or their own choice: a main skill and an "also work on" skill (like fitness or teamwork) for week 1 training 1, week 1 training 2, and so on. Coaches can drag the weeks into a different order, or use the arrows on each week. Coming back later adds the next weeks after the team's last post. U7 to U9 play 7v7, U10 to U12 play 9v9, and U13 and up play 11v11.
- **Plan more weeks** on a team page opens the quick start for that team. **+ Add a week** adds one week at a time: picking a skill for a session fills in a club idea, and **+ Another session** adds a third.
- **Drills and session plans** is the coaches' shared library. Any coach can add a drill or a session plan, and every coach can see them all. Only the coach who added an item, or you, can change or remove it. When a coach writes a week, **Use a drill or session plan** fills in a session from the library. **Club ideas** shows the club's starter ideas for a level, and a coach can copy one into the library to change it.
- **Team Foundations templates:** in the Team Foundations editor, a coach can tick **Share your Team Foundations as a template for {year}**. Other coaches then see it under **Coach > Team Foundations templates**, and at the top of their own Team Foundations editor, and can use it as a starting point. Copying fills in their editor only: nothing is saved until they check it and tap **Save**, and their copy isn't shared unless they tick the box themselves.
- **Example teams:** **Coach > Example teams** opens a made-up U8 (7v7), U10 (9v9) and U14 (11v11) team, each with full Team Foundations, ten weeks of training and Train at home playlists, using videos from the Skills library. **See it as** at the top switches between a coach's view and a parent's view of each team. Only approved coaches and you can open them. Nothing in them can be changed or saved, they never show real teams, families or invites, and Club AI is off there. Their three Team Foundations are also the **Club examples** templates, which any coach can copy into their own team.
- **Talk it through with AI:** the Team Foundations editor has an AI box at the top (for the welcome, goals, parent tips and outline) and another in part 4 (for what each position does in the formation). The weekly post editor has one too (for the week's title, each session's focus and notes). The coach types, or taps **🎤 Speak** and talks, then taps **Send**. The AI's answer comes back split into the boxes it would fill. For each one the coach can **Use it**, change the words first, **Ask AI to change it**, or **Discard** it. **Use all** fills every box at once. Nothing is saved until the coach checks the page and taps **Save**.
  - **Voice** uses the browser's own speech-to-text. In Chrome, the audio goes to Google to be turned into words; in Safari, to Apple. Browsers without it (such as Firefox) don't show the button, and the coach can use the microphone on their phone's keyboard instead.
  - With **Club AI** (Part 14): the club pays, and coaches need no key.
  - With their own Claude, ChatGPT or Gemini key, added in **AI settings**: the key stays in that coach's browser only. It's never saved in the club's database. Each request goes straight from the coach's browser to that AI company and is billed to the coach's own account.
  - AI also suggests a skill and level for each video in a YouTube playlist (below).
- **Renaming positions:** in the Team Foundations editor, part 3, pick a player above the pitch to change their short label (up to 4 letters, such as SW) and their position name. The new names show on the pitch, the role list and the team's plan.
- **Children's names on positions:** in the same place, a coach can type the first name of the child who plays a position. It then shows as, for example, **GK (Johnny)** on the pitch and in the role list. Only that team's coaches and parents, and you, can see it. The names are kept apart from the Team Foundations, so they're never copied into a template or another team, and they're never sent to the AI: before anything goes to the AI, the site swaps every name saved on the team's positions for "the player", and the Club AI helper checks again and does the same.
- **All levels:** everywhere a level is chosen (Quick start, AI prompts, club ideas, videos), **All levels** is a choice too. It's for a team of mixed abilities, or a video that suits everyone. On the Skills page, an All levels video shows under every level.
- **Skills:** the videos are sorted into ball mastery, dribbling, first touch, passing, shooting, defending, goalkeeping, fitness and agility, fun games, patterns of play, formation and structure, and **Mindset** (confidence, focus, effort and handling mistakes).
- **Add a YouTube playlist** (Skills page, coaches only): paste a playlist link and the site lists its videos, with each video's YouTube title as its name. With Club AI or their own key, **Choose skills and levels with AI** suggests a skill and level for each video. The coach can change any choice, untick videos they don't want, and nothing is added until they tap **Add**. Videos already in the library are marked and skipped. It uses the Club AI helper to read the playlist, so it needs Part 14 set up. Without a YouTube key it gets the 15 newest videos in the playlist; Part 14e adds the key that gets them all (up to 200).
- **AI prompts** has ready-made prompts that coaches copy into their own AI assistant. With Club AI or their own key, **Ask** gets the answer on the page.
- **AI settings** is where a coach picks Club AI or their own key. Parents never see the AI features.

**Skills library video:** on **Skills**, tap **+ Add a video** (or **Edit** on a video), fill it in and tap **Save**. Any approved coach can edit or delete library videos.

---

## Part 11 (optional). Turn on Microsoft sign-in

This takes about 15 minutes and involves Microsoft's Azure website. You can skip it and add it later. Many people find Google sign-in is enough.

### 11a. In Firebase

1. Firebase console > **Authentication** > **Sign-in method** > **Add new provider** > **Microsoft**.
2. Switch **Enable** on. Leave this page open. Near the bottom, copy the **callback URL**.

### 11b. In Microsoft Azure

1. In a new tab, go to **https://portal.azure.com** and sign in with a Microsoft account.
2. In the top search box type `App registrations` and open it.
3. Click **New registration**.
4. Name: `LUSC Club Hub`.
5. Supported account types: choose **Accounts in any organizational directory and personal Microsoft accounts**.
6. Redirect URI: choose **Web** in the dropdown and paste the callback URL from 11a.
7. Click **Register**.
8. On the page that opens, copy the **Application (client) ID**.
9. In the left menu click **Certificates & secrets** > **New client secret**. Description: `Firebase`. Expires: choose the longest option (24 months). Click **Add**.
10. Copy the text in the **Value** column straight away (it's hidden once you leave the page). Don't copy the "Secret ID".

> If Azure says your account needs a directory or a subscription before you can register an app, stop there and let me know. Microsoft sometimes asks for a free Azure sign-up, which can ask for card details, and that's your call.

### 11c. Back in Firebase

1. Paste the **Application (client) ID** into **Application ID** and the secret **Value** into **Application secret**.
2. Click **Save**.

### 11d. Show the Microsoft button

Follow Part 12 to edit `docs/js/config.js` on GitHub, and change `SIGN_IN_WITH_MICROSOFT = false;` to `SIGN_IN_WITH_MICROSOFT = true;`.

Put a reminder in your calendar for 23 months' time: the Microsoft secret expires, and you'll need to make a new one (11b steps 9–10, then 11c).

---

## Part 12. Changing the site's own files later

This is only for the website's own files (settings, photos, code). Coaches never need to do this. You can change any file straight on GitHub. The site updates by itself a minute or two later.

**To edit a file (for example config.js):**

1. On your repository's page, click **docs**, then **js**, then **config.js**.
2. Click the **pencil** icon (Edit this file) near the top right of the file.
3. Make the change.
4. Click **Commit changes**, then **Commit changes** again in the box that appears.

**To replace a file (for example a photo):** open the folder on GitHub (for example **docs** > **img**), click **Add file** > **Upload files**, drag in the new file with the **same name**, and click **Commit changes**.

**If I send you new versions of the website files:** upload the new **docs** folder the same way as Part 6c. GitHub replaces files with the same name. The club's plans, posts and videos are in the database, so they aren't touched. If I also send new security rules, paste them as in Part 5 steps 6–10.

**To see what changed:** on the repository page, click the clock icon with the word **commits**. Every change to the website's files is listed there, and you can open any one to see the old and new versions.

---

## Part 13. Club photos: check consent before going live

The site uses six of the club photos you shared, in the `docs/img` folder. I shrank and compressed them so the site loads faster on phones (about 610 KB in all).

| File | Where it shows | Photo |
|---|---|---|
| hero.jpg, hero-sm.jpg | Front page and team pages | The big night-time club group under the lights |
| training.jpg | Team Foundations pages | Night training, taken from a distance |
| training2.jpg | Skills library and Me page | Night training, taken from a distance |
| clubday.jpg | Teams page | Club day group on the pitch |
| coaches.jpg | Admin and Families pages | The coaches' meeting |
| crest.png, favicon.png, apple-touch-icon.png | Site header, browser tab and phone home-screen icon | The club crest (from the image you sent) |

The crest is the club's own badge, so it's fine for it to be public as long as the club is happy for the site to use it.

I left out the close-up team photos, because children's faces are easy to recognise in them.

**Before you put the site online, please check that the club has photo consent for these pictures** (most clubs collect this at registration). The front page shows the big group photo to anyone who opens the site, before they sign in. The photos are also visible to anyone who looks at the public GitHub repository. So only use photos the club is happy to be public.

I removed the hidden location and camera details from the copies, so the files don't reveal where or when they were taken.

**To swap a photo:** replace it on GitHub as in Part 12, keeping the same file name. Landscape photos about 1600 pixels wide work best.

**To change the big words on the front page:** edit the `HERO_HEADLINE` line in `docs/js/config.js` (Part 12). The part after the first full stop shows in red.

**To change the Club Development Philosophy (the "Our way" page):** edit `docs/js/philosophy.js` on GitHub (Part 12). Each area has a title, a short explanation and a list of what coaches look for. Keep the quote marks and commas as they are.

**To change the Quick start content** (starter formations, set pieces, weekly themes, the "also work on" skills and AI prompts): edit `docs/js/starter.js` the same way. The requests that AI help sends are in `docs/js/app.js` (search for `AI_PANELS`, `AI_HELP_NOTE` and `sortPlaylist`), and the AI connections are in `docs/js/ai.js`.

---

## Part 14 (optional). Club AI: one key for the whole app

This lets every approved coach use AI on the site without a key of their own. The club's key is used across the entire app, and every request is billed to the account that owns it. Parents can't use it.

The key never goes in the website, because anyone signed in could read it there. Instead it goes in a small free helper on Cloudflare. The helper checks each request comes from the club's website and an approved coach or administrator, counts requests, stops at the daily limits you set, and only then asks Claude.

**What you need:** about 20 minutes, a free Cloudflare account, and an Anthropic account with some credit.

### 14a. Make the key, with a spending limit

1. Go to console.anthropic.com and sign in.
2. Open **Settings**, then **Limits**, and set a **monthly spend limit** you're comfortable with, such as $20. This caps the cost even if something goes wrong.
3. Open **API keys** and tap **Create key**. Name it `LUSC Club Hub`.
4. Copy the key. You'll paste it into Cloudflare in step 14c. Don't paste it anywhere else, including the website or a chat.

### 14b. Create the helper on Cloudflare

1. Go to dash.cloudflare.com and sign up (free). Confirm your email.
2. In the menu, open **Storage & databases**, then **KV**, and tap **Create**. Name it `lusc-club-ai-usage`. This is where the daily counts go.
3. In the menu, open **Compute (Workers)**, then **Workers & Pages**, and tap **Create**, then **Start with Hello World**. Name it `lusc-club-ai` and tap **Deploy**.
4. Tap **Edit code**. Delete everything in the editor, then paste in all of `worker/club-ai-worker.js` from the site files. Tap **Deploy**.
5. Go back to the worker and open the **Settings** tab. Under **Bindings**, tap **Add binding**, pick **KV namespace**, set the variable name to `USAGE`, choose `lusc-club-ai-usage`, and save.
   If the **Add binding** list offers **Rate limiting**, add one too: variable name `BURST`, limit `4`, period `60` seconds. It stops anyone firing many requests in a few seconds. The helper still works without it.
6. Copy the worker's address. It looks like `https://lusc-club-ai.your-name.workers.dev`.

### 14c. Add the key to the helper

1. On the worker, open the **Settings** tab. Under **Runtime variables and secrets**, tap **+ Add variable**.
2. **Key:** `ANTHROPIC_API_KEY`. **Value:** paste the key from 14a. Tick the **Secret** box at the end of the Value line, so nobody can read the key back. Tap **Add 1 variable and deploy**.
3. Open the worker's address in a browser. It should show `"ok":true`.

### 14d. Switch it on in the website

1. On the site, open **Admin**, then the **Club AI** card.
2. Paste the worker's address into **Helper address**.
3. Choose the limits, or leave them empty. There are three: requests a day for each coach (up to 500), for the whole club a day (up to 5,000), and for the whole club a month (up to 100,000). An empty box means **No limit set**, and that's how they start.
4. Tick **Switch Club AI on for coaches** and tap **Save**, then **Check the helper**.

**With no limit set,** the monthly spend limit in the Claude Console (14a) is the only cap on what the club pays, so set that first. Each person can still send only 4 requests a minute, because of the helper's `BURST` limit. If `BURST` isn't connected to the worker, the helper falls back to the highest limits (500 a coach a day, 5,000 for the club a day, 100,000 a month), and **Check the helper** says so.

**Updating the helper.** When the site's files change the helper, paste the new `worker/club-ai-worker.js` in the same way as 14b step 4: open the worker, tap **Edit code**, select everything, paste and tap **Deploy**. The key and bindings stay as they are. If **Check the helper** says it's an older version, do this. If you've set up 14f, Cloudflare does this for you.

### 14e (optional). Get every video from a YouTube playlist

Without this, **Add a YouTube playlist** gets the 15 newest videos in a playlist. A free YouTube key lets the helper get up to 200. It costs nothing, and the key can only read public YouTube information.

1. Go to console.cloud.google.com and sign in. At the top, pick the project `lusc-club-hub` (the Firebase project).
2. In the search bar, type **YouTube Data API v3**, open it and tap **Enable**.
3. Open **Credentials**, tap **+ Create credentials**, then **API key**. Copy the key.
4. Tap the key's name to edit it. Under **API restrictions**, pick **Restrict key** and tick only **YouTube Data API v3**. Tap **Save**.
5. In Cloudflare, open the `lusc-club-ai` worker, then **Settings**, then **Runtime variables and secrets**, and tap **+ Add variable**. **Key:** `YOUTUBE_API_KEY`. **Value:** paste the key. Tick **Secret**, then tap **Add 1 variable and deploy**.

The playlist feature works whether Club AI is switched on or off, and reading a playlist doesn't count towards the AI limits.

**To switch it off:** untick the box on the Admin page and tap **Save**. **To change the key:** make a new key, replace the `ANTHROPIC_API_KEY` secret in Cloudflare, then delete the old key in the Anthropic console.

---

### 14f (optional). Let Cloudflare update the helper by itself

Once this is set up, whenever `worker/club-ai-worker.js` changes on GitHub, Cloudflare puts the new version live within a minute or two. You never paste helper code again. The file `worker/wrangler.toml` tells Cloudflare the helper's name and storage. The club's key stays a secret in Cloudflare and isn't touched.

1. In Cloudflare, open **Workers & Pages**, then `lusc-club-ai`, then **Settings**.
2. Scroll to **Builds**. Next to **Git repository**, tap **GitHub**.
3. GitHub asks you to install the Cloudflare app. Choose your GitHub account, pick **Only select repositories**, choose `club-hub`, then tap **Install & Authorize**.
4. Back in Cloudflare, pick the repository `club-hub` and the branch `main`.
5. Leave **Build command** empty. Set **Deploy command** to `npx wrangler deploy`. Set **Root directory** (sometimes under **Advanced settings**) to `/worker`.
6. Tap **Connect**. Under **Deployments** or **Builds** you'll see each update, with a green tick when it's live.

If a build ever fails, the helper that was already live keeps working. Open the build to read why.

## Troubleshooting

- **The site shows a yellow PREVIEW bar:** config.js still has a `PASTE_` value in the `firebaseConfig` part. Fix it on GitHub (Part 12).
- **The site address shows "404":** GitHub Pages isn't on yet, or the folder isn't set to **/docs** (Part 6d). Also check the files on GitHub start with `docs/` (Part 6c).
- **Sign-in says the domain isn't authorised:** add your `….github.io` address in Firebase (Part 7).
- **A coach can't see Edit buttons:** check you approved them in Admin, and that they picked the right team.
- **A family is stuck on "Almost there":** their team's coach or you need to approve them on the **Families** page. If they picked the wrong team, they can change it on that waiting page.
- **A pre-approved family still had to wait:** the email they signed in with is different from the one on the list (for example a work email), or they used Microsoft sign-in. Approve them on the **Families** page.
- **The Families page says a database index is needed:** click the link in the message, then **Save** (or **Create index**) in Firebase. Wait a few minutes and try again.
- **"Missing or insufficient permissions":** the security rules weren't pasted and published (Part 5 steps 6 to 10), or the person isn't approved yet.
- **A change to a website file doesn't show:** wait two minutes, then close and reopen the page. You can watch GitHub's progress on the repository's **Actions** tab.
- **Sign-in pop-up doesn't appear on a phone:** allow pop-ups for the site, then try again.
- **"You've signed in before with the other button":** that person used Google one time and Microsoft another time with the same email address. They should use the button they used first.
- **Something else:** take a screenshot and send it to me in the chat.

---

## What the site stores, and where

**In the GitHub repository (public: anyone can read it):**
- The website's own files and the club photos. Nothing that coaches or parents write goes here.

**In the club's database (Firestore, private: only signed-in club members can read it):**
- For each person: whether they're a parent, coach or admin; which team they picked; and, for coaches and admins only, the name they typed.
- For a family waiting for approval: the email they signed in with, so their coach can recognise them. It's deleted when they're approved. If they're turned down, their whole request is deleted.
- Pre-approved emails, and the team each one is for. Each is deleted when that family first signs in and joins, or when a coach or you remove it, or when you delete that team.
- Teams: team name, year, whether it's retired, and, for a team copied into a new season, which team it came from and the account that copied it.
- Each team's Team Foundations (formations, player areas, set pieces and videos) and weekly posts. Coaches' names aren't saved with them.
- The coaches' drills and session plans library: each item's text and the sign-in ID of the coach who added it, so only they (or you) can change it.
- Whether a team's Team Foundations are shared as a template for its year.
- The skills video list, each person's own video ratings (so they can change their mind), and a running count of Good / OK / Not useful on each video.
- Each team's Train at home playlists: the name, skill, words and links the coach typed or said. Only that team's coaches and approved parents, and you, can read them.
- Children's first names, only where a coach has typed one against a position, kept in a separate record for each team (`lineup`) that only that team's coaches and parents, and you, can read. No ages, photos or contact details for children. Approved parents' names and emails aren't stored, so the Admin page shows parent counts per team, not a list.

**Kept only in a coach's own browser:** which getting-started steps they skipped, and whether they hid the guide. Also a coach's own Claude, ChatGPT or Gemini API key, if they add one in AI settings. It isn't sent to the club's database, and the coach can remove it in AI settings.

**Club AI settings (in the club's database):** whether Club AI is on, the helper's address and the daily and monthly limits. Only you can change them. The club's key is never stored here.

**In the Club AI helper on Cloudflare (if you set it up):** the club's Anthropic key, as a secret only you can replace, a count of each coach's requests for today and yesterday, by their sign-in ID, and the club's count for the month. The daily counts delete themselves after two days, and the monthly count after 40. To remove children's names, the helper reads the coach's own team records with the coach's own sign-in, uses them for that one request, and keeps nothing. If you add a YouTube key (Part 14e), it's kept there as a secret too. When a coach adds a playlist, the helper passes only the playlist's video IDs and titles back to that coach. It keeps nothing.

**Kept by Google's Firebase sign-in service (not in the club database):** each signed-in person's email address, the name and photo on their Google or Microsoft account, and when they last signed in. You can see this list in Firebase console > Authentication > Users. Firebase needs it to let people sign in.

**Who can do what:** only approved members (parents once their coach or you approve them, or straight away if pre-approved; coaches once you approve them) can read plans, weekly posts and videos. Approved coaches can change their own team's plan and weekly posts, add or edit library videos, and approve, turn down or pre-approve families for their own team. Approved coaches can also copy their own team into a new season. Only you (the admin) can add, retire or delete teams, edit any team, approve or remove coaches, and look after families on every team.

## Known limits of this version

- The website's code and photos are public on GitHub, as above. The club's content isn't.
- Once a family is approved, they can read every team's plan, not just their own. Children's names on positions and Train at home playlists are the exceptions: only that team's families and coaches can see those. Only approve emails you recognise, and only approve coaches you know.
- A waiting family's email is visible to their team's coach and to you until they're approved.
- There's no history of content changes, so a deleted plan or post can't be brought back.
- A coach can be on several teams, and each team can have up to 5 coaches. The site checks the limit of 5 when you approve a coach; the database rules don't count coaches.
- Video links open on YouTube, Facebook or Instagram. YouTube videos also play inside the site.
- With their own Claude key, the AI features load Anthropic's code library from esm.sh when a coach first asks the AI. If that service is down, the copy and paste option still works. Anyone who can use a coach's computer could use a key saved in that browser, so coaches should only save a key on their own device.
- The AI name check, and the check on Train at home playlists, can only find names saved against a position. If a coach types or says another child's name that isn't saved on a position, it isn't recognised. The AI box reminds coaches not to use children's names.
- A technically minded member could nudge a video's rating count by one at a time without a matching rating. That's fine for a club site.
