// The Club Development Philosophy: what we want our players to be good at, and how we coach it.
// Edit the words here to change the page. Skill keys must match SKILLS in util.js.

export const AIM = {
  title: "Proactive, intelligent, skilful, adaptable",
  text: "Everything we do at training is designed to develop players who are proactive, intelligent, skilful and adaptable. We want players who enjoy the game, keep improving, move up into our senior teams, and are good enough to be noticed by NPL clubs.",
  words: [
    ["Proactive", "Makes things happen instead of waiting for them."],
    ["Intelligent", "Reads the game and makes their own decisions."],
    ["Skilful", "Comfortable on the ball under pressure."],
    ["Adaptable", "Copes with new positions, opponents and situations."],
  ],
};

export const PILLARS = [
  {
    key: "shooting",
    title: "Shooting",
    what: "Taking chances with power or placement, from close in and from distance, with either foot.",
    look: [
      "Pick a spot before shooting. Low and into the corners beats straight at the keeper.",
      "Strike through the middle of the ball with the laces, ankle locked and body over the ball to keep it down.",
      "Shoot early when the goal is on, and follow in for rebounds.",
    ],
    skills: ["shooting"],
  },
  {
    key: "passing",
    title: "Passing and control",
    what: "Moving the ball to a teammate and taking it under control, on the ground and in the air. Controlling a ball that comes in the air is a club focus for 2026.",
    look: [
      "Open the body before the ball arrives, so you can see more of the pitch.",
      "Take the first touch away from pressure and into space.",
      "Pass with the inside of the foot for accuracy: ankle locked, follow through to the target.",
      "For a ball in the air, get in line early, pick the surface (foot, thigh or chest) and let it give on contact.",
    ],
    skills: ["passing", "firstTouch"],
  },
  {
    key: "defending",
    title: "Defending",
    what: "Winning the ball back, as individuals and as a team, and competing hard but fairly for every ball.",
    look: [
      "Fast, slow, shoulder, low: close down fast, slow down as you arrive, shoulder towards the opponent, low centre of gravity.",
      "Press within 3 seconds of losing the ball. Don't give opponents time on the ball.",
      "Stay between the attacker and our goal, and show them away from it.",
      "Compete shoulder to shoulder, always within the laws of the game.",
    ],
    skills: ["defending"],
  },
  {
    key: "1v1",
    title: "1v1 situations",
    what: "Being brave on the ball against one opponent, and confident when defending one.",
    look: [
      "Run at the defender with the ball close to your feet.",
      "Beat them with a move, a change of speed or a change of direction.",
      "Protect the ball with your body when an opponent is on you.",
      "When defending a 1v1, be patient: stay on your feet and wait for the heavy touch.",
    ],
    skills: ["dribbling", "ballMastery", "defending"],
  },
  {
    key: "game",
    title: "Game understanding",
    what: "Knowing what to do and when: whether to pass, dribble or shoot, where to move, and how the team attacks and defends together.",
    look: [
      "Players make their own decisions at training and on game day, without waiting for the coach to tell them.",
      "Make the pitch big when we have the ball and small when we don't.",
      "Move after you pass, and give the player on the ball an angle to pass to.",
      "Get the ball out of our half quickly when we win it back.",
    ],
    skills: ["fun"],
  },
];

export const AWARENESS = {
  title: "Awareness",
  what: "Awareness runs through all five areas. We challenge every player to know what's around them before the ball arrives: where their teammates are, where the opponents are, and where the space is.",
  look: [
    "Check over the shoulder (scan) before receiving the ball.",
    "Talk to each other: call for the ball, and warn teammates with \"man on\" or \"time\".",
    "Coaches ask \"What did you see?\" and \"What else could you have done?\" instead of giving the answer.",
  ],
  skills: ["firstTouch"],
};

export const FOCUS_2026 = [
  ["Controlling the ball in the air", "Part of passing and control. We'll work on receiving balls that drop from the air, not only along the ground."],
  ["Decision making", "Players decide for themselves at training and in games, rather than needing the coach to remind them all the time."],
  ["Pressing", "The 3-second rule: put pressure on the ball within 3 seconds of losing it, and get the ball out of our half within 3 seconds of winning it."],
  ["Competing", "We're a friendly club, and we also stand up for ourselves on game day: we compete strongly for the ball, protect it with our bodies, and ignore anything said from the sideline."],
];

export const HOW_WE_COACH = [
  "One session, one focus. We pick one thing to improve, not everything from last week's game.",
  "Sessions are game-based, with opponents and ways to score that reward the skill we're working on.",
  "Coaching changes what players do. We aim to coach, not just run drills or commentate.",
  "As little standing around as possible.",
  "For U12s and under, the first session each month is street football: games of 3v3 or smaller with no goalkeepers, and no coaching.",
];

export const FOR_PARENTS = [
  "Cheer for effort and good play from both teams, and leave the coaching to the coaches.",
  "Let players make their own decisions on the pitch, even when they get it wrong. That's how they learn.",
  "On the way home, ask questions instead of giving feedback: \"What did you enjoy?\" or \"What was your best moment?\"",
  "Use the skills library to practice together at home. A few minutes a day makes a real difference.",
];

export const LEARN_MORE = [
  ["Football Australia coaching resources", "https://footballaustralia.com.au/coaching-resources", "Sample training practices with videos."],
  ["FIFA Training Centre: grassroots", "https://www.fifatrainingcentre.com/en/practice/grassroots.php", "See the session library further down the page."],
];

// Which pillar a skill from the skills library belongs to (for links back from videos and weekly posts).
export const PILLAR_OF_SKILL = {
  shooting: "shooting", passing: "passing", firstTouch: "passing", defending: "defending",
  dribbling: "1v1", ballMastery: "1v1", fun: "game", patterns: "game", formation: "game",
};
