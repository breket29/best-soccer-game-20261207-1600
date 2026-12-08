// All drawing: pitch, stands, crowd, players, ball, HUD and screens.
// Original art drawn with canvas primitives — no images, no external assets.
import { CFG } from './config.js';

const P = CFG.pitch;
const GOAL_Y0 = P.y + (P.h - CFG.goalH) / 2;
const GOAL_Y1 = P.y + (P.h + CFG.goalH) / 2;

function fmtClock(seconds) {
  const s = Math.max(0, Math.ceil(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function drawCrowd(ctx, t, excite, rngSeed) {
  // Stands: four rows of tiny supporters around the pitch, bobbing when excited.
  const colors = ['#f87171', '#fbbf24', '#60a5fa', '#f8fafc', '#a78bfa', '#34d399'];
  let i = 0;
  const rows = [
    { x0: P.x - 52, y0: P.y - 46, x1: P.x + P.w + 52, y1: P.y - 18 },
    { x0: P.x - 52, y0: P.y + P.h + 18, x1: P.x + P.w + 52, y1: P.y + P.h + 46 },
  ];
  for (const r of rows) {
    for (let x = r.x0 + 6; x < r.x1; x += 13) {
      for (let y = r.y0 + 4; y < r.y1; y += 12) {
        const c = colors[(i * 7 + rngSeed) % colors.length];
        const bob = excite > 0.15 ? Math.abs(Math.sin(t * 9 + i * 1.7)) * 6 * excite : Math.sin(t * 1.2 + i) * 0.8;
        ctx.fillStyle = c;
        ctx.beginPath();
        ctx.arc(x, y - bob, 4.2, 0, Math.PI * 2);
        ctx.fill();
        i++;
      }
    }
  }
  // Side stands (vertical strips).
  for (const sx of [P.x - 46, P.x + P.w + 34]) {
    for (let y = P.y + 10; y < P.y + P.h - 10; y += 13) {
      const c = colors[(i * 5 + rngSeed) % colors.length];
      const bob = excite > 0.15 ? Math.abs(Math.sin(t * 9 + i)) * 5 * excite : 0;
      ctx.fillStyle = c;
      ctx.beginPath();
      ctx.arc(sx, y - bob, 4.2, 0, Math.PI * 2);
      ctx.fill();
      i++;
    }
  }
}

function drawPitch(ctx) {
  // Grass with mowing stripes.
  ctx.fillStyle = '#15803d';
  ctx.fillRect(0, 0, CFG.canvasW, CFG.canvasH);
  for (let i = 0; i < 10; i++) {
    if (i % 2 === 0) continue;
    ctx.fillStyle = 'rgba(255,255,255,0.05)';
    ctx.fillRect(P.x + (P.w / 10) * i, P.y, P.w / 10, P.h);
  }
  ctx.strokeStyle = 'rgba(255,255,255,0.85)';
  ctx.lineWidth = 3;
  ctx.strokeRect(P.x, P.y, P.w, P.h);
  // Halfway line + centre circle + spot.
  ctx.beginPath();
  ctx.moveTo(P.x + P.w / 2, P.y);
  ctx.lineTo(P.x + P.w / 2, P.y + P.h);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(P.x + P.w / 2, P.y + P.h / 2, 78, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.arc(P.x + P.w / 2, P.y + P.h / 2, 4, 0, Math.PI * 2);
  ctx.fill();
  // Penalty boxes and six-yard boxes, both ends.
  for (const side of [0, 1]) {
    const bx = side === 0 ? P.x : P.x + P.w - 190;
    const sx = side === 0 ? P.x : P.x + P.w - 84;
    ctx.strokeRect(bx, P.y + (P.h - 300) / 2, 190, 300);
    ctx.strokeRect(sx, P.y + (P.h - 190) / 2, 84, 190);
    // Penalty spot + arc.
    const px = side === 0 ? P.x + 132 : P.x + P.w - 132;
    ctx.beginPath();
    ctx.arc(px, P.y + P.h / 2, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    const a0 = side === 0 ? -Math.PI / 3 : Math.PI * 2 / 3;
    const a1 = side === 0 ? Math.PI / 3 : Math.PI * 4 / 3;
    ctx.arc(px, P.y + P.h / 2, 62, a0, a1);
    ctx.stroke();
    // Corner arcs.
    for (const cy of [P.y, P.y + P.h]) {
      ctx.beginPath();
      ctx.arc(side === 0 ? P.x : P.x + P.w, cy, 18, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
}

function drawGoals(ctx) {
  for (const side of [0, 1]) {
    const gx = side === 0 ? P.x - CFG.goalW : P.x + P.w;
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(gx, GOAL_Y0, CFG.goalW, CFG.goalH);
    // Net mesh.
    ctx.strokeStyle = 'rgba(100,116,139,0.7)';
    ctx.lineWidth = 1;
    for (let x = gx + 5; x < gx + CFG.goalW; x += 6) {
      ctx.beginPath(); ctx.moveTo(x, GOAL_Y0); ctx.lineTo(x, GOAL_Y1); ctx.stroke();
    }
    for (let y = GOAL_Y0 + 6; y < GOAL_Y1; y += 8) {
      ctx.beginPath(); ctx.moveTo(gx, y); ctx.lineTo(gx + CFG.goalW, y); ctx.stroke();
    }
    // Posts.
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(side === 0 ? P.x - 4 : P.x + P.w, GOAL_Y0 - 4, 6, 8);
    ctx.fillRect(side === 0 ? P.x - 4 : P.x + P.w, GOAL_Y1 - 4, 6, 8);
  }
}

function drawPlayer(ctx, p, isControlled, t) {
  const team = CFG.teams[p.team];
  const kit = p.role === 'GK' ? team.keeperKit : team.kit;
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath();
  ctx.ellipse(p.x + 2, p.y + CFG.playerRadius * 0.75, CFG.playerRadius * 0.9, CFG.playerRadius * 0.35, 0, 0, Math.PI * 2);
  ctx.fill();
  // Controlled-player ring.
  if (isControlled) {
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(p.x, p.y, CFG.playerRadius + 7 + Math.sin(t * 5) * 2, 0, Math.PI * 2);
    ctx.stroke();
  }
  // Body: shirt circle with trim ring, shorts arc, head.
  ctx.fillStyle = kit;
  ctx.beginPath();
  ctx.arc(p.x, p.y, CFG.playerRadius, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = team.kitTrim;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(p.x, p.y, CFG.playerRadius - 2, 0, Math.PI * 2);
  ctx.stroke();
  // Facing tick.
  ctx.strokeStyle = team.kitTrim;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(p.x, p.y);
  ctx.lineTo(p.x + p.faceX * (CFG.playerRadius + 4), p.y + p.faceY * (CFG.playerRadius + 4));
  ctx.stroke();
  // Number.
  ctx.fillStyle = p.role === 'GK' ? '#0f172a' : '#fff';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(p.idx + 1), p.x, p.y + 0.5);
  // Sprint puff when tired.
  if (p.stamina < 25) {
    ctx.fillStyle = 'rgba(255,255,255,0.8)';
    ctx.font = '11px system-ui, sans-serif';
    ctx.fillText('…', p.x, p.y - CFG.playerRadius - 8);
  }
}

function drawBall(ctx, b, t) {
  const lift = b.z * 0.35;
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath();
  ctx.ellipse(b.x + 2, b.y + CFG.ballRadius * 0.8, CFG.ballRadius * 0.9, CFG.ballRadius * 0.35, 0, 0, Math.PI * 2);
  ctx.fill();
  const bx = b.x, by = b.y - lift;
  const r = CFG.ballRadius + b.z * 0.012;
  ctx.fillStyle = '#f8fafc';
  ctx.beginPath();
  ctx.arc(bx, by, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  // Pentagon patches, rotating with travel.
  const rot = t * 2 + b.x * 0.02;
  ctx.fillStyle = '#0f172a';
  for (let i = 0; i < 3; i++) {
    const a = rot + (i * Math.PI * 2) / 3;
    ctx.beginPath();
    ctx.arc(bx + Math.cos(a) * r * 0.55, by + Math.sin(a) * r * 0.55, r * 0.22, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawHUD(ctx, m) {
  const t0 = CFG.teams[0], t1 = CFG.teams[1];
  const w = 560, h = 64, x = (CFG.canvasW - w) / 2, y = 10;
  ctx.fillStyle = 'rgba(2,6,23,0.82)';
  roundRect(ctx, x, y, w, h, 12);
  ctx.fill();
  ctx.textBaseline = 'middle';
  // Team chips.
  ctx.fillStyle = t0.kit;
  roundRect(ctx, x + 10, y + 12, 26, 40, 6); ctx.fill();
  ctx.fillStyle = t1.kit;
  roundRect(ctx, x + w - 36, y + 12, 26, 40, 6); ctx.fill();
  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(t0.short, x + 44, y + 24);
  ctx.font = '15px system-ui, sans-serif';
  ctx.fillStyle = '#cbd5e1';
  ctx.fillText(t0.name, x + 44, y + 46);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.fillText(t1.short, x + w - 44, y + 24);
  ctx.font = '15px system-ui, sans-serif';
  ctx.fillStyle = '#cbd5e1';
  ctx.fillText(t1.name, x + w - 44, y + 46);
  // Score + clock in the middle.
  ctx.textAlign = 'center';
  ctx.fillStyle = '#facc15';
  ctx.font = 'bold 30px system-ui, sans-serif';
  ctx.fillText(`${m.score[0]}  –  ${m.score[1]}`, CFG.canvasW / 2, y + 24);
  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 17px system-ui, sans-serif';
  ctx.fillText(fmtClock(m.clock), CFG.canvasW / 2, y + 50);
  // Stamina bar for the controlled player.
  const ctrl = m.players[m.controlledIdx];
  const bx = 70, by = CFG.canvasH - 34, bw = 220, bh = 14;
  ctx.fillStyle = 'rgba(2,6,23,0.7)';
  roundRect(ctx, bx - 8, by - 20, bw + 16, 44, 8); ctx.fill();
  ctx.fillStyle = '#e2e8f0';
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`YOU · #${ctrl.idx + 1} ${ctrl.role} · STAMINA`, bx, by - 10);
  ctx.fillStyle = '#1e293b';
  roundRect(ctx, bx, by, bw, bh, 7); ctx.fill();
  const st = ctrl.stamina / CFG.staminaMax;
  ctx.fillStyle = st > 0.5 ? '#22c55e' : st > 0.25 ? '#facc15' : '#ef4444';
  if (st > 0.02) { roundRect(ctx, bx, by, bw * st, bh, 7); ctx.fill(); }
  // Controls hint, bottom right.
  ctx.fillStyle = 'rgba(2,6,23,0.7)';
  roundRect(ctx, CFG.canvasW - 430, by - 20, 360, 44, 8); ctx.fill();
  ctx.fillStyle = '#e2e8f0';
  ctx.font = '13px system-ui, sans-serif';
  ctx.fillText('WASD move · Space pass/shoot · Shift sprint · Tab switch', CFG.canvasW - 420, by - 2);
  // Transient message banner.
  if (m.messageT > 0 && m.message) {
    ctx.font = 'bold 26px system-ui, sans-serif';
    const tw = ctx.measureText(m.message).width;
    ctx.fillStyle = 'rgba(2,6,23,0.75)';
    roundRect(ctx, CFG.canvasW / 2 - tw / 2 - 18, 92, tw + 36, 44, 10); ctx.fill();
    ctx.fillStyle = '#facc15';
    ctx.textAlign = 'center';
    ctx.fillText(m.message, CFG.canvasW / 2, 115);
  }
}

function drawTitle(ctx, m, t) {
  ctx.fillStyle = 'rgba(2,6,23,0.55)';
  ctx.fillRect(0, 0, CFG.canvasW, CFG.canvasH);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#facc15';
  ctx.font = 'bold 64px system-ui, sans-serif';
  ctx.fillText('HARBOUR LIGHTS', CFG.canvasW / 2, 240);
  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 40px system-ui, sans-serif';
  ctx.fillText('vs  CLIFFSIDE ROVERS', CFG.canvasW / 2, 300);
  ctx.fillStyle = '#cbd5e1';
  ctx.font = '20px system-ui, sans-serif';
  ctx.fillText('A 5-a-side seaside derby under the lights · 2:00 on the clock', CFG.canvasW / 2, 350);
  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 22px system-ui, sans-serif';
  const pulse = 0.65 + Math.sin(t * 4) * 0.35;
  ctx.globalAlpha = pulse;
  ctx.fillText('Press ENTER or click to kick off', CFG.canvasW / 2, 430);
  ctx.globalAlpha = 1;
  ctx.fillStyle = '#94a3b8';
  ctx.font = '16px system-ui, sans-serif';
  ctx.fillText('WASD / arrows to move · Space to pass or shoot · Shift to sprint · Tab to switch player', CFG.canvasW / 2, 470);
  ctx.fillText('You are Harbour Lights #5 — shape the move, don\'t chase the ball.', CFG.canvasW / 2, 496);
}

function drawGoalBanner(ctx, m) {
  const team = CFG.teams[m.lastGoalTeam];
  ctx.fillStyle = 'rgba(2,6,23,0.45)';
  ctx.fillRect(0, 0, CFG.canvasW, CFG.canvasH);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#facc15';
  ctx.font = 'bold 84px system-ui, sans-serif';
  ctx.fillText('GOAL!', CFG.canvasW / 2, 300);
  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 32px system-ui, sans-serif';
  ctx.fillText(`${team.name}  ·  ${m.score[0]} – ${m.score[1]}`, CFG.canvasW / 2, 360);
  ctx.fillStyle = '#cbd5e1';
  ctx.font = '20px system-ui, sans-serif';
  ctx.fillText('The crowd is on its feet — kickoff resumes in a moment.', CFG.canvasW / 2, 400);
}

function drawEnd(ctx, m) {
  ctx.fillStyle = 'rgba(2,6,23,0.72)';
  ctx.fillRect(0, 0, CFG.canvasW, CFG.canvasH);
  ctx.textAlign = 'center';
  const winner = m.score[0] > m.score[1] ? 0 : m.score[1] > m.score[0] ? 1 : -1;
  ctx.fillStyle = '#facc15';
  ctx.font = 'bold 56px system-ui, sans-serif';
  ctx.fillText('FULL TIME', CFG.canvasW / 2, 180);
  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 44px system-ui, sans-serif';
  ctx.fillText(`${CFG.teams[0].short}  ${m.score[0]} – ${m.score[1]}  ${CFG.teams[1].short}`, CFG.canvasW / 2, 250);
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.fillStyle = winner === -1 ? '#e2e8f0' : '#22c55e';
  ctx.fillText(
    winner === -1 ? 'A hard-fought draw under the lights.'
      : winner === 0 ? 'Harbour Lights take the derby!' : 'Cliffside Rovers steal it at the death.',
    CFG.canvasW / 2, 300);
  // Goal log.
  ctx.font = '18px system-ui, sans-serif';
  ctx.fillStyle = '#cbd5e1';
  let y = 350;
  if (m.events.length === 0) ctx.fillText('No goals — a goalless stalemate.', CFG.canvasW / 2, y);
  for (const ev of m.events) {
    ctx.fillText(`${ev.stamp}  ${CFG.teams[ev.team].name} — ${ev.scorer}`, CFG.canvasW / 2, y);
    y += 28;
  }
  ctx.fillStyle = '#94a3b8';
  ctx.font = '16px system-ui, sans-serif';
  ctx.fillText(`Shots ${m.stats.shots[0]}–${m.stats.shots[1]} · Passes ${m.stats.passes[0]}–${m.stats.passes[1]} · Saves ${m.stats.saves[0]}–${m.stats.saves[1]}`, CFG.canvasW / 2, y + 24);
  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.fillText('Press ENTER to play again', CFG.canvasW / 2, y + 72);
}

export function render(ctx, m, t) {
  drawPitch(ctx);
  drawGoals(ctx);
  drawCrowd(ctx, t, m.crowdExcite, m.seed);
  for (const p of m.players) drawPlayer(ctx, p, m.players.indexOf(p) === m.controlledIdx && m.phase === 'play', t);
  drawBall(ctx, m.ball, t);
  drawHUD(ctx, m);
  if (m.phase === 'title') drawTitle(ctx, m, t);
  else if (m.phase === 'goal') drawGoalBanner(ctx, m);
  else if (m.phase === 'end') drawEnd(ctx, m);
}
