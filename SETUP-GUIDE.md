# LUSC Club Hub: step-by-step setup guide

This guide takes you from the downloaded files to a live website your coaches and parents can open on their phones. Follow the parts in order. Each step says exactly what to click or type. There are no commands to type: everything happens in your web browser. Allow about an hour the first time.

**How it fits together**

- **GitHub** holds the website's own files (the pages, code and club photos). Its free **GitHub Pages** service puts the site online and updates it by itself a minute or two after you change a file.
- **Google Firebase** handles sign-in (Google or Microsoft) and keeps the club's private database: who belongs to which team, coach and family approval, season plans, weekly posts, the skills video list and video ratings.
- Coaches edit the content on the site itself, and everyone sees the change straight away. Everyone signs in with Google (or Microsoft), and nobody needs a GitHub account except you.

**What it costs:** nothing. Firebase's free "Spark" plan needs no credit card. It includes sign-in for up to 50,000 people a month, and a database allowance of 50,000 reads and 20,000 writes a day. GitHub Pages is free for a public repository, with room for a 1 GB site and about 100 GB of visits a month. This site is about 1 MB.

**One thing to know first:** on GitHub's free plan the repository that holds the website must be **public**, so anyone who finds it can read the website's code and see the club photos. The club's content is not there: season plans, weekly posts and the video list live in the private database, and only signed-in, approved club members can read them. Even so, please keep children's names and personal details out of everything coaches write. The edit screens remind coaches of this.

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
3. You'll see a **First-time set-up** card. Type your name as parents should see it (for example "Coach Cuong") and click **Make me the administrator**.
4. The **Admin** page opens. Under **Teams**, add each team: type the name (for example `U10 Lions`), check the year, click **Add team**.
5. At the top of the Admin page, under **Your own team**, pick your team and click **Save**.

---

## Part 9. Bring in coaches and parents

Send everyone the website's address. On a phone they can use **Share > Add to Home Screen** so it opens like an app.

- **Parents:** sign in, choose **Parent / carer**, pick their team, tap **Join team**. They then wait until their team's coach or you let them in. The waiting page shows the email they signed in with, so they can tell their coach.
- **Coaches:** sign in, choose **Coach**, pick their team and type their name. They then wait for you.
- **You:** open **Admin**. Under **Coaches waiting for approval**, tap **Approve** (or **Reject**).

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

To remove a coach later, tap **Remove** next to their name in Admin. They can't read or change anything after that. To remove a team, tap **Delete** next to it in Admin; its season plan, weekly posts and pre-approved emails are deleted too.

### A new season

**Copying a team into the new year.** A coach opens their team page and taps **Copy to a new season**. They type the new team name (for example `U11 Lions`) and year, and choose what to bring across: the season plan (with formations and set pieces) and the weekly posts. Weekly posts move to the same week next year, so the coach only needs to adjust them. You can copy any team the same way.

- A coach can move straight to the new team, or untick **Move me to the new team now** to keep running this season while they get next season ready. They move later with the button on their home page.
- Families and coaches on the old team see a **Move to this team** button on their home page. Moving across this way doesn't need approving again.
- A family who picks a completely different team on the **Me** page waits for that team's coach to approve them, the same as when they joined.

**Retiring last year's teams.** In **Admin** > **Teams**, tap **Retire** next to a team once its season is over. A retired team stays readable, so families can still look back at it, but it's hidden from team lists and nobody new can join it. Its pre-approved emails are removed. Tap **Bring back** to undo this. Use **Delete** only if you want the team and everything in it gone for good.

**Viewing teams by year.** The **Teams** page and the Admin **Teams** list have a row of season buttons, so you can show one year at a time. Retired teams sit in a folded **Retired teams** list under each year.

---

## Part 10. How a coach edits content

Approved coaches see **Edit** and **+ Add** buttons for their own team. The admin can edit every team.

**Season plan**

1. Open **My team** and tap **Edit season plan** (or **Write season plan**).
2. Make the changes:
   - **General message:** type in the boxes.
   - **Formations:** pick the match format, then up to 4 formations. For each one, tap a square on the pitch to put the ball there, then drag players to where they should stand. Tap a player to show their area (the yellow box), and drag its corners to resize it.
   - **Set pieces:** under Attacking and Defending, tap **+ Add** for corners, free kicks or goal kicks (up to 4 variations each). Drag the players, the ball and the target circle. **⇄ Flip to the other side** swaps the drawing from left to right.
   - **Videos:** paste links and short titles.
3. Tap **Save** at the bottom.

Everyone sees the change straight away (they may need to reopen the page).

**Weekly post:** on **My team**, tap **+ Add a week** (or **Edit** on a week), fill it in and tap **Save**.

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
| training.jpg | Season plan pages | Night training, taken from a distance |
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

---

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
- Each team's season plan (formations, player areas, set pieces and videos) and weekly posts. Coaches' names aren't saved with them.
- The skills video list, each person's own video ratings (so they can change their mind), and a running count of Good / OK / Not useful on each video.
- Nothing about children: no names, ages, photos or contact details. Approved parents' names and emails aren't stored, so the Admin page shows parent counts per team, not a list.

**Kept by Google's Firebase sign-in service (not in the club database):** each signed-in person's email address, the name and photo on their Google or Microsoft account, and when they last signed in. You can see this list in Firebase console > Authentication > Users. Firebase needs it to let people sign in.

**Who can do what:** only approved members (parents once their coach or you approve them, or straight away if pre-approved; coaches once you approve them) can read plans, weekly posts and videos. Approved coaches can change their own team's plan and weekly posts, add or edit library videos, and approve, turn down or pre-approve families for their own team. Approved coaches can also copy their own team into a new season. Only you (the admin) can add, retire or delete teams, edit any team, approve or remove coaches, and look after families on every team.

## Known limits of this version

- The website's code and photos are public on GitHub, as above. The club's content isn't.
- Once a family is approved, they can read every team's plan, not just their own. Only approve emails you recognise, and only approve coaches you know.
- A waiting family's email is visible to their team's coach and to you until they're approved.
- There's no history of content changes, so a deleted plan or post can't be brought back.
- Each coach belongs to one team at a time. A coach getting next season's team ready can edit both until they move across.
- Video links open on YouTube, Facebook or Instagram. YouTube videos also play inside the site.
- A technically minded member could nudge a video's rating count by one at a time without a matching rating. That's fine for a club site.
