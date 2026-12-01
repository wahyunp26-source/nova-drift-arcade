// Nova Drift — all drawing: parallax space, entities, HUD, title and game-over screens.
import { GAME_CONFIG as CFG, PALETTE } from './config.js';

export function createStarfield(rng, count) {
  const layers = [[], [], []];
  for (let i = 0; i < count; i++) {
    const layer = i % 3;
    layers[layer].push({
      x: rng() * CFG.width,
      y: rng() * CFG.height,
      size: layer === 0 ? 1 : layer === 1 ? 1.8 : 2.8,
      twinkle: rng() * Math.PI * 2,
    });
  }
  return layers;
}

export function drawBackground(ctx, stars, time) {
  const g = ctx.createLinearGradient(0, 0, 0, CFG.height);
  g.addColorStop(0, PALETTE.bgTop);
  g.addColorStop(0.55, PALETTE.bgMid);
  g.addColorStop(1, PALETTE.bgBottom);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, CFG.width, CFG.height);

  drawNebula(ctx, 300, 180, 320, PALETTE.nebulaA);
  drawNebula(ctx, 1020, 520, 380, PALETTE.nebulaB);
  drawNebula(ctx, 900, 120, 240, PALETTE.nebulaC);
  drawNebula(ctx, 180, 600, 260, PALETTE.nebulaB);

  const speeds = [14, 34, 70];
  for (let l = 0; l < 3; l++) {
    for (const s of stars[l]) {
      const y = (s.y + time * speeds[l]) % CFG.height;
      const tw = 0.55 + 0.45 * Math.sin(time * 2 + s.twinkle);
      ctx.globalAlpha = tw * (0.5 + l * 0.25);
      ctx.fillStyle = l === 2 ? '#e0f2fe' : '#cbd5e1';
      ctx.fillRect(s.x, y, s.size, s.size);
    }
  }
  ctx.globalAlpha = 1;
}

function drawNebula(ctx, x, y, r, color) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, color);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

export function drawShip(ctx, ship, time) {
  ctx.save();
  ctx.translate(ship.x, ship.y);
  ctx.rotate(ship.angle + Math.PI / 2);

  // Engine trail flame.
  const flick = 14 + Math.sin(time * 30) * 5;
  const trail = ctx.createLinearGradient(0, 14, 0, 14 + flick + 18);
  trail.addColorStop(0, 'rgba(103,232,249,0.85)');
  trail.addColorStop(1, 'rgba(103,232,249,0)');
  ctx.fillStyle = trail;
  ctx.beginPath();
  ctx.moveTo(-6, 14);
  ctx.lineTo(0, 14 + flick + 16);
  ctx.lineTo(6, 14);
  ctx.closePath();
  ctx.fill();

  const blink = ship.invuln > 0 && Math.floor(time * 14) % 2 === 0;
  ctx.globalAlpha = blink ? 0.35 : 1;
  ctx.shadowColor = PALETTE.shipGlow;
  ctx.shadowBlur = 18;
  ctx.fillStyle = PALETTE.ship;
  ctx.beginPath();
  ctx.moveTo(0, -20);
  ctx.lineTo(13, 12);
  ctx.lineTo(5, 8);
  ctx.lineTo(0, 12);
  ctx.lineTo(-5, 8);
  ctx.lineTo(-13, 12);
  ctx.closePath();
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#ecfeff';
  ctx.beginPath();
  ctx.arc(0, -4, 4.5, 0, Math.PI * 2);
  ctx.fill();

  if (ship.shield) {
    ctx.globalAlpha = 0.7 + 0.2 * Math.sin(time * 6);
    ctx.strokeStyle = PALETTE.shield;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(0, 0, 30, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

export function drawOrb(ctx, orb, time) {
  const pulse = 1 + 0.18 * Math.sin(time * 5 + orb.pulse);
  ctx.save();
  ctx.shadowColor = PALETTE.orbGlow;
  ctx.shadowBlur = 16;
  ctx.fillStyle = PALETTE.orb;
  ctx.beginPath();
  ctx.arc(orb.x, orb.y, orb.radius * pulse, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#fefce8';
  ctx.beginPath();
  ctx.arc(orb.x, orb.y, orb.radius * 0.45 * pulse, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawShard(ctx, shard) {
  ctx.save();
  ctx.translate(shard.x, shard.y);
  ctx.rotate(shard.rot);
  ctx.shadowColor = 'rgba(244,114,182,0.7)';
  ctx.shadowBlur = 14;
  ctx.fillStyle = PALETTE.shardCore;
  ctx.strokeStyle = PALETTE.shardEdge;
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let i = 0; i < shard.spikes; i++) {
    const a = (i / shard.spikes) * Math.PI * 2;
    const r = i % 2 === 0 ? shard.radius : shard.radius * 0.55;
    const px = Math.cos(a) * r;
    const py = Math.sin(a) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.shadowBlur = 0;
  ctx.fillStyle = PALETTE.shard;
  ctx.beginPath();
  ctx.arc(0, 0, shard.radius * 0.28, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawPickup(ctx, pickup, time) {
  const bob = Math.sin(time * 4 + pickup.pulse) * 3;
  const y = pickup.y + bob;
  ctx.save();
  ctx.translate(pickup.x, y);
  const color = pickup.type === 'shield' ? PALETTE.shield : pickup.type === 'overdrive' ? PALETTE.overdrive : PALETTE.heart;
  ctx.shadowColor = color;
  ctx.shadowBlur = 16;
  ctx.fillStyle = 'rgba(2,6,23,0.85)';
  ctx.strokeStyle = color;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, 17, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.shadowBlur = 0;
  ctx.fillStyle = color;
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const label = pickup.type === 'shield' ? 'S' : pickup.type === 'overdrive' ? '2x' : '+';
  ctx.fillText(label, 0, 1);
  ctx.restore();
}

export function drawParticles(ctx, particles) {
  for (const p of particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

export function drawFloatingTexts(ctx, texts) {
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (const t of texts) {
    ctx.globalAlpha = Math.max(0, t.life / t.maxLife);
    ctx.font = 'bold 18px system-ui, sans-serif';
    ctx.fillStyle = t.color;
    ctx.fillText(t.text, t.x, t.y);
  }
  ctx.globalAlpha = 1;
}

function drawHeart(ctx, x, y, size, filled) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size / 16, size / 16);
  ctx.beginPath();
  ctx.moveTo(0, 5);
  ctx.bezierCurveTo(-9, -3, -6, -11, 0, -5);
  ctx.bezierCurveTo(6, -11, 9, -3, 0, 5);
  ctx.closePath();
  ctx.fillStyle = filled ? PALETTE.heart : 'rgba(148,163,184,0.35)';
  ctx.shadowColor = filled ? 'rgba(251,113,133,0.8)' : 'transparent';
  ctx.shadowBlur = filled ? 8 : 0;
  ctx.fill();
  ctx.restore();
}

export function drawHud(ctx, state) {
  // Top bar backdrop.
  ctx.fillStyle = 'rgba(2,6,23,0.55)';
  ctx.fillRect(0, 0, CFG.width, 64);

  // Lives as hearts, top-left.
  for (let i = 0; i < CFG.maxLives; i++) {
    drawHeart(ctx, 34 + i * 34, 32, 15, i < state.lives);
  }
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = PALETTE.dim;
  ctx.fillText('LIVES', 30, 56);

  // Score, big top-center.
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.text;
  ctx.font = '800 34px system-ui, sans-serif';
  ctx.shadowColor = 'rgba(167,139,250,0.7)';
  ctx.shadowBlur = 12;
  ctx.fillText(String(state.score).padStart(6, '0'), CFG.width / 2, 26);
  ctx.shadowBlur = 0;
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.fillStyle = PALETTE.dim;
  ctx.fillText('SCORE', CFG.width / 2, 52);

  // Combo meter under the score.
  if (state.combo > 1) {
    const w = 130;
    const frac = Math.min(1, state.comboTimer / CFG.comboWindow);
    ctx.fillStyle = 'rgba(148,163,184,0.35)';
    ctx.fillRect(CFG.width / 2 - w / 2, 60, w, 5);
    ctx.fillStyle = state.overdrive > 0 ? PALETTE.overdrive : PALETTE.orb;
    ctx.fillRect(CFG.width / 2 - w / 2, 60, w * frac, 5);
    ctx.font = '800 15px system-ui, sans-serif';
    ctx.fillStyle = state.overdrive > 0 ? PALETTE.overdrive : PALETTE.orb;
    ctx.fillText('COMBO x' + state.combo, CFG.width / 2, 80);
  }

  // Wave, top-right.
  ctx.textAlign = 'right';
  ctx.fillStyle = PALETTE.text;
  ctx.font = '800 26px system-ui, sans-serif';
  ctx.fillText('WAVE ' + state.wave, CFG.width - 28, 26);
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.fillStyle = state.surge ? PALETTE.danger : PALETTE.dim;
  ctx.fillText(state.surge ? '⚠ SURGE STORM ⚠' : 'CLEAR THE BELT', CFG.width - 28, 50);

  // Dash cooldown, bottom-left.
  const dashFrac = state.dashCooldown > 0 ? 1 - state.dashCooldown / CFG.dashCooldown : 1;
  ctx.textAlign = 'left';
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.fillStyle = PALETTE.dim;
  ctx.fillText('DASH [SPACE]', 28, CFG.height - 34);
  ctx.fillStyle = 'rgba(148,163,184,0.3)';
  ctx.fillRect(28, CFG.height - 26, 120, 6);
  ctx.fillStyle = dashFrac >= 1 ? PALETTE.ship : 'rgba(103,232,249,0.45)';
  ctx.fillRect(28, CFG.height - 26, 120 * dashFrac, 6);

  if (state.overdrive > 0) {
    ctx.textAlign = 'right';
    ctx.font = '800 15px system-ui, sans-serif';
    ctx.fillStyle = PALETTE.overdrive;
    ctx.fillText('OVERDRIVE 2x — ' + state.overdrive.toFixed(0) + 's', CFG.width - 28, CFG.height - 28);
  }
  if (state.shield) {
    ctx.textAlign = 'right';
    ctx.font = '800 15px system-ui, sans-serif';
    ctx.fillStyle = PALETTE.shield;
    ctx.fillText('SHIELD READY', CFG.width - 28, CFG.height - 50);
  }
}

export function drawTitle(ctx, best) {
  ctx.fillStyle = 'rgba(2,6,23,0.55)';
  ctx.fillRect(0, 0, CFG.width, CFG.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.accent;
  ctx.font = '800 22px system-ui, sans-serif';
  ctx.fillText('✦  A  N E O N  A R C A D E  ✦', CFG.width / 2, 150);
  ctx.fillStyle = PALETTE.text;
  ctx.font = '900 96px system-ui, sans-serif';
  ctx.shadowColor = 'rgba(103,232,249,0.8)';
  ctx.shadowBlur = 30;
  ctx.fillText('NOVA DRIFT', CFG.width / 2, 250);
  ctx.shadowBlur = 0;
  ctx.fillStyle = PALETTE.orb;
  ctx.font = '600 22px system-ui, sans-serif';
  ctx.fillText('Ride the belt. Grab the light. Dodge the void.', CFG.width / 2, 300);
  ctx.fillStyle = PALETTE.text;
  ctx.font = '600 19px system-ui, sans-serif';
  ctx.fillText('WASD / ARROWS or MOUSE to fly  •  SPACE to dash  •  P to pause  •  M to mute', CFG.width / 2, 380);
  ctx.fillStyle = PALETTE.dim;
  ctx.font = '500 17px system-ui, sans-serif';
  ctx.fillText('Collect lumen orbs to build your combo — graze shards for bonus points.', CFG.width / 2, 412);
  ctx.fillText('One hit costs a life. Every 5th wave is a SURGE storm. Shield, Overdrive and Hearts help.', CFG.width / 2, 440);
  const blink = Math.floor(performance.now() / 500) % 2 === 0;
  if (blink) {
    ctx.fillStyle = PALETTE.ship;
    ctx.font = '800 28px system-ui, sans-serif';
    ctx.fillText('— PRESS ENTER TO LAUNCH —', CFG.width / 2, 520);
  }
  if (best > 0) {
    ctx.fillStyle = PALETTE.orb;
    ctx.font = '700 18px system-ui, sans-serif';
    ctx.fillText('BEST SCORE  ' + best, CFG.width / 2, 570);
  }
}

export function drawPaused(ctx) {
  ctx.fillStyle = 'rgba(2,6,23,0.6)';
  ctx.fillRect(0, 0, CFG.width, CFG.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.text;
  ctx.font = '900 64px system-ui, sans-serif';
  ctx.fillText('PAUSED', CFG.width / 2, CFG.height / 2 - 10);
  ctx.fillStyle = PALETTE.dim;
  ctx.font = '600 20px system-ui, sans-serif';
  ctx.fillText('Press P to resume  •  R to restart', CFG.width / 2, CFG.height / 2 + 40);
}

export function drawGameOver(ctx, state) {
  ctx.fillStyle = 'rgba(2,6,23,0.68)';
  ctx.fillRect(0, 0, CFG.width, CFG.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.danger;
  ctx.font = '900 72px system-ui, sans-serif';
  ctx.shadowColor = 'rgba(251,113,133,0.7)';
  ctx.shadowBlur = 24;
  ctx.fillText('GAME OVER', CFG.width / 2, 240);
  ctx.shadowBlur = 0;
  ctx.fillStyle = PALETTE.dim;
  ctx.font = '700 18px system-ui, sans-serif';
  ctx.fillText('FINAL SCORE', CFG.width / 2, 300);
  ctx.fillStyle = PALETTE.text;
  ctx.font = '900 84px system-ui, sans-serif';
  ctx.shadowColor = 'rgba(167,139,250,0.8)';
  ctx.shadowBlur = 20;
  ctx.fillText(String(state.score), CFG.width / 2, 380);
  ctx.shadowBlur = 0;
  ctx.fillStyle = PALETTE.orb;
  ctx.font = '700 22px system-ui, sans-serif';
  ctx.fillText('WAVE REACHED  ' + state.wave + '   •   BEST  ' + state.best, CFG.width / 2, 440);
  if (state.score >= state.best && state.score > 0) {
    ctx.fillStyle = PALETTE.orb;
    ctx.font = '800 20px system-ui, sans-serif';
    ctx.fillText('★ NEW BEST SCORE ★', CFG.width / 2, 480);
  }
  const blink = Math.floor(performance.now() / 500) % 2 === 0;
  if (blink) {
    ctx.fillStyle = PALETTE.ship;
    ctx.font = '800 26px system-ui, sans-serif';
    ctx.fillText('PRESS R TO RESTART', CFG.width / 2, 540);
  }
  ctx.fillStyle = PALETTE.dim;
  ctx.font = '500 16px system-ui, sans-serif';
  ctx.fillText('Press ENTER for the title screen', CFG.width / 2, 580);
}

export function drawWaveBanner(ctx, text, alpha) {
  if (alpha <= 0) return;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.text;
  ctx.font = '900 54px system-ui, sans-serif';
  ctx.shadowColor = 'rgba(167,139,250,0.9)';
  ctx.shadowBlur = 22;
  ctx.fillText(text, CFG.width / 2, CFG.height / 2 - 60);
  ctx.restore();
}
