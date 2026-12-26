/**
 * Crisp pixel-art sprites for cars, exhaust flames, and roadside scenery.
 * '.' is transparent. All other characters map to RGB tuples in the sprite palette.
 */
import { lerpRgb } from '../core/color.mjs';

const DEFAULT_CAR_PALETTE = {
  P: [230, 46, 45],    // primary body
  S: [148, 22, 28],    // shaded lower body / skirts
  H: [255, 132, 110],  // highlight / roof glare
  T: [36, 40, 50],     // dark trim / tires / bumper
  W: [122, 198, 238],  // rear windshield glass
  G: [42, 62, 86],     // glass reflection dark
  L: [176, 36, 36],    // tail light (idle)
  B: [255, 224, 96],   // accent / turn signal / exhaust rim
  E: [76, 82, 92],     // exhaust metal
  Y: [220, 226, 234],  // license plate
  K: [24, 24, 28],     // tire tread highlight
};

// 22x12 retro Top Gear coupe (rear view)
export const PLAYER_SPRITES = {
  straight: {
    w: 22,
    h: 12,
    palette: DEFAULT_CAR_PALETTE,
    rows: [
      '......HHHHHHHHHH......',
      '.....HWWWWWWWWWWG.....',
      '....HWWWWGGGGWWWWG....',
      '...TWWWWWWWWWWWWWWGT..',
      '..PPPPPPPPPPPPPPPPPP..',
      '.PPHHHHHPPPPPPPPHHHPP.',
      '.TLLLLBPPYYYYYYPPLLLT.',
      '.SSPPPPPPPPPPPPPPPPSS.',
      '.TTTTTTTTTTTTTTTTTTTT.',
      '.TTTSSSEETTTTEESSSTTT.',
      '.TTKTT.TTTTTTTT.TTKTT.',
      '..TTT............TTT..',
    ],
  },
  left: {
    w: 22,
    h: 12,
    palette: DEFAULT_CAR_PALETTE,
    rows: [
      '.....HHHHHHHHHH.......',
      '....HWWWWWWWWWWG......',
      '...HWWWWGGGGWWWWG.....',
      '..TWWWWWWWWWWWWWWGT...',
      '..PPPPPPPPPPPPPPPPPP..',
      '.PHHHHPPPPPPPPPPPHHHP.',
      '.TLLLLBPPYYYYYYPPLLLT.',
      '.SSPPPPPPPPPPPPPPPPSS.',
      '.TTTTTTTTTTTTTTTTTTTT.',
      '.TTTSSEETTTTTESSSTTTT.',
      '.TKTT..TTTTTTTT..TTKT.',
      '.TTT..............TTT.',
    ],
  },
  hardLeft: {
    w: 22,
    h: 12,
    palette: DEFAULT_CAR_PALETTE,
    rows: [
      '....HHHHHHHHHH........',
      '...HWWWWWWWWWWG.......',
      '..HWWWWGGGGWWWWG......',
      '.TWWWWWWWWWWWWWWGT....',
      '.PPPPPPPPPPPPPPPPPP...',
      '.PHHHPPPPPPPPPPPHHPP..',
      '.TLLLBPPYYYYYYPPPLLLT.',
      '.SSPPPPPPPPPPPPPPPSS..',
      '.TTTTTTTTTTTTTTTTTTT..',
      '.TTTSSEETTTTTEESSSTT..',
      '.TKTT..TTTTTTT..TTKTT.',
      '.TTT.............TTT..',
    ],
  },
  right: {
    w: 22,
    h: 12,
    palette: DEFAULT_CAR_PALETTE,
    rows: [
      '.......HHHHHHHHHH.....',
      '......HWWWWWWWWWWG....',
      '.....HWWWWGGGGWWWWG...',
      '...TWWWWWWWWWWWWWWGT..',
      '..PPPPPPPPPPPPPPPPPP..',
      '.PHHHP PPPPPPPPPPHHHP.'.replace(' ', 'P'),
      '.TLLLPYYYYYYPPPBLLLLT.',
      '.SSPPPPPPPPPPPPPPPPSS.',
      '.TTTTTTTTTTTTTTTTTTTT.',
      '.TTTTSSSETTTTTEESSSTT.',
      '.TKTT..TTTTTTTT..TTKT.',
      '.TTT..............TTT.',
    ],
  },
  hardRight: {
    w: 22,
    h: 12,
    palette: DEFAULT_CAR_PALETTE,
    rows: [
      '........HHHHHHHHHH....',
      '.......HWWWWWWWWWWG...',
      '......HWWWWGGGGWWWWG..',
      '....TWWWWWWWWWWWWWWGT.',
      '...PPPPPPPPPPPPPPPPPP.',
      '..PPHHPPPPPPPPPPPHHHP.',
      '.TLLLPPYYYYYYPPPBLLLT.',
      '..SSPPPPPPPPPPPPPPPSS.',
      '..TTTTTTTTTTTTTTTTTTT.',
      '..TTSSSEETTTTTEESSSTT.',
      '.TTKTT..TTTTTTT..TTKT.',
      '..TTT.............TTT.',
    ],
  },
};

export const NITRO_FLAME_FRAMES = [
  {
    w: 14,
    h: 4,
    palette: {
      W: [248, 255, 255],
      C: [68, 232, 255],
      B: [36, 128, 255],
      A: [255, 198, 64],
    },
    rows: [
      '.WCW......WCW.',
      'BCWAC....CAWCB',
      '.BCA......ACB.',
      '..B........B..',
    ],
  },
  {
    w: 14,
    h: 4,
    palette: {
      W: [255, 255, 255],
      C: [98, 244, 255],
      B: [28, 108, 242],
      A: [255, 224, 92],
    },
    rows: [
      'BWWC......CWWB',
      '.CAW......WAC.',
      '..CB......BC..',
      '..B........B..',
    ],
  },
];

// 18x10 rival sports car rear view
export const RIVAL_SPRITE = {
  w: 18,
  h: 10,
  palette: {
    P: [255, 198, 28],
    S: [176, 118, 14],
    H: [255, 238, 142],
    T: [32, 34, 42],
    W: [108, 182, 224],
    L: [232, 38, 42],
    Y: [228, 230, 236],
  },
  rows: [
    '....HHHHHHHHHH....',
    '...HWWWWWWWWWWG...',
    '..TWWWWWWWWWWWW...',
    '.PPPPPPPPPPPPPPPP.',
    '.TLLPPYYYYYYPPLLT.',
    '.SSPPPPPPPPPPPPSS.',
    '.TTTTTTTTTTTTTTTT.',
    '.TTTSSSTTTTSSSTTT.',
    '.TTT..TTTTTT..TTT.',
    '.TT............TT.',
  ].map((row) => row.replaceAll('G', 'W')),
};

export const PROP_SPRITES = {
  PALM: {
    w: 16,
    h: 22,
    worldWidth: 680,
    palette: {
      G: [38, 168, 62],
      L: [86, 214, 78],
      D: [20, 104, 42],
      T: [148, 96, 52],
      K: [102, 62, 32],
      C: [92, 54, 24],
    },
    rows: [
      '.....LL..LL.....',
      '...LLGGLLGGLL...',
      '.LLGGGGDDGGGGLL.',
      'LGGGD.GDDG.DGGGL',
      'GD...G.CC.G...DG',
      '....D..TK..D....',
      '.......TK.......',
      '.......TK.......',
      '.......KT.......',
      '.......TK.......',
      '......TK........',
      '......KT........',
      '......TK........',
      '......TK........',
      '......KT........',
      '......TK........',
      '......TK........',
      '......KT........',
      '......TK........',
      '.....TTKK.......',
      '.....TTTT.......',
      '....KTTTTK......',
    ],
  },
  PINE: {
    w: 14,
    h: 20,
    worldWidth: 620,
    palette: {
      G: [26, 118, 64],
      L: [62, 164, 92],
      D: [14, 72, 42],
      S: [232, 242, 250],
      T: [106, 68, 38],
      K: [74, 46, 24],
    },
    rows: [
      '......SS......',
      '.....LSSG.....',
      '....LLGGDD....',
      '.....SGGS.....',
      '....LLGGDD....',
      '...LLLGGDDD...',
      '..SLLGGGGDDS..',
      '....LLGGDD....',
      '...LLLGGDDD...',
      '..LLLLGGDDDD..',
      '.SSLLLGGDDDSS.',
      '...LLLGGDDD...',
      '..LLLLGGDDDD..',
      '.LLLLGGGGDDDD.',
      'DDLLLGGGGDDDDS',
      'DDDDDDGGDDDDDD',
      '......TK......',
      '......TK......',
      '......TK......',
      '.....TTKK.....',
    ],
  },
  CACTUS: {
    w: 12,
    h: 16,
    worldWidth: 460,
    palette: {
      G: [58, 152, 66],
      L: [98, 198, 92],
      D: [34, 98, 42],
    },
    rows: [
      '.....LG.....',
      '....LGGD....',
      '.L..LGGD..L.',
      'LG..LGGD..GD',
      'LGG.LGGD.GGD',
      'LGG.LGGD.GGD',
      '.LGGGGGDDGG.',
      '..DDGGGGDD..',
      '....LGGD....',
      '....LGGD....',
      '....LGGD....',
      '....LGGD....',
      '....LGGD....',
      '....LGGD....',
      '....LGGD....',
      '...DLGGDD...',
    ],
  },
  ROCK: {
    w: 14,
    h: 8,
    worldWidth: 520,
    palette: {
      L: [188, 158, 128],
      M: [138, 112, 88],
      D: [86, 68, 52],
    },
    rows: [
      '.....LLLL.....',
      '...LLMMMMMM...',
      '..LMMMMMMDDD..',
      '.LMMMMMMMMDDD.',
      '.MMMMMMMMDDDD.',
      'LMMMMMMMDDDDDD',
      'MMMMMMMMDDDDDD',
      'DDDDDDDDDDDDDD',
    ],
  },
  NEON_LAMP: {
    w: 10,
    h: 20,
    worldWidth: 360,
    palette: {
      P: [64, 72, 96],
      L: [232, 242, 255],
      C: [28, 240, 255],
      M: [255, 62, 188],
    },
    rows: [
      '..CCCCCC..',
      '.CCLLLLCC.',
      '.MMLLLLMM.',
      '..PPLPPP..',
      '....PP....',
      '....PP....',
      '....PP....',
      '....PP....',
      '....PP....',
      '....PP....',
      '....PP....',
      '....PP....',
      '....PP....',
      '....PP....',
      '....PP....',
      '....PP....',
      '....PP....',
      '....PP....',
      '...PPPP...',
      '..PPPPPP..',
    ],
  },
  BUILDING: {
    w: 18,
    h: 26,
    worldWidth: 1180,
    palette: {
      B: [22, 24, 46],
      D: [14, 16, 32],
      C: [36, 224, 242],
      M: [248, 66, 178],
      Y: [255, 224, 108],
      R: [255, 58, 76],
    },
    rows: [
      '........R.........',
      '.......BBB........',
      '..CCCCCCCCCCCCCC..',
      '.BDDDDDDDDDDDDDDB.',
      '.BDYYDYYDYYDYYDDB.',
      '.BDDDDDDDDDDDDDDB.',
      '.BDCCDYYDCCDYYDDB.',
      '.BDDDDDDDDDDDDDDB.',
      '.BMMMMMMMMMMMMMMB.',
      '.BDDDDDDDDDDDDDDB.',
      '.BDYYDCCDYYDCCDDB.',
      '.BDDDDDDDDDDDDDDB.',
      '.BDYYDYYDMMDYYDDB.',
      '.BDDDDDDDDDDDDDDB.',
      '.BDCCDYYDYYDCCDDB.',
      '.BDDDDDDDDDDDDDDB.',
      '.BDYYDYYDYYDYYDDB.',
      '.BDDDDDDDDDDDDDDB.',
      '.BCCCCCCCCCCCCCCB.',
      '.BDDDDDDDDDDDDDDB.',
      '.BDYYDYYDYYDYYDDB.',
      '.BDDDDDDDDDDDDDDB.',
      '.BDCCDYYDCCDYYDDB.',
      '.BDDDDDDDDDDDDDDB.',
      '.BDDDDDDDDDDDDDDB.',
      'BBBBBBBBBBBBBBBBBB',
    ],
  },
  CHEVRON_LEFT: {
    w: 10,
    h: 10,
    worldWidth: 420,
    palette: {
      Y: [255, 214, 24],
      K: [24, 24, 28],
      P: [148, 154, 168],
    },
    rows: [
      'KKKKKKKKKK',
      'KYYYKKKYYK',
      'KKYYYKKYYK',
      'KKKYYYKKYK',
      'KKKKYYYKKK',
      'KKKYYYKKYK',
      'KKYYYKKYYK',
      'KYYYKKKYYK',
      'KKKKKKKKKK',
      '....PP....',
    ],
  },
  CHEVRON_RIGHT: {
    w: 10,
    h: 10,
    worldWidth: 420,
    palette: {
      Y: [255, 214, 24],
      K: [24, 24, 28],
      P: [148, 154, 168],
    },
    rows: [
      'KKKKKKKKKK',
      'KYYKKKYYYK',
      'KYYKKYYYKK',
      'KYKKYYYKKK',
      'KKKYYYKKKK',
      'KYKKYYYKKK',
      'KYYKKYYYKK',
      'KYYKKKYYYK',
      'KKKKKKKKKK',
      '....PP....',
    ],
  },
  BILLBOARD_NITRO: {
    w: 20,
    h: 12,
    worldWidth: 920,
    palette: {
      B: [18, 28, 72],
      C: [48, 232, 255],
      W: [252, 254, 255],
      R: [255, 68, 86],
      P: [132, 138, 152],
    },
    rows: [
      'CCCCCCCCCCCCCCCCCCCC',
      'CBBBBBBBBBBBBBBBBBBC',
      'CBW.W.W.CCC.RR..OOBC',
      'CBWW.WW..C..R.R.OOBC',
      'CBW.WWW..C..RR..OOBC',
      'CBW..WW..C..R.R.OOBC',
      'CBW...W.CCC.R.R.OOBC'.replaceAll('O', 'W'),
      'CBBBBBBBBBBBBBBBBBBC',
      'CCCCCCCCCCCCCCCCCCCC',
      '...PP..........PP...',
      '...PP..........PP...',
      '...PP..........PP...',
    ].map((row) => row.replaceAll('O', 'W')),
  },
  BILLBOARD_TURBO: {
    w: 20,
    h: 12,
    worldWidth: 920,
    palette: {
      B: [42, 18, 48],
      Y: [255, 214, 48],
      M: [255, 72, 168],
      W: [255, 250, 238],
      P: [132, 138, 152],
    },
    rows: [
      'YYYYYYYYYYYYYYYYYYYY',
      'YBBBBBBBBBBBBBBBBBBY',
      'YBMMM.W.W.RR..BB..BY',
      'YB.M..W.W.R.R.B.B.BY',
      'YB.M..W.W.RR..BB..BY',
      'YB.M..W.W.R.R.B.B.BY',
      'YB.M..WWW.R.R.BB..BY',
      'YBBBBBBBBBBBBBBBBBBY',
      'YYYYYYYYYYYYYYYYYYYY',
      '...PP..........PP...',
      '...PP..........PP...',
      '...PP..........PP...',
    ].map((row) => row.replaceAll('R', 'Y')),
  },
  PIT_SIGN: {
    w: 14,
    h: 14,
    worldWidth: 520,
    palette: {
      K: [20, 24, 34],
      Y: [255, 212, 42],
      W: [250, 252, 255],
      G: [56, 232, 128],
      P: [148, 154, 166],
    },
    rows: [
      'YYYYYYYYYYYYYY',
      'YKKKKKKKKKKKKY',
      'YKGGG.GGG.GGKY',
      'YKG.G..G...GKY',
      'YKGGG..G...GKY',
      'YKG....G...GKY',
      'YKG...GGG..GKY',
      'YKKKKKKKKKKKKY',
      'YYYYYYYYYYYYYY',
      '......PP......',
      '......PP......',
      '......PP......',
      '......PP......',
      '.....PPPP.....',
    ],
  },
  START_ARCH: {
    w: 44,
    h: 16,
    worldWidth: 4400,
    palette: {
      P: [146, 152, 166],
      D: [64, 70, 86],
      W: [248, 250, 252],
      K: [24, 24, 30],
      R: [236, 48, 48],
      Y: [255, 214, 48],
    },
    rows: [
      'PPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPP',
      'PRRYYWWKKWWKKWWKKWWKKWWKKWWKKWWKKWWKKWWYYRRP',
      'PRRYYKKWWKKWWKKWWKKWWKKWWKKWWKKWWKKWWKKYYRRP',
      'PDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDP',
      'PP........................................PP',
      'PP........................................PP',
      'PP........................................PP',
      'PP........................................PP',
      'PP........................................PP',
      'PP........................................PP',
      'PP........................................PP',
      'PP........................................PP',
      'PP........................................PP',
      'PP........................................PP',
      'PP........................................PP',
      'PP........................................PP',
    ],
  },
};

const _fogColorBuf = [0, 0, 0];

/**
 * Nearest-neighbor sprite blitter with hill clipping (`clipY`) and distance fog blending.
 */
export function blitSprite(
  canvas,
  sprite,
  destX,
  destY,
  destW,
  destH,
  clipY = canvas.height,
  paletteOverrides = null,
  fogColor = null,
  fogAmount = 1,
) {
  if (!sprite || destW < 1 || destH < 1) return;

  const iw = Math.round(destW);
  const ih = Math.round(destH);
  const x0 = Math.round(destX);
  const y0 = Math.round(destY);
  const maxY = Math.min(canvas.height, Math.floor(clipY));

  const startY = Math.max(0, y0);
  const endY = Math.min(maxY, y0 + ih);
  const startX = Math.max(0, x0);
  const endX = Math.min(canvas.width, x0 + iw);
  if (startX >= endX || startY >= endY) return;

  const sw = sprite.w;
  const sh = sprite.h;
  const rows = sprite.rows;
  const basePal = sprite.palette;
  const applyFog = fogColor != null && fogAmount < 0.995;
  const invFog = 1 - fogAmount;

  for (let py = startY; py < endY; py++) {
    const sy = Math.min(sh - 1, Math.floor(((py - y0) * sh) / ih));
    const row = rows[sy];
    for (let px = startX; px < endX; px++) {
      const sx = Math.min(sw - 1, Math.floor(((px - x0) * sw) / iw));
      const ch = row[sx];
      if (!ch || ch === '.' || ch === ' ') continue;

      let col = (paletteOverrides && paletteOverrides[ch]) || basePal[ch];
      if (!col) continue;

      if (applyFog) {
        _fogColorBuf[0] = col[0];
        _fogColorBuf[1] = col[1];
        _fogColorBuf[2] = col[2];
        lerpRgb(fogColor, _fogColorBuf, fogAmount, _fogColorBuf);
        canvas.setPixel(px, py, _fogColorBuf[0], _fogColorBuf[1], _fogColorBuf[2]);
      } else {
        canvas.setPixel(px, py, col[0], col[1], col[2]);
      }
      void invFog;
    }
  }
}
