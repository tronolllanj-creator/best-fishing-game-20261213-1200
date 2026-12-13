// input.js — keyboard + mouse/touch for TIDEBELL HARBOR (game/src/input.js)
// Tracks aim, hold/press edges, shop-row buy edges, and named action edges.
// All coords are mapped to the fixed 1280x720 logical space.

const SCREEN_SHOP = { x1: 880, x2: 1280 }; // the HUD shop panel

// Rows of the HARBOR SHOP block, in the always-visible right HUD panel.
const SHOP_ROWS = [486, 522, 558, 594];

export function createInput(canvas) {
  const state = {
    aim: 0,           // -1 | 0 | 1 from arrow / A-D keys
    aimAngle: null,   // radians from the boat toward the mouse, or null
    hold: false,      // level: Space hold to charge, release to cast or pointer currently down
    press: false,     // edge: Space or pointer just went down
    buy: -1,          // -1 | 0..3 shop row just clicked
    actions: {},      // queued named edges: confirm/pause/restart/mute
  };

  const keyAim = { ArrowLeft: -1, KeyA: -1, ArrowRight: 1, KeyD: 1 };
  const keyBuy = { Digit1: 0, Digit2: 1, Digit3: 2, Digit4: 3 };
  const keyAct = { Enter: 'confirm', KeyP: 'pause', Escape: 'pause', KeyR: 'restart', KeyM: 'mute' };

  function setAct(name) { state.actions[name] = true; }

  function toLogical(clientX, clientY) {
    const r = canvas.getBoundingClientRect();
    const sx = r.width ? 1280 / r.width : 1;
    const sy = r.height ? 720 / r.height : 1;
    return { x: (clientX - r.left) * sx, y: (clientY - r.top) * sy };
  }

  // Angle from the keeper's boat (150, ~430) toward a logical point, clamped
  // to a usable cast arc so the rod never points straight down or behind.
  function angleFromBoat(x, y) {
    const bx = 150, by = 430;
    let a = Math.atan2(y - by, x - bx);
    const min = -Math.PI * 0.48, max = Math.PI * 0.06;
    if (a < min) a = min;
    if (a > max) a = max;
    return a;
  }

  function onPointerDown(e) {
    const p = toLogical(e.clientX, e.clientY);
    const row = SHOP_ROWS.findIndex((r) => p.y >= r - 13 && p.y <= r + 13);
    if (SCREEN_SHOP.x1 <= p.x && p.x <= SCREEN_SHOP.x2 && p.y >= 452 && p.y <= 626 && row >= 0) {
      state.buy = row; // shop click sets a row, not a cast press
    } else {
      state.press = true; // cast / hook press
    }
    state.aim = 0;      // mouse takes over horizontal aim
    state.aimAngle = angleFromBoat(p.x, p.y);
    state.hold = true;
    e.preventDefault && e.preventDefault();
  }

  function onPointerMove(e) {
    const p = toLogical(e.clientX, e.clientY);
    state.aim = 0;
    state.aimAngle = angleFromBoat(p.x, p.y); // live angle follows the cursor
  }

  function onPointerUp() { state.hold = false; }

  function onKeyDown(e) {
    if (e.repeat) return;
    if (Object.prototype.hasOwnProperty.call(keyAim, e.code)) {
      state.aim = keyAim[e.code];
      state.aimAngle = null;       // arrow keys clear the mouse angle
      if (e.code === 'Space') e.preventDefault();
      return;
    }
    if (e.code === 'Space') { state.press = true; state.hold = true; e.preventDefault(); return; }
    if (Object.prototype.hasOwnProperty.call(keyBuy, e.code)) { state.buy = keyBuy[e.code]; return; }
    if (Object.prototype.hasOwnProperty.call(keyAct, e.code)) { setAct(keyAct[e.code]); return; }
  }

  function onKeyUp(e) {
    if (Object.prototype.hasOwnProperty.call(keyAim, e.code)) {
      const other = keyAim[e.code] === -1 ? 1 : -1;
      // Keep aim direction if the opposite key is still logically held.
      state.aim = state.aim === keyAim[e.code] ? 0 : other;
      if (state.aim === 0) state.aimAngle = null;
    }
    if (e.code === 'Space') { state.hold = false; }
  }

  canvas.addEventListener('pointerdown', onPointerDown);
  canvas.addEventListener('pointermove', onPointerMove);
  canvas.addEventListener('pointerup', onPointerUp);
  canvas.addEventListener('pointerleave', onPointerUp);
  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);

  return {
    // Read the current frame's input and consume the press + buy edges.
    snapshot() {
      const snap = { aim: state.aim, aimAngle: state.aimAngle, hold: state.hold, press: state.press, buy: state.buy };
      state.press = false;
      state.buy = -1;
      return snap;
    },
    // Pop a queued named action edge (confirm / pause / restart / mute).
    takeAction(name) {
      if (state.actions[name]) { delete state.actions[name]; return true; }
      return false;
    },
  };
}
