/** Farbwelt der Fabrik: Nachtblau, Graphit, Chrom, Cyan-Energie, gelbe Warnakzente, Rot für Feinde. */
export const P = {
  ink: 0x05060c,
  night0: 0x070912,
  night1: 0x0c1433,
  night2: 0x14204a,
  night3: 0x22346e,
  night4: 0x34508f,
  graph0: 0x131419,
  graph1: 0x1d1f27,
  graph2: 0x2a2d36,
  graph3: 0x3d414e,
  graph4: 0x5a6072,
  steel: 0x8b93a8,
  white: 0xe8f4ff,
  cyan: 0x3ff0ff,
  cyanD: 0x18a8d8,
  cyanL: 0xb4fbff,
  yellow: 0xffd23f,
  yellowD: 0xc28a12,
  orange: 0xff8a2a,
  red: 0xff3355,
  redD: 0x9c1430,
  magenta: 0xff3cc8,
  pink: 0xff7ad9,
  violet: 0x9b5cff,
  violetD: 0x55309c,
  green: 0x4dff9a,
  greenD: 0x14995a,
  teal: 0x2de2c0,
  hostile: 0xff2f6e,
  hostileD: 0x8c1240,
  hostileL: 0xff9cc0,
  chrome: 0xc4ccd8,
  chromeD: 0x8a93a3,
  rust: 0x7a3f2a,
  concrete: 0x2b2e3a,
  concreteL: 0x3a3e4e,
  asphalt: 0x15161d,
  water: 0x0a1a30,
} as const;

/** Seltenheiten: Farben normal und farbenblind-freundlich (dazu immer eine Form als zweites Merkmal) */
export const RARITY_COLORS = {
  normal: [0xb8c0d0, 0x5ee08a, 0x3fa8ff, 0xb46cff, 0xffa53a, 0xff4d6d, 0xe8fbff],
  cb: [0xd0d0d0, 0x009e73, 0x0072b2, 0xcc79a7, 0xe69f00, 0xd55e00, 0xf0e442],
};
export const RARITY_SHAPES = ['●', '▲', '◆', '★', '⬟', '✦', '✶'];

export const hex = (c: number): string => '#' + c.toString(16).padStart(6, '0');
