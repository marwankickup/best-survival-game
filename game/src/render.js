// render.js — everything the eye sees: world, creatures, light and HUD.
// One job: draw one frame of Emberfall Isle from the game state.

import { WORLD_W, WORLD_H, LAKE, inLake } from './world.js';
import { RECIPES, canCraft, ITEM_LABEL, ITEM_COLOR } from './crafting.js';

const VW = 1280, VH = 720;
const TAU = Math.PI * 2;

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function bar(ctx, x, y, w, h, frac, fill, label, icon) {
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  rr(ctx, x - 2, y - 2, w + 4, h + 4, 6); ctx.fill();
  ctx.fillStyle = '#222a22'; rr(ctx, x, y, w, h, 4); ctx.fill();
  ctx.fillStyle = fill; rr(ctx, x, y, w * Math.max(0, Math.min(1, frac)), h, 4); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillText(`${icon} ${label} ${Math.round(frac * 100)}`, x + 8, y + h / 2 + 0.5);
}

export function drawWorld(ctx, game, cam) {
  const { world, player, time } = game;
  const dayFrac = time; // 0..1 across the day
  const night = game.isNight;
  ctx.save();
  ctx.translate(-cam.x, -cam.y);
  // Ground: meadow with warm patches, sand rim, lake. Filled in world space
  // so the whole visible view is grass, wherever the camera sits.
  ctx.fillStyle = '#3f7a34'; ctx.fillRect(cam.x - 20, cam.y - 20, VW + 40, VH + 40);
  // Grass patches.
  for (let i = 0; i < 90; i++) {
    const gx = ((i * 397) % WORLD_W), gy = ((i * 613) % WORLD_H);
    ctx.fillStyle = i % 3 === 0 ? 'rgba(46,110,40,0.5)' : 'rgba(120,170,70,0.35)';
    ctx.beginPath(); ctx.ellipse(gx, gy, 90 + (i % 5) * 22, 55 + (i % 4) * 16, (i % 7) * 0.4, 0, TAU); ctx.fill();
  }
  // Sand rim.
  ctx.strokeStyle = '#d9c184'; ctx.lineWidth = 46; ctx.strokeRect(23, 23, WORLD_W - 46, WORLD_H - 46);
  // Lake.
  ctx.fillStyle = '#3d7ea6';
  ctx.beginPath(); ctx.ellipse(LAKE.x, LAKE.y, LAKE.rx, LAKE.ry, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  ctx.beginPath(); ctx.ellipse(LAKE.x - 40, LAKE.y - 30, LAKE.rx * 0.55, LAKE.ry * 0.4, -0.3, 0, TAU); ctx.fill();
  // Decor.
  for (const d of world.decor) {
    if (d.x < cam.x - 30 || d.x > cam.x + VW + 30 || d.y < cam.y - 30 || d.y > cam.y + VH + 30) continue;
    if (d.kind === 'tuft') {
      ctx.strokeStyle = '#2c5c26'; ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(d.x, d.y); ctx.lineTo(d.x - 4 * d.s, d.y - 9 * d.s);
      ctx.moveTo(d.x, d.y); ctx.lineTo(d.x, d.y - 11 * d.s);
      ctx.moveTo(d.x, d.y); ctx.lineTo(d.x + 4 * d.s, d.y - 9 * d.s);
      ctx.stroke();
    } else {
      ctx.fillStyle = '#e8a0b4';
      ctx.beginPath(); ctx.arc(d.x, d.y, 3 * d.s, 0, TAU); ctx.fill();
    }
  }
  // Nodes, sorted by y so nearer ones overlap correctly.
  const nodes = [...world.nodes].sort((a, b) => a.y - b.y);
  for (const n of nodes) {
    if (n.x < cam.x - 80 || n.x > cam.x + VW + 80 || n.y < cam.y - 100 || n.y > cam.y + VH + 80) continue;
    drawNode(ctx, n, game);
  }
  // Fires.
  for (const f of game.fires) drawFire(ctx, f, game);
  // Wolves.
  for (const w of game.wolves) drawWolf(ctx, w, game);
  // Player.
  drawPlayer(ctx, player, game);
  // Particles.
  for (const pt of game.particles) {
    ctx.globalAlpha = Math.max(0, pt.life / pt.max);
    ctx.fillStyle = pt.color;
    ctx.beginPath(); ctx.arc(pt.x, pt.y, pt.size, 0, TAU); ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.restore();
  drawLighting(ctx, game, cam);
}

function drawNode(ctx, n, game) {
  const sway = Math.sin(game.elapsed * 1.2 + n.sway) * 2;
  if (n.type === 'tree') {
    ctx.fillStyle = '#5d3d22';
    ctx.fillRect(n.x - 5, n.y - 8, 10, 26);
    if (n.kind === 'pine') {
      ctx.fillStyle = '#1e5c2a';
      for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        ctx.moveTo(n.x - 30 + i * 6 + sway, n.y - 6 - i * 18);
        ctx.lineTo(n.x + sway, n.y - 52 - i * 16);
        ctx.lineTo(n.x + 30 - i * 6 + sway, n.y - 6 - i * 18);
        ctx.closePath(); ctx.fill();
      }
    } else {
      ctx.fillStyle = '#2f7a33';
      ctx.beginPath(); ctx.arc(n.x + sway, n.y - 34, 30, 0, TAU); ctx.fill();
      ctx.fillStyle = '#3f9a3f';
      ctx.beginPath(); ctx.arc(n.x - 14 + sway, n.y - 26, 18, 0, TAU); ctx.fill();
      ctx.beginPath(); ctx.arc(n.x + 15 + sway, n.y - 28, 16, 0, TAU); ctx.fill();
    }
    if (n.hp < n.maxHp) drawHpPips(ctx, n.x, n.y - 62, n.hp, n.maxHp);
  } else if (n.type === 'rock') {
    ctx.fillStyle = '#8a929c';
    ctx.beginPath();
    ctx.moveTo(n.x - 22, n.y + 8); ctx.lineTo(n.x - 14, n.y - 18);
    ctx.lineTo(n.x + 8, n.y - 24); ctx.lineTo(n.x + 24, n.y + 2); ctx.lineTo(n.x + 12, n.y + 10);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#aab2bc';
    ctx.beginPath(); ctx.moveTo(n.x - 14, n.y - 18); ctx.lineTo(n.x + 8, n.y - 24); ctx.lineTo(n.x + 2, n.y - 6); ctx.closePath(); ctx.fill();
    if (n.hp < n.maxHp) drawHpPips(ctx, n.x, n.y - 32, n.hp, n.maxHp);
  } else if (n.type === 'bush') {
    ctx.fillStyle = '#2a6b2f';
    ctx.beginPath(); ctx.arc(n.x - 12, n.y, 14, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.arc(n.x + 10, n.y - 4, 15, 0, TAU); ctx.fill();
    ctx.fillStyle = '#e14b6a';
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * TAU;
      ctx.beginPath(); ctx.arc(n.x + Math.cos(a) * 12, n.y - 2 + Math.sin(a) * 8, 3.4, 0, TAU); ctx.fill();
    }
    if (n.hp < n.maxHp) drawHpPips(ctx, n.x, n.y - 26, n.hp, n.maxHp);
  } else if (n.type === 'fiber') {
    ctx.strokeStyle = '#7fc76a'; ctx.lineWidth = 3;
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath(); ctx.moveTo(n.x + i * 5, n.y + 4);
      ctx.quadraticCurveTo(n.x + i * 6 + sway, n.y - 12, n.x + i * 9 + sway * 1.4, n.y - 20 - Math.abs(i));
      ctx.stroke();
    }
  }
}

function drawHpPips(ctx, x, y, hp, max) {
  for (let i = 0; i < max; i++) {
    ctx.fillStyle = i < hp ? '#ffd76a' : 'rgba(0,0,0,0.4)';
    ctx.beginPath(); ctx.arc(x - (max - 1) * 5 + i * 10, y, 3.5, 0, TAU); ctx.fill();
  }
}

function drawFire(ctx, f, game) {
  const flick = Math.sin(game.elapsed * 9 + f.x) * 3 + Math.sin(game.elapsed * 13) * 2;
  if (f.kind === 'pyre') {
    ctx.fillStyle = '#5d3d22';
    for (let i = -2; i <= 2; i++) ctx.fillRect(f.x + i * 12 - 22, f.y + 8, 44, 8);
    ctx.fillStyle = '#ff8c2e';
    ctx.beginPath(); ctx.moveTo(f.x - 26, f.y + 8);
    ctx.quadraticCurveTo(f.x - 12, f.y - 70 - flick, f.x, f.y - 34);
    ctx.quadraticCurveTo(f.x + 14, f.y - 70 - flick, f.x + 26, f.y + 8);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffd76a';
    ctx.beginPath(); ctx.moveTo(f.x - 13, f.y + 8);
    ctx.quadraticCurveTo(f.x - 5, f.y - 40 - flick, f.x, f.y - 18);
    ctx.quadraticCurveTo(f.x + 6, f.y - 40 - flick, f.x + 13, f.y + 8);
    ctx.closePath(); ctx.fill();
  } else {
    ctx.fillStyle = '#7d838c';
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * TAU;
      ctx.beginPath(); ctx.arc(f.x + Math.cos(a) * 16, f.y + Math.sin(a) * 8 + 4, 5, 0, TAU); ctx.fill();
    }
    ctx.fillStyle = '#ff8c2e';
    ctx.beginPath(); ctx.moveTo(f.x - 11, f.y + 4);
    ctx.quadraticCurveTo(f.x - 6, f.y - 26 - flick, f.x, f.y - 10);
    ctx.quadraticCurveTo(f.x + 6, f.y - 26 - flick, f.x + 11, f.y + 4);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffd76a';
    ctx.beginPath(); ctx.arc(f.x, f.y - 2, 5 + flick * 0.2, 0, TAU); ctx.fill();
  }
  // Smoke.
  ctx.fillStyle = 'rgba(200,200,200,0.35)';
  ctx.beginPath(); ctx.arc(f.x + Math.sin(game.elapsed * 2) * 6, f.y - 44 - ((game.elapsed * 12) % 26), 5, 0, TAU); ctx.fill();
}

function drawWolf(ctx, w, game) {
  const bob = Math.sin(game.elapsed * 8 + w.x) * 2;
  ctx.fillStyle = w.flash > 0 ? '#ff8a70' : '#2b2b33';
  ctx.beginPath(); ctx.ellipse(w.x, w.y + bob, 22, 12, 0, 0, TAU); ctx.fill();
  ctx.beginPath(); ctx.arc(w.x + 18, w.y - 6 + bob, 10, 0, TAU); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(w.x + 12, w.y - 12 + bob); ctx.lineTo(w.x + 14, w.y - 22 + bob); ctx.lineTo(w.x + 19, w.y - 13 + bob);
  ctx.moveTo(w.x + 20, w.y - 13 + bob); ctx.lineTo(w.x + 23, w.y - 22 + bob); ctx.lineTo(w.x + 26, w.y - 12 + bob);
  ctx.fill();
  // Tail.
  ctx.strokeStyle = w.flash > 0 ? '#ff8a70' : '#2b2b33'; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.moveTo(w.x - 20, w.y + bob); ctx.lineTo(w.x - 30, w.y - 8 + bob); ctx.stroke();
  // Glowing eyes.
  ctx.fillStyle = '#ffb02e';
  ctx.beginPath(); ctx.arc(w.x + 21, w.y - 8 + bob, 2.2, 0, TAU); ctx.fill();
  ctx.beginPath(); ctx.arc(w.x + 25, w.y - 7 + bob, 2.2, 0, TAU); ctx.fill();
  // Health pips.
  if (w.hp < w.maxHp) drawHpPips(ctx, w.x, w.y - 30, Math.ceil(w.hp / w.maxHp * 3), 3);
}

function drawPlayer(ctx, p, game) {
  const bob = p.moving ? Math.sin(p.walkPhase) * 2.5 : 0;
  ctx.save();
  ctx.translate(p.x, p.y + bob * 0.4);
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath(); ctx.ellipse(0, 14, 14, 5, 0, 0, TAU); ctx.fill();
  // Cloak.
  ctx.fillStyle = p.hurtFlash > 0 ? '#ff6a5a' : '#7a5a2e';
  ctx.beginPath(); ctx.moveTo(-13, 12); ctx.lineTo(-9, -8); ctx.lineTo(9, -8); ctx.lineTo(13, 12); ctx.closePath(); ctx.fill();
  // Hood + face.
  ctx.fillStyle = '#8a6a3a';
  ctx.beginPath(); ctx.arc(0, -14, 11, 0, TAU); ctx.fill();
  ctx.fillStyle = '#f2c89a';
  ctx.beginPath(); ctx.arc(p.dirX * 3, -13, 7, 0, TAU); ctx.fill();
  // Spear in hand.
  if (p.hasSpear) {
    ctx.strokeStyle = '#8a6a3a'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(10, 8); ctx.lineTo(20 + p.dirX * 8, -26); ctx.stroke();
    ctx.fillStyle = '#cfd6dd';
    ctx.beginPath(); ctx.moveTo(20 + p.dirX * 8, -26); ctx.lineTo(24 + p.dirX * 8, -16); ctx.lineTo(16 + p.dirX * 8, -16); ctx.closePath(); ctx.fill();
  }
  // Torch glow in hand.
  if (p.hasTorch) {
    ctx.fillStyle = '#ff8c2e';
    ctx.beginPath(); ctx.arc(-12, -2, 5 + Math.sin(game.elapsed * 9) * 1.5, 0, TAU); ctx.fill();
  }
  // Swing arc.
  if (p.swing > 0) {
    ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(0, 0, 34, -0.6 + (1 - p.swing) * 2.2, 0.4 + (1 - p.swing) * 2.2); ctx.stroke();
  }
  ctx.restore();
}

function drawLighting(ctx, game, cam) {
  const t = game.time;
  // Darkness factor: 0 at noon, ~0.72 at deep night.
  let dark = 0;
  if (t >= 0.58 && t < 0.68) dark = (t - 0.58) / 0.10 * 0.45;
  else if (t >= 0.68 && t < 0.92) dark = 0.45 + Math.sin((t - 0.68) / 0.24 * Math.PI) * 0.27;
  else if (t >= 0.92) dark = (1 - t) / 0.08 * 0.45;
  if (game.raining) dark = Math.max(dark, 0.18);
  if (dark <= 0.01) return;
  const light = document.createElement('canvas');
  light.width = VW; light.height = VH;
  const l = light.getContext('2d');
  l.fillStyle = `rgba(6,10,26,${dark})`;
  l.fillRect(0, 0, VW, VH);
  l.globalCompositeOperation = 'destination-out';
  const hole = (sx, sy, r, a) => {
    const g = l.createRadialGradient(sx, sy, 10, sx, sy, r);
    g.addColorStop(0, `rgba(0,0,0,${a})`);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    l.fillStyle = g;
    l.beginPath(); l.arc(sx, sy, r, 0, TAU); l.fill();
  };
  const p = game.player;
  hole(p.x - cam.x, p.y - cam.y, p.hasTorch ? 220 : 130, 0.9);
  for (const f of game.fires) hole(f.x - cam.x, f.y - cam.y, f.kind === 'pyre' ? 300 : 230, 0.95);
  ctx.drawImage(light, 0, 0);
}

export function drawHUD(ctx, game) {
  const p = game.player;
  ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
  // Top-left stat bars.
  bar(ctx, 16, 16, 230, 20, p.health / 100, '#e14b4b', 'Health', '♥');
  bar(ctx, 16, 44, 230, 20, p.hunger / 100, '#e8a13c', 'Hunger', '🍖');
  bar(ctx, 16, 72, 230, 20, p.warmth / 100, '#4ba3e1', 'Warmth', '🔥');
  // Top-right: day + clock.
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  rr(ctx, VW - 236, 14, 220, 62, 10); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.fillText(`Day ${game.day} — ${game.isNight ? 'Night' : 'Day'}`, VW - 220, 40);
  ctx.font = '15px system-ui, sans-serif'; ctx.fillStyle = '#ffd76a';
  const hh = Math.floor(game.time * 24), mm = Math.floor((game.time * 24 - hh) * 60);
  ctx.fillText(`${game.isNight ? '🌙' : '☀️'} ${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}${game.raining ? '  🌧 Rain' : ''}`, VW - 220, 64);
  // Objective line.
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  const obj = game.won ? 'Rescued! The ship is coming.' : 'Goal: gather, craft a Signal Pyre (5), survive 5 days';
  const ow = ctx.measureText(obj).width;
  rr(ctx, (VW - ow) / 2 - 12, 86, ow + 24, 30, 8); ctx.fill();
  ctx.fillStyle = '#ffe9a8'; ctx.textAlign = 'center';
  ctx.fillText(obj, VW / 2, 106);
  ctx.textAlign = 'left';
  // Bottom inventory bar.
  const items = ['wood', 'stone', 'berry', 'fiber'];
  const bw = 150, gap = 10, total = items.length * bw + (items.length - 1) * gap;
  let ix = (VW - total) / 2;
  ctx.font = 'bold 16px system-ui, sans-serif';
  for (const k of items) {
    ctx.fillStyle = 'rgba(0,0,0,0.55)'; rr(ctx, ix, VH - 52, bw, 38, 9); ctx.fill();
    ctx.fillStyle = ITEM_COLOR[k];
    ctx.beginPath(); ctx.arc(ix + 18, VH - 33, 8, 0, TAU); ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.fillText(`${ITEM_LABEL[k]}: ${game.inv[k]}`, ix + 32, VH - 27);
    ix += bw + gap;
  }
  // Controls hint.
  ctx.font = '13px system-ui, sans-serif'; ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.fillText('WASD move · Click gather / attack · E eat berry · C craft · 1-5 quick craft', 16, VH - 60);
  // Toasts.
  ctx.font = 'bold 15px system-ui, sans-serif';
  game.messages.slice(-3).forEach((m, i) => {
    ctx.globalAlpha = Math.max(0.25, 1 - m.age / 5);
    ctx.fillStyle = '#fff';
    ctx.fillText(m.text, 16, VH - 96 - (2 - i) * 24);
  });
  ctx.globalAlpha = 1;
  // Crafting panel.
  if (game.craftOpen) {
    const px = VW - 336, py = 110, pw = 320, ph = 48 + RECIPES.length * 62;
    ctx.fillStyle = 'rgba(10,14,10,0.88)'; rr(ctx, px, py, pw, ph, 12); ctx.fill();
    ctx.strokeStyle = '#ffd76a'; ctx.lineWidth = 2; rr(ctx, px, py, pw, ph, 12); ctx.stroke();
    ctx.fillStyle = '#ffd76a'; ctx.font = 'bold 17px system-ui, sans-serif';
    ctx.fillText('Crafting  (C to close)', px + 16, py + 28);
    RECIPES.forEach((r, i) => {
      const y = py + 44 + i * 62;
      const ok = canCraft(game.inv, r);
      ctx.fillStyle = ok ? 'rgba(255,215,106,0.16)' : 'rgba(255,255,255,0.05)';
      rr(ctx, px + 10, y, pw - 20, 54, 8); ctx.fill();
      ctx.fillStyle = ok ? '#fff' : '#9aa';
      ctx.font = 'bold 15px system-ui, sans-serif';
      ctx.fillText(`[${r.key}] ${r.name}`, px + 20, y + 18);
      ctx.font = '12px system-ui, sans-serif'; ctx.fillStyle = '#c9c9a8';
      ctx.fillText(r.desc, px + 20, y + 36);
      ctx.fillStyle = ok ? '#ffd76a' : '#8a8a7a';
      ctx.fillText(Object.entries(r.cost).map(([k, v]) => `${v} ${ITEM_LABEL[k]}`).join(' · '), px + 20, y + 50);
    });
  }
  // Hurt vignette.
  if (p.hurtFlash > 0) {
    ctx.fillStyle = `rgba(200,20,20,${p.hurtFlash * 0.22})`;
    ctx.fillRect(0, 0, VW, VH);
  }
}

function drawTitle(ctx, game) {
  ctx.fillStyle = '#0e1a12'; ctx.fillRect(0, 0, VW, VH);
  // Ember glow backdrop.
  const g = ctx.createRadialGradient(640, 420, 40, 640, 420, 520);
  g.addColorStop(0, 'rgba(255,140,46,0.35)');
  g.addColorStop(1, 'rgba(14,26,18,0)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, VW, VH);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd76a'; ctx.font = 'bold 64px Georgia, serif';
  ctx.fillText('EMBERFALL ISLE', 640, 190);
  ctx.fillStyle = '#fff'; ctx.font = '28px Georgia, serif';
  ctx.fillText('Survive the Ashen Isle', 640, 240);
  ctx.font = '17px system-ui, sans-serif'; ctx.fillStyle = '#d8d8c0';
  ctx.fillText('Shipwrecked. Alone. Five days until the rescue ship passes — if you can light the pyre.', 640, 300);
  ctx.fillText('Gather wood, stone, berries and fiber. Craft a campfire, a torch and a spear.', 640, 330);
  ctx.fillText('Beware the ember wolves that hunt when the sun goes down.', 640, 360);
  // Start button.
  ctx.fillStyle = '#e8a13c'; rr(ctx, 520, 410, 240, 58, 12); ctx.fill();
  ctx.fillStyle = '#201408'; ctx.font = 'bold 24px system-ui, sans-serif';
  ctx.fillText('▶  START  (click)', 640, 448);
  ctx.font = '14px system-ui, sans-serif'; ctx.fillStyle = '#9ab';
  ctx.fillText('WASD move · Click gather / attack · E eat · C craft · 1-5 quick craft', 640, 520);
  ctx.fillText('A complete survival game: day & night, hunger, warmth, crafting, wolves.', 640, 548);
  ctx.textAlign = 'left';
}

function drawEnd(ctx, game, won) {
  ctx.fillStyle = won ? 'rgba(20,50,26,0.82)' : 'rgba(40,8,8,0.82)';
  ctx.fillRect(0, 0, VW, VH);
  ctx.textAlign = 'center';
  ctx.fillStyle = won ? '#ffd76a' : '#ff8a70';
  ctx.font = 'bold 56px Georgia, serif';
  ctx.fillText(won ? 'RESCUED!' : 'THE ISLE CLAIMS YOU', 640, 260);
  ctx.fillStyle = '#fff'; ctx.font = '22px system-ui, sans-serif';
  ctx.fillText(won
    ? 'The Signal Pyre burns bright — the rescue ship is on its way home.'
    : `You survived ${game.day - 1} day${game.day - 1 === 1 ? '' : 's'} on Emberfall Isle.`, 640, 320);
  ctx.font = '17px system-ui, sans-serif'; ctx.fillStyle = '#d8d8c0';
  ctx.fillText('Click to play again', 640, 380);
  ctx.textAlign = 'left';
}

export function drawScreen(ctx, game, cam) {
  if (game.screen === 'title') { drawTitle(ctx, game); return; }
  drawWorld(ctx, game, cam);
  drawHUD(ctx, game);
  if (game.screen === 'over') drawEnd(ctx, game, false);
  if (game.screen === 'win') drawEnd(ctx, game, true);
}
