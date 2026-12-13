// TIDEBELL HARBOR — config.js

export const CONFIG = {
  W: 1280,
  H: 720,
  sceneW: 880,
  hudX: 880,
  hudW: 400,
  waterY: 330,
  boatX: 150,
  dayLength: 240, // one dawn-to-dusk day of fishing
  biteWindow: 0.9,
  gravity: 900,
  maxPowerSpeed: 780
};

export const PALETTE = {
  dawn: { skyTop: '#2c2440', skyMid: '#7a4a5a', skyLow: '#e08a5a', waterTop: '#5a4a6a', waterDeep: '#2a2440' },
  day: { skyTop: '#5aa2d6', skyMid: '#8ac4e0', skyLow: '#cfeaf2', waterTop: '#3a8ab0', waterDeep: '#1a4a60' },
  dusk: { skyTop: '#3a2a4a', skyMid: '#b04a3a', skyLow: '#ff8a3a', waterTop: '#5a3a40', waterDeep: '#2a1a24' },
  parchment: '#efe3c2',
  ink: '#2b2118',
  brass: '#c9962e',
  gold: '#ffd94d',
  keeper: '#f2c14e',
  teal: '#2a7a8c',
  danger: '#e05a4e',
  green: '#57b26a'
};

export const ZONES = [
  { id: 'shallows', name: 'SHALLOWS', x0: 210, x1: 430 },
  { id: 'kelp', name: 'KELP BED', x0: 430, x1: 660 },
  { id: 'trench', name: 'BELL TRENCH', x0: 660, x1: 880 }
];

export const UPGRADES = [
  { key: 'rod', name: 'Long Rod', desc: 'cast farther', cost: 40 },
  { key: 'line', name: 'Strong Line', desc: 'tension headroom', cost: 35 },
  { key: 'lure', name: 'Shiny Lure', desc: 'rarer bites', cost: 50 },
  { key: 'lantern', name: 'Bright Lantern', desc: 'dusk bites', cost: 45 }
];
