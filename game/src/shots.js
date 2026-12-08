// Deterministic screenshot states: ?shot=start|play|goal|end&seed=N.
// Each one drives the match into a fixed, readable moment so the four
// screenshots reproduce exactly for the same seed.
import { CFG } from './config.js';
import { createMatch, resetKickoff, startMatch, update, kickBall } from './world.js';

function idleInput() {
  return { up: false, down: false, left: false, right: false, sprint: false, actionPressed: false, switchPressed: false, startPressed: false, aimX: null, aimY: null };
}

export function setupShot(shot, seed, rng) {
  const m = createMatch(seed, rng);
  const input = idleInput();
  if (shot === 'start') {
    m.phase = 'title';
    m.message = '';
    return m;
  }
  if (shot === 'play') {
    startMatch(m, rng);
    // Simulate ~12 seconds of AI-only play so the ball is live mid-match.
    for (let i = 0; i < 12 * 60; i++) update(m, 1 / 60, idleInput(), rng);
    if (m.phase !== 'play') resetKickoff(m, 0, rng);
    // A clean mid-match picture: no goal banner lingering from the warm-up.
    m.message = '';
    m.messageT = 0;
    // Nudge the ball toward the Rovers' half for an attacking picture.
    m.ball.x = 880; m.ball.y = 330; m.ball.vx = 180; m.ball.vy = -60;
    const ctrl = m.players[m.controlledIdx];
    ctrl.x = 820; ctrl.y = 360;
    return m;
  }
  if (shot === 'goal') {
    startMatch(m, rng);
    // Stage a goal: ball already crossing the right goal line.
    m.score = [1, 0];
    m.clock = CFG.matchSeconds - 47;
    m.ball.x = CFG.pitch.x + CFG.pitch.w - 6;
    m.ball.y = CFG.pitch.y + CFG.pitch.h / 2 - 20;
    m.ball.vx = 300; m.ball.vy = 0;
    m.lastGoalTeam = 0;
    m.goalScorer = m.players[4];
    m.events.push({ team: 0, stamp: '0:47', scorer: 'FW #5' });
    m.phase = 'goal';
    m.phaseT = 0.9;
    m.crowdExcite = 1;
    m.message = 'GOAL! Harbour Lights FC score — 1-0';
    m.messageT = 3;
    // Scorer runs toward the corner, teammates converge.
    m.goalScorer.x = CFG.pitch.x + CFG.pitch.w - 130;
    m.goalScorer.y = CFG.pitch.y + 120;
    return m;
  }
  if (shot === 'end') {
    startMatch(m, rng);
    m.score = [2, 1];
    m.clock = 0;
    m.events.push({ team: 0, stamp: '0:47', scorer: 'FW #5' });
    m.events.push({ team: 1, stamp: '1:12', scorer: 'FW #4' });
    m.events.push({ team: 0, stamp: '1:38', scorer: 'FW #5' });
    m.stats.shots = [7, 5];
    m.stats.passes = [31, 24];
    m.stats.saves = [2, 3];
    m.phase = 'end';
    m.phaseT = 0;
    m.message = 'Full time!';
    return m;
  }
  // Unknown shot: fall back to the title screen.
  m.phase = 'title';
  return m;
}
