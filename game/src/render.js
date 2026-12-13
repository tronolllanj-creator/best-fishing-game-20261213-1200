import { CONFIG, PALETTE, ZONES, UPGRADES } from './config.js';
import { RARITY } from './species.js';
export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_LEDGER = 'ledger';
const hexToRgb = h => {
  let c = parseInt(h.slice(1), 16);
  return [(c >> 16) & 255, (c >> 8) & 255, c & 255];
};
const rgbToHex = (r, g, b) => '#' + [r, g, b].map(x => Math.round(Math.max(0, Math.min(255, x))).toString(16).padStart(2, '0')).join('');
const lerpHex = (a, b, t) => {
  let ra = hexToRgb(a), rb = hexToRgb(b);
  return rgbToHex(ra[0] + (rb[0] - ra[0]) * t, ra[1] + (rb[1] - ra[1]) * t, ra[2] + (rb[2] - ra[2]) * t);
};
export function createRenderer(canvas) {
  const ctx = canvas.getContext ? canvas.getContext('2d') : canvas;
  const drawLine = (x1, y1, x2, y2, stroke, width = 1) => {
    ctx.strokeStyle = stroke; ctx.lineWidth = width; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
  };
  const drawRect = (x, y, w, h, fill, stroke) => {
    if (fill) { ctx.fillStyle = fill; ctx.fillRect(x, y, w, h); }
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 1; ctx.strokeRect(x, y, w, h); }
  };
  const drawText = (txt, x, y, font, color, align = 'left', baseline = 'alphabetic') => {
    ctx.font = font; ctx.fillStyle = color; ctx.textAlign = align; ctx.textBaseline = baseline; ctx.fillText(txt, x, y);
  };
  const getPalette = t => {
    let p = t < 0.3 ? PALETTE.dawn : t < 0.7 ? PALETTE.day : PALETTE.dusk;
    let next = t < 0.3 ? PALETTE.day : t < 0.7 ? PALETTE.dusk : PALETTE.dawn;
    let factor = t < 0.3 ? t / 0.3 : t < 0.7 ? (t - 0.3) / 0.4 : (t - 0.7) / 0.3;
    return {
      skyTop: lerpHex(p.skyTop, next.skyTop, factor),
      skyMid: lerpHex(p.skyMid, next.skyMid, factor),
      skyLow: lerpHex(p.skyLow, next.skyLow, factor),
      waterTop: lerpHex(p.waterTop, next.waterTop, factor),
      waterDeep: lerpHex(p.waterDeep, next.waterDeep, factor)
    };
  };
  const drawBackground = (timeOfDay) => {
    let pal = getPalette(timeOfDay);
    let grad = ctx.createLinearGradient(0, 0, 0, CONFIG.waterY);
    grad.addColorStop(0, pal.skyTop); grad.addColorStop(0.5, pal.skyMid); grad.addColorStop(1, pal.skyLow);
    drawRect(0, 0, CONFIG.sceneW, CONFIG.waterY, grad);
    let sunX = CONFIG.sceneW * 0.2 + timeOfDay * CONFIG.sceneW * 0.6;
    let sunY = 60 + Math.sin(timeOfDay * Math.PI) * -40;
    ctx.fillStyle = PALETTE.gold; ctx.beginPath(); ctx.arc(sunX, sunY, 32, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = PALETTE.ink;
    ctx.beginPath();
    ctx.moveTo(0, CONFIG.waterY);
    ctx.lineTo(0, CONFIG.waterY - 35);
    ctx.lineTo(80, CONFIG.waterY - 45);
    ctx.lineTo(120, CONFIG.waterY - 80); // Lighthouse
    ctx.lineTo(130, CONFIG.waterY - 80);
    ctx.lineTo(140, CONFIG.waterY - 45);
    ctx.lineTo(250, CONFIG.waterY - 40);
    ctx.lineTo(280, CONFIG.waterY - 90); // Crane
    ctx.lineTo(290, CONFIG.waterY - 40);
    ctx.lineTo(400, CONFIG.waterY - 30);
    ctx.lineTo(450, CONFIG.waterY - 60); // Houses
    ctx.lineTo(500, CONFIG.waterY - 35);
    ctx.lineTo(600, CONFIG.waterY - 50); // Masts
    ctx.lineTo(700, CONFIG.waterY - 30);
    ctx.lineTo(880, CONFIG.waterY - 25);
    ctx.lineTo(880, CONFIG.waterY);
    ctx.closePath();
    ctx.fill();
    let wgrad = ctx.createLinearGradient(0, CONFIG.waterY, 0, CONFIG.H);
    wgrad.addColorStop(0, pal.waterTop); wgrad.addColorStop(1, pal.waterDeep);
    drawRect(0, CONFIG.waterY, CONFIG.sceneW, CONFIG.H - CONFIG.waterY, wgrad);
  };
  const drawZonesAndWater = (state) => {
    ZanosLoop: for (let i = 0; i < ZONES.length; i++) {
      let z = ZONES[i];
      let xmid = (z.x0 + z.x1) / 2;
      drawText(z.name, xmid, CONFIG.waterY + 25, '12px sans-serif', 'rgba(255,255,255,0.4)', 'center');
      if (z.id === 'trench') {
        drawRect(z.x0, CONFIG.waterY, z.x1 - z.x0, CONFIG.H - CONFIG.waterY, 'rgba(0,0,0,0.25)');
      } else if (z.id === 'kelp') {
        ctx.strokeStyle = '#1b4a3a'; ctx.lineWidth = 4;
        for (let kx = z.x0 + 15; kx < z.x1; kx += 25) {
          ctx.beginPath(); ctx.moveTo(kx, CONFIG.H);
          ctx.quadraticCurveTo(kx + Math.sin(state.time * 2 + kx) * 15, CONFIG.waterY + 100, kx + Math.sin(state.time + kx) * 30, CONFIG.waterY + 40);
          ctx.stroke();
        }
      }
    }
    ctx.strokeStyle = 'rgba(255,255,255,0.25)'; ctx.lineWidth = 1.5;
    for (let y = CONFIG.waterY + 40; y < CONFIG.H; y += 40) {
      ctx.beginPath();
      for (let x = 0; x < CONFIG.sceneW; x += 10) {
        let wy = y + Math.sin(x * 0.05 + state.time * 3) * 4;
        if (x === 0) ctx.moveTo(x, wy); else ctx.lineTo(x, wy);
      }
      ctx.stroke();
    }
  };
  const drawBoatAndKeeper = (state) => {
    let bob = Math.sin(state.time * 4) * 3;
    let bx = CONFIG.boatX, by = CONFIG.waterY - 10 + bob;
    ctx.fillStyle = '#8a5a2e';
    ctx.beginPath();
    ctx.moveTo(bx - 45, by);
    ctx.lineTo(bx + 45, by);
    ctx.lineTo(bx + 30, by + 18);
    ctx.lineTo(bx - 30, by + 18);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = PALETTE.keeper;
    ctx.beginPath(); ctx.arc(bx - 10, by - 12, 10, 0, Math.PI * 2); ctx.fill(); // Keeper head
    drawRect(bx - 18, by - 4, 16, 12, PALETTE.keeper); // Body
    let rodLen = 50 + (state.upgrades.rod || 0) * 10;
    let angle = -Math.abs(state.aimAngle || 0.5);
    if (state.castState === 'charging') angle = -0.2 - state.power * 0.8;
    let tensionBend = (state.tension || 0) * 0.003;
    let tipX = bx - 10 + Math.cos(angle - tensionBend) * rodLen;
    let tipY = by - 12 + Math.sin(angle - tensionBend) * rodLen;
    drawLine(bx - 10, by - 12, tipX, tipY, PALETTE.brass, 3);
    if (state.castState !== 'idle' || state.fish) {
      let endX = state.bobber ? state.bobber.x : tipX + 40;
      let endY = state.bobber ? state.bobber.y : tipY + 40;
      if (state.fish && state.fish.x) { endX = state.fish.x; endY = state.fish.y; }
      drawLine(tipX, tipY, endX, endY, 'rgba(255,255,255,0.7)', 1);
    }
    if (state.bobber) {
      ctx.fillStyle = PALETTE.danger;
      ctx.beginPath(); ctx.arc(state.bobber.x, state.bobber.y + Math.sin(state.time * 8) * 2, 6, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(state.bobber.x - 2, state.bobber.y - 12, 4, 8);
      ctx.fillRect(state.bobber.x - 1, state.bobber.y - 15, 2, 2);
    }
    if (state.castState === 'bite') {
      drawText('!', state.bobber.x, state.bobber.y - 25, 'bold 28px sans-serif', PALETTE.gold, 'center');
    }
  };
  const drawFishAndEffects = (state) => {
    if (state.fish) {
      let f = state.fish;
      let len = Math.max(92, (f.species.length || 50) / 1.5); // big enough to read as a fish on the line
      let fx = f.x || 400, fy = f.y || CONFIG.waterY + 100;
      ctx.fillStyle = f.species.color || PALETTE.teal;
      ctx.beginPath(); ctx.ellipse(fx, fy, len / 2, len / 4, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = f.species.color2 || PALETTE.brass;
      ctx.beginPath(); ctx.moveTo(fx - len / 2, fy); ctx.lineTo(fx - len / 2 - 16, fy - 12); ctx.lineTo(fx - len / 2 - 16, fy + 12); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#14202a'; ctx.beginPath(); ctx.arc(fx + len * 0.32, fy - len * 0.07, Math.max(3, len * 0.045), 0, Math.PI * 2); ctx.fill(); // the hooked fish's eye
      ctx.strokeStyle = 'rgba(20,32,42,0.55)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(fx + len * 0.18, fy, len * 0.16, -1.1, 1.1); ctx.stroke(); // gill curve
    }
    if (state.particles) {
      for (let p of state.particles) {
        ctx.fillStyle = p.color || 'rgba(255,255,255,0.6)';
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r || 2, 0, Math.PI * 2); ctx.fill();
      }
    }
    if (state.ripples) {
      for (let r of state.ripples) {
        ctx.strokeStyle = 'rgba(255,255,255,' + (1 - r.life / r.max) + ')';
        ctx.lineWidth = 1;
        ctx.beginPath(); ctx.arc(r.x, r.y, r.r, 0, Math.PI * 2); ctx.stroke();
      }
    }
    if (state.weather === 'squall') {
      ctx.strokeStyle = 'rgba(200,220,255,0.4)'; ctx.lineWidth = 1;
      for (let i = 0; i < 50; i++) {
        let rx = (i * 37 + state.time * 400) % CONFIG.sceneW;
        let ry = (i * 73 + state.time * 600) % CONFIG.H;
        drawLine(rx, ry, rx - 3, ry + 12, 'rgba(255,255,255,0.4)', 1);
      }
    }
    if (state.castState === 'charging') {
      drawRect(CONFIG.boatX - 30, CONFIG.waterY - 60, 60, 8, 'rgba(0,0,0,0.5)', PALETTE.brass);
      drawRect(CONFIG.boatX - 30, CONFIG.waterY - 60, 60 * state.power, 8, PALETTE.gold);
    }
    if (state.message && state.messageTime > 0) {
      drawText(state.message, CONFIG.sceneW / 2, 80, 'bold 20px sans-serif', PALETTE.gold, 'center');
    }
  };
  const drawHUD = (state) => {
    let hx = CONFIG.hudX, hw = CONFIG.hudW;
    drawRect(hx, 0, hw, CONFIG.H, PALETTE.parchment, PALETTE.brass);
    drawText('TIDEBELL HARBOR', hx + hw / 2, 30, 'bold 20px sans-serif', PALETTE.ink, 'center');
    let hours = Math.floor(6 + state.timeOfDay * 12);
    let mins = Math.floor((state.timeOfDay * 12 * 60) % 60);
    let timeStr = String(hours).padStart(2, '0') + ':' + String(mins).padStart(2, '0') + ' (' + state.weather + ')';
    drawText(timeStr, hx + hw / 2, 55, '14px sans-serif', PALETTE.ink, 'center');
    drawRect(hx + 15, 75, hw - 30, 70, '#e5d7b2', PALETTE.brass);
    drawText('CAUGHT: ' + (state.caught || 0), hx + 25, 100, 'bold 16px sans-serif', PALETTE.ink);
    drawText('WEIGHT: ' + (state.totalWeight || 0).toFixed(1) + ' kg', hx + 25, 122, 'bold 16px sans-serif', PALETTE.ink);
    drawText('COINS: ' + (state.coins || 0), hx + hw / 2 + 10, 110, 'bold 22px sans-serif', '#8a5e1f');
    drawText('LINE TENSION', hx + 25, 165, 'bold 12px sans-serif', PALETTE.ink);
    drawRect(hx + 25, 175, hw - 50, 14, '#fff', PALETTE.brass);
    let tPct = Math.min(1, (state.tension || 0) / 100);
    let tCol = tPct < 0.6 ? PALETTE.green : tPct < 0.85 ? PALETTE.gold : PALETTE.danger;
    drawRect(hx + 25, 175, (hw - 50) * tPct, 14, tCol);
    drawText('STATUS: ' + state.castState.toUpperCase(), hx + 25, 212, '14px sans-serif', PALETTE.teal);
    drawText("CATCH LOG", hx + 25, 245, 'bold 14px sans-serif', PALETTE.ink);
    let logY = 270;
    let logs = state.log || [];
    if (logs.length === 0) {
      drawText('No catches yet.', hx + 25, logY, '12px sans-serif', PALETTE.ink);
    } else {
      for (let i = 0; i < Math.min(6, logs.length); i++) {
        let lg = logs[logs.length - 1 - i];
        let rColor = RARITY[lg.rarity] ? RARITY[lg.rarity].color : PALETTE.ink;
        drawText(lg.name + ' ' + lg.weight.toFixed(1) + 'kg +' + lg.value + 'c', hx + 25, logY + i * 20, '12px sans-serif', rColor);
      }
    }
    drawText('HARBOR SHOP', hx + 25, 410, 'bold 14px sans-serif', PALETTE.ink);
    for (let i = 0; i < UPGRADES.length; i++) {
      let up = UPGRADES[i];
      let lvl = state.upgrades[up.key] || 0;
      let cost = up.cost * (lvl + 1);
      let rowY = 435 + i * 32;
      let label = up.name + ' Lv' + lvl + (lvl >= 3 ? ' (MAX)' : ' ' + cost + 'c');
      drawText(label, hx + 25, rowY, '12px sans-serif', PALETTE.ink);
    }
    let q = state.quest;
    if (q) {
      drawText('QUEST: ' + q.text + ' (' + q.got + '/' + q.target + ')', hx + 25, 570, 'bold 12px sans-serif', PALETTE.teal);
    }
    drawText('Controls: Click/Hold=Cast, Space=Reel, P=Pause', hx + hw / 2, 690, '10px sans-serif', PALETTE.ink, 'center');
  };
  const drawTitleScreen = () => {
    drawRect(60, 36, CONFIG.sceneW - 120, 168, 'rgba(43,33,24,0.78)', PALETTE.brass);
    drawText('TIDEBELL HARBOR', CONFIG.sceneW / 2, 104, 'bold 44px sans-serif', PALETTE.gold, 'center');
    drawText('Fish the dawn tide, fill the catch log, stock the harbor shop.', CONFIG.sceneW / 2, 142, '18px sans-serif', PALETTE.parchment, 'center');
    drawText('Press Enter or Click to Begin', CONFIG.sceneW / 2, 182, 'bold 20px sans-serif', PALETTE.keeper, 'center');
  };
  const drawPauseScreen = () => {
    drawRect(240, 280, 400, 130, 'rgba(0,0,0,0.65)', PALETTE.brass);
    drawText('PAUSED', CONFIG.sceneW / 2, 340, 'bold 36px sans-serif', PALETTE.gold, 'center');
    drawText('Press P to Resume', CONFIG.sceneW / 2, 380, '16px sans-serif', PALETTE.parchment, 'center');
  };
  const drawLedgerScreen = (state) => {
    const cx = 590; // panel sits right of the boat so the last fish stays visible
    drawRect(cx - 235, 44, 470, 352, PALETTE.parchment, PALETTE.brass);
    drawText("THE DAY'S WORTH", cx, 102, 'bold 34px sans-serif', PALETTE.ink, 'center');
    drawText('Total Catches: ' + (state.caught || 0), cx, 158, '22px sans-serif', PALETTE.ink, 'center');
    drawText('Total Weight: ' + (state.totalWeight || 0).toFixed(1) + ' kg', cx, 198, '22px sans-serif', PALETTE.ink, 'center');
    drawText('Coins Earned: ' + (state.coinsEarned || 0), cx, 242, 'bold 26px sans-serif', '#8a5e1f', 'center');
    drawText('Species Found: ' + Object.keys(state.codex || {}).length + ' / 12', cx, 284, '20px sans-serif', PALETTE.ink, 'center');
    if (state.bestFish) {
      drawText('Best Catch: ' + state.bestFish.name + ' (' + state.bestFish.weight.toFixed(1) + 'kg, ' + state.bestFish.value + 'c)', cx, 324, '17px sans-serif', PALETTE.teal, 'center');
    }
    drawText('Press Enter for a New Day', cx, 370, 'bold 20px sans-serif', PALETTE.danger, 'center');
  };
  return {
    draw(state) {
      ctx.clearRect(0, 0, CONFIG.W, CONFIG.H);
      drawBackground(state.timeOfDay);
      drawZonesAndWater(state);
      drawBoatAndKeeper(state);
      drawFishAndEffects(state);
      if (state.phase === SCREEN_TITLE) drawTitleScreen();
      else if (state.phase === SCREEN_PAUSED) drawPauseScreen();
      else if (state.phase === SCREEN_LEDGER) drawLedgerScreen(state);
      drawHUD(state); // the log/shop HUD is visible on every screen
    }
  };
}