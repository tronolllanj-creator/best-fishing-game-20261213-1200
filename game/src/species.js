import { mulberry32 } from './random.js';

export const RARITY = {
  common: { label: 'Common', color: '#8a7f63', rank: 0 },
  uncommon: { label: 'Uncommon', color: '#57b26a', rank: 1 },
  rare: { label: 'Rare', color: '#3a86c8', rank: 2 },
  epic: { label: 'Epic', color: '#9a5fc0', rank: 3 },
  legendary: { label: 'Legendary', color: '#e0a32e', rank: 4 } // the rarest catch in the harbor
};

// 12 original Tidebell species across the three depth zones and every rarity.
export const SPECIES = [
  { name: 'Harbor Sprat', rarity: 'common', zone: 'shallows', minKg: 0.3, maxKg: 0.9, baseCoins: 6, color: '#9aa86b', color2: '#6f7c4a', length: 42, strength: 14 },
  { name: 'Bellbuoy Perch', rarity: 'common', zone: 'shallows', minKg: 0.8, maxKg: 2.2, baseCoins: 9, color: '#cf9a3f', color2: '#8a5e1f', length: 58, strength: 22 },
  { name: 'Kelp Minnow', rarity: 'common', zone: 'kelp', minKg: 0.4, maxKg: 1.2, baseCoins: 8, color: '#7fb08a', color2: '#4c7a57', length: 40, strength: 15 },
  { name: 'Copperback Mackerel', rarity: 'uncommon', zone: 'shallows', minKg: 2.0, maxKg: 5.0, baseCoins: 20, color: '#c14a2f', color2: '#7c2a1a', length: 78, strength: 30 },
  { name: 'Lantern Goby', rarity: 'uncommon', zone: 'kelp', minKg: 1.2, maxKg: 3.4, baseCoins: 22, color: '#e6c257', color2: '#9a7a26', length: 52, strength: 26 },
  { name: 'Ribbon Eel', rarity: 'uncommon', zone: 'trench', minKg: 2.5, maxKg: 6.0, baseCoins: 26, color: '#4f97a8', color2: '#2b5e6b', length: 128, strength: 34 },
  { name: 'Glassfin Trout', rarity: 'rare', zone: 'kelp', minKg: 4.0, maxKg: 10.0, baseCoins: 52, color: '#bfe6f2', color2: '#5aa9c4', length: 96, strength: 44 },
  { name: 'Moonbell Ray', rarity: 'rare', zone: 'trench', minKg: 6.0, maxKg: 14.0, baseCoins: 58, color: '#cdb7d6', color2: '#7a5f88', length: 140, strength: 52 },
  { name: 'Brassback Sturgeon', rarity: 'rare', zone: 'trench', minKg: 8.0, maxKg: 20.0, baseCoins: 66, color: '#c9a24a', color2: '#6f5220', length: 168, strength: 58 },
  { name: 'Dawnveil Koi', rarity: 'epic', zone: 'kelp', minKg: 10.0, maxKg: 22.0, baseCoins: 130, color: '#f2a9c0', color2: '#b45c7c', length: 118, strength: 72 },
  { name: 'Stormglass Marlin', rarity: 'epic', zone: 'trench', minKg: 14.0, maxKg: 32.0, baseCoins: 150, color: '#9fd0e0', color2: '#3f7f96', length: 196, strength: 82 },
  { name: 'Old Bellmother', rarity: 'legendary', zone: 'trench', minKg: 40.0, maxKg: 90.0, baseCoins: 600, color: '#7c5a3a', color2: '#3c2814', length: 224, strength: 112 }
];

const ZONE_ORDER = ['shallows', 'kelp', 'trench'];

function neighbours(zone) {
  const i = ZONE_ORDER.indexOf(zone);
  const out = [];
  if (i > 0) out.push(ZONE_ORDER[i - 1]);
  if (i < ZONE_ORDER.length - 1) out.push(ZONE_ORDER[i + 1]);
  return out;
}

// Weighted pick from the matching zone. Player level and condition shift the
// rarity odds: a shinier lure, a blowing squall and dusk all nudge the deeper,
// rarer fish into surfacing. A small chance pulls in a visitor from a nest zone.
export function pickSpecies(rng, zone, lureLevel, weather, timeOfDay) {
  const inZone = SPECIES.filter(s => s.zone === zone);
  const visitor = rng.next() < 0.08;
  let pool = inZone;
  if (visitor) {
    const nb = neighbours(zone);
    if (nb.length) {
      const z = rng.pick(nb);
      const v = SPECIES.filter(s => s.zone === z);
      if (v.length) pool = v;
    }
  }

  const rarityBoost = lureLevel * 5 + (weather === 'squall' ? 12 : 0) + (timeOfDay > 0.75 ? 15 : 0);
  const weights = pool.map(s => {
    const rank = RARITY[s.rarity].rank;
    return 100 / (1 + rank * rank) + rank * rarityBoost;
  });

  const total = weights.reduce((a, b) => a + b, 0);
  let roll = rng.next() * total;
  for (let i = 0; i < pool.length; i++) {
    roll -= weights[i];
    if (roll <= 0) return pool[i];
  }
  return pool[pool.length - 1];
}
