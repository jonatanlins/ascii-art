/**
 * Selectable Top Gear-inspired player cars, rival roster, and difficulty settings.
 */
export const PLAYER_CARS = [
  {
    id: 'crimson',
    name: 'Crimson GT',
    tagline: 'Balanced speed & nitro',
    displayTopKmh: 260,
    maxSpeedMult: 1.02,
    accelMult: 1.0,
    handling: 1.0,
    offRoadGrip: 1.0,
    fuelRate: 1.0,
    nitroPower: 1.34,
    nitroDuration: 2.6,
    palette: {
      primary: [230, 46, 45],
      shade: [152, 20, 28],
      highlight: [255, 118, 96],
      trim: [42, 46, 56],
      accent: [255, 224, 96],
    },
    stats: { speed: 8, accel: 8, handling: 8, fuel: 7 },
  },
  {
    id: 'apex',
    name: 'Apex White',
    tagline: 'Razor cornering & eco tank',
    displayTopKmh: 250,
    maxSpeedMult: 0.98,
    accelMult: 1.08,
    handling: 1.12,
    offRoadGrip: 1.05,
    fuelRate: 0.84,
    nitroPower: 1.3,
    nitroDuration: 2.5,
    palette: {
      primary: [240, 244, 248],
      shade: [156, 174, 198],
      highlight: [255, 255, 255],
      trim: [32, 74, 168],
      accent: [82, 182, 255],
    },
    stats: { speed: 7, accel: 9, handling: 10, fuel: 10 },
  },
  {
    id: 'violet',
    name: 'Violet Fury',
    tagline: 'Top-end monster & long nitro',
    displayTopKmh: 274,
    maxSpeedMult: 1.07,
    accelMult: 0.95,
    handling: 0.92,
    offRoadGrip: 0.95,
    fuelRate: 1.12,
    nitroPower: 1.38,
    nitroDuration: 2.9,
    palette: {
      primary: [155, 77, 255],
      shade: [88, 34, 168],
      highlight: [214, 168, 255],
      trim: [28, 26, 48],
      accent: [255, 96, 212],
    },
    stats: { speed: 10, accel: 7, handling: 6, fuel: 6 },
  },
  {
    id: 'cyber',
    name: 'Cyber Teal',
    tagline: 'Instant launch & dirt grip',
    displayTopKmh: 254,
    maxSpeedMult: 1.0,
    accelMult: 1.14,
    handling: 1.08,
    offRoadGrip: 1.18,
    fuelRate: 0.94,
    nitroPower: 1.32,
    nitroDuration: 2.5,
    palette: {
      primary: [24, 212, 200],
      shade: [12, 128, 132],
      highlight: [158, 252, 244],
      trim: [24, 38, 52],
      accent: [255, 232, 82],
    },
    stats: { speed: 7, accel: 10, handling: 9, fuel: 8 },
  },
];

export function getCarById(id) {
  return PLAYER_CARS.find((c) => c.id === id) || PLAYER_CARS[0];
}

export const RIVAL_TEMPLATES = [
  { name: 'V. ROSSI', skill: 1.0, palette: { primary: [255, 198, 28], shade: [176, 118, 14], highlight: [255, 238, 142], trim: [36, 36, 42] } },
  { name: 'K. TANAKA', skill: 0.96, palette: { primary: [56, 146, 255], shade: [24, 72, 166], highlight: [148, 204, 255], trim: [32, 34, 48] } },
  { name: 'M. WEBER', skill: 0.93, palette: { primary: [62, 208, 92], shade: [26, 122, 48], highlight: [158, 248, 168], trim: [30, 38, 32] } },
  { name: 'A. SILVA', skill: 0.9, palette: { primary: [255, 112, 40], shade: [168, 54, 18], highlight: [255, 182, 122], trim: [42, 32, 28] } },
  { name: 'L. MOREAU', skill: 0.88, palette: { primary: [228, 68, 152], shade: [138, 28, 86], highlight: [255, 158, 208], trim: [40, 28, 38] } },
  { name: 'J. CARTER', skill: 0.85, palette: { primary: [188, 196, 208], shade: [110, 120, 134], highlight: [236, 242, 248], trim: [38, 42, 48] } },
  { name: 'S. HASSAN', skill: 0.83, palette: { primary: [212, 158, 72], shade: [132, 88, 32], highlight: [248, 212, 138], trim: [44, 34, 22] } },
  { name: 'R. NOVAK', skill: 0.8, palette: { primary: [76, 192, 232], shade: [32, 112, 148], highlight: [176, 236, 255], trim: [24, 38, 48] } },
  { name: 'D. COSTA', skill: 0.78, palette: { primary: [236, 78, 72], shade: [148, 36, 36], highlight: [255, 158, 148], trim: [38, 28, 28] } },
  { name: 'E. LIND', skill: 0.75, palette: { primary: [168, 224, 62], shade: [94, 142, 26], highlight: [218, 252, 148], trim: [32, 40, 26] } },
  { name: 'T. SATO', skill: 0.72, palette: { primary: [134, 126, 248], shade: [72, 66, 164], highlight: [198, 192, 255], trim: [28, 26, 44] } },
];

export const DIFFICULTIES = [
  { id: 'rookie', name: 'ROOKIE', rivalSpeedMult: 0.82, rubberBand: 0.14 },
  { id: 'pro', name: 'PRO', rivalSpeedMult: 0.93, rubberBand: 0.1 },
  { id: 'ace', name: 'ACE', rivalSpeedMult: 1.02, rubberBand: 0.08 },
];

export function getDifficultyById(id) {
  return DIFFICULTIES.find((d) => d.id === id) || DIFFICULTIES[1];
}

export const GP_POINTS = [10, 6, 4, 3, 2, 1];
