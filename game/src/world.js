import { CONFIG, ZONES, UPGRADES } from './config.js';
import { SPECIES, pickSpecies, RARITY } from './species.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_LEDGER = 'ledger';

export const EVENT = {
  CAST: 'cast',
  PLOP: 'plop',
  BITE: 'bite',
  HOOK: 'hook',
  CATCH: 'catch',
  SNAP: 'snap',
  ESCAPE: 'escape',
  SCARE: 'scare',
  BUY: 'buy',
  QUEST: 'quest',
  DAYEND: 'dayEnd',
  SPLASH: 'splash',
};

const QUESTS = [
  { text: 'Catch 3 kelp-bed fish', kind: 'kelp', target: 3, reward: 60 },
  { text: 'Land a rare or better fish', kind: 'rare', target: 1, reward: 80 },
  { text: 'Earn 200 coins today', kind: 'coins', target: 200, reward: 70 },
  { text: 'Catch 5 fish before dusk', kind: 'catch', target: 5, reward: 90 },
];

export function zoneAt(x) {
  if (x < ZONES[1].x0) return 'shallows';
  if (x < ZONES[2].x0) return 'kelp';
  return 'trench';
}

export function createWorld(rng, seed) {
  const q = QUESTS[0];
  return {
    phase: 'title',
    castState: 'idle',
    time: 0,
    dayElapsed: 0,
    timeOfDay: 0,
    weather: 'calm',
    weatherTimer: 50,
    aimAngle: -0.6,
    power: 0,
    bobber: { x: 0, y: 0, vx: 0, vy: 0, zone: null },
    biteTimer: 0,
    biteWindow: 0,
    fish: null,
    tension: 0,
    slackTime: 0,
    caught: 0,
    totalWeight: 0,
    coins: 0,
    coinsEarned: 0,
    log: [],
    codex: {},
    bestFish: null,
    upgrades: { rod: 0, line: 0, lure: 0, lantern: 0 },
    quest: { text: q.text, kind: q.kind, target: q.target, got: 0, reward: q.reward, done: false },
    questIndex: 0,
    message: '',
    messageTime: 0,
    particles: [],
    ripples: [],
    prevHold: false,
    rng,
    seed,
  };
}

export function startDay(state) {
  state.phase = 'play';
  state.castState = 'idle';
  state.dayElapsed = 0;
  state.timeOfDay = 0;
  state.weather = 'calm';
  state.weatherTimer = 50;
  state.power = 0;
  state.biteTimer = 0;
  state.biteWindow = 0;
  state.fish = null;
  state.tension = 0;
  state.slackTime = 0;
  state.caught = 0;
  state.totalWeight = 0;
  state.coinsEarned = 0;
  state.log = [];
  state.bobber = { x: 0, y: 0, vx: 0, vy: 0, zone: null };
  const q = QUESTS[0];
  state.quest = { text: q.text, kind: q.kind, target: q.target, got: 0, reward: q.reward, done: false };
  state.questIndex = 0;
  state.message = 'The dawn bell rings. Cast for the first tide.';
  state.messageTime = 4;
  state.particles = [];
  state.ripples = [];
}

function boom(x, y, n, col, rng) {
  for (let i = 0; i < n; i++) {
    statelessSplash();
  }
}

function pushSplash(list, x, y, n, rng) {
  for (let i = 0; i < n; i++) {
    list.push({
      x,
      y,
      vx: (rng.next() - 0.5) * 160,
      vy: -40 - rng.next() * 120,
      life: 0.5 + rng.next() * 0.4,
      max: 0.9,
      col: 'rgba(215,230,235,0.9)',
      r: 2 + rng.next() * 2,
    });
  }
}

function statelessSplash() {}

function rippleAt(list, x, y) {
  list.push({ x, y, r: 4, life: 0.8, max: 0.8 });
}

function rarityRank(key) {
  return RARITY[key].rank;
}

function questProgress(state, zone, rank, weight, value) {
  const q = state.quest;
  if (q.done) return false;
  let gain = 0;
  if (q.kind === 'kelp' && zone === 'kelp') gain = 1;
  else if (q.kind === 'rare' && rank >= 2) gain = 1;
  else if (q.kind === 'coins') { q.got = state.coinsEarned; }
  else if (q.kind === 'catch') { q.got = state.caught; }
  if (q.kind === 'kelp' || q.kind === 'rare') q.got += gain;
  if (q.got >= q.target) { q.done = true; return true; }
  return false;
}

function rollDistance(bobber, boatX) {
  return Math.max(20, bobber.x - boatX);
}

function spawnFish(state, rng) {
  const zone = state.bobber.zone || zoneAt(state.bobber.x);
  const spec = pickSpecies(rng, zone, state.upgrades.lure, state.weather, state.timeOfDay);
  const weight = round1(rng.range(spec.minKg, spec.maxKg));
  return {
    species: spec,
    weight,
    x: state.bobber.x,
    y: CONFIG.waterY + 34,
    distance: rollDistance(state.bobber, CONFIG.boatX),
    surge: false,
    surgeTimer: rng.range(0.8, 1.8),
    stamina: spec.rarity === 'legendary' ? 1 : 0.8,
  };
}

function round1(v) {
  return Math.round(v * 10) / 10;
}

export function step(state, input, dt) {
  const ev = [];
  state.time += dt;

  if (state.messageTime > 0) state.messageTime = Math.max(0, state.messageTime - dt);

  // Particles and ripples always tick so the water keeps breathing on every screen.
  updateFx(state, dt);

  if (state.phase !== 'play') {
    state.prevHold = input.hold;
    return ev;
  }

  // Day clock
  state.dayElapsed += dt;
  state.timeOfDay = state.dayElapsed / CONFIG.dayLength;
  if (state.timeOfDay >= 1) {
    state.timeOfDay = 1;
    state.phase = 'ledger';
    state.castState = 'idle';
    state.fish = null;
    ev.push(EVENT.DAYEND);
    state.prevHold = input.hold;
    return ev;
  }

  // Weather re-rolls every 40-60s
  state.weatherTimer -= dt;
  if (state.weatherTimer <= 0) {
    state.weather = rollWeather(input.rng || state.rng);
    state.weatherTimer = state.rng.range(40, 60);
  }

  // Aim
  if (input.aim !== 0) state.aimAngle += input.aim * dt * 2.2;
  if (input.aimAngle !== null && input.aimAngle !== undefined) state.aimAngle = input.aimAngle;
  state.aimAngle = clamp(state.aimAngle, -1.15, -0.15);

  // Handle releases for charging to launch
  const wasHolding = state.prevHold;

  // --- Cast state machine ---
  switch (state.castState) {
    case 'idle':
      if (input.press && !wasHolding) {
        state.castState = 'charging';
        state.power = 0;
      }
      break;

    case 'charging':
      if (input.hold) {
        state.power = Math.min(1, state.power + dt / 0.9);
      } else if (wasHolding) {
        // release -> launch
        const rodBoost = state.upgrades.rod * 0.12;
        const speed = (260 + state.power * 520) * (1 + rodBoost);
        state.bobber.vx = Math.cos(state.aimAngle) * speed;
        state.bobber.vy = Math.sin(state.aimAngle) * speed;
        state.bobber.x = CONFIG.boatX + 26;
        state.bobber.y = CONFIG.waterY - 26;
        state.castState = 'flying';
        ev.push(EVENT.CAST);
      }
      break;

    case 'flying':
      state.bobber.vy += 900 * dt;
      state.bobber.x += state.bobber.vx * dt;
      state.bobber.y += state.bobber.vy * dt;
      if (state.bobber.x > CONFIG.sceneW - 8) state.bobber.x = CONFIG.sceneW - 8;
      if (state.bobber.y >= CONFIG.waterY + 6 && state.bobber.vy > 0) {
        state.bobber.y = CONFIG.waterY + 6;
        state.bobber.zone = zoneAt(state.bobber.x);
        let delay = state.rng.range(1.6, 5.0);
        if (state.upgrades.lure > 0) delay *= 1 - state.upgrades.lure * 0.12;
        if (state.timeOfDay > 0.6 && state.upgrades.lantern > 0) delay *= 1 - state.upgrades.lantern * 0.08;
        if (state.weather === 'squall') delay *= 0.8;
        state.biteTimer = delay;
        state.castState = 'waiting';
        rippleAt(state.ripples, state.bobber.x, state.bobber.y);
        ev.push(EVENT.PLOP);
      }
      break;

    case 'waiting':
      state.biteTimer -= dt;
      if (input.press && !wasHolding) {
        // too early -> scare
        state.castState = 'idle';
        state.fish = null;
        state.message = 'You reeled too soon. The fish slipped away.';
        state.messageTime = 2;
        ev.push(EVENT.SCARE);
        break;
      }
      if (state.biteTimer <= 0) {
        state.castState = 'bite';
        state.biteWindow = 0.9;
        rippleAt(state.ripples, state.bobber.x, state.bobber.y);
        ev.push(EVENT.BITE);
      }
      break;

    case 'bite':
      state.biteWindow -= dt;
      if (input.press && (wasHolding || true)) {
        // hook it
        const f = spawnFish(state, state.rng);
        state.fish = f;
        state.castState = 'reeling';
        state.tension = 30;
        state.slackTime = 0;
        ev.push(EVENT.HOOK);
        break;
      }
      if (state.biteWindow <= 0) {
        state.castState = 'idle';
        state.message = 'The fish darted off the hook.';
        state.messageTime = 2;
        ev.push(EVENT.ESCAPE);
      }
      break;

    case 'reeling':
      stepReeling(state, input, dt, ev);
      break;
  }

  // Buy upgrade (only when not fighting/casting out)
  if (input.buy >= 0 && state.castState !== 'reeling' && state.castState !== 'flying') {
    const up = UPGRADES[input.buy];
    const key = up.key;
    const lvl = state.upgrades[key];
    const cost = up.cost * (lvl + 1);
    if (lvl < 3 && state.coins >= cost) {
      state.coins -= cost;
      state.upgrades[key] = lvl + 1;
      state.message = 'Bought ' + up.name + '.';
      state.messageTime = 2;
      ev.push(EVENT.BUY);
    } else {
      state.message = lvl < 3 ? 'Not enough coins for ' + up.name + '.' : up.name + ' is fully upgraded.';
      state.messageTime = 2;
    }
  }

  state.prevHold = input.hold;
  return ev;
}

function stepReeling(state, input, dt, ev) {
  const f = state.fish;
  if (!f) { state.castState = 'idle'; return; }

  // Surge cycles: stronger species surge longer and harder.
  f.surgeTimer -= dt;
  if (!f.surge && f.surgeTimer <= 0) {
    f.surge = true;
    f.surgeTimer = 0.7 + state.rng.next() * 0.7;
    if (state.rng.next() < 0.3) { pushSplash(state.particles, f.x, f.y, 6, state.rng); ev.push(EVENT.SPLASH); }
  } else if (f.surge && f.surgeTimer <= 0) {
    f.surge = false;
    f.surgeTimer = state.rng.range(0.8, 1.8);
  }

  const strength = rarityRank(f.species.rarity) * 0.5 + 0.4;

  if (input.hold) {
    f.distance -= (55 + state.upgrades.rod * 8) * dt;
    state.tension += (f.surge ? 46 : 16) * dt * (1 + strength * 0.12) * (1 - state.upgrades.line * 0.1);
    if (f.surge && state.rng.next() < 0.5) pushSplash(state.particles, f.x, f.y, 3, state.rng);
  } else {
    state.tension -= 34 * dt;
    f.distance += 6 * dt;
    if (state.tension < 8) state.slackTime += dt;
    else state.slackTime = 0;
  }

  state.tension = clamp(state.tension, 0, 110);
  f.x = CONFIG.boatX + Math.max(0, f.distance);
  f.y = CONFIG.waterY + 34 + Math.sin(state.time * 9) * 7;
  state.bobber.x = f.x;
  state.bobber.y = CONFIG.waterY + 6;

  if (state.tension >= 100) {
    state.fish = null;
    state.castState = 'idle';
    state.message = 'The line snapped under the strain!';
    state.messageTime = 2.4;
    pushSplash(state.particles, f.x, f.y, 8, state.rng);
    ev.push(EVENT.SNAP);
    return;
  }
  if (state.slackTime > 2.6) {
    state.fish = null;
    state.castState = 'idle';
    state.message = 'The line went slack. The fish shook free.';
    state.messageTime = 2.4;
    ev.push(EVENT.ESCAPE);
    return;
  }
  if (f.distance <= 26) {
    landCatch(state, f, ev);
  }
}

function landCatch(state, f, ev) {
  const spec = f.species;
  const value = Math.round(spec.baseCoins * (0.7 + f.weight / spec.maxKg));
  state.caught += 1 // every landed fish is counted;
  state.totalWeight += f.weight;
  state.coins += value;
  state.coinsEarned += value;
  state.log.unshift({ name: spec.name, rarity: spec.rarity, weight: f.weight, value });
  if (state.log.length > 12) state.log.length = 12;
  state.codex[spec.name] = (state.codex[spec.name] || 0) + 1;

  const isBest = !state.bestFish || f.weight > state.bestFish.weight;
  if (isBest) state.bestFish = { name: spec.name, weight: f.weight, value };

  const rank = rarityRank(spec.rarity);
  const completed = questProgress(state, f.x, rank, f.weight, value);

  state.message = 'Caught a ' + spec.name + '!' + (isBest ? ' A new best! ' : ' ')
    + 'Sold for ' + value + ' coins.';
  state.messageTime = 3;
  pushSplash(state.particles, f.x, f.y, 10, state.rng);
  rippleAt(state.ripples, f.x, f.y);

  state.fish = null;
  state.tension = 0;
  state.castState = 'idle';
  ev.push(EVENT.CATCH);

  if (completed) {
    state.coins += state.quest.reward;
    state.coinsEarned += state.quest.reward;
    state.message = 'Quest done! +' + state.quest.reward + ' coins. ' + state.message;
    advanceQuest(state);
    ev.push(EVENT.QUEST);
  }
}

function advanceQuest(state) {
  state.questIndex += 1;
  if (state.questIndex >= QUESTS.length) {
    state.questIndex = 0;
    state.message = 'All of today\'s harbor quests are complete!';
  }
  const q = QUESTS[state.questIndex];
  state.quest = { text: q.text, kind: q.kind, target: q.target, got: 0, reward: q.reward, done: false };
}

function rollWeather(rng) {
  const r = rng.next();
  if (r < 0.55) return 'calm';
  if (r < 0.85) return 'breeze';
  return 'squall';
}

function updateFx(state, dt) {
  const p = state.particles;
  for (let i = p.length - 1; i >= 0; i--) {
    const s = p[i];
    s.vy += 320 * dt;
    s.x += s.vx * dt;
    s.y += s.vy * dt;
    s.life -= dt;
    if (s.life <= 0) p.splice(i, 1);
  }
  const rp = state.ripples;
  for (let i = rp.length - 1; i >= 0; i--) {
    const r = rp[i];
    r.r += 42 * dt;
    r.life -= dt;
    if (r.life <= 0) rp.splice(i, 1);
  }
}

function clamp(v, a, b) {
  return v < a ? a : v > b ? b : v;
}
