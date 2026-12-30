// Drawing the rink: pebbled ice, house rings, stones, brush trail,
// aim guide and the scoreboard in the sport's own spirit.
import { VIEW, SHEET, HOUSE, HACK, HOG_X, STONE_R, TEAMS, ENDS, STONES_PER_END } from './config.js';
import { distToButton } from './scoring.js';

const pebbles = [];
for (let i = 0; i < 900; i++) {
  pebbles.push({
    x: SHEET.x + ((i * 613) % SHEET.w),
    y: SHEET.y + ((i * 389) % SHEET.h),
    r: 0.8 + (i % 3) * 0.5,
  });
}

export function drawGame(ctx, g) {
  drawBackdrop(ctx);
  drawSheet(ctx, g);
  drawAim(ctx, g);
  drawTrails(ctx, g);
  for (const s of g.stones) if (s.live) drawStone(ctx, s, g);
  if (g.phase === 'aim' || g.phase === 'power') drawStone(ctx, g.current, g, true);
  if (g.sweeping && g.brush.stone) drawBrush(ctx, g);
  drawScoreboard(ctx, g);
  drawBanner(ctx, g);
}

function drawBackdrop(ctx) {
  const grad = ctx.createLinearGradient(0, 0, 0, VIEW.h);
  grad.addColorStop(0, '#10293f');
  grad.addColorStop(1, '#081826');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  ctx.fillStyle = 'rgba(255,255,255,.05)';
  for (let i = 0; i < 26; i++) ctx.fillRect((i * 173) % VIEW.w, 18 + (i % 3) * 16, 46, 5);
}

function drawSheet(ctx, g) {
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,.5)';
  ctx.shadowBlur = 24;
  ctx.fillStyle = '#dceef7';
  roundRect(ctx, SHEET.x, SHEET.y, SHEET.w, SHEET.h, 18);
  ctx.fill();
  ctx.restore();
  const ice = ctx.createLinearGradient(SHEET.x, 0, SHEET.x + SHEET.w, 0);
  ice.addColorStop(0, '#cfe6f2');
  ice.addColorStop(0.55, '#eef7fc');
  ice.addColorStop(1, '#d7ecf7');
  ctx.fillStyle = ice;
  roundRect(ctx, SHEET.x, SHEET.y, SHEET.w, SHEET.h, 18);
  ctx.fill();
  ctx.fillStyle = 'rgba(120,170,205,.35)';
  for (const p of pebbles) { ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 7); ctx.fill(); }
  // Centre line and hog line.
  ctx.strokeStyle = 'rgba(70,130,175,.55)';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(SHEET.x + 14, HOUSE.y); ctx.lineTo(SHEET.x + SHEET.w - 14, HOUSE.y); ctx.stroke();
  ctx.strokeStyle = '#c73e4d';
  ctx.lineWidth = 7;
  ctx.beginPath(); ctx.moveTo(HOG_X, SHEET.y + 10); ctx.lineTo(HOG_X, SHEET.y + SHEET.h - 10); ctx.stroke();
  ctx.fillStyle = '#8f1d29';
  ctx.font = '700 15px system-ui, sans-serif';
  ctx.fillText('HOG LINE', HOG_X - 34, SHEET.y + 30);
  // Tee line through the house.
  ctx.strokeStyle = 'rgba(70,130,175,.6)';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(HOUSE.x, SHEET.y + 14); ctx.lineTo(HOUSE.x, SHEET.y + SHEET.h - 14); ctx.stroke();
  drawHouse(ctx);
  // Hack.
  ctx.fillStyle = '#274b63';
  roundRect(ctx, HACK.x - 34, HACK.y - 26, 16, 52, 5); ctx.fill();
  ctx.fillStyle = '#456d87';
  ctx.font = '700 14px system-ui, sans-serif';
  ctx.fillText('HACK', HACK.x - 42, HACK.y + 52);
}

function drawHouse(ctx) {
  const colors = ['#2f6fb4', '#f4fafd', '#d63a49', '#f4fafd'];
  HOUSE.rings.forEach((r, i) => {
    ctx.beginPath();
    ctx.arc(HOUSE.x, HOUSE.y, r, 0, 7);
    ctx.fillStyle = colors[i];
    ctx.fill();
    ctx.strokeStyle = 'rgba(30,70,105,.35)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  });
  ctx.beginPath();
  ctx.arc(HOUSE.x, HOUSE.y, 7, 0, 7);
  ctx.fillStyle = '#274b63';
  ctx.fill();
}

function drawStone(ctx, s, g, atHack = false) {
  const team = TEAMS[s.team];
  ctx.save();
  ctx.shadowColor = 'rgba(20,50,80,.45)';
  ctx.shadowBlur = 7;
  ctx.shadowOffsetY = 4;
  const body = ctx.createRadialGradient(s.x - 6, s.y - 7, 3, s.x, s.y, STONE_R + 2);
  body.addColorStop(0, '#9fb4c2');
  body.addColorStop(0.65, '#5d7484');
  body.addColorStop(1, '#33485a');
  ctx.beginPath(); ctx.arc(s.x, s.y, STONE_R, 0, 7);
  ctx.fillStyle = body; ctx.fill();
  ctx.restore();
  ctx.beginPath(); ctx.arc(s.x, s.y, STONE_R - 4.5, 0, 7);
  ctx.fillStyle = '#e8f1f6'; ctx.fill();
  // Handle in team colour, turned by the stone's spin.
  const a = atHack ? g.aimAngle : (s.handleAngle || 0);
  ctx.save();
  ctx.translate(s.x, s.y);
  ctx.rotate(a);
  ctx.fillStyle = team.color;
  roundRect(ctx, -11, -4.5, 22, 9, 4.5); ctx.fill();
  ctx.fillStyle = team.dark;
  ctx.beginPath(); ctx.arc(0, 0, 4, 0, 7); ctx.fill();
  ctx.restore();
  if (g.shot === s) {
    ctx.beginPath(); ctx.arc(s.x, s.y, STONE_R + 6, 0, 7);
    ctx.strokeStyle = '#f5b921'; ctx.lineWidth = 3; ctx.stroke();
  }
}

function drawTrails(ctx, g) {
  for (const s of g.stones) {
    for (const t of s.trail) {
      ctx.beginPath();
      ctx.arc(t.x, t.y, 13 * t.a + 3, 0, 7);
      ctx.fillStyle = `rgba(255,255,255,${0.34 * t.a})`;
      ctx.fill();
    }
  }
}

function drawBrush(ctx, g) {
  const s = g.brush.stone;
  const sp = Math.hypot(s.vx, s.vy) || 1;
  const ux = s.vx / sp, uy = s.vy / sp;
  const bx = s.x + ux * 34, by = s.y + uy * 34;
  const wob = Math.sin(g.time * 34) * 9;
  ctx.save();
  ctx.translate(bx - uy * wob, by + ux * wob);
  ctx.rotate(Math.atan2(uy, ux));
  ctx.fillStyle = '#f5b921';
  roundRect(ctx, -6, -24, 12, 48, 5); ctx.fill();
  ctx.fillStyle = '#b57f0e';
  for (let i = -20; i <= 20; i += 6) ctx.fillRect(-6, i, 12, 2.5);
  ctx.strokeStyle = '#7a5a12';
  ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(4, 0); ctx.lineTo(58, -34); ctx.stroke();
  ctx.restore();
  ctx.fillStyle = '#8f1d29';
  ctx.font = '800 19px system-ui, sans-serif';
  ctx.fillText('SWEEP!', bx - 36, by - 44);
}

function drawAim(ctx, g) {
  if (g.phase !== 'aim' && g.phase !== 'power') return;
  const a = g.aimAngle;
  // Predicted line with curl bend.
  ctx.save();
  ctx.strokeStyle = 'rgba(227,63,78,.75)';
  ctx.lineWidth = 3;
  ctx.setLineDash([10, 9]);
  ctx.beginPath();
  let x = HACK.x, y = HACK.y;
  ctx.moveTo(x, y);
  const steps = 46;
  for (let i = 1; i <= steps; i++) {
    const t = i / steps;
    x = HACK.x + Math.cos(a) * 880 * t;
    y = HACK.y + Math.sin(a) * 880 * t + g.spin * 58 * t * t;
    ctx.lineTo(x, y);
  }
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.beginPath(); ctx.arc(x, y, 12, 0, 7);
  ctx.strokeStyle = '#e33f4e'; ctx.lineWidth = 3; ctx.stroke();
  ctx.restore();
  // Weight meter: draw / take-out zones marked like a skip's call.
  const mx = 470, my = 648, mw = 340;
  ctx.fillStyle = 'rgba(8,24,38,.78)';
  roundRect(ctx, mx - 14, my - 30, mw + 28, 58, 10); ctx.fill();
  ctx.fillStyle = '#dceef7';
  ctx.font = '700 14px system-ui, sans-serif';
  ctx.fillText('WEIGHT', mx, my - 10);
  ctx.fillStyle = '#274b63';
  roundRect(ctx, mx, my, mw, 14, 7); ctx.fill();
  const frac = (g.power - 260) / 500;
  ctx.fillStyle = frac < 0.55 ? '#17b6a7' : frac < 0.8 ? '#f5b921' : '#e33f4e';
  roundRect(ctx, mx, my, mw * Math.max(0.02, Math.min(1, frac)), 14, 7); ctx.fill();
  ctx.fillStyle = '#dceef7';
  ctx.font = '600 12px system-ui, sans-serif';
  ctx.fillText('draw', mx + 88, my + 30);
  ctx.fillText('hit', mx + 238, my + 30);
  ctx.fillText(g.spin < 0 ? 'curl ⟲ Q/E' : 'curl ⟳ Q/E', mx + mw - 66, my - 10);
}

function drawScoreboard(ctx, g) {
  ctx.fillStyle = 'rgba(8,24,38,.88)';
  roundRect(ctx, 40, 14, 1200, 64, 12); ctx.fill();
  ctx.fillStyle = '#f5b921';
  ctx.font = '900 27px system-ui, sans-serif';
  ctx.fillText('HAMMER & FROST', 62, 55);
  ctx.fillStyle = '#dceef7';
  ctx.font = '700 17px system-ui, sans-serif';
  ctx.fillText(`END ${Math.min(g.end, ENDS)} / ${ENDS}`, 330, 55);
  TEAMS.forEach((team, i) => {
    const x = 470 + i * 290;
    ctx.fillStyle = team.color;
    ctx.beginPath(); ctx.arc(x, 46, 13, 0, 7); ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = '800 19px system-ui, sans-serif';
    ctx.fillText(team.name, x + 22, 53);
    ctx.font = '900 30px system-ui, sans-serif';
    ctx.fillText(String(g.score[i]), x + 112, 57);
    if (g.hammer === i) {
      ctx.fillStyle = '#f5b921';
      ctx.font = '800 15px system-ui, sans-serif';
      ctx.fillText('🔨 HAMMER', x + 150, 53);
    }
    // Stones remaining this end.
    const left = STONES_PER_END - g.thrown[i];
    for (let k = 0; k < left; k++) {
      ctx.fillStyle = team.color;
      ctx.beginPath(); ctx.arc(x + 24 + k * 18, 70, 6, 0, 7); ctx.fill();
    }
  });
  ctx.fillStyle = '#9fc3da';
  ctx.font = '600 14px system-ui, sans-serif';
  const shot = g.shot ? `${TEAMS[g.shot.team].name} shot · ${Math.round(distToButton(g.shot))}px` : 'house empty';
  ctx.fillText(shot, 1062, 55);
}

function drawBanner(ctx, g) {
  const lines = {
    aim: 'Aim with mouse · Q/E curl · hold SPACE or mouse for weight, release to throw',
    power: 'Release to throw!',
    slide: 'Hold SPACE / mouse to SWEEP — farther and more bend',
    rival: g.rivalCall || 'Rival is throwing…',
    endScore: g.message,
    over: g.message,
  };
  const text = lines[g.phase] || '';
  if (!text) return;
  ctx.font = '800 21px system-ui, sans-serif';
  const w = ctx.measureText(text).width + 44;
  ctx.fillStyle = 'rgba(8,24,38,.86)';
  roundRect(ctx, (VIEW.w - w) / 2, 632, w, 42, 12); ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.textAlign = 'center';
  ctx.fillText(text, VIEW.w / 2, 660);
  ctx.textAlign = 'left';
  if (g.phase === 'over') {
    ctx.fillStyle = 'rgba(8,24,38,.72)';
    ctx.fillRect(0, 250, VIEW.w, 190);
    ctx.fillStyle = '#f5b921';
    ctx.font = '900 54px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(g.score[0] > g.score[1] ? 'YOU WIN THE BONSPIEL' : g.score[0] < g.score[1] ? 'RIVAL TAKES IT' : 'A DRAWN BONSPIEL', VIEW.w / 2, 335);
    ctx.fillStyle = '#fff';
    ctx.font = '700 24px system-ui, sans-serif';
    ctx.fillText(`${g.score[0]} — ${g.score[1]} · press R to play again`, VIEW.w / 2, 385);
    ctx.textAlign = 'left';
  }
}

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
