// Harbour Lights FC vs Cliffside Rovers — configuration.
// All tuning lives here so the match can be balanced without touching logic.
export const CFG = {
  canvasW: 1280,
  canvasH: 720,
  // Pitch (inner playing area) in canvas coordinates.
  pitch: { x: 70, y: 90, w: 1140, h: 540 },
  goalW: 26,          // goal mouth depth drawn outside the pitch
  goalH: 170,         // goal mouth height
  matchSeconds: 120,  // 2:00 match clock
  playersPerTeam: 5,
  playerRadius: 15,
  ballRadius: 9,
  playerSpeed: 235,
  sprintMult: 1.45,
  staminaMax: 100,
  staminaDrain: 26,   // per second while sprinting
  staminaRegen: 13,   // per second while not sprinting
  ballFriction: 0.92, // per-frame damping factor applied at 60fps scale
  passSpeed: 520,
  shotSpeed: 760,
  kickRadius: 30,     // how close a player must be to touch the ball
  aiReaction: 0.12,   // seconds between AI decisions (approx)
  goalFreeze: 2.6,    // seconds of celebration after a goal
  teams: [
    {
      name: 'Harbour Lights FC',
      short: 'HAR',
      kit: '#14b8a6',      // teal shirts
      kitTrim: '#f8fafc',  // white trim
      shorts: '#0f766e',
      keeperKit: '#facc15',
    },
    {
      name: 'Cliffside Rovers',
      short: 'CLI',
      kit: '#dc2626',      // red shirts
      kitTrim: '#f8fafc',
      shorts: '#7f1d1d',
      keeperKit: '#38bdf8',
    },
  ],
};
