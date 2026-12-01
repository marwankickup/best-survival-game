// input.js — keyboard + mouse state for Emberfall Isle.
// One job: track what the player is pressing, in canvas coordinates.

export const keys = Object.create(null);
export const mouse = { x: 0, y: 0, down: false, clicked: false, clickX: 0, clickY: 0 };
// Keys pressed since the last frame, one entry per physical press: a quick
// tap must still register even when its keyup lands before the next frame.
const pressedKeys = new Set();

export function bindInput(canvas) {
  addEventListener('keydown', (e) => {
    keys[e.key.toLowerCase()] = true;
    if (!e.repeat) pressedKeys.add(e.key.toLowerCase());
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(e.key.toLowerCase())) e.preventDefault();
  });
  addEventListener('keyup', (e) => { keys[e.key.toLowerCase()] = false; });
  canvas.addEventListener('mousemove', (e) => {
    const r = canvas.getBoundingClientRect();
    mouse.x = (e.clientX - r.left) * (canvas.width / r.width);
    mouse.y = (e.clientY - r.top) * (canvas.height / r.height);
  });
  canvas.addEventListener('mousedown', (e) => {
    mouse.down = true;
    const r = canvas.getBoundingClientRect();
    mouse.clickX = (e.clientX - r.left) * (canvas.width / r.width);
    mouse.clickY = (e.clientY - r.top) * (canvas.height / r.height);
    mouse.clicked = true;
  });
  addEventListener('mouseup', () => { mouse.down = false; });
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
}

export function consumeClick() {
  if (!mouse.clicked) return null;
  mouse.clicked = false;
  return { x: mouse.clickX, y: mouse.clickY };
}

export function pressedOnce(key) {
  if (!pressedKeys.has(key)) return false;
  pressedKeys.delete(key);
  return true;
}
