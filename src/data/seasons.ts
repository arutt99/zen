// A7: Bold for every season (owner, 2026-12-14).
//
// A season look changes a place's preset (ground, grass, flowers, path, water, fog, grade) through
// src/core/seasonal.ts, and the shared shader values (deciduous leaf colors, evergreen tint, snow on tops,
// ground cover speckles) through src/render/materials.ts `applySeason`. Spring is the authored look
// (Phases 0–4 were built as a spring day), so spring changes the least.
// Colors are 0xRRGGBB numbers.

export type SeasonId = 'spring' | 'summer' | 'autumn' | 'winter';
export const SEASON_IDS: readonly SeasonId[] = ['spring', 'summer', 'autumn', 'winter'];

export type PaletteId = 'bold';
export const PALETTE_IDS: readonly PaletteId[] = ['bold'];
export const DEFAULT_PALETTE: PaletteId = 'bold';

export interface SeasonLook {
  /** Ground patch colors (A, B, C) and how far the place's own ground moves toward them (0..1). */
  ground: [number, number, number];
  groundMix: number;
  /** Ink-look ground tint (Lanternfall+ multiplies the ground by it); snow needs a neutral one. */
  inkTint?: [number, number, number];
  /** Grass blade colors (dark, light), how far toward them, and a density multiplier. */
  grass: [number, number];
  grassMix: number;
  grassDensity: number;
  /** Flower head colors and a count multiplier (0 = none). */
  flowers: number[];
  flowerDensity: number;
  /** The packed-earth path: a color to move toward (snow, leaf litter) and how far. */
  path: number;
  pathMix: number;
  /** Water (shallow, deep) and how far toward it (winter: icy). */
  water: [number, number];
  waterMix: number;
  /** Fog tint and how far toward it (keeps the time of day's own fog mostly). */
  fog: number;
  fogMix: number;
  /** The far peaks' cap color, and how much lower the snow line comes (metres). */
  peak: number;
  peakDrop: number;
  /** Deciduous crowns (oak, birch, cherry, maple, willow, bush, gather trees): three colors per tree, and how far. */
  leaves: [number, number, number];
  leafMix: number;
  /** Evergreen crowns (pine, bamboo, moss): one tint and how far. */
  evergreen: number;
  evergreenMix: number;
  /** Snow on everything that faces up (roofs, rocks, crowns, lanterns), 0..1. */
  snow: number;
  /** Ground cover speckles (petals, fallen leaves, snow drifts): two colors and how much. */
  cover: [number, number];
  coverAmount: number;
  /** Falling things in the air: petals, leaves or snow (0 = none). */
  fall: { color: number; amount: number; size: number; speed: number };
  /** Colors of leaves and petals that drift from the crowns (Lanternfall+ life); empty keeps each tree's own. */
  drift: number[];
  /** Butterflies by day, 0..1. */
  butterflies: number;
  /** Color grade on top of the time of day: saturation multiplier and a gain tint. */
  sat: number;
  gain: [number, number, number];
}

export interface PaletteDef {
  name: string;
  /** One line for Settings and the A7 write-up. */
  note: string;
  seasons: Record<SeasonId, SeasonLook>;
}

const NONE: SeasonLook['fall'] = { color: 0xffffff, amount: 0, size: 1, speed: 0 };

/** Spring as authored (Phases 0–4): cherry pink, fresh greens, pastel flowers, petals in the air. */
const springBase: SeasonLook = {
  ground: [0x67924a, 0x8aac5c, 0xb5bd73], groundMix: 0,
  grass: [0x557f38, 0xaac65a], grassMix: 0, grassDensity: 1,
  flowers: [0xfff2c2, 0xf4b6c6, 0xffffff, 0xc8a6e0], flowerDensity: 1.15,
  path: 0xd9c39d, pathMix: 0,
  water: [0x9cc7b8, 0x3f7f7a], waterMix: 0,
  fog: 0xf2dcb8, fogMix: 0,
  peak: 0xe9eadf, peakDrop: 0,
  leaves: [0x6fa048, 0x7fb050, 0x8abf5a], leafMix: 0,
  evergreen: 0x3f6e48, evergreenMix: 0,
  snow: 0,
  cover: [0xf6c4d0, 0xfde6ec], coverAmount: 0.3,
  fall: { color: 0xf8c8d4, amount: 0.75, size: 2.6, speed: 0.35 },
  drift: [0xf6b8c8, 0xfde0e8],
  butterflies: 1,
  sat: 1, gain: [1, 1, 1],
};

export const PALETTES: Record<PaletteId, PaletteDef> = {
  // C: like a woodblock print: saturated and graphic, pink everywhere in spring, vivid vermilion autumn,
  // deep snow with cool indigo light in winter.
  bold: {
    name: 'Bold',
    note: 'Woodblock-print color: pink spring, vermilion autumn, deep blue-white winter.',
    seasons: {
      spring: {
        ...springBase,
        flowers: [0xf490b0, 0xffffff, 0xffe070, 0xb890e8], flowerDensity: 1.4,
        leaves: [0xf29ab4, 0xf6b8c8, 0x9ccb64], leafMix: 0.35,
        cover: [0xf490b0, 0xfcd0dc], coverAmount: 0.5,
        fall: { color: 0xf6a8bc, amount: 1, size: 2.8, speed: 0.35 },
        drift: [0xf490b0, 0xfcd0dc],
        sat: 1.1, gain: [1.02, 1.0, 1.0],
      },
      summer: {
        ...springBase,
        ground: [0x3f8a34, 0x5aa040, 0x86c050], groundMix: 0.5,
        grass: [0x2f7a24, 0x86c840], grassMix: 0.6, grassDensity: 1.25,
        flowers: [0x5a7ae8, 0xa060e0, 0xffe070, 0xffffff], flowerDensity: 1.1,
        water: [0x7ccab0, 0x1f6a64], waterMix: 0.45,
        leaves: [0x2f7a2c, 0x3f8a30, 0x4f9a38], leafMix: 0.92,
        evergreen: 0x1f5232, evergreenMix: 0.25,
        cover: [0xffffff, 0xffffff], coverAmount: 0,
        fall: NONE, drift: [0x4f9a38],
        sat: 1.16, gain: [0.99, 1.02, 0.98],
      },
      autumn: {
        ...springBase,
        ground: [0x9a6a3a, 0xb07a40, 0xc89a50], groundMix: 0.7,
        grass: [0xa06a30, 0xd09a40], grassMix: 0.85, grassDensity: 0.85,
        flowers: [0xf2c030, 0xe05a2a], flowerDensity: 0.4,
        path: 0xb88a58, pathMix: 0.25,
        water: [0x8cb0a8, 0x2a5a68], waterMix: 0.3,
        fog: 0xf0b890, fogMix: 0.25,
        leaves: [0xe0301e, 0xf0602a, 0xc8202a], leafMix: 0.95,
        evergreen: 0x2e5236, evergreenMix: 0.2,
        cover: [0xe0401e, 0xf08a2a], coverAmount: 0.75,
        fall: { color: 0xe8502a, amount: 0.9, size: 3.4, speed: 0.45 },
        drift: [0xe0301e, 0xf0602a, 0xc8202a],
        butterflies: 0.2,
        sat: 1.15, gain: [1.04, 0.99, 0.94],
      },
      winter: {
        ...springBase,
        ground: [0xe2eaf6, 0xf2f6fc, 0xffffff], groundMix: 0.93,
        inkTint: [0.96, 0.99, 1.08],
        grass: [0xb8c4d0, 0xe8eef4], grassMix: 0.9, grassDensity: 0.2,
        flowers: [0xe0203a], flowerDensity: 0.1,
        path: 0xb9b2a8, pathMix: 0.62,
        water: [0xc8e0ec, 0x4a7098], waterMix: 0.65,
        fog: 0xc8d4ec, fogMix: 0.45,
        peak: 0xffffff, peakDrop: 9,
        leaves: [0x4a3e38, 0x5a4a40, 0x3e3430], leafMix: 0.85,
        evergreen: 0x1c3a3a, evergreenMix: 0.45,
        snow: 1,
        cover: [0xffffff, 0xdce6f6], coverAmount: 0.3,
        fall: { color: 0xffffff, amount: 1, size: 2.8, speed: 0.65 },
        drift: [],
        butterflies: 0,
        sat: 0.95, gain: [0.95, 0.99, 1.1],
      },
    },
  },
};

/** The look for a season in a palette (unknown ids fall back to the default palette). */
export function seasonLook(palette: string, season: SeasonId): SeasonLook {
  const p = PALETTES[palette as PaletteId] ?? PALETTES[DEFAULT_PALETTE];
  return p.seasons[season];
}

/** Small glyphs for the book and Settings: a blossom, a sun, a leaf, a snowflake. */
export const SEASON_GLYPH: Record<SeasonId, string> = { spring: '✿', summer: '☀', autumn: '❦', winter: '❄' };
export const SEASON_NAME: Record<SeasonId, string> = { spring: 'Spring', summer: 'Summer', autumn: 'Autumn', winter: 'Winter' };
