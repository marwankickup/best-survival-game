// world.js — seeded island generation for Emberfall Isle.
// One job: build the terrain and the gatherable nodes, and answer collision queries.

export function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const WORLD_W = 2400;
export const WORLD_H = 1800;

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

// A lake ellipse the player can wade through slowly.
export const LAKE = { x: 1650, y: 1150, rx: 320, ry: 210 };

export function inLake(x, y) {
  const dx = (x - LAKE.x) / LAKE.rx, dy = (y - LAKE.y) / LAKE.ry;
  return dx * dx + dy * dy < 1;
}

export function makeWorld(seed) {
  const rnd = mulberry32(seed);
  const nodes = [];
  const farFrom = (x, y, min) => {
    for (const n of nodes) {
      const dx = n.x - x, dy = n.y - y;
      if (dx * dx + dy * dy < min * min) return false;
    }
    return true;
  };
  const place = (type, count, minGap) => {
    let placed = 0, tries = 0;
    while (placed < count && tries < count * 40) {
      tries++;
      const x = 120 + rnd() * (WORLD_W - 240);
      const y = 120 + rnd() * (WORLD_H - 240);
      if (inLake(x, y)) continue;
      if (x < 260 && y < 260) continue; // keep the spawn clearing open
      if (!farFrom(x, y, minGap)) continue;
      const base = { type, x, y, hp: 3, maxHp: 3, sway: rnd() * Math.PI * 2, id: nodes.length };
      if (type === 'tree') { base.hp = 3; base.maxHp = 3; base.kind = rnd() < 0.5 ? 'pine' : 'oak'; }
      if (type === 'rock') { base.hp = 4; base.maxHp = 4; }
      if (type === 'bush') { base.hp = 2; base.maxHp = 2; }
      if (type === 'fiber') { base.hp = 1; base.maxHp = 1; }
      nodes.push(base);
      placed++;
    }
  };
  place('tree', 90, 70);
  place('rock', 46, 80);
  place('bush', 40, 90);
  place('fiber', 42, 80);
  // Grass tufts and flowers are decoration, not nodes.
  const decor = [];
  for (let i = 0; i < 420; i++) {
    const x = rnd() * WORLD_W, y = rnd() * WORLD_H;
    if (inLake(x, y)) continue;
    decor.push({ x, y, kind: rnd() < 0.7 ? 'tuft' : 'flower', s: 0.6 + rnd() * 0.9 });
  }
  return { seed, nodes, decor, rnd };
}

// Trees and rocks are solid; bushes and fiber grass are walked through.
export function nodeSolid(n) { return n.type === 'tree' || n.type === 'rock'; }

export function collideWorld(x, y, r) {
  // World border (beach) keeps the player on the isle.
  x = clamp(x, 40 + r, WORLD_W - 40 - r);
  y = clamp(y, 40 + r, WORLD_H - 40 - r);
  return { x, y };
}
