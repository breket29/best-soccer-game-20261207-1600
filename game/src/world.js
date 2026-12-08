// Harbour Lights FC vs Cliffside Rovers — match state, physics and AI.
// 5-a-side, top-down. Team 0 attacks the right goal, team 1 the left goal.
// The human controls one highlighted player of team 0; everyone else is AI.
import { CFG } from './config.js';
import { sfx } from './audio.js';

const P = CFG.pitch;
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const dist = (ax, ay, bx, by) => Math.hypot(ax - bx, ay - by);
const GOAL_Y0 = P.y + (P.h - CFG.goalH) / 2;
const GOAL_Y1 = P.y + (P.h + CFG.goalH) / 2;

export function goalLine(team) {
  // Returns the x of the goal line the given team attacks.
  return team === 0 ? P.x + P.w : P.x;
}

export function makePlayer(team, idx, role, x, y) {
  return {
    team, idx, role,
    x, y, vx: 0, vy: 0,
    homeX: x, homeY: y,
    stamina: CFG.staminaMax,
    sprinting: false,
    kickCooldown: 0,
    faceX: team === 0 ? 1 : -1, faceY: 0,
  };
}

function formation(team, rng) {
  // 5-a-side: 1 keeper, 2 defenders, 2 forwards. Mirrored per team.
  const dir = team === 0 ? 1 : -1;
  const cx = P.x + P.w / 2;
  const cy = P.y + P.h / 2;
  const jx = (v) => (rng() - 0.5) * v;
  const spots = [
    { role: 'GK', x: cx + dir * (P.w / 2 - 40), y: cy },
    { role: 'DF', x: cx + dir * (P.w / 4), y: cy - 150 },
    { role: 'DF', x: cx + dir * (P.w / 4), y: cy + 150 },
    { role: 'FW', x: cx + dir * 60, y: cy - 90 },
    { role: 'FW', x: cx + dir * 60, y: cy + 90 },
  ];
  return spots.map((s, i) => makePlayer(team, i, s.role, clamp(s.x + jx(24), P.x + 20, P.x + P.w - 20), clamp(s.y + jx(24), P.y + 20, P.y + P.h - 20)));
}

export function createMatch(seed, rng) {
  const players = [...formation(0, rng), ...formation(1, rng)];
  const m = {
    seed,
    players,
    ball: { x: P.x + P.w / 2, y: P.y + P.h / 2, vx: 0, vy: 0, z: 0, vz: 0, spin: 0 },
    score: [0, 0],
    clock: CFG.matchSeconds,
    phase: 'title',        // title | play | goal | end
    phaseT: 0,             // time spent in current phase
    lastGoalTeam: -1,
    goalScorer: null,
    controlledIdx: 4,      // human controls a forward of team 0
    message: '',
    messageT: 0,
    events: [],            // goal log for the full-time screen
    crowdExcite: 0,        // 0..1, decays; drives crowd animation + noise
    stats: { shots: [0, 0], passes: [0, 0], saves: [0, 0] },
    kickoffTeam: 0,
  };
  return m;
}

export function resetKickoff(m, team, rng) {
  m.players = [...formation(0, rng), ...formation(1, rng)];
  m.ball.x = P.x + P.w / 2;
  m.ball.y = P.y + P.h / 2;
  m.ball.vx = 0; m.ball.vy = 0; m.ball.z = 0; m.ball.vz = 0;
  m.kickoffTeam = team;
  // Kickoff taker stands beside the ball.
  const taker = m.players[team * 5 + 3];
  taker.x = m.ball.x - (team === 0 ? 26 : -26);
  taker.y = m.ball.y + 8;
  m.phase = 'play';
  m.phaseT = 0;
}

export function startMatch(m, rng) {
  resetKickoff(m, 0, rng);
  m.message = 'Kick off! Harbour Lights to start.';
  m.messageT = 2.5;
  sfx.whistle(false);
}

function nearestTeammate(m, p, excludeSelf) {
  let best = null; let bd = Infinity;
  for (const q of m.players) {
    if (q.team !== p.team) continue;
    if (excludeSelf && q === p) continue;
    const d = dist(p.x, p.y, q.x, q.y);
    if (d < bd) { bd = d; best = q; }
  }
  return best;
}

function bestPassTarget(m, p) {
  // Teammate furthest upfield who is not tightly marked.
  let best = null; let bs = -Infinity;
  const attackX = goalLine(p.team);
  for (const q of m.players) {
    if (q.team !== p.team || q === p) continue;
    const forward = p.team === 0 ? q.x - p.x : p.x - q.x;
    let mark = 0;
    for (const o of m.players) if (o.team !== p.team) mark = Math.max(mark, 220 - dist(q.x, q.y, o.x, o.y));
    const s = forward * 1.4 - mark * 0.8 + (q.role === 'FW' ? 60 : 0);
    if (s > bs) { bs = s; best = q; }
  }
  return best;
}

function ballOwner(m) {
  let best = null; let bd = Infinity;
  for (const p of m.players) {
    const d = dist(p.x, p.y, m.ball.x, m.ball.y);
    if (d < bd) { bd = d; best = p; }
  }
  return bd < CFG.kickRadius + 6 ? best : null;
}

export function kickBall(m, p, dirX, dirY, power, kind) {
  const len = Math.hypot(dirX, dirY) || 1;
  m.ball.vx = (dirX / len) * power;
  m.ball.vy = (dirY / len) * power;
  m.ball.vz = kind === 'shoot' ? 260 + Math.random() * 120 : 40; // shots rise
  m.ball.z = 0;
  p.kickCooldown = 0.35;
  p.faceX = dirX / len; p.faceY = dirY / len;
  if (kind === 'shoot') { m.stats.shots[p.team]++; sfx.kick(); }
  else { m.stats.passes[p.team]++; sfx.pass(); }
}

function aiDecide(m, p, dt, rng) {
  const b = m.ball;
  const owner = ballOwner(m);
  const myGoalX = goalLine(1 - p.team); // goal I defend... actually goal line behind me
  const attackX = goalLine(p.team);
  const defendX = goalLine(1 - p.team);
  let tx = p.homeX, ty = p.homeY, speed = 0.62;
  const dBall = dist(p.x, p.y, b.x, b.y);

  if (p.role === 'GK') {
    // Keeper shuffles along his line tracking the ball, rushes loose balls near the box.
    const gx = defendX + (p.team === 0 ? -14 : 14);
    tx = gx;
    ty = clamp(b.y, GOAL_Y0 + 20, GOAL_Y1 - 20);
    if (dBall < 190 && Math.abs(b.x - defendX) < 260) { tx = b.x; ty = b.y; speed = 1.0; }
  } else if (owner === p) {
    // I have the ball: dribble upfield, pass if pressured, shoot if close.
    const gx = attackX, gy = (GOAL_Y0 + GOAL_Y1) / 2;
    const dGoal = dist(p.x, p.y, gx, gy);
    let nearestOpp = Infinity;
    for (const o of m.players) if (o.team !== p.team) nearestOpp = Math.min(nearestOpp, dist(p.x, p.y, o.x, o.y));
    if (dGoal < 260 && p.kickCooldown <= 0 && rng() < 0.7) {
      const aimY = gy + (rng() - 0.5) * (CFG.goalH - 60);
      kickBall(m, p, gx - p.x, aimY - p.y, CFG.shotSpeed, 'shoot');
      return;
    }
    if (dGoal < 260 && p.kickCooldown <= 0) {
      // Close but not shooting this time: lay it off instead.
      const t = bestPassTarget(m, p);
      if (t) { kickBall(m, p, t.x - p.x, t.y - p.y, CFG.passSpeed, 'pass'); return; }
    }
    if (nearestOpp < 55 && p.kickCooldown <= 0) {
      const t = bestPassTarget(m, p);
      if (t) { kickBall(m, p, t.x - p.x, t.y - p.y, CFG.passSpeed, 'pass'); return; }
    }
    tx = attackX; ty = p.y + (rng() - 0.5) * 30; speed = 0.95;
    // Curve slightly toward the open flank.
    if (p.team === 0) ty = clamp(p.y + (b.y > P.y + P.h / 2 ? -40 : 40), P.y + 30, P.y + P.h - 30);
  } else if (owner && owner.team === p.team) {
    // Teammate has it: spread out, offer a passing lane upfield.
    const fwd = p.team === 0 ? 1 : -1;
    tx = clamp(owner.x + fwd * 170 + (rng() - 0.5) * 40, P.x + 30, P.x + P.w - 30);
    ty = clamp(p.homeY + (owner.y - (P.y + P.h / 2)) * 0.35, P.y + 30, P.y + P.h - 30);
    speed = 0.55;
  } else if (owner) {
    // Opponent has it: nearest one or two press, the rest mark / drop back.
    const pressers = m.players.filter((q) => q.team === p.team && q.role !== 'GK')
      .sort((a, c) => dist(a.x, a.y, b.x, b.y) - dist(c.x, c.y, b.x, b.y));
    if (pressers[0] === p || pressers[1] === p) {
      tx = b.x; ty = b.y; speed = 1.0;
    } else {
      tx = clamp(p.homeX * 0.6 + b.x * 0.4, P.x + 30, P.x + P.w - 30);
      ty = clamp(p.homeY * 0.6 + b.y * 0.4, P.y + 30, P.y + P.h - 30);
      speed = 0.7;
    }
  } else {
    // Loose ball: closest outfield player of each team chases.
    const chasers = m.players.filter((q) => q.role !== 'GK')
      .sort((a, c) => dist(a.x, a.y, b.x, b.y) - dist(c.x, c.y, b.x, b.y));
    const myRank = chasers.filter((q) => q.team === p.team).indexOf(p);
    if (myRank === 0) { tx = b.x; ty = b.y; speed = 1.0; }
    else { tx = p.homeX; ty = p.homeY; speed = 0.6; }
  }

  // Steer toward target.
  const dx = tx - p.x, dy = ty - p.y;
  const d = Math.hypot(dx, dy);
  if (d > 6) {
    const sp = CFG.playerSpeed * speed;
    p.vx = (dx / d) * sp;
    p.vy = (dy / d) * sp;
    p.faceX = dx / d; p.faceY = dy / d;
  } else { p.vx = 0; p.vy = 0; }

  // AI shoots/passes when it reaches a loose ball at speed.
  if (dBall < CFG.kickRadius && p.kickCooldown <= 0 && owner !== p) {
    // First touch: control it — nudge toward attack, or shoot if very close.
    const gx = attackX, gy = (GOAL_Y0 + GOAL_Y1) / 2;
    const dGoal = dist(p.x, p.y, gx, gy);
    if (dGoal < 260) {
      kickBall(m, p, gx - p.x, gy + (rng() - 0.5) * 90 - p.y, CFG.shotSpeed, 'shoot');
    } else {
      const t = bestPassTarget(m, p);
      if (t && rng() < 0.6) kickBall(m, p, t.x - p.x, t.y - p.y, CFG.passSpeed, 'pass');
      else kickBall(m, p, attackX - p.x, (rng() - 0.5) * 200, CFG.passSpeed * 0.8, 'pass');
    }
  }
}

function checkGoal(m, rng) {
  const b = m.ball;
  const inMouth = b.y > GOAL_Y0 && b.y < GOAL_Y1;
  if (!inMouth) return false;
  if (b.x - CFG.ballRadius <= P.x) {
    // Team 1 (right-to-left attackers... team 1 attacks left) scores.
    return scoreGoal(m, 1, rng);
  }
  if (b.x + CFG.ballRadius >= P.x + P.w) {
    return scoreGoal(m, 0, rng);
  }
  return false;
}

function scoreGoal(m, team, rng) {
  m.score[team]++;
  m.lastGoalTeam = team;
  const owner = ballOwner(m);
  m.goalScorer = owner && owner.team === team ? owner : m.players[team * 5 + 4];
  m.phase = 'goal';
  m.phaseT = 0;
  m.crowdExcite = 1;
  const mins = Math.floor((CFG.matchSeconds - m.clock) / 60);
  const secs = Math.floor((CFG.matchSeconds - m.clock) % 60);
  const stamp = `${mins}:${String(secs).padStart(2, '0')}`;
  m.events.push({ team, stamp, scorer: m.goalScorer.role + ' #' + (m.goalScorer.idx + 1) });
  m.message = `GOAL! ${CFG.teams[team].name} score — ${m.score[0]}-${m.score[1]}`;
  m.messageT = 3;
  sfx.goal();
  sfx.whistle(false);
  return true;
}

export function update(m, dt, input, rng) {
  m.phaseT += dt;
  m.crowdExcite = Math.max(0, m.crowdExcite - dt * 0.25);
  if (m.messageT > 0) m.messageT -= dt;

  if (m.phase === 'goal') {
    // Celebration: players near the scorer jump, ball stays in the net.
    for (const p of m.players) {
      if (p.team === m.lastGoalTeam && dist(p.x, p.y, m.goalScorer.x, m.goalScorer.y) < 260) {
        p.y += Math.sin(m.phaseT * 10 + p.idx) * 12 * dt;
      }
    }
    if (m.phaseT >= CFG.goalFreeze) {
      resetKickoff(m, 1 - m.lastGoalTeam, rng);
      m.message = 'Back underway.';
      m.messageT = 2;
    }
    return;
  }
  if (m.phase !== 'play') return;

  // Clock.
  m.clock -= dt;
  if (m.clock <= 0) {
    m.clock = 0;
    m.phase = 'end';
    m.phaseT = 0;
    sfx.whistle(true);
    m.message = 'Full time!';
    return;
  }

  // Human input: move the controlled player, Space = pass/shoot, Shift = sprint.
  const ctrl = m.players[m.controlledIdx];
  const ix = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  const iy = (input.down ? 1 : 0) - (input.up ? 1 : 0);
  const mag = Math.hypot(ix, iy) || 1;
  const wantSprint = input.sprint && ctrl.stamina > 1 && (ix !== 0 || iy !== 0);
  ctrl.sprinting = wantSprint;
  const speed = CFG.playerSpeed * (wantSprint ? CFG.sprintMult : 1);
  ctrl.vx = (ix / mag) * speed;
  ctrl.vy = (iy / mag) * speed;
  if (ix !== 0 || iy !== 0) { ctrl.faceX = ix / mag; ctrl.faceY = iy / mag; }
  if (wantSprint) ctrl.stamina = Math.max(0, ctrl.stamina - CFG.staminaDrain * dt);
  else ctrl.stamina = Math.min(CFG.staminaMax, ctrl.stamina + CFG.staminaRegen * dt);

  if (input.actionPressed && ctrl.kickCooldown <= 0) {
    const b = m.ball;
    const d = dist(ctrl.x, ctrl.y, b.x, b.y);
    if (d < CFG.kickRadius + 14) {
      const gx = goalLine(0), gy = (GOAL_Y0 + GOAL_Y1) / 2;
      const dGoal = dist(ctrl.x, ctrl.y, gx, gy);
      if (input.aimX !== null && input.aimY !== null) {
        // Mouse aim: shoot/pass toward the click point.
        const dx = input.aimX - ctrl.x, dy = input.aimY - ctrl.y;
        const power = dGoal < 320 ? CFG.shotSpeed : CFG.passSpeed;
        kickBall(m, ctrl, dx, dy, power, dGoal < 320 ? 'shoot' : 'pass');
      } else if (dGoal < 320) {
        kickBall(m, ctrl, gx - ctrl.x, gy + (Math.random() - 0.5) * 60 - ctrl.y, CFG.shotSpeed, 'shoot');
      } else {
        const t = bestPassTarget(m, ctrl);
        if (t) kickBall(m, ctrl, t.x - ctrl.x, t.y - ctrl.y, CFG.passSpeed, 'pass');
        else kickBall(m, ctrl, ctrl.faceX, ctrl.faceY, CFG.passSpeed, 'pass');
      }
      input.actionPressed = false;
      input.aimX = null; input.aimY = null;
    }
  }
  if (input.switchPressed) {
    // Tab: switch control to the teammate nearest the ball.
    let best = ctrl; let bd = Infinity;
    for (const q of m.players) {
      if (q.team !== 0 || q.role === 'GK') continue;
      const d = dist(q.x, q.y, m.ball.x, m.ball.y);
      if (d < bd) { bd = d; best = q; }
    }
    m.controlledIdx = m.players.indexOf(best);
    input.switchPressed = false;
  }

  // AI for everyone except the controlled player.
  for (const p of m.players) {
    if (p === ctrl) continue;
    p.kickCooldown = Math.max(0, p.kickCooldown - dt);
    aiDecide(m, p, dt, rng);
    // AI stamina: sprint only when chasing hard.
    const sprinting = Math.hypot(p.vx, p.vy) > CFG.playerSpeed * 0.95;
    if (sprinting) p.stamina = Math.max(0, p.stamina - CFG.staminaDrain * 0.6 * dt);
    else p.stamina = Math.min(CFG.staminaMax, p.stamina + CFG.staminaRegen * dt);
  }
  ctrl.kickCooldown = Math.max(0, ctrl.kickCooldown - dt);

  // Move players, clamp to pitch (keepers may step a little into the goal).
  for (const p of m.players) {
    p.x = clamp(p.x + p.vx * dt, P.x + CFG.playerRadius, P.x + P.w - CFG.playerRadius);
    p.y = clamp(p.y + p.vy * dt, P.y + CFG.playerRadius, P.y + P.h - CFG.playerRadius);
  }

  // Soft player separation so kits don't stack.
  for (let i = 0; i < m.players.length; i++) {
    for (let j = i + 1; j < m.players.length; j++) {
      const a = m.players[i], c = m.players[j];
      const dx = c.x - a.x, dy = c.y - a.y;
      const d = Math.hypot(dx, dy);
      const min = CFG.playerRadius * 2 - 2;
      if (d > 0.01 && d < min) {
        const push = (min - d) / 2;
        const nx = dx / d, ny = dy / d;
        a.x -= nx * push; a.y -= ny * push;
        c.x += nx * push; c.y += ny * push;
      }
    }
  }

  // Ball physics: friction, bounce off pitch edges (not through the goal mouth), spin wobble.
  const b = m.ball;
  const damp = Math.pow(CFG.ballFriction, dt * 60);
  b.vx *= damp; b.vy *= damp;
  b.x += b.vx * dt;
  b.y += b.vy * dt;
  if (b.z > 0 || b.vz > 0) {
    b.vz -= 900 * dt; // gravity on the rising shot
    b.z = Math.max(0, b.z + b.vz * dt);
    if (b.z === 0 && b.vz < -80) { b.vz = -b.vz * 0.35; sfx.bounce(); }
  }
  const inMouth = b.y > GOAL_Y0 && b.y < GOAL_Y1;
  if (b.x - CFG.ballRadius < P.x) {
    if (inMouth) { checkGoal(m, rng); return; }
    b.x = P.x + CFG.ballRadius; b.vx = Math.abs(b.vx) * 0.6; sfx.bounce();
  }
  if (b.x + CFG.ballRadius > P.x + P.w) {
    if (inMouth) { checkGoal(m, rng); return; }
    b.x = P.x + P.w - CFG.ballRadius; b.vx = -Math.abs(b.vx) * 0.6; sfx.bounce();
  }
  if (b.y - CFG.ballRadius < P.y) { b.y = P.y + CFG.ballRadius; b.vy = Math.abs(b.vy) * 0.6; }
  if (b.y + CFG.ballRadius > P.y + P.h) { b.y = P.y + P.h - CFG.ballRadius; b.vy = -Math.abs(b.vy) * 0.6; }

  // Ball dribbles with its owner: gentle stick when slow and close.
  const owner = ballOwner(m);
  if (owner && Math.hypot(b.vx, b.vy) < 120) {
    const d = dist(owner.x, owner.y, b.x, b.y);
    if (d > 4) {
      const pull = 0.35;
      b.x += (owner.x + owner.faceX * 18 - b.x) * pull;
      b.y += (owner.y + owner.faceY * 18 - b.y) * pull;
    }
  }
  // Keeper save: a fast ball hitting the keeper inside the box is parried.
  for (const p of m.players) {
    if (p.role !== 'GK') continue;
    if (dist(p.x, p.y, b.x, b.y) < CFG.playerRadius + CFG.ballRadius + 4 && Math.hypot(b.vx, b.vy) > 420) {
      const gx = goalLine(p.team);
      b.vx = (gx < P.x + P.w / 2 ? 1 : -1) * 320;
      b.vy = (Math.random() - 0.5) * 500;
      b.vz = 200;
      m.stats.saves[p.team]++;
      sfx.save();
      m.message = 'What a save!';
      m.messageT = 1.6;
    }
  }
}
