// Starter content for a new coach: Team Foundations, formations, set pieces and a block of
// weekly focus posts, picked by age group and level. Nothing is saved until a coach chooses
// to add it, and every word can be edited afterwards. Australian English, "practice" throughout.
import { setPlayType } from "./pitch.js";

// Club match formats by age (set by the club): U7 to U9 play 7v7, U10 to U12 play 9v9, U13 and up play 11v11.
export const AGE_GROUPS = ["U7", "U8", "U9", "U10", "U11", "U12", "U13", "U14", "U15", "U16", "U17", "U18"];
export const formatForAge = (age) => {
  const n = parseInt(String(age).replace(/\D/g, ""), 10);
  if (!n) return "7v7";
  return n <= 9 ? "7v7" : n <= 12 ? "9v9" : "11v11";
};
export const START_LEVELS = [
  { key: "beginner", label: "Beginners", text: "New to the game or to playing in a team. Lots of touches, simple ideas, plenty of fun." },
  { key: "intermediate", label: "Intermediate", text: "Comfortable on the ball. Ready to pass and move, use both feet and learn their positions." },
  { key: "advanced", label: "Advanced", text: "Confident players. Ready for playing out from the back, pressing together and quick decisions." },
  { key: "all", label: "All levels", text: "A mix of abilities. Starts simple and builds up through the season, with ideas from every level." },
];
const LEVEL_KEYS = ["beginner", "intermediate", "advanced"];
// "All levels" is for a team with a mix of abilities: formations and set pieces from the middle level,
// and session ideas from every level, simplest first, so the season builds up.
const baseLevel = (level) => (LEVEL_KEYS.includes(level) ? level : level === "all" ? "intermediate" : "beginner");
const levelsOf = (level) => (level === "all" ? LEVEL_KEYS : [baseLevel(level)]);
const ageNum = (age) => parseInt(String(age).replace(/\D/g, ""), 10) || 9;
const younger = (age) => ageNum(age) <= 9;

// ---------------- formations ----------------
const FORMATIONS = {
  "7v7": {
    beginner: [["Our usual shape", "2-3-1", "Two at the back, three in midfield, one up front. Simple to learn, and everyone gets on the ball."]],
    intermediate: [
      ["Our usual shape", "2-3-1", "Two at the back, three in midfield, one up front. Wide midfielders give us width when we have the ball."],
      ["Holding a lead", "3-2-1", "An extra player at the back late in a game, with the two midfielders staying in front of them."],
    ],
    advanced: [
      ["Our usual shape", "2-1-2-1", "A holding midfielder in front of the backs and two attacking midfielders behind the striker, which gives us more passing angles."],
      ["Playing it safe", "2-3-1", "A flatter midfield when the other team is pressing us hard or we need to protect a lead."],
    ],
  },
  "9v9": {
    beginner: [["Our usual shape", "3-3-2", "Three at the back, three in midfield, two up front. Every player has a partner nearby."]],
    intermediate: [
      ["Our usual shape", "3-2-3", "Two wingers and a striker up front, with two midfielders linking the play."],
      ["Holding a lead", "3-3-2", "A flatter, safer shape with three midfielders to protect the back three."],
    ],
    advanced: [
      ["Our usual shape", "2-3-2-1", "Two at the back, a midfield three, two attacking midfielders and a striker. Lots of triangles for passing."],
      ["Pressing high", "3-2-3", "Three forwards press their back line when they have the ball."],
    ],
  },
  "11v11": {
    beginner: [["Our usual shape", "4-4-2", "Two banks of four with two strikers. Clear jobs and easy to learn."]],
    intermediate: [
      ["Our usual shape", "4-3-3", "Wingers stay wide, the midfield three link the play, and the full-backs join in when we have the ball."],
      ["Holding a lead", "4-4-2", "Two compact banks of four, with the strikers ready to break."],
    ],
    advanced: [
      ["Our usual shape", "4-2-3-1", "Two holding midfielders protect the back four, and three attacking midfielders support the striker."],
      ["Pressing high", "4-3-3", "The front three press their defenders, and the midfield three squeeze up behind them."],
    ],
  },
};

// What each kind of position does, by level. Picked from the position's name.
const ROLE_TEXT = {
  gk: {
    beginner: "Stand in the middle of your goal and stay on your toes. Catch the ball with your hands in a W shape. When you have it, roll it to a defender out wide.",
    intermediate: "Talk to your defenders and tell them where to go. When we have the ball, step up to the edge of the box so you're an extra passer. Roll or pass it to a free defender quickly.",
    advanced: "You're our first attacker. Offer an angle for a back pass, play out to the free player, and switch the play if one side is crowded. Organise the defence on every set piece.",
  },
  back: {
    beginner: "Stay between their attacker and our goal. When we win the ball, pass it to a teammate. Don't dribble across our own box.",
    intermediate: "Stay goal side of your attacker. When we have the ball, spread wide and give the keeper an easy pass. Look forward before you play it.",
    advanced: "Defend as a line with the other backs and step up together. When we have the ball, split wide, receive on the back foot and play forward when you can.",
  },
  mid: {
    beginner: "Run up and down to help both ends. Ask for the ball, look up, then pass or dribble forward.",
    intermediate: "Show for the ball between their players. Take a look over your shoulder before it arrives so you know where to turn. When we lose it, get back in front of our defenders.",
    advanced: "Scan before you receive, take your first touch away from pressure, and keep the ball moving. When we lose it, press straight away for three seconds.",
  },
  wide: {
    beginner: "Stay near your touchline so we have lots of space. Run with the ball down the line and cross it into the middle.",
    intermediate: "Keep width when we have the ball. Take on your defender, cross early, or cut inside and shoot. Help your back when they attack your side.",
    advanced: "Hold the width, then time your run in behind. Look for the cut-back, attack the far post when the ball is on the other side, and lead the press on your side.",
  },
  forward: {
    beginner: "Stay up near their goal. Chase their defenders when they have the ball, and shoot whenever you get a chance.",
    intermediate: "Stay on the shoulder of the last defender. Make runs in behind, hold the ball up for midfield, and shoot early, low and in the corners.",
    advanced: "Lead the press and point where your teammates should go. Check away before you check to the ball, link play with one or two touches, and attack the near post on crosses.",
  },
};
const roleKind = (name) => {
  const n = name.toLowerCase();
  if (n === "goalkeeper") return "gk";
  if (n.includes("back")) return "back";
  if (n.includes("wing")) return "wide";
  if (n.includes("forward") || n === "striker") return "forward";
  if (/^(left|right) mid$/.test(n)) return "wide";
  return "mid";
};

// One note for each row of the ball grid, nearest our goal first. 3 rows for 7v7, 4 for 9v9 and 11v11.
const ROW_NOTES = {
  beginner: [
    "Stay calm and pass it out to a defender or midfielder. If it's too crowded, play it down the line, not across our goal.",
    "Look up and pass or dribble forward. Spread out so we have space.",
    "Get players into the box and shoot! Defenders wait near halfway.",
  ],
  intermediate: [
    "Play out from the back: backs split wide, midfielders come short to help. If they press us, go long down the line.",
    "Look forward first. Wide players stay wide, the striker stays high so we have space to pass into.",
    "Get people into the box: striker near post, far-side winger far post, a midfielder at the edge. Backs hold near halfway.",
  ],
  advanced: [
    "Build from the keeper. Backs on the edge of the box, a midfielder drops between them if they press with two.",
    "Find the free player between their lines. Switch the play if one side is crowded.",
    "Keep the ball and move it quickly. Overlap on the wing, look for the cut-back and arrive late at the edge of the box.",
  ],
};
const rowNotesFor = (level, n) => {
  const r = ROW_NOTES[baseLevel(level)];
  return n === 4 ? [r[0], r[1], "Get it to our forwards in the final third: play into feet or in behind.", r[2]] : r.slice(0, 3);
};

// ---------------- set pieces ----------------
const SET_PIECES = {
  beginner: [
    ["cornerFor", "Corner: everyone in the box", "Our best kicker takes it. Everyone except two defenders goes into the box. Aim for the space in front of the goal and follow it in."],
    ["cornerAgainst", "Defending corners", "Everyone back. One player on each post, the rest stand in front of the players they're marking. Clear the ball wide, not across our goal."],
    ["goalKickFor", "Our goal kick: pass it short", "Backs go wide to the edges of the box. The keeper passes to the free back, who looks forward."],
  ],
  intermediate: [
    ["cornerFor", "Near-post corner", "Striker runs to the near post, a midfielder waits at the edge of the box for any clearance. Two players stay back near halfway."],
    ["cornerAgainst", "Defending corners", "Keeper on the goal line, one player on the near post, the rest mark the space in the box. Our striker stays at the edge of the box ready to break."],
    ["freeKickFor", "Free kick near their box", "If we're close enough, shoot low at the far post. Everyone else follows the ball in for the rebound."],
    ["freeKickAgainst", "Defending a free kick", "Keeper calls how many in the wall. The wall stands still and doesn't turn away. Everyone else marks a player."],
    ["goalKickFor", "Our goal kick: play out", "Backs split wide, a midfielder comes short in the middle. If they press all three, the keeper goes long down the line."],
  ],
  advanced: [
    ["cornerFor", "Near-post flick", "Taker whips it to the near post. One runner flicks it on, the rest attack the far post. One player waits at the edge of the box."],
    ["cornerFor", "Short corner", "Play it short to a player who comes to the ball, then cross from a better angle while their players reset."],
    ["cornerAgainst", "Defending corners", "Mixed marking: three players guard the space in front of goal, the rest mark their best headers. Two stay up ready to counter."],
    ["freeKickFor", "Free kick: dummy run", "One player runs over the ball, the second shoots or plays it wide. The wall doesn't know who is taking it."],
    ["freeKickAgainst", "Defending a free kick", "Keeper sets the wall. One player stands at the end of the wall to block a short pass. The rest hold a high line and step up together."],
    ["goalKickFor", "Our goal kick: build out", "Backs on the edges of the box, a holding midfielder drops between them. Pass to the free player and play forward."],
    ["goalKickAgainst", "Their goal kick: press", "Our forwards mark their backs, midfield marks their midfielders. Force the keeper to kick long, then win the second ball."],
  ],
};

let spId = 0;
const newSp = ([type, title, notes], form = 0) => {
  const t = setPlayType(type);
  return { id: "st" + Date.now().toString(36) + (spId++), type: t.key, title, notes, shape: {}, ball: [...t.ball], target: t.target ? [...t.target] : null, form };
};

// ---------------- Team Foundations ----------------
export function buildPlan(age, level, { positionsOf, grid }) {
  const format = formatForAge(age);
  const young = younger(age);
  const lv = START_LEVELS.find((l) => l.key === level) || START_LEVELS[0];
  const bk = baseLevel(lv.key);
  const formations = (FORMATIONS[format][bk] || FORMATIONS[format].beginner).map(([name, formation, notes]) => {
    const roles = {};
    for (const pos of positionsOf(format, formation)) roles[pos.key] = { name: "", text: ROLE_TEXT[roleKind(pos.name)][bk] };
    return { name, formation, notes, roles, cells: {}, rowNotes: rowNotesFor(bk, grid(format)) };
  });
  const message = {
    beginner: `Welcome to the ${age}s! This season is about having fun, getting lots of touches on the ball and learning to play as a team. Every child gets equal game time, and we'll celebrate effort as much as goals.`,
    intermediate: `Welcome to the ${age}s! This season we'll build on what the players can already do: passing and moving, using both feet and understanding their positions. Every player gets a fair go in every position.`,
    advanced: `Welcome to the ${age}s! This season we'll challenge the players to make quick decisions, play out from the back and press together as a team, while keeping the fun at the heart of everything we do.`,
    all: `Welcome to the ${age}s! Our players have a mix of experience, so every session has an easier and a harder way to play, and the season builds from the basics to more challenging ideas. Every child gets a fair go, and we celebrate effort and improvement.`,
  }[lv.key];
  const goals = {
    beginner: "• Every player comfortable with the ball at their feet\n• Use both feet, even if one is still a bit wobbly\n• Spread out instead of all chasing the ball\n• Try a shot whenever we're in range\n• Cheer each other on, win or lose",
    intermediate: "• Pass and move: play it, then find a new space\n• Look over your shoulder before the ball arrives\n• Use your weaker foot in every session\n• Win the ball back within three seconds of losing it\n• Know what your position does when we have the ball and when we don't",
    advanced: "• Play out from the back with confidence\n• Scan before every touch and make the quick decision\n• Press together as a team for three seconds after we lose the ball\n• Be brave in 1v1s, attacking and defending\n• Control and pass balls in the air",
    all: "• Every player gets lots of touches, whatever their experience\n• Pass and move: play it, then find a new space\n• Use both feet in every session\n• Help each other: stronger players set up teammates\n• Cheer each other on, win or lose",
  }[lv.key];
  const parentTips = young
    ? "Ten minutes in the backyard two or three times a week makes a big difference. Each week we'll post a focus and a few clips to try at home together. Please bring water, shin pads and a ball to every session. On game day, cheer for everyone and leave the coaching to the coaches."
    : "A little practice between sessions makes a big difference: ten minutes of ball mastery or wall passing two or three times a week. Each week we'll post a focus and clips to try at home. Please bring water, shin pads and a ball, and on game day cheer for effort and leave the coaching to the coaches.";
  const setPlays = (SET_PIECES[bk] || SET_PIECES.beginner).map((s) => newSp(s, 0));
  return { message, goals, parentTips, format, formations, setPlays, videos: [] };
}

// ---------------- weekly focus ----------------
// Ten weeks that work through the five areas of the Club Development Philosophy, plus awareness.
// Each note has what we do at training and something to practice at home.
const WEEKS = {
  beginner: [
    ["ballMastery", "Ball mastery: lots of touches", "At training we're getting as many touches as we can: toe taps, sole rolls and little dribbles.", "Two minutes of toe taps and sole rolls a day, then try it with your other foot."],
    ["dribbling", "Dribbling with small touches", "Keep the ball close, use both feet and look up between touches.", "Set up a few shoes as cones and dribble in and out of them."],
    ["passing", "Passing with the inside of the foot", "Lock the ankle, plant your other foot next to the ball, and follow through to your target.", "Pass against a wall or fence ten times with each foot."],
    ["firstTouch", "Stopping the ball", "Cushion the ball with the inside of your foot or the sole so it stays close.", "Throw the ball against a wall and stop it with the inside of your foot."],
    ["shooting", "Shooting with the laces", "Toe pointed down, knee over the ball, aim low into the corners.", "Make a goal with two shoes and take ten shots with each foot."],
    ["defending", "Defending: stay on your feet", "Get between the attacker and our goal, stay on your toes, and wait for a heavy touch before you win it.", "Play a gentle 1v1 in the backyard: one attacks, one defends."],
    ["dribbling", "1v1: beat a player", "Run at the defender, then change speed or direction to get past.", "Practise a fake: pretend to go one way, then go the other."],
    ["fun", "Spread out and find space", "We're learning to spread out instead of all chasing the ball. Wide players stay wide.", "Ask your child: where did you find space at training this week?"],
    ["firstTouch", "Heads up: what can you see?", "Before the ball comes, take a quick look around. We ask: what did you see?", "Play catch, and call out a colour or number before each throw."],
    ["fun", "Fun games week", "A week of small-sided games so everyone can show off what they've learned.", "Play any game with a ball together. Have fun!"],
  ],
  intermediate: [
    ["ballMastery", "Ball mastery with both feet", "Inside, outside and sole touches in tight spaces, using the weaker foot as much as the strong one.", "Five minutes of ball mastery a day: two with the weaker foot only."],
    ["passing", "Pass and move", "After you pass, move into a new space so you can get it back.", "Pass against a wall, then take a step to the side before the next pass."],
    ["firstTouch", "Receiving on the half-turn", "Open your body and take your first touch across your body, so you're facing forward.", "Wall passes: let the ball come across you and take it away with your back foot."],
    ["shooting", "Finishing low and in the corners", "Pick a corner before you shoot. Low and hard beats high and wild.", "Shooting at a target: aim between two shoes in the corner of a goal."],
    ["defending", "Pressing: the 3-second rule", "When we lose the ball, the nearest player presses straight away for three seconds while the rest get back in shape.", "Talk about it: what do you do the moment we lose the ball?"],
    ["dribbling", "1v1: change of speed and direction", "Use fakes, cuts and a burst of speed to get past a defender.", "Practise two moves: the drag-back and the step-over."],
    ["defending", "1v1 defending: fast, slow, shoulder, low", "Close down fast, slow down as you get near, get side-on and stay low, ready to win the ball.", "Gentle 1v1s in the backyard, taking turns to defend."],
    ["fun", "Game understanding: switching play", "If one side is crowded, find the space on the other side.", "Ask your child: when did we switch the play this week?"],
    ["passing", "Balls in the air", "Control a ball dropping out of the air with the thigh, chest or foot, and pass it on.", "Throw the ball up and control it before it bounces twice."],
    ["firstTouch", "Awareness: scan before you receive", "Look over your shoulder before the ball arrives so you know where the space is.", "Play catch, and look behind you before each catch."],
  ],
  advanced: [
    ["ballMastery", "Ball mastery at speed", "Quick feet in tight areas, keeping the ball close at pace.", "A five-minute ball mastery circuit, every day."],
    ["passing", "Combination play and third-man runs", "One-twos, overlaps and the third-man run to break lines.", "Wall passing: first time with both feet, ten in a row."],
    ["firstTouch", "Receiving under pressure", "Scan, open up and take the first touch away from the defender.", "Wall passes with a first touch to the side, then pass back."],
    ["shooting", "First-time finishing", "Strike it the first time when there's no time to set yourself.", "Rebound shots against a wall, striking the first time."],
    ["defending", "Pressing as a unit", "Press together after we lose the ball: the nearest player goes, the rest cut off the passes.", "Watch a game together and spot when a team presses well."],
    ["dribbling", "1v1 in tight areas", "Protect the ball, use your body and get past with a change of direction.", "Practise shielding the ball with your back to a family member."],
    ["defending", "Defending 1v1s: show them where you want", "Force the attacker onto their weaker foot or towards the touchline.", "Gentle 1v1s where the defender has to show the attacker one way."],
    ["fun", "Transitions: win it, go!", "The moment we win the ball, look forward and attack quickly before they get back.", "Ask your child: what do we do the moment we win the ball?"],
    ["passing", "Playing out from the back", "Backs split, a midfielder drops in, and we find the free player.", "Watch a pro team play out from the back and talk about what they did."],
    ["passing", "Balls in the air: control and pass", "Control and pass balls in the air in two touches or less.", "Juggling: try to beat your record."],
  ],
};
export const WEEK_COUNT = 10;
export const MAX_WEEKS = 10; // weeks added in one go
export const WEEK_CHOICES = [1, 2, 3, 4, 5, 6, 8, 10];
// Extra ideas for skills the ten-week order doesn't cover.
const EXTRA = {
  beginner: [
    ["ballMastery", "Ball mastery games", "Games like Red Light, Green Light and Sharks and Minnows, with a ball each.", "Dribble around the backyard and stop the ball with your sole when someone calls stop."],
    ["passing", "Passing to a teammate", "Look at your teammate, pass with the inside of the foot, and call their name.", "Pass back and forth with a family member, ten each foot."],
    ["shooting", "Shooting after a dribble", "Dribble, look up at the goal, then shoot low into a corner.", "Dribble past a shoe, then shoot at a goal made from two more shoes."],
    ["defending", "Defending: win the ball back", "Chase back, get close to the ball, and try to poke it away with your foot.", "Play keep-away with the ball: one dribbles, one tries to win it."],
    ["goalkeeping", "Goalkeeping: ready position and catching", "Everyone has a go in goal: feet apart, hands ready, and catch the ball with thumbs together in a W shape.", "Gently throw a ball for your child to catch with a W shape, ten times."],
    ["fitness", "Agility: run, stop and turn", "Fun races with stops, turns and changes of direction, with and without a ball.", "Play tag in the backyard or the park."],
    ["patterns", "Patterns of play: pass and move", "Pass to a teammate, then run into a new space so they can pass back. We practise it in pairs, then in a game.", "Pass to a family member, then move to a new spot before they pass back."],
    ["patterns", "Patterns of play: give-and-go", "A one-two: pass, run past the defender, and get the ball back.", "Pass against a wall, run forward and collect the rebound."],
    ["formation", "Formation: everyone has a spot", "Each player learns where their spot is on the pitch, and we spread out instead of all chasing the ball.", "Ask your child to draw the team's shape and show where they play."],
    ["formation", "Formation: keep our shape", "When we lose the ball we get back into our spots. When we have it we spread wide.", "Watch a game together and point out the players keeping their spots."],
  ],
  intermediate: [
    ["ballMastery", "Ball mastery: turns", "Inside hook, outside hook, drag-back and Cruyff turns, with both feet.", "Practise each turn five times with each foot."],
    ["shooting", "Shooting from different angles", "Shoot from the sides and from the edge of the box, aiming across the keeper.", "Take ten shots from the side at a goal made from two shoes."],
    ["dribbling", "Dribbling into space", "Run with the ball into open space with bigger touches, then keep it close near a defender.", "Dribble fast across the park, then slow down near a cone."],
    ["fun", "Small-sided games", "3v3 and 4v4 games so everyone gets lots of touches and decisions.", "Play a small game with family or friends at the park."],
    ["goalkeeping", "Goalkeeping: diving and getting up quickly", "Low dives onto soft ground, then back on your feet fast and talking to your defenders.", "Roll a ball to each side for your child to scoop up or dive on."],
    ["fitness", "Agility and quick feet", "Quick feet through cones and fast changes of direction, then the same with a ball.", "Hop or skip over a line for a minute, three times."],
    ["patterns", "Patterns of play: third-player runs", "A passes to B, B lays it back to C, and C plays A in behind. We walk it through, then play it at speed.", "Watch a game and spot a one-two or a third-player run."],
    ["patterns", "Patterns of play: building from the back", "Keeper to defender, defender to midfielder, then forward, with players moving to make angles.", "Pass against a wall from three different spots, moving after each pass."],
    ["formation", "Formation and structure: lines and spaces", "Defenders, midfielders and forwards keep good distances, so there's always a pass on.", "Draw our formation together and talk about where each line stands."],
    ["formation", "Formation: attacking and defending shape", "We spread wide and long when we have the ball, and squeeze together when we don't.", "Watch a game and see how a team's shape changes when it wins the ball."],
  ],
  advanced: [
    ["ballMastery", "Ball mastery under pressure", "Tight-space games where you keep the ball while someone tries to win it.", "Ball mastery with your head up: call out what you can see."],
    ["firstTouch", "First touch to set up the next action", "Take the first touch into the space where your next pass or shot goes.", "Wall passes: first touch to the side, then a shot or pass."],
    ["shooting", "Shooting under pressure", "Shoot quickly with a defender closing you down. Pick a corner early.", "Shoot after one touch from a pass against a wall."],
    ["dribbling", "Running with the ball", "Big touches into open space at speed, keeping your head up.", "Dribble at speed across the park, five times each foot."],
    ["fun", "Game understanding: width and depth", "Spread the pitch wide and long so we have space to play.", "Watch a game together and spot when a team spreads out well."],
    ["goalkeeping", "Goalkeeping: starting attacks", "After a save, a quick throw or pass to the free player to start an attack.", "Practise throwing a ball overarm to a target on the ground."],
    ["fitness", "Speed and agility with the ball", "Short sprints, turns and quick feet, finishing each with a pass or a shot.", "Five short sprints in the park, walking back in between."],
    ["patterns", "Patterns of play: switching play", "Move the ball quickly from one side to the other to find the free player.", "Practise a long pass with each foot to a target 20 metres away."],
    ["patterns", "Patterns of play: overlaps and underlaps", "The full back or midfielder runs around or inside the winger to make a 2v1.", "Watch a game and spot an overlapping run."],
    ["formation", "Formation and structure: pressing as a team", "When we lose the ball, the nearest player presses and the rest close the passing lanes.", "Watch a game and see who presses first when a team loses the ball."],
    ["formation", "Formation and structure: changing shape", "How our shape changes between attack and defence, and each player's job in both.", "Talk through your position's job in attack and in defence."],
  ],
};
// Session ideas for each skill at each level: [focus, what we do at training, practice at home].
function ideasFor(level, skill) {
  return levelsOf(level).flatMap((lv) => [...WEEKS[lv], ...EXTRA[lv]]).filter((e) => e[0] === skill).map(([, focus, training, home]) => ({ focus, notes: training, home }));
}
// Every club idea for a level, for the drills and session plans page: { skill, focus, notes, home }.
export function clubIdeas(level) {
  const seen = new Set();
  return levelsOf(level).flatMap((lv) => [...WEEKS[lv], ...EXTRA[lv]]).filter((e) => !seen.has(e[1]) && seen.add(e[1])).map(([skill, focus, notes, home]) => ({ skill, focus, notes, home }));
}
// The n-th idea for a skill (ideas repeat if a skill is picked more often than there are ideas).
export function sessionIdea(level, skill, n = 0) {
  const list = ideasFor(level, skill);
  return list.length ? list[n % list.length] : null;
}
// The club's suggested skill for each training session: week i, session j.
const OFFSET = [0, 5, 3];
export function clubOrder(level, weeks, perWeek) {
  const list = WEEKS[baseLevel(level)];
  return Array.from({ length: weeks }, (_, i) => {
    const row = [];
    for (let j = 0; j < perWeek; j++) {
      // Step on through the list so one week doesn't have the same skill twice.
      let k = i + OFFSET[j], skill = list[k % list.length][0];
      for (let n = 0; n < list.length && row.includes(skill); n++) skill = list[++k % list.length][0];
      row.push(skill);
    }
    return row;
  });
}
// Weekly posts for the coach's choice of weeks, sessions a week and skills.
// picks[i][j] is the skill for week i, session j (club order where it's missing).
// Secondary focus for a session: what the drills should also build, on top of the main skill.
export const SECONDARY = [
  { key: "technique", label: "Technique", tip: "Slow it down so players get the technique right before adding speed." },
  { key: "fitness", label: "Fitness", tip: "Keep everyone moving: short rests, races to the ball and no lines." },
  { key: "agility", label: "Agility and speed", tip: "Add quick turns, stops and changes of direction to each drill." },
  { key: "teamwork", label: "Teamwork", tip: "Use small teams and give points when everyone touches the ball before a goal." },
  { key: "communication", label: "Communication", tip: "Players call names, \"man on\" and \"time\". Give a point for good calls." },
  { key: "gameLike", label: "Game-like play", tip: "Finish each drill in a small game with opponents and goals." },
  { key: "decisions", label: "Decision making", tip: "Give players two or three options and praise good choices, not only good outcomes." },
  { key: "awareness", label: "Awareness and scanning", tip: "Ask players to look over their shoulder before the ball arrives." },
  { key: "confidence", label: "Confidence and fun", tip: "Lots of touches, lots of praise, and every player tries the hard thing." },
];
export const secondaryLabel = (k) => SECONDARY.find((x) => x.key === k)?.label || "";
const secondaryTip = (k) => SECONDARY.find((x) => x.key === k)?.tip || "";

// start is how many weeks the team already has, so adding more carries on through the club's order instead of starting again.
export function buildWeeks(age, level, firstMonday, addDays, { weeks = WEEK_COUNT, perWeek = 2, picks = null, picks2 = null, labelOf = (k) => k, start = 0 } = {}) {
  weeks = Math.max(1, Math.min(MAX_WEEKS, weeks | 0)); perWeek = Math.max(1, Math.min(3, perWeek | 0));
  start = Math.max(0, Math.min(200, start | 0));
  const all = clubOrder(level, start + weeks, perWeek);
  const used = {};
  for (const row of all.slice(0, start)) for (const k of row) used[k] = (used[k] ?? -1) + 1;
  const order = all.slice(start);
  const young = younger(age) && !start;
  return order.map((row, i) => {
    const sessions = row.map((def, j) => {
      const skill = picks?.[i]?.[j] || def;
      const idea = sessionIdea(level, skill, (used[skill] = (used[skill] ?? -1) + 1)) || { focus: labelOf(skill), notes: "", home: "" };
      const skill2 = SECONDARY.some((x) => x.key === picks2?.[i]?.[j]) ? picks2[i][j] : "";
      const notes = [idea.notes, skill2 ? `${secondaryLabel(skill2)}: ${secondaryTip(skill2)}` : "", young && i === 0 && j === 0 ? "We keep explanations short and the games long." : ""].filter(Boolean).join(" ").slice(0, 600);
      return { name: `Training ${j + 1}`, focus: idea.focus, skill, ...(skill2 ? { skill2 } : {}), notes, home: idea.home };
    });
    const skills = [...new Set(sessions.map((x) => x.skill))];
    const title = skills.map((k, n) => (n ? labelOf(k).toLowerCase() : labelOf(k))).join(skills.length > 2 ? ", " : " and ").slice(0, 80);
    const home = sessions.find((x) => x.home)?.home;
    return {
      weekOf: addDays(firstMonday, i * 7),
      title,
      skill: sessions[0].skill,
      sessions: sessions.map(({ home, ...x }) => x),
      notes: home ? `Practice at home: ${home}` : "",
      links: [],
    };
  });
}

// ---------------- AI prompts for coaches ----------------
// Coaches copy these into their own AI assistant (for example claude.ai). Nothing here calls an AI.
export const PROMPT_FOCUS = [
  ["shooting", "shooting"], ["passing", "passing"], ["control", "first touch and control"],
  ["defending", "defending"], ["1v1", "1v1 attacking and defending"], ["game", "game understanding"], ["awareness", "awareness and scanning"],
  ["patterns", "patterns of play"], ["formation", "formation and team structure"],
];
export function buildPrompts({ age, level, focus, minutes, players }) {
  const lv = level === "all" ? "mixed ability" : (START_LEVELS.find((l) => l.key === level) || START_LEVELS[0]).label.toLowerCase();
  const fmt = formatForAge(age);
  const f = (PROMPT_FOCUS.find(([k]) => k === focus) || PROMPT_FOCUS[0])[1];
  const who = `${age} (${lv}) junior football players in Australia who play ${fmt}`;
  const club = "Our club develops proactive, intelligent, skilful and adaptable players. We coach with games, one focus per session, little standing around, and we ask questions instead of commentating.";
  return [
    {
      key: "game", title: "Turn a drill into a game",
      when: "Use it when a practice has too much standing in line.",
      text: `I coach ${who}. I want to turn this drill into a game with more decisions and less standing around:\n\n[Describe your drill here]\n\nThe focus is ${f}. Keep the same idea but add opponents, a direction and a way to score. Give the area size, the number of players per team, the rules, and one question to ask the players. Use Australian English.`,
    },
    {
      key: "adapt", title: "Make it easier or harder",
      when: "Use it when some players find a practice too easy and others too hard.",
      text: `I coach ${who}. Some players are finding this practice too hard and some too easy:\n\n[Describe the practice here]\n\nGive me three ways to make it easier and three ways to make it harder, by changing the space, the number of players, the rules or the time. Keep everyone in the same game. Use Australian English.`,
    },
    {
      key: "parents", title: "Write this week's note to parents",
      when: "Use it for the weekly focus post.",
      text: `Write a short, friendly note to parents of ${age} junior football players. This week's training focus is ${f}.\n\nIn under 120 words, explain what we're working on and why it matters, and give one simple activity to practise at home in ten minutes with a ball. Use plain words and Australian English. Don't include any children's names.`,
    },
    {
      key: "questions", title: "Coaching questions to ask",
      when: "Use it to help players think, instead of telling them the answer.",
      text: `I coach ${who}. Give me eight short questions I can ask players during practice to help them think about ${f}. Mix questions about what they saw, what they could do differently, and why something worked. Keep them simple enough for this age. Use Australian English.`,
    },
    {
      key: "match", title: "Plan a game-day talk",
      when: "Use it before a match.",
      text: `I coach ${who}. Write a short pre-game talk (under one minute when spoken) and a half-time talk plan for a match. This week we've been working on ${f}. Keep it positive, give no more than two things to focus on, and include one question to ask the team at half-time. Use Australian English.`,
    },
    {
      key: "season", title: "Plan the next block of weeks",
      when: "Use it at the start of a term.",
      text: `I coach ${who}. Plan an eight-week block of training themes. We train twice a week, and each session can have a different focus. Cover shooting, passing, control, defending, 1v1 situations and game understanding, with awareness (scanning before you receive) in every session.\n\n${club}\n\nFor each week give: the focus of training 1 and of training 2, one sentence on what we work on in each, and one simple activity to practise at home. Use Australian English.`,
    },
  ];
}
