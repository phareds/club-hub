// PREVIEW backend: made-up sample data and pretend sign-in, kept only in
// this browser tab. Used automatically until real Firebase settings are
// pasted into js/config.js. Nothing here goes online.
import { todayStr, mondayOf, addDays } from "./util.js";

export const isPreview = true;

const yr = new Date().getFullYear();
const wk = mondayOf(todayStr());
const now = Math.floor(Date.now() / 1000);
const yt = (q) => "https://www.youtube.com/results?search_query=" + encodeURIComponent(q);

function sampleData() {
  return {
    setup: { adminUid: "u-admin" },
    teams: {
      t1: { name: "U10 Lions", year: yr },
      t2: { name: "U10 Tigers", year: yr },
      t3: { name: "U9 Eagles", year: yr },
      t4: { name: "U9 Lions", year: yr - 1, retired: true },
      t5: { name: "U8 Lions", year: yr - 1 },
    },
    users: {
      "u-admin": { role: "admin", status: "approved", teamId: "t1", name: "Coach Alex (admin)" },
      "u-coach": { role: "coach", status: "approved", teamId: "t2", teamIds: ["t2", "t3"], name: "Coach Sam" },
      "u-coach2": { role: "coach", status: "approved", teamId: "t1", teamIds: ["t1"], pendingTeamIds: ["t2"], name: "Coach Pat" },
      "u-pending": { role: "coach", status: "pending", teamId: "t3", name: "Coach Jordan" },
      "u-parent": { role: "parent", status: "approved", teamId: "t1" },
      "u-p2": { role: "parent", status: "approved", teamId: "t1" },
      "u-p3": { role: "parent", status: "approved", teamId: "t2" },
      "u-wait": { role: "parent", status: "pending", teamId: "t1", email: "riley.family@example.com" },
      "u-wait2": { role: "parent", status: "pending", teamId: "t2", email: "kim.family@example.com" },
    },
    invites: {
      "jo.family@example.com": { teamId: "t1" },
    },
    plans: {
      t1: {
        template: true,
        outline: "Week 1: Ball mastery. Lots of touches and fun games.\nWeek 2: Dribbling. Keep the ball close and look up.\nWeek 3: Passing. Inside of the foot, then move.\nWeek 4: First touch. Control it away from pressure.\nWeek 5: Shooting. Hit the target from different angles.\nWeek 6: Defending. Stay on your feet and be patient.",
        message: "Welcome to the U10 Lions! This season is all about confidence on the ball, having fun and playing as a team. Every child gets equal game time.",
        goals: "• Every player comfortable using both feet\n• Look up before passing\n• Try a shot whenever we're in range\n• Cheer each other on, win or lose",
        parentTips: "Ten minutes in the backyard two or three times a week makes a big difference. Each week we'll post a focus and a few clips to try at home together. Please bring water, shin pads and a size 4 ball.",
        format: "7v7",
        formations: [
          {
            name: "Our usual shape", formation: "2-3-1",
            notes: "What we play most weeks. Two at the back, three in midfield, one up front.",
            // A video the coaches made, beside the club's own video for the 2-3-1 (see films.js).
            films: [{"v":1,"id":"lionslow1","title":"Defending in a low block","where":"Defending in a low block","format":"7v7","formation":"2-3-1","scenes":[{"tag":"Without the ball","head":"Our low block","sub":"Drop deep \u00b7 close together","say":"When the other team is on top, we drop into our low block. Everyone gets back behind the ball, close together, in front of our goal.","cam":[50,30,1.2],"pos":{"l0p0":[38,14],"l0p1":[62,14],"l1p0":[20,20],"l1p1":[50,24],"l1p2":[80,20],"l2p0":[50,40],"ol0p0":[68,58],"ol0p1":[32,58],"ol1p0":[80,36],"ol1p1":[50,44],"ol1p2":[20,36],"ol2p0":[50,24]},"ball":"ol1p1","zones":[{"r":[12,8,88,30],"t":"good","label":"Our block"}],"moves":true,"areas":true},{"tag":"The back four","head":"No diving in","sub":"Stay on your feet \u00b7 be patient","say":"Our two defenders and the wide midfielders make a back four. Nobody dives in. Stay on your feet and wait for their mistake.","cam":[50,20,1.6],"hi":["l0p0","l0p1","l1p0","l1p2"]},{"tag":"Ball out wide","head":"Slide across","sub":"Shift together \u00b7 close the middle","say":"When they pass it wide, the whole block slides across together. The far side tucks in, so the middle stays shut.","cam":[36,26,1.3],"pos":{"l0p0":[30,14],"l0p1":[52,14],"l1p0":[14,20],"l1p1":[40,24],"l1p2":[62,20],"l2p0":[44,40]},"ball":"ol1p2","hi":["l1p0"],"tags":{"l1p0":"Shows them out"},"arrows":[{"k":"pass","a":"ol1p1","b":"ol1p2"}],"moves":true,"areas":true},{"tag":"The mistake","head":"Chasing the ball","sub":"One goes \u00b7 a gap opens","say":"The mistake is one player chasing the ball on their own. That pulls them out of the block and leaves a gap behind them.","cam":[36,26,1.3],"ball":"ol2p0","bad":["l1p1"],"tags":{"l1p1":"Chased it"},"arrows":[{"k":"run","a":"l1p1","b":[26,36]},{"k":"pass","a":"ol1p2","b":"ol2p0"}],"zones":[{"r":[34,18,62,32],"t":"bad","label":"Gap"}]},{"tag":"Win it","head":"Then go","sub":"Look forward \u00b7 striker is free","say":"When we win it, look forward straight away. Our striker stayed up the pitch, so a quick pass starts our counter-attack.","cam":[50,36,1.1],"reset":true,"pos":{"l0p0":[34,14],"l0p1":[60,14],"l1p0":[16,22],"l1p1":[44,24],"l1p2":[70,22],"l2p0":[54,48]},"ball":"l2p0","hi":["l2p0"],"tags":{"l2p0":"Free"},"arrows":[{"k":"pass","a":"l1p1","b":"l2p0"}],"moves":true}]}],
            roles: {
              gk: { name: "", text: "Talk to your defenders and tell them where to go. Use your hands in the box, then look for a quick roll to a full-back. When we have the ball, step up to the edge of the box so you're our extra passer." },
              l0p0: { name: "", text: "Stay goal side of their winger when they have the ball. When we win it, get wide by the touchline so the keeper or midfield can find you. Don't dribble across our own box." },
              l0p1: { name: "", text: "Same as the left back on the other side. You're the last line with the keeper, so if both backs go forward, one of you always stays." },
              l1p0: { name: "", text: "Work up and down the left side. Help the left back when we defend and get to the edge of their box when we attack." },
              l1p1: { name: "", text: "You're the link. Always show for the ball between the defenders, turn and look forward. When we lose the ball, get back in front of our defenders first." },
              l1p2: { name: "", text: "Work up and down the right side. Help the right back when we defend and get to the edge of their box when we attack." },
              l2p0: { name: "", text: "Be the first defender: chase their defenders so they rush passes. When we have it, stay on the shoulder of the last defender and shoot whenever you get a chance." },
            },
            cells: {
              "0-0": { p: { l0p0: [12, 14], l1p0: [16, 38] }, z: { l0p0: [0, 2, 30, 30], l1p0: [0, 24, 34, 54] } },
              "1-1": { p: {}, z: { l1p1: [28, 30, 72, 66] } },
            },
            rowNotes: [
              "Stay calm and pass out. Midfielders come short to help. If it's too crowded, play it down the line, not across our goal.",
              "Look forward first. Wingers stay wide, striker stays high so we have space to pass into.",
              "Get people into the box: striker near post, far-side winger far post, centre mid at the edge. Defenders hold at halfway.",
            ],
          },
          {
            name: "Holding a lead", formation: "3-2-1",
            notes: "When we're ahead late in a game: an extra player at the back and the midfield stays in front of them.",
            roles: {}, cells: {}, rowNotes: ["", "", ""],
          },
        ],
        setPlays: [
          { id: "sp1", type: "cornerFor", title: "Near-post corner", notes: "Right mid takes it from the right, left mid from the left. Striker runs to the near post, centre mid waits at the edge of the box for any clearance. Both backs stay at halfway.", shape: {}, ball: [98, 99], target: [60, 92], form: 0 },
          { id: "sp4", type: "cornerFor", title: "Short corner", notes: "Left mid plays it short to the centre mid, who crosses from the edge of the box. Use this when their tall players crowd the goal.", shape: { l1p0: [8, 92], l1p1: [22, 86], l2p0: [55, 92] }, ball: [2, 99], target: [22, 86], form: 0 },
          { id: "sp2", type: "cornerAgainst", title: "Defending corners", notes: "Everyone back. Keeper on the goal line, one player on each post, the rest mark space in the box. Striker stays at the edge of the box ready to break.", shape: { l0p0: [40, 3], l0p1: [60, 3], l1p0: [36, 12], l1p1: [50, 13], l1p2: [64, 12], l2p0: [50, 30] }, ball: [98, 1], target: null, form: 0 },
          { id: "sp3", type: "freeKickFor", title: "Free kick near their box", notes: "Centre mid takes it. If we're close enough, shoot low at the far post. Striker and wingers follow it in for the rebound.", shape: {}, ball: [55, 76], target: [40, 98], form: 0 },
        ],
        videos: [
          { title: "Search: how youth teams spread out when they have the ball", url: yt("youth soccer team shape spread out when we have the ball") },
          { title: "Search: defending corners for kids", url: yt("defending corners youth soccer") },
        ],
      },
    },
    homes: {
      t1: {
        h1: { title: "Ball mastery at home", skill: "ballMastery", order: 0, intro: "Ten minutes a day, two or three times a week. Use a size 4 ball and a bit of space in the backyard.", items: [
          { title: "Toe taps and sole rolls", url: yt("toe taps sole rolls kids soccer"), note: "Watch for soft touches with the bottom of the foot, and keep your eyes up between touches." },
          { title: "Inside-outside dribbling", url: yt("inside outside dribbling drill kids"), note: "Use both feet. Small touches, and keep the ball close." },
        ] },
      },
    },
    weeks: {
      t1: {
        w1: { weekOf: wk, title: "Shooting, then passing", skill: "shooting", sessions: [
          { name: "Tuesday", focus: "Shooting with the laces", skill: "shooting", notes: "Toe pointed down, knee over the ball, aim low into the corners." },
          { name: "Thursday", focus: "Pass and move", skill: "passing", notes: "After you pass, move into a new space so you can get it back." },
        ], notes: "At home: set up two shoes as a goal and take 10 shots with each foot.", links: [
          { title: "Shooting technique for kids (sample search)", url: yt("shooting technique for kids soccer") },
          { title: "Club Instagram (sample link)", url: "https://www.instagram.com/" },
        ] },
        w2: { weekOf: addDays(wk, -7), title: "Passing with the inside of the foot", skill: "passing", notes: "Lock the ankle, plant foot next to the ball, follow through to your target.", links: [
          { title: "Inside-foot passing drills (sample search)", url: yt("inside of the foot passing drill kids") },
        ] },
        w3: { weekOf: addDays(wk, 7), title: "Dribbling and turns", skill: "dribbling", notes: "Coming up next week: the drag-back and the inside hook turn.", links: [] },
      },
      t2: {
        w4: { weekOf: wk, title: "Ball mastery", skill: "ballMastery", notes: "Toe taps, sole rolls and boxes. Little and often!", links: [
          { title: "Ball mastery routine (sample search)", url: yt("ball mastery routine kids") },
        ] },
      },
    },
    // A sample flag, so the review list has something in it when you view the preview as the administrator.
    videoFlags: {
      "v5_u-parent": { videoId: "v5", by: "u-parent", reason: "broken", note: "The link opens a search page, not one video.", at: { seconds: now - 3600 } },
    },
    hiddenVideos: {},
    videos: {
      v1: { title: "Toe taps and sole rolls", url: yt("toe taps sole rolls ball mastery kids"), skill: "ballMastery", level: "beginner", description: "Two minutes a day. Stay on the balls of your feet.", good: 9, ok: 2, notUseful: 0 },
      v2: { title: "Ball mastery: 20 touches challenge", url: yt("ball mastery 20 touches challenge"), skill: "ballMastery", level: "all", description: "Combine inside, outside and sole touches.", good: 5, ok: 3, notUseful: 1 },
      v3: { title: "Laces shot at home", url: yt("how to shoot with laces kids"), skill: "shooting", level: "beginner", description: "Toe pointed down, knee over the ball.", good: 7, ok: 1, notUseful: 0 },
      v4: { title: "Finishing in the corners", url: yt("finishing drills corners kids soccer"), skill: "shooting", level: "intermediate", who: "team", description: "Pick a corner before you shoot.", good: 3, ok: 2, notUseful: 2 },
      v5: { title: "Volleys for confident players", url: yt("volley technique youth soccer"), skill: "shooting", level: "advanced", description: "", good: 1, ok: 1, notUseful: 0 },
      v6: { title: "Wall passing", url: yt("wall passing drill kids soccer"), skill: "passing", level: "beginner", who: "solo", description: "A wall or a fence makes the perfect training partner.", good: 6, ok: 0, notUseful: 0 },
      v7: { title: "First touch away from pressure", url: yt("first touch drill youth soccer"), skill: "firstTouch", level: "intermediate", description: "", good: 2, ok: 2, notUseful: 0 },
      v8: { title: "Cone dribbling slalom", url: yt("cone dribbling slalom kids"), skill: "dribbling", level: "beginner", description: "Small touches, head up between cones.", good: 4, ok: 1, notUseful: 0 },
      v9: { title: "Keeper: catching the ball (Facebook sample)", url: "https://www.facebook.com/", skill: "goalkeeping", level: "beginner", description: "Make a W with your hands.", good: 0, ok: 1, notUseful: 1 },
    },
    myRatings: { "u-parent": { v1: "good" } },
    // Optional features the administrator switches on in Club settings. The noticeboard and matches start off.
    // Matches and Celebrations start off on the real site; they are on here so the preview shows them.
    features: { noticeboard: false, matches: true, celebrate: true },
    // Celebrations for the U10 Lions: made-up first names and days only (never a year of birth).
    cheers: {
      t1: {
        c1: { kind: "birthday", name: "Mia", md: todayStr().slice(5) },
        c2: { kind: "birthday", name: "Leo", md: addDays(todayStr(), 9).slice(5) },
        c3: { kind: "birthday", name: "Ava", md: addDays(todayStr(), 45).slice(5) },
        c4: { kind: "birthday", name: "Noah", md: addDays(todayStr(), 200).slice(5) },
        c5: { kind: "award", date: addDays(wk, -2), award: "potm", title: "", who: "Leo", note: "Never stopped running and won the ball back three times in the second half." },
        c6: { kind: "award", date: addDays(wk, -9), award: "spirit", title: "", who: "Ava", note: "First to help a teammate up every time." },
        c7: { kind: "milestone", date: addDays(wk, -2), title: "Our first win of the season", who: "", note: "3 to 2 against Heidelberg United. Every player touched the ball in the build-up to the winner." },
        c8: { kind: "milestone", date: addDays(wk, -9), title: "First goal at this club", who: "Noah", note: "" },
        g1: { kind: "goal", date: addDays(wk, -20), title: "Keep a clean sheet", note: "Everyone defends, even the strikers.", hits: [{ date: addDays(wk, -9), vs: "Northcote City U10", note: "" }] },
        g2: { kind: "goal", date: addDays(wk, -20), title: "Two different scorers", note: "", hits: [{ date: addDays(wk, -2), vs: "Heidelberg United U10", note: "Leo and Ava both scored." }, { date: addDays(wk, -9), vs: "Northcote City U10", note: "" }] },
        g3: { kind: "goal", date: addDays(wk, -6), title: "Five passes before a shot", note: "Keep the ball and be patient.", hits: [] },
      },
      // The other two teams Coach Sam looks after, so every sample team has celebrations to show.
      t2: {
        c1: { kind: "birthday", name: "Zara", md: addDays(todayStr(), 2).slice(5) },
        c2: { kind: "birthday", name: "Oliver", md: addDays(todayStr(), 16).slice(5) },
        c3: { kind: "birthday", name: "Isla", md: addDays(todayStr(), 74).slice(5) },
        c4: { kind: "birthday", name: "Jack", md: addDays(todayStr(), -20).slice(5) },
        c5: { kind: "award", date: addDays(wk, -2), award: "potm", title: "", who: "Zara", note: "Two saves from one-on-ones and a great throw to start the attack." },
        c6: { kind: "award", date: addDays(wk, -9), award: "improved", title: "", who: "Oliver", note: "Now checks his shoulder before every first touch." },
        c7: { kind: "milestone", date: addDays(wk, -2), title: "Five games unbeaten", who: "", note: "" },
        g1: { kind: "goal", date: addDays(wk, -20), title: "Win the ball back in their half", note: "Press together, straight after we lose it.", hits: [{ date: addDays(wk, -2), vs: "Reservoir Rangers U10", note: "" }, { date: addDays(wk, -9), vs: "Preston Lions U10", note: "" }] },
        g2: { kind: "goal", date: addDays(wk, -20), title: "Score from a corner or free kick", note: "", hits: [] },
      },
      t3: {
        c1: { kind: "birthday", name: "Ruby", md: addDays(todayStr(), 5).slice(5) },
        c2: { kind: "birthday", name: "Henry", md: addDays(todayStr(), 33).slice(5) },
        c3: { kind: "birthday", name: "Mila", md: addDays(todayStr(), 120).slice(5) },
        c4: { kind: "award", date: addDays(wk, -2), award: "spirit", title: "", who: "Henry", note: "Kept smiling and kept talking even when we were behind." },
        c5: { kind: "award", date: addDays(wk, -2), award: "coach", title: "", who: "Ruby", note: "Tried the new turn from training in the match." },
        c6: { kind: "milestone", date: addDays(wk, -9), title: "Everyone has had a turn in goal", who: "", note: "" },
        g1: { kind: "goal", date: addDays(wk, -20), title: "Three different scorers", note: "", hits: [{ date: addDays(wk, -9), vs: "Thornbury Athletic U9", note: "Ruby, Henry and Mila." }] },
        g2: { kind: "goal", date: addDays(wk, -20), title: "Everyone touches the ball in the build-up to a goal", note: "", hits: [] },
      },
    },
    // Calendar events for the U10 Lions (only that team's coaches and families see them).
    events: {
      t1: {
        e1: { date: addDays(wk, 3), time: "17:30", kind: "training", title: "Training moved to Thursday", place: "La Trobe University Sports Fields", note: "The usual Wednesday session moves this week." },
        e2: { date: addDays(wk, 13), time: "12:00", kind: "social", title: "End of season sausage sizzle", place: "Club rooms", note: "Families welcome. Please bring a plate to share." },
        e3: { date: addDays(wk, 6), time: "08:15", kind: "club", title: "Club photo day", place: "Club rooms", note: "Full home kit, and come 15 minutes before your match." },
        e4: { date: addDays(wk, 20), time: "", kind: "other", title: "No training: summer break", place: "", note: "Training starts again on Wednesday 13 January." },
      },
      t2: {
        e1: { date: addDays(wk, 2), time: "17:00", kind: "training", title: "Goalkeeper session", place: "La Trobe University Sports Fields", note: "For anyone who wants a turn in goal." },
        e2: { date: addDays(wk, 6), time: "08:15", kind: "club", title: "Club photo day", place: "Club rooms", note: "Full home kit." },
        e3: { date: addDays(wk, 13), time: "12:00", kind: "social", title: "Pizza and awards night", place: "Club rooms", note: "" },
      },
      t3: {
        e1: { date: addDays(wk, 6), time: "08:15", kind: "club", title: "Club photo day", place: "Club rooms", note: "Full home kit." },
        e2: { date: addDays(wk, 10), time: "17:30", kind: "social", title: "Water fight after training", place: "La Trobe University Sports Fields", note: "Bring a towel and a change of clothes." },
      },
    },
    ladders: { t1: { [yr - 1]: { url: "https://www.playhq.com/", note: "Sample link for last season" } } },
    board: {
      b1: { topic: "General", title: "Welcome to the coaches' noticeboard", body: "Ask for help, share what worked at training and post club news here. Only the club's coaches can see it.", pinned: true, createdBy: "u-admin", createdAt: now - 6 * 864e2,
        replies: { r1: { body: "Great idea. I'll post the drills that worked for my team.", createdBy: "u-coach2", createdAt: now - 5 * 864e2 } } },
      b2: { topic: "Drills", title: "Any good 1v1 games for U9s?", body: "My team loses the ball as soon as someone runs at them. Looking for fun 1v1 games that don't need much set-up.", pinned: false, createdBy: "u-coach", createdAt: now - 2 * 864e2,
        replies: { r2: { body: "Try Sharks and minnows from the drills library, then make the square smaller each round.", createdBy: "u-admin", createdAt: now - 864e2 } } },
      b3: { topic: "Sessions", title: "Wet weather session ideas", body: "If the fields are closed on Thursday, I'll run a 45 minute ball mastery session on the netball courts. Happy to share the plan.", pinned: false, createdBy: "u-coach2", createdAt: now - 3600, replies: {} },
    },
    matches: {
      t1: {
        m1: { date: addDays(wk, -9), time: "09:00", opponent: "Northcote City U10", homeAway: "home", ground: "La Trobe University Sports Fields", address: "Bundoora VIC", round: "Round 1", notes: "Please arrive 30 minutes early to warm up.", videos: [{ title: "Match video (sample link)", url: "https://www.youtube.com/results?search_query=u10+soccer+match" }] },
        m2: { date: addDays(wk, -2), time: "10:15", opponent: "Heidelberg United U10", homeAway: "away", ground: "Olympic Park", address: "Heidelberg West VIC", round: "Round 2", notes: "", videos: [] },
        m3: { date: addDays(wk, 5), time: "09:00", opponent: "Bundoora United U10", homeAway: "home", ground: "La Trobe University Sports Fields", address: "Bundoora VIC", round: "Round 3", notes: "Bring a white shirt in case of a colour clash.", videos: [] },
        m4: { date: addDays(wk, 12), time: "11:30", opponent: "Fawkner Blues U10", homeAway: "away", ground: "CB Smith Reserve", address: "Fawkner VIC", round: "Round 4", notes: "", videos: [] },
      },
      t2: {
        m1: { date: addDays(wk, -9), time: "10:30", opponent: "Preston Lions U10", homeAway: "away", ground: "Preston Reserve", address: "Preston VIC", round: "Round 1", notes: "", videos: [] },
        m2: { date: addDays(wk, -2), time: "09:00", opponent: "Reservoir Rangers U10", homeAway: "home", ground: "La Trobe University Sports Fields", address: "Bundoora VIC", round: "Round 2", notes: "", videos: [] },
        m3: { date: addDays(wk, 5), time: "11:15", opponent: "Eltham Redbacks U10", homeAway: "away", ground: "Eltham Lower Park", address: "Eltham VIC", round: "Round 3", notes: "Car pooling list is on the noticeboard.", videos: [] },
        m4: { date: addDays(wk, 12), time: "09:00", opponent: "Mill Park U10", homeAway: "home", ground: "La Trobe University Sports Fields", address: "Bundoora VIC", round: "Round 4", notes: "", videos: [] },
      },
      t3: {
        m1: { date: addDays(wk, -9), time: "09:00", opponent: "Thornbury Athletic U9", homeAway: "home", ground: "La Trobe University Sports Fields", address: "Bundoora VIC", round: "Round 1", notes: "", videos: [] },
        m2: { date: addDays(wk, 5), time: "10:00", opponent: "Greensborough U9", homeAway: "away", ground: "War Memorial Park", address: "Greensborough VIC", round: "Round 2", notes: "", videos: [] },
        m3: { date: addDays(wk, 12), time: "09:00", opponent: "Diamond Valley U9", homeAway: "home", ground: "La Trobe University Sports Fields", address: "Bundoora VIC", round: "Round 3", notes: "", videos: [] },
      },
    },
    library: {
      d1: { kind: "drill", title: "Gates passing game", skill: "passing", ages: ["U8", "U9", "U10"], minutes: 15, createdBy: "u-coach2", updatedAt: 3,
        setup: "20 x 20 metre area with 6 to 8 small cone gates. Players in pairs with one ball.",
        steps: "Pairs pass through as many gates as they can in one minute. Then add two defenders who try to block the gates.\nEasier: bigger gates. Harder: weaker foot only, or one touch.",
        points: "Look up before you pass. Pass with the inside of the foot. Move to a new gate after each pass.",
        board: "{\"v\":1,\"p\":\"grid\",\"num\":true,\"items\":[{\"i\":\"c1\",\"t\":\"cone\"},{\"i\":\"c2\",\"t\":\"cone\"},{\"i\":\"c3\",\"t\":\"cone\"},{\"i\":\"c4\",\"t\":\"cone\"},{\"i\":\"c5\",\"t\":\"cone\"},{\"i\":\"c6\",\"t\":\"cone\"},{\"i\":\"a1\",\"t\":\"a\"},{\"i\":\"a2\",\"t\":\"a\"},{\"i\":\"b1\",\"t\":\"b\"},{\"i\":\"ba1\",\"t\":\"ball\"}],\"steps\":[{\"at\":{\"c1\":[30,18],\"c2\":[30,26],\"c3\":[70,18],\"c4\":[70,26],\"c5\":[50,28],\"c6\":[50,37],\"a1\":[22,22],\"a2\":[40,22],\"ba1\":[23.6,23],\"b1\":[80,50]},\"ar\":[{\"k\":\"pass\",\"a\":[23.6,23],\"b\":[39,23]}]},{\"at\":{\"ba1\":[41.6,23]},\"ar\":[{\"k\":\"run\",\"a\":[22,22],\"b\":[57,43]}]},{\"at\":{\"a1\":[58,44]},\"ar\":[{\"k\":\"pass\",\"a\":[41.6,23],\"b\":[57,44]}]},{\"at\":{\"ba1\":[59.6,45]},\"ar\":[{\"k\":\"run\",\"a\":[80,50],\"b\":[67,41]}]},{\"at\":{\"b1\":[66,40]},\"ar\":[]}]}" },
      d2: { kind: "drill", title: "Sharks and minnows", skill: "ballMastery", ages: ["U7", "U8", "U9"], minutes: 10, createdBy: "u-admin", updatedAt: 2,
        setup: "15 x 15 metre square. Every minnow has a ball. One or two sharks without a ball.",
        steps: "Minnows dribble across the square without losing their ball. A minnow whose ball is kicked out becomes a shark.",
        points: "Keep the ball close. Use the sole to stop and turn away from a shark." },
      d3: { kind: "plan", title: "Passing and moving, 60 minutes", skill: "passing", ages: ["U10", "U11"], minutes: 60, createdBy: "u-coach2", updatedAt: 1,
        setup: "Half a pitch, 12 players, cones, bibs and 4 small goals.",
        steps: "Play (15 min): 4v4 games to small goals.\nPractice (20 min): gates passing game, then pass and move in triangles.\nPlay (20 min): 6v6, a goal counts double after five passes in a row.",
        points: "Pass and move straight away. Call your teammate's name." },
    },
  };
}

let db = sampleData();
let current = null; // uid of pretend user
let listener = () => {};
let nextId = 100;
const delay = (v) => new Promise((r) => setTimeout(() => r(v), 120));
const clone = (v) => JSON.parse(JSON.stringify(v));

export const PREVIEW_PEOPLE = [
  { key: "", label: "Signed out" },
  { key: "u-parent", label: "Parent (U10 Lions)" },
  { key: "u-coach", label: "Coach Sam (U10 Tigers and U9 Eagles)" },
  { key: "u-coach2", label: "Coach Pat (U10 Lions)" },
  { key: "u-pending", label: "Coach waiting for approval" },
  { key: "u-wait", label: "Parent waiting for approval" },
  { key: "u-admin", label: "Admin" },
  { key: "u-new", label: "New person (not registered)" },
];
// Pretend sign-in email for each pretend person (made-up addresses).
const EMAILS = { "u-new": "new.family@example.com", "u-wait": "riley.family@example.com", "u-wait2": "kim.family@example.com" };
const emailOf = (uid) => EMAILS[uid] || (uid ? uid.replace("u-", "") + "@example.com" : "");
export function previewSwitch(uid) {
  current = uid || null;
  listener(current ? { uid: current, displayName: "", email: emailOf(current) } : null);
}
export function previewReset() { db = sampleData(); previewSwitch(current); }

export function onAuth(cb) { listener = cb; setTimeout(() => cb(null), 0); }
export async function signIn() { previewSwitch("u-new"); }
export async function signOut() { previewSwitch(""); }

export const getSetup = async () => delay(clone(db.setup));
// Club AI settings. The preview has no helper, so it can't really ask the AI.
let aiConfig = null;
export const getAiConfig = async () => delay(aiConfig ? clone(aiConfig) : null);
export async function saveAiConfig({ enabled, url, coachDay = 0, clubDay = 0, clubMonth = 0 }) {
  if (db.users[current]?.role !== "admin") throw new Error("Only the administrator can change Club AI.");
  aiConfig = { enabled, url, coachDay, clubDay, clubMonth };
}
export const idToken = async () => (current ? "preview-token" : "");
export async function claimAdmin(name) { db.setup = { adminUid: current }; db.users[current] = { role: "admin", status: "approved", teamId: "", name }; }
export const getProfile = async (uid) => delay(db.users[uid] ? { uid, ...clone(db.users[uid]) } : null);
export async function createProfile({ role, teamId, name }) {
  if (role === "coach") { db.users[current] = { role, status: "pending", teamId, name }; return { status: "pending", teamId }; }
  const email = emailOf(current).toLowerCase();
  const inv = db.invites[email];
  if (inv) {
    db.users[current] = { role: "parent", status: "approved", teamId: inv.teamId };
    delete db.invites[email];
    return { status: "approved", teamId: inv.teamId, invited: true };
  }
  db.users[current] = { role: "parent", status: "pending", teamId, email: emailOf(current) };
  return { status: "pending", teamId };
}
export async function updateProfile(uid, patch) { Object.assign(db.users[uid], patch); }
export async function deleteProfile(uid) { delete db.users[uid]; delete db.myRatings[uid]; }
export const listCoaches = async () => delay(Object.entries(db.users).filter(([, u]) => u.role !== "parent").map(([uid, u]) => ({ uid, ...clone(u) })));
export const listWaitingParents = async (teamId) => delay(Object.entries(db.users)
  .filter(([, u]) => u.role === "parent" && u.status === "pending" && (!teamId || u.teamId === teamId))
  .map(([uid, u]) => ({ uid, teamId: u.teamId, email: u.email || "" })));
export async function approveParent(uid) { db.users[uid].status = "approved"; delete db.users[uid].email; }
export async function rejectParent(uid) { delete db.users[uid]; }
export const listInvites = async (teamId) => delay(Object.entries(db.invites)
  .filter(([, i]) => !teamId || i.teamId === teamId).map(([email, i]) => ({ email, teamId: i.teamId })));
export async function addInvite(email, teamId) {
  const e = email.trim().toLowerCase();
  if (db.invites[e]) throw new Error("That email is already on the list.");
  db.invites[e] = { teamId };
}
export async function removeInvite(email) { delete db.invites[email]; }
export const listUsers = async () => delay(Object.entries(db.users).map(([uid, u]) => ({ uid, ...clone(u) })));

export const listTeams = async () => delay(Object.entries(db.teams).map(([id, t]) => ({ id, ...clone(t) })));
export async function createTeam({ name, year }) { db.teams["t" + nextId++] = { name, year }; }
export async function setTeamRetired(id, retired) {
  db.teams[id].retired = !!retired;
  if (retired) for (const [e, i] of Object.entries(db.invites)) if (i.teamId === id) delete db.invites[e];
}
export async function copyTeam(fromId, { name, year, plan, weeks, moveMe }) {
  const id = "t" + nextId++, from = db.teams[fromId];
  db.teams[id] = { name, year, copiedFrom: fromId, createdBy: current };
  if (plan && db.plans[fromId]) db.plans[id] = clone(db.plans[fromId]);
  if (weeks && db.weeks[fromId]) {
    const shift = 364 * Math.max(0, year - from.year);
    db.weeks[id] = Object.fromEntries(Object.values(db.weeks[fromId]).map((w) => ["w" + nextId++, { ...clone(w), weekOf: addDays(w.weekOf, shift) }]));
  }
  if (moveMe) db.users[current].teamId = id;
  return id;
}
export async function changeTeam(teamId, { rejoin = false } = {}) {
  Object.assign(db.users[current], rejoin ? { teamId, status: "pending", email: emailOf(current) } : { teamId });
}
export async function deleteTeam(id) {
  delete (db.matches ||= {})[id]; delete (db.ladders ||= {})[id]; delete (db.cheers ||= {})[id]; delete (db.events ||= {})[id];
  delete db.teams[id]; delete db.plans[id]; delete db.weeks[id]; delete db.lineups[id]; delete (db.homes ||= {})[id];
  for (const [e, i] of Object.entries(db.invites)) if (i.teamId === id) delete db.invites[e];
}

export const getPlan = async (teamId) => delay(db.plans[teamId] ? clone(db.plans[teamId]) : null);
export async function savePlan(teamId, data) { db.plans[teamId] = clone(data); }
export const cleanLineup = (players) => (Array.isArray(players) ? players : []).slice(0, 4).map((m) => {
  const out = {};
  if (m && typeof m === "object") for (const [k, v] of Object.entries(m)) {
    const n = String(v ?? "").replace(/\s+/g, " ").trim().slice(0, 30);
    if (n && /^[a-z0-9_-]{1,20}$/i.test(k)) out[k] = n;
  }
  return out;
});
export const getLineup = async (teamId) => delay(cleanLineup((db.lineups ||= {})[teamId]));
export async function saveLineup(teamId, players) { (db.lineups ||= {})[teamId] = cleanLineup(players); }
export const listWeeks = async (teamId) => delay(Object.entries(db.weeks[teamId] || {}).map(([id, w]) => ({ id, ...clone(w) })));
export async function saveWeek(teamId, id, data) { (db.weeks[teamId] ||= {})[id || "w" + nextId++] = clone(data); }
export async function deleteWeek(teamId, id) { delete db.weeks[teamId][id]; }
const httpsOnly = (u) => { try { const x = new URL(String(u)); return x.protocol === "https:" ? x.href : ""; } catch { return ""; } };
const oneLine = (t, n) => String(t ?? "").replace(/\s+/g, " ").trim().slice(0, n);
export const cleanHome = (d) => ({
  title: oneLine(d?.title, 80), skill: typeof d?.skill === "string" ? d.skill : "",
  intro: String(d?.intro ?? "").trim().slice(0, 1500),
  items: (Array.isArray(d?.items) ? d.items : []).map((x) => ({ title: oneLine(x?.title, 120), url: httpsOnly(x?.url).slice(0, 500), note: String(x?.note ?? "").trim().slice(0, 1000) })).filter((x) => x.url).slice(0, 30),
  order: Number.isInteger(d?.order) && d.order >= 0 && d.order <= 999 ? d.order : 0,
});
export const listHome = async (teamId) => delay(Object.entries((db.homes ||= {})[teamId] || {}).map(([id, d]) => ({ id, ...cleanHome(clone(d)) })).filter((d) => d.title));
export async function saveHome(teamId, id, data) { ((db.homes ||= {})[teamId] ||= {})[id || "h" + nextId++] = cleanHome(clone(data)); }
export async function deleteHome(teamId, id) { delete ((db.homes ||= {})[teamId] || {})[id]; }

// The preview has no helper to read YouTube, so "Add a YouTube playlist" shows these made-up videos instead.
export const playlistSample = ["Toe taps and sole rolls for beginners", "5 dribbling moves to beat a defender", "How to strike the ball with your laces", "Goalkeeper diving technique for kids", "Bounce back from a mistake: a growth mindset for young players", "Passing triangles for U10s"]
  .map((title, i) => ({ id: `previewVid${i}`, title }));
export const previewPlaylist = async () => delay({ videos: playlistSample.map((v) => ({ ...v })), complete: true });
export const listVideos = async () => delay(Object.entries(db.videos).map(([id, v]) => ({ id, ...clone(v) })));
export async function saveVideo(id, data) {
  data = { ...data, who: ["solo", "team"].includes(data.who) ? data.who : "" };
  if (id) Object.assign(db.videos[id], data);
  else db.videos["v" + nextId++] = { ...clone(data), good: 0, ok: 0, notUseful: 0 };
}
export async function deleteVideo(id) { delete db.videos[id]; }
// Flagged videos: kept in this tab only, like everything else in the preview.
export async function flagVideo(videoId, reason, note = "") {
  if (!db.videos[videoId]) throw new Error("This video isn't in the Skills library any more.");
  (db.videoFlags ||= {})[`${videoId}_${current}`] = { videoId, by: current, reason, note: String(note).slice(0, 200), at: { seconds: Math.floor(Date.now() / 1000) } };
}
export const listMyFlags = async () => delay(Object.values(db.videoFlags || {}).filter((f) => f.by === current).map((f) => f.videoId));
const previewAdmin = () => { if (db.users[current]?.role !== "admin") throw new Error("Only the club administrator can do this."); };
export async function listFlags() {
  previewAdmin();
  return delay(Object.entries(db.videoFlags || {}).map(([id, f]) => ({ id, videoId: f.videoId, reason: f.reason, note: f.note, at: clone(f.at) })));
}
export async function listHiddenVideos() {
  previewAdmin();
  return delay(Object.entries(db.hiddenVideos || {}).map(([id, v]) => ({ id, ...clone(v) })));
}
export async function hideVideo(id, days) {
  previewAdmin();
  const v = db.videos[id]; if (!v) throw new Error("This video isn't in the Skills library any more.");
  const d = Math.min(30, Math.max(1, Math.round(days))), t = Math.floor(Date.now() / 1000);
  (db.hiddenVideos ||= {})[id] = { ...clone(v), hiddenAt: { seconds: t }, hiddenUntil: { seconds: t + d * 86400 - 60 } };
  delete db.videos[id];
}
export async function reinstateVideo(id, flagIds = []) {
  previewAdmin();
  const h = db.hiddenVideos?.[id];
  if (h) { const { hiddenAt, hiddenUntil, ...v } = h; db.videos[id] = v; delete db.hiddenVideos[id]; }
  for (const f of flagIds) delete db.videoFlags?.[f];
}
export async function removeVideo(id, flagIds = []) {
  previewAdmin();
  delete db.videos[id]; delete db.hiddenVideos?.[id];
  for (const f of flagIds) delete db.videoFlags?.[f];
}
export async function clearFlags(flagIds = []) { previewAdmin(); for (const f of flagIds) delete db.videoFlags?.[f]; }
// For trying the review list: pretend the 30 days are up for a hidden video.
export function previewAgeHidden(id) { const h = db.hiddenVideos?.[id]; if (h) h.hiddenUntil = { seconds: Math.floor(Date.now() / 1000) - 3600 }; }
export const getMyRatings = async () => delay(clone(db.myRatings[current] || {}));
export async function rateVideo(videoId, newValue, oldValue) {
  const v = db.videos[videoId];
  if (oldValue) v[oldValue] = Math.max(0, (v[oldValue] || 0) - 1);
  if (newValue) v[newValue] = (v[newValue] || 0) + 1;
  const mine = (db.myRatings[current] ||= {});
  if (newValue) mine[videoId] = newValue; else delete mine[videoId];
}

// ---------- drills and session plans ----------
export const listLibrary = async () => delay(Object.entries(db.library || {}).map(([id, x]) => ({ id, link: "", ages: [], minutes: 0, setup: "", steps: "", points: "", ...clone(x) })));
export async function saveLibraryItem(id, data) {
  const lib = (db.library ||= {});
  if (id) Object.assign(lib[id], clone(data), { updatedAt: Date.now() });
  else lib["l" + nextId++] = { ...clone(data), createdBy: current, updatedAt: Date.now() };
}
export async function deleteLibraryItem(id) { delete db.library[id]; }

// ---------- optional features (the administrator switches them on in Club settings) ----------
const bool = (v) => v === true;
export const getFeatures = async () => delay({ noticeboard: bool(db.features?.noticeboard), matches: bool(db.features?.matches), ladder: db.features?.ladder !== false, socialLinks: bool(db.features?.socialLinks), celebrate: bool(db.features?.celebrate) });
export async function saveFeatures({ noticeboard, matches, ladder, socialLinks, celebrate }) { db.features = { noticeboard: !!noticeboard, matches: !!matches, ladder: ladder !== false, socialLinks: !!socialLinks, celebrate: !!celebrate }; }
// ---------- a team's ladder links, one for each year (club members read; the team's coaches and the administrator change them) ----------
export const listLadders = async (teamId) => delay(Object.entries((db.ladders ||= {})[teamId] || {}).map(([year, l]) => ({ year: +year, ...clone(l) })));
export async function saveLadder(teamId, year, data) { ((db.ladders ||= {})[teamId] ||= {})[year] = clone(data); }
export async function deleteLadder(teamId, year) { delete ((db.ladders ||= {})[teamId] || {})[year]; }

// ---------- coaches' noticeboard (approved coaches and the administrator only) ----------
const postOut = (id, p) => ({ id, topic: String(p.topic || "General"), title: String(p.title || ""), body: String(p.body || ""), pinned: !!p.pinned,
  createdBy: String(p.createdBy || ""), createdAt: p.createdAt || 0, editedAt: p.editedAt || 0,
  replies: Object.entries(p.replies || {}).map(([rid, r]) => ({ id: rid, body: String(r.body || ""), createdBy: String(r.createdBy || ""), createdAt: r.createdAt || 0 })).sort((a, b) => a.createdAt - b.createdAt) });
export const listBoard = async () => delay(Object.entries(db.board || {}).map(([id, p]) => postOut(id, clone(p))));
export async function saveBoardPost(id, { topic, title, body, pinned }) {
  const board = (db.board ||= {});
  if (id) Object.assign(board[id], { topic, title, body, editedAt: Math.floor(Date.now() / 1000) });
  else board["b" + nextId++] = { topic, title, body, pinned: !!pinned, createdBy: current, createdAt: Math.floor(Date.now() / 1000), replies: {} };
}
export async function pinBoardPost(id, pinned) { db.board[id].pinned = !!pinned; }
export async function deleteBoardPost(id) { delete db.board[id]; }
export async function addBoardReply(postId, body) { (db.board[postId].replies ||= {})["r" + nextId++] = { body, createdBy: current, createdAt: Math.floor(Date.now() / 1000) }; }
export async function deleteBoardReply(postId, id) { delete db.board[postId]?.replies?.[id]; }

// ---------- a team's matches (club members read; the team's coaches and the administrator change them) ----------
export const listMatches = async (teamId) => delay(Object.entries((db.matches ||= {})[teamId] || {}).map(([id, m]) => ({ id, ...clone(m) })));
export async function saveMatch(teamId, id, data) { ((db.matches ||= {})[teamId] ||= {})[id || "m" + nextId++] = clone(data); }
export async function deleteMatch(teamId, id) { delete ((db.matches ||= {})[teamId] || {})[id]; }
// ---------- a team's celebrations: birthdays, milestones and awards (only this team's coaches and families, and the administrator, read them) ----------
const canSeeTeam = (teamId) => { const u = db.users[current]; return !!u && u.status === "approved" && (u.role === "admin" || u.teamId === teamId || (u.teamIds || []).includes(teamId)); };
export async function listCheers(teamId) {
  if (!canSeeTeam(teamId)) throw new Error("Missing or insufficient permissions.");
  return delay(Object.entries((db.cheers ||= {})[teamId] || {}).map(([id, c]) => ({ id, ...clone(c) })));
}
export async function saveCheer(teamId, id, data) { ((db.cheers ||= {})[teamId] ||= {})[id || "c" + nextId++] = clone(data); }
export async function deleteCheer(teamId, id) { delete ((db.cheers ||= {})[teamId] || {})[id]; }
// ---------- a team's calendar events (only this team's coaches and families, and the administrator, read them) ----------
export async function listEvents(teamId) {
  if (!canSeeTeam(teamId)) throw new Error("Missing or insufficient permissions.");
  return delay(Object.entries((db.events ||= {})[teamId] || {}).map(([id, e]) => ({ id, ...clone(e) })));
}
export async function saveEvent(teamId, id, data) { ((db.events ||= {})[teamId] ||= {})[id || "e" + nextId++] = clone(data); }
export async function deleteEvent(teamId, id) { delete ((db.events ||= {})[teamId] || {})[id]; }
