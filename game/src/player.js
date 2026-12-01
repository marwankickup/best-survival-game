// player.js — the survivor: movement, stats, gathering and fighting.
// One job: hold the player state and update it from input each tick.

import { WORLD_W, WORLD_H, inLake, collideWorld, nodeSolid } from './world.js';

export function makePlayer() {
  return {
    x: 200, y: 200, r: 16, speed: 185,
    dirX: 0, dirY: 1, moving: false, walkPhase: 0,
    health: 100, hunger: 100, warmth: 100,
    hasSpear: false, hasTorch: false,
    swing: 0, swingTarget: null, swingKind: '', swingT: 0,
    hurtFlash: 0, eatCooldown: 0,
  };
}

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

export function updatePlayer(p, keys, dt, world, game) {
  let mx = 0, my = 0;
  if (keys['w'] || keys['arrowup']) my -= 1;
  if (keys['s'] || keys['arrowdown']) my += 1;
  if (keys['a'] || keys['arrowleft']) mx -= 1;
  if (keys['d'] || keys['arrowright']) mx += 1;
  const len = Math.hypot(mx, my) || 1;
  p.moving = mx !== 0 || my !== 0;
  if (p.moving) { p.dirX = mx / len; p.dirY = my / len; p.walkPhase += dt * 11; }
  const inWater = inLake(p.x, p.y);
  const sp = p.speed * (inWater ? 0.55 : 1) * dt;
  let nx = p.x + (mx / len) * sp;
  let ny = p.y + (my / len) * sp;
  // Slide around solid nodes instead of sticking.
  for (const n of world.nodes) {
    if (!nodeSolid(n)) continue;
    const dx = nx - n.x, dy = ny - n.y, d = Math.hypot(dx, dy);
    const min = p.r + (n.type === 'tree' ? 14 : 20);
    if (d < min && d > 0.01) { nx = n.x + (dx / d) * min; ny = n.y + (dy / d) * min; }
  }
  const c = collideWorld(nx, ny, p.r);
  p.x = c.x; p.y = c.y;
  p.x = clamp(p.x, 50, WORLD_W - 50);
  p.y = clamp(p.y, 50, WORLD_H - 50);

  // Stats drain: hunger always, warmth at night / in rain / in water.
  const night = game.isNight;
  p.hunger = clamp(p.hunger - dt * 0.55, 0, 100);
  let warmDrain = night ? 1.6 : 0.25;
  if (game.raining) warmDrain += 1.1;
  if (inWater) warmDrain += 2.0;
  if (game.nearFire) warmDrain = -6;
  else if (p.hasTorch) warmDrain -= 0.9;
  p.warmth = clamp(p.warmth - dt * warmDrain, 0, 100);
  if (p.hunger <= 0) p.health -= dt * 2.2;
  if (p.warmth <= 0) p.health -= dt * 1.6;
  if (p.health < 100 && p.hunger > 60 && p.warmth > 40) p.health = clamp(p.health + dt * 1.2, 0, 100);
  p.health = clamp(p.health, 0, 100);
  p.hurtFlash = Math.max(0, p.hurtFlash - dt * 3);
  p.eatCooldown = Math.max(0, p.eatCooldown - dt);
  if (p.swing > 0) p.swing = Math.max(0, p.swing - dt * 2.6);
}

export function playerAttackRange(p) { return p.hasSpear ? 165 : 120; }
export function playerDamage(p) { return p.hasSpear ? 15 : 6; }
