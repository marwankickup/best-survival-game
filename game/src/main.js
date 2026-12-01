// main.js — Emberfall Isle: boot, loop, rules and interactions.
// One job: own the game state and step it every frame.

import { makeWorld, WORLD_W, WORLD_H, inLake, nodeSolid } from './world.js';
import { makePlayer, updatePlayer, playerAttackRange, playerDamage } from './player.js';
import { spawnNightWolves, updateWolves, damageWolf } from './enemies.js';
import { makeInventory, craft, RECIPES } from './crafting.js';
import { bindInput, keys, mouse, consumeClick, pressedOnce } from './input.js';
import { drawScreen } from './render.js';
import { sfx } from './audio.js';
import { applyShot } from './shots.js';

const VW = 1280, VH = 720;
const DAY_LEN = 120; // seconds per full day (75 day, 45 night)
const WIN_DAY = 5;

export function makeGame(seed) {
  const world = makeWorld(seed);
  const game = {
    seed,
    world,
    player: makePlayer(),
    inv: makeInventory(),
    fires: [],
    wolves: [],
    particles: [],
    messages: [],
    screen: 'title',
    day: 1,
    time: 0.12, // 0..1 across the day; 0.12 = morning
    isNight: false,
    raining: false,
    rainT: 0,
    elapsed: 0,
    craftOpen: false,
    nearFire: false,
    winT: 0,
    cam: { x: 0, y: 0 },
    nightSpawned: false,
    overT: 0,
  };
  game.addMessage = (text) => {
    game.messages.push({ text, age: 0 });
    if (game.messages.length > 6) game.messages.shift();
  };
  game.burst = (x, y, color, n) => {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, sp = 40 + Math.random() * 90;
      game.particles.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 0.5, max: 0.5, size: 2 + Math.random() * 3, color });
    }
  };
  game.sfx = (name) => sfx(name);
  return game;
}

function dayNight(game) {
  const t = game.time;
  const wasNight = game.isNight;
  game.isNight = t >= 0.62 && t < 0.97;
  if (game.isNight && !wasNight) {
    game.addMessage('Night falls — ember wolves stir in the dark...');
    game.sfx('night');
    if (!game.nightSpawned) {
      spawnNightWolves(game, Math.random);
      game.nightSpawned = true;
    }
  }
  if (!game.isNight && wasNight) {
    game.nightSpawned = false;
    game.addMessage(`Day ${game.day} dawns. The wolves are gone.`);
  }
}

function nearestNode(game, wx, wy, maxDist) {
  let best = null, bd = maxDist;
  for (const n of game.world.nodes) {
    const d = Math.hypot(n.x - wx, n.y - wy);
    if (d < bd) { bd = d; best = n; }
  }
  return best;
}

function gatherAt(game, wx, wy) {
  const p = game.player;
  const node = nearestNode(game, wx, wy, 80);
  if (node) {
    const d = Math.hypot(node.x - p.x, node.y - p.y);
    if (d > playerAttackRange(p) + 30) { game.addMessage('Too far — walk closer.'); return; }
    p.swing = 1;
    p.swingTarget = node;
    p.swingT = 0;
    game.sfx('chop');
    node.hp -= 1;
    game.burst(node.x, node.y - 10, node.type === 'bush' ? '#e14b6a' : '#7fc76a', 6);
    if (node.hp <= 0) {
      const yields = { tree: ['wood', 3], rock: ['stone', 2], bush: ['berry', 3], fiber: ['fiber', 2] }[node.type];
      game.inv[yields[0]] += yields[1];
      game.addMessage(`+${yields[1]} ${yields[0] === 'berry' ? 'berries' : yields[0]}`);
      game.sfx('pickup');
      game.world.nodes.splice(game.world.nodes.indexOf(node), 1);
    }
    return;
  }
  // Otherwise it is an attack toward that point.
  const range = playerAttackRange(p);
  for (const w of [...game.wolves]) {
    const d = Math.hypot(w.x - wx, w.y - wy);
    const pd = Math.hypot(w.x - p.x, w.y - p.y);
    if (d < 70 && pd < range + 20) {
      p.swing = 1;
      game.sfx('chop');
      damageWolf(game, w, playerDamage(p), (w.x - p.x) / (pd || 1), (w.y - p.y) / (pd || 1));
      return;
    }
  }
  p.swing = 1;
}

function updatePlaying(game, dt) {
  const p = game.player;
  game.elapsed += dt;
  // Clock.
  game.time += dt / DAY_LEN;
  if (game.time >= 1) { game.time -= 1; game.day += 1; game.addMessage(`Day ${game.day} begins.`); }
  dayNight(game);
  // Weather: occasional rain.
  game.rainT -= dt;
  if (game.rainT <= 0) {
    game.raining = !game.raining && Math.random() < 0.4;
    game.rainT = game.raining ? 14 + Math.random() * 14 : 20 + Math.random() * 30;
  }
  if (game.raining && Math.random() < dt * 22) {
    game.particles.push({ x: p.x + (Math.random() - 0.5) * 1300, y: p.y - 380, vx: -30, vy: 420, life: 0.9, max: 0.9, size: 1.6, color: '#9fc4e8' });
  }
  // Near a fire?
  game.nearFire = game.fires.some((f) => Math.hypot(f.x - p.x, f.y - p.y) < 150);
  updatePlayer(p, keys, dt, game.world, game);
  updateWolves(game, dt);
  // Particles.
  for (const pt of game.particles) { pt.x += pt.vx * dt; pt.y += pt.vy * dt; pt.life -= dt; }
  game.particles = game.particles.filter((pt) => pt.life > 0);
  for (const m of game.messages) m.age += dt;
  game.messages = game.messages.filter((m) => m.age < 5.5);
  // Fire embers.
  for (const f of game.fires) {
    if (Math.random() < dt * 6) {
      game.particles.push({ x: f.x + (Math.random() - 0.5) * 14, y: f.y - 8, vx: (Math.random() - 0.5) * 12, vy: -34 - Math.random() * 20, life: 0.8, max: 0.8, size: 2, color: '#ffb02e' });
    }
  }
  // Mouse: gather / attack.
  const click = consumeClick();
  if (click && !game.craftOpen) {
    const wx = click.x + game.cam.x, wy = click.y + game.cam.y;
    gatherAt(game, wx, wy);
  } else if (click && game.craftOpen) {
    // Click a recipe row to craft it.
    const px = VW - 336, py = 110;
    const row = Math.floor((click.y - (py + 44)) / 62);
    if (click.x >= px + 10 && click.x <= px + 310 && row >= 0 && row < RECIPES.length) craft(game, RECIPES[row].id);
  }
  // Keys.
  if (pressedOnce('e')) {
    if (game.inv.berry > 0 && p.eatCooldown <= 0) {
      game.inv.berry -= 1;
      p.hunger = Math.min(100, p.hunger + 22);
      p.health = Math.min(100, p.health + 5);
      p.eatCooldown = 0.5;
      game.addMessage('Ate berries. +22 hunger.');
      game.sfx('eat');
    } else if (game.inv.berry <= 0) game.addMessage('No berries — gather from red bushes.');
  }
  if (pressedOnce('c')) game.craftOpen = !game.craftOpen;
  for (const r of RECIPES) if (pressedOnce(r.key)) craft(game, r.id);
  // Win / lose.
  if (game.winT > 0) {
    game.winT += dt;
    if (game.winT > 2.2) { game.screen = 'win'; game.won = true; }
  }
  if (p.health <= 0 && game.screen === 'play') { game.screen = 'over'; game.overT = 0; }
  // Camera follows the player.
  game.cam.x = Math.max(0, Math.min(WORLD_W - VW, p.x - VW / 2));
  game.cam.y = Math.max(0, Math.min(WORLD_H - VH, p.y - VH / 2));
}

function updateTitle(game, dt) {
  game.elapsed += dt;
  const click = consumeClick();
  if (click) {
    // Start button: 520..760 x, 410..468 y.
    if (click.x >= 500 && click.x <= 780 && click.y >= 400 && click.y <= 480) {
      game.screen = 'play';
      game.addMessage('Day 1. Gather wood, stone, berries and fiber — press C to craft.');
      game.sfx('craft');
    }
  }
  if (pressedOnce('enter') || pressedOnce(' ')) {
    game.screen = 'play';
    game.addMessage('Day 1. Gather wood, stone, berries and fiber — press C to craft.');
  }
}

function updateEnd(game, dt) {
  game.overT += dt;
  const click = consumeClick();
  if (click && game.overT > 1) {
    const fresh = makeGame(game.seed);
    Object.assign(game, fresh);
    game.screen = 'title';
  }
}

export function createGame(canvas, seed) {
  const game = makeGame(seed);
  bindInput(canvas);
  return game;
}

export function step(game, dt) {
  if (game.screen === 'title') updateTitle(game, dt);
  else if (game.screen === 'play') updatePlaying(game, dt);
  else updateEnd(game, dt);
}

// ---- boot ----
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const seed = parseInt(params.get('seed') || '7', 10) || 7;
const game = createGame(canvas, seed);
applyShot(game);
window.__game = game;

function frame(now) {
  const dt = Math.min(0.05, (now - (frame.last || now)) / 1000 || 0.016);
  frame.last = now;
  step(game, dt);
  drawScreen(ctx, game, game.cam);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
