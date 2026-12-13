// shots.js — deterministic screenshot staging for TIDEBELL HARBOR.
// stageShot mutates a real game state (and its particle lists) so every
// screenshot shows water, a line with a fish on the end, a counted catch,
// and a legible log + shop with the day's worth.
import { SPECIES } from './species.js';
import { RARITY } from './species.js';

const SURFACE = 330;
const BOAT_X = 150;
const BOLT = '!!';

function speciesByName(name) {
  return SPECIES.find((s) => s.name === name) || SPECIES[0];
}

// Put a named fish on the line at scene x, thrusting the rod into 'reeling'.
function setFish(state, name, weight, x, surge) {
  const species = speciesByName(name);
  state.fish = {
    species,
    weight,
    x,
    y: SURFACE,
    distance: x - BOAT_X,
    surge: !!surge,
    surgeTimer: 1,
    stamina: 1,
  };
  state.bobber = { x, y: SURFACE, vx: 0, vy: 0, zone: zoneName(x) };
  state.castState = 'reeling';
  return state;
}

function zoneName(x) {
  if (x < 430) return 'shallows';
  if (x < 660) return 'kelp';
  return 'trench';
}

// Build catch-log rows from [name, rarity, weight, value] tuples and refresh
// the codex counts so the species-found tally stays consistent.
function setLog(state, rows) {
  state.log = rows.map(([name, rarity, weight, value]) => ({
    name: String(name),
    rarity: String(rarity),
    weight: Number(weight),
    value: Number(value),
    color: (RARITY[String(rarity)] && RARITY[String(rarity)].color) || '#c9c9c9',
  }));
  const codex = {};
  for (const r of state.log) codex[r.name] = (codex[r.name] || 0) + 1;
  state.codex = codex;
  const bestRow = state.log.reduce((best, r) => (!best || r.weight > best.weight ? r : best), null);
  state.bestFish = bestRow ? { name: bestRow.name, weight: bestRow.weight, value: bestRow.value } : null;
}

function splashes(state, x, n) {
  for (let i = 0; i < n; i++) {
    state.particles.push({
      x: x + ((i % 5) - 2) * 12,
      y: SURFACE + (i % 3) * 4,
      vx: ((i % 2 ? 1 : -1) * (20 + i * 6)),
      vy: -(60 + (i % 4) * 22),
      life: 0.4 + (i % 5) * 0.1,
      max: 0.9,
      size: 2 + (i % 3),
      type: 'splash',
    });
  }
  state.ripples.push({ x, y: SURFACE, r: 8, max: 70, life: 1 });
  state.ripples.push({ x: x + 14, y: SURFACE + 4, r: 4, max: 44, life: 0.7 });
}

function base(state, shot) {
  if (!state.particles) state.particles = [];
  if (!state.ripples) state.ripples = [];
  state.shot = shot;
  state.messageTime = 1;
  return state;
}

export function stageShot(state, shot, rng) {
  state = base(state, shot || 'play');
  rng = rng || { next: () => 0.5, range: () => 0.5, pick: (a) => a[0], int: () => 0 };

  if (shot === 'start') {
    state.phase = 'title';
    state.timeOfDay = 0.04;
    state.weather = 'calm';
    state.weatherTimer = 0;
    state.aimAngle = 0.34;
    state.power = 0;
    state.caught = 0;
    state.totalWeight = 0;
    state.coins = 0;
    state.coinsEarned = 0;
    state.log = [];
    state.codex = {};
    state.bestFish = null;
    state.upgrades = { rod: 0, line: 0, lure: 0, lantern: 0 };
    state.quest = { text: 'Land 3 Kelpfish', kind: 'kelp', target: 3, got: 0, reward: 40, done: false };
    state.tension = 34;
    state.message = 'First cast of the day';
    setFish(state, 'Harbor Sprat', 0.4, 380, false);
    splashes(state, 380, 3);
  } else if (shot === 'play') {
    state.phase = 'play';
    state.timeOfDay = 0.38;
    state.weather = 'breeze';
    state.aimAngle = 0.5;
    state.power = 0;
    state.caught = 7;
    state.totalWeight = 9.6;
    state.coins = 132;
    state.coinsEarned = 210;
    state.upgrades = { rod: 1, line: 1, lure: 0, lantern: 0 };
    state.quest = { text: 'Land 3 Kelpfish', kind: 'kelp', target: 3, got: 2, reward: 40, done: false };
    state.tension = 52 // mid-reel, in the green;
    state.message = 'A Glassfin Trout is on the line!';
    setLog(state, [
      ['Harbor Sprat', 'common', 0.5, 12],
      ['Dawn Dab', 'common', 0.7, 14],
      ['Meadow Minnow', 'common', 0.6, 13],
      ['Kelpfish', 'uncommon', 1.4, 30],
      ['Kelpfish', 'uncommon', 1.6, 33],
      ['Glassfin Trout', 'rare', 2.8, 66],
    ]);
    setFish(state, 'Glassfin Trout', 2.8, 560, true);
    splashes(state, 560, 6);
  } else if (shot === 'rush') {
    state.phase = 'play';
    state.timeOfDay = 0.88;
    state.weather = 'squall';
    state.aimAngle = 0.72;
    state.power = 0;
    state.caught = 14;
    state.totalWeight = 31.4;
    state.coins = 286;
    state.coinsEarned = 540;
    state.upgrades = { rod: 2, line: 2, lure: 2, lantern: 1 };
    state.quest = { text: 'Land 3 Kelpfish', kind: 'kelp', target: 3, got: 3, reward: 80, done: true };
    state.tension = 78;
    state.message = 'Quest complete! +80 coins';
    state.bestFish = { name: 'Old Bellmother', weight: 18.5, value: 720 };
    setLog(state, [
      ['Kelpfish', 'uncommon', 1.7, 35],
      ['Glassfin Trout', 'rare', 3.1, 74],
      ['Ember Eel', 'uncommon', 2.2, 41],
      ['Glassfin Trout', 'rare', 2.9, 68],
      ['Trench Ray', 'epic', 5.5, 150],
      ['Old Bellmother', 'legendary', 18.5, 720],
    ]);
    setFish(state, 'Old Bellmother', 18.5, 720, true);
    splashes(state, 720, 9);
  } else if (shot === 'end') {
    state.phase = 'ledger';
    state.timeOfDay = 0.99;
    state.weather = 'calm';
    state.aimAngle = 0.28;
    state.power = 0;
    state.caught = 16;
    state.totalWeight = 38.2;
    state.coins = 340;
    state.coinsEarned = 640;
    state.upgrades = { rod: 2, line: 2, lure: 2, lantern: 2 };
    state.quest = { text: 'Harbor quest complete', kind: 'kelp', target: 3, got: 3, reward: 80, done: true };
    state.tension = 40;
    state.message = 'The dusk bell rings';
    state.bestFish = { name: 'Old Bellmother', weight: 18.5, value: 720 };
    setLog(state, [
      ['Glassfin Trout', 'rare', 3.0, 70],
      ['Kelpfish', 'uncommon', 1.8, 37],
      ['Trench Ray', 'epic', 5.4, 148],
      ['Glassfin Trout', 'rare', 2.7, 63],
      ['Old Bellmother', 'legendary', 18.5, 720],
      ['Brassback Sturgeon', 'epic', 6.2, 168],
    ]);
    setFish(state, 'Brassback Sturgeon', 6.2, 300, false);
    splashes(state, 300, 4);
  } else {
    state.phase = 'play';
    state.timeOfDay = 0.5;
    state.weather = 'calm';
    state.caught = 1;
    state.totalWeight = 1.0;
    state.coins = 10;
    state.coinsEarned = 10;
    state.upgrades = { rod: 0, line: 0, lure: 0, lantern: 0 };
    state.tension = 45;
    state.message = 'A quiet morning cast';
    setLog(state, [['Harbor Sprat', 'common', 1.0, 10]]);
    setFish(state, 'Harbor Sprat', 1.0, 420, false);
    splashes(state, 420, 3);
  }

  state.time = state.time || 0;
  state.dayElapsed = state.dayElapsed || 0;
  return { screen: state.phase };
}
