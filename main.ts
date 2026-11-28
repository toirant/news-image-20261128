// news-image-20261128 — "THE WORLD TODAY", a newspaper front page summing up
// Saturday 28 November 2026, drawn entirely in code (Node 22, standard library
// only). No network, no image assets: a 5x7 bitmap font, vector pictograms and
// a hand-rolled PNG encoder. Writes entry.png to MAKEFUN_OUTPUT_DIR (or
// /output) — run twice, it writes the same bytes both times.
//
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
//
// News as reported on 28 November 2026 (AP, Reuters, Al Jazeera, The Hindu,
// NDTV, Xinhua and others, checked on the day):
//   - Afghanistan: blast beside a school in Kunar kills 10, wounds ~110
//   - Ukraine: Russia claims a record 1,246 drones downed; Kyiv proposes a
//     Black Sea ceasefire; Zelenskyy presses the US over Putin
//   - Taiwan: local elections in 22 cities and counties; China sends 33
//     warplanes and 8 warships around the island
//   - Australia: Victoria state election ends 12 years of Labor rule
//   - Myanmar: airstrike on a wedding venue kills about 20
//   - Gaza: Israeli strike kills two Doctors Without Borders staff
//   - The Gulf: US disables a ship it says breached the Iran blockade;
//     Saudi defences down a Houthi missile aimed at Riyadh
//   - Ticker: Germany's record budget, Kenya cult verdict, Spain votes
//     Sunday, Peru helicopter crash, UN hunger warning, Netanyahu's offer

import { mkdirSync, writeFileSync } from 'node:fs';
import { deflateSync } from 'node:zlib';
import { join } from 'node:path';

// ---------------------------------------------------------------- canvas

const W = 1024;
const H = 1024;
const PAPER: [number, number, number] = [246, 241, 229]; // newsprint
const INK: [number, number, number] = [22, 22, 22];
const RED: [number, number, number] = [164, 31, 36];
const BLUE: [number, number, number] = [29, 78, 137];
const GREY: [number, number, number] = [107, 107, 107];
const LIGHT: [number, number, number] = [255, 255, 255];
const ORANGE: [number, number, number] = [214, 110, 30];
const GOLD: [number, number, number] = [198, 158, 40];

type RGB = [number, number, number];

const px = new Uint8Array(W * H * 3);

function fill(c: RGB): void {
  for (let i = 0; i < W * H; i++) {
    px[i * 3] = c[0];
    px[i * 3 + 1] = c[1];
    px[i * 3 + 2] = c[2];
  }
}

function set(x: number, y: number, c: RGB): void {
  if (x < 0 || y < 0 || x >= W || y >= H) return;
  const i = (y * W + x) * 3;
  px[i] = c[0];
  px[i + 1] = c[1];
  px[i + 2] = c[2];
}

function rect(x: number, y: number, w: number, h: number, c: RGB): void {
  for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) set(i, j, c);
}

function hline(x: number, y: number, w: number, c: RGB, t = 1): void {
  rect(x, y, w, t, c);
}

function vline(x: number, y: number, h: number, c: RGB, t = 1): void {
  rect(x, y, t, h, c);
}

// Bresenham line, thickness 1.
function line(x0: number, y0: number, x1: number, y1: number, c: RGB): void {
  const dx = Math.abs(x1 - x0);
  const dy = -Math.abs(y1 - y0);
  const sx = x0 < x1 ? 1 : -1;
  const sy = y0 < y1 ? 1 : -1;
  let err = dx + dy;
  let x = x0;
  let y = y0;
  for (;;) {
    set(x, y, c);
    if (x === x1 && y === y1) break;
    const e2 = 2 * err;
    if (e2 >= dy) {
      err += dy;
      x += sx;
    }
    if (e2 <= dx) {
      err += dx;
      y += sy;
    }
  }
}

function circle(cx: number, cy: number, r: number, c: RGB): void {
  for (let y = -r; y <= r; y++) {
    const half = Math.floor(Math.sqrt(r * r - y * y));
    for (let x = -half; x <= half; x++) set(cx + x, cy + y, c);
  }
}

function ring(cx: number, cy: number, r: number, c: RGB, t = 2): void {
  for (let a = 0; a < 360; a += 2) {
    const rad = (a * Math.PI) / 180;
    for (let k = 0; k < t; k++) {
      set(Math.round(cx + (r - k) * Math.cos(rad)), Math.round(cy + (r - k) * Math.sin(rad)), c);
    }
  }
}

// Even-odd scanline fill of a polygon given as [x, y] pairs.
function poly(points: [number, number][], c: RGB): void {
  let minY = Infinity;
  let maxY = -Infinity;
  for (const [, y] of points) {
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;
  }
  for (let y = Math.max(0, minY); y <= Math.min(H - 1, maxY); y++) {
    const xs: number[] = [];
    for (let i = 0; i < points.length; i++) {
      const [x0, y0] = points[i]!;
      const [x1, y1] = points[(i + 1) % points.length]!;
      if ((y0 <= y && y1 > y) || (y1 <= y && y0 > y)) {
        xs.push(Math.round(x0 + ((y - y0) * (x1 - x0)) / (y1 - y0)));
      }
    }
    xs.sort((a, b) => a - b);
    for (let k = 0; k + 1 < xs.length; k += 2) {
      for (let x = xs[k]!; x <= xs[k + 1]!; x++) set(x, y, c);
    }
  }
}

// A spiky explosion burst centred at (cx, cy) with outer radius r.
function burst(cx: number, cy: number, r: number, c: RGB, spikes = 12): void {
  const pts: [number, number][] = [];
  for (let i = 0; i < spikes * 2; i++) {
    const ang = (i * Math.PI) / spikes;
    const rad = i % 2 === 0 ? r : r * 0.45;
    pts.push([Math.round(cx + rad * Math.cos(ang)), Math.round(cy + rad * Math.sin(ang))]);
  }
  poly(pts, c);
  circle(cx, cy, Math.round(r * 0.35), ORANGE);
  circle(cx, cy, Math.round(r * 0.18), GOLD);
}

// ---------------------------------------------------------------- font
// 5x7 bitmap glyphs, '#' = ink. Only the characters the page uses.

const GLYPHS: Record<string, string[]> = {
  A: ['.###.', '#...#', '#...#', '#####', '#...#', '#...#', '#...#'],
  B: ['####.', '#...#', '#...#', '####.', '#...#', '#...#', '####.'],
  C: ['.####', '#....', '#....', '#....', '#....', '#....', '.####'],
  D: ['####.', '#...#', '#...#', '#...#', '#...#', '#...#', '####.'],
  E: ['#####', '#....', '#....', '####.', '#....', '#....', '#####'],
  F: ['#####', '#....', '#....', '####.', '#....', '#....', '#....'],
  G: ['.####', '#....', '#....', '#.###', '#...#', '#...#', '.###.'],
  H: ['#...#', '#...#', '#...#', '#####', '#...#', '#...#', '#...#'],
  I: ['#####', '..#..', '..#..', '..#..', '..#..', '..#..', '#####'],
  J: ['..###', '...#.', '...#.', '...#.', '...#.', '#..#.', '.##..'],
  K: ['#...#', '#..#.', '#.#..', '##...', '#.#..', '#..#.', '#...#'],
  L: ['#....', '#....', '#....', '#....', '#....', '#....', '#####'],
  M: ['#...#', '##.##', '#.#.#', '#.#.#', '#...#', '#...#', '#...#'],
  N: ['#...#', '##..#', '#.#.#', '#..##', '#...#', '#...#', '#...#'],
  O: ['.###.', '#...#', '#...#', '#...#', '#...#', '#...#', '.###.'],
  P: ['####.', '#...#', '#...#', '####.', '#....', '#....', '#....'],
  Q: ['.###.', '#...#', '#...#', '#...#', '#.#.#', '#..#.', '.##.#'],
  R: ['####.', '#...#', '#...#', '####.', '#.#..', '#..#.', '#...#'],
  S: ['.####', '#....', '#....', '.###.', '....#', '....#', '####.'],
  T: ['#####', '..#..', '..#..', '..#..', '..#..', '..#..', '..#..'],
  U: ['#...#', '#...#', '#...#', '#...#', '#...#', '#...#', '.###.'],
  V: ['#...#', '#...#', '#...#', '#...#', '#...#', '.#.#.', '..#..'],
  W: ['#...#', '#...#', '#...#', '#.#.#', '#.#.#', '##.##', '#...#'],
  X: ['#...#', '#...#', '.#.#.', '..#..', '.#.#.', '#...#', '#...#'],
  Y: ['#...#', '#...#', '.#.#.', '..#..', '..#..', '..#..', '..#..'],
  Z: ['#####', '....#', '...#.', '..#..', '.#...', '#....', '#####'],
  '0': ['.###.', '#..##', '#.#.#', '##..#', '#...#', '#...#', '.###.'],
  '1': ['..#..', '.##..', '..#..', '..#..', '..#..', '..#..', '.###.'],
  '2': ['.###.', '#...#', '....#', '...#.', '..#..', '.#...', '#####'],
  '3': ['####.', '....#', '....#', '.###.', '....#', '....#', '####.'],
  '4': ['...#.', '..##.', '.#.#.', '#..#.', '#####', '...#.', '...#.'],
  '5': ['#####', '#....', '####.', '....#', '....#', '#...#', '.###.'],
  '6': ['.###.', '#....', '#....', '####.', '#...#', '#...#', '.###.'],
  '7': ['#####', '....#', '...#.', '...#.', '..#..', '..#..', '..#..'],
  '8': ['.###.', '#...#', '#...#', '.###.', '#...#', '#...#', '.###.'],
  '9': ['.###.', '#...#', '#...#', '.####', '....#', '....#', '.###.'],
  ' ': ['.....', '.....', '.....', '.....', '.....', '.....', '.....'],
  '.': ['.....', '.....', '.....', '.....', '.....', '.##..', '.##..'],
  ',': ['.....', '.....', '.....', '.....', '.##..', '.##..', '.#...'],
  "'": ['..#..', '..#..', '.....', '.....', '.....', '.....', '.....'],
  '-': ['.....', '.....', '.....', '.###.', '.....', '.....', '.....'],
  ':': ['.....', '.##..', '.##..', '.....', '.##..', '.##..', '.....'],
  ';': ['.....', '.##..', '.##..', '.....', '.##..', '.##..', '.#...'],
  '!': ['..#..', '..#..', '..#..', '..#..', '..#..', '.....', '..#..'],
  '?': ['.###.', '#...#', '....#', '...#.', '..#..', '.....', '..#..'],
  '(': ['...#.', '..#..', '.#...', '.#...', '.#...', '..#..', '...#.'],
  ')': ['.#...', '..#..', '...#.', '...#.', '...#.', '..#..', '.#...'],
  '/': ['....#', '....#', '...#.', '..#..', '.#...', '#....', '#....'],
  $: ['..#..', '.####', '#.#..', '.###.', '..#.#', '####.', '..#..'],
  '+': ['.....', '..#..', '..#..', '.###.', '..#..', '..#..', '.....'],
};

function textWidth(s: string, scale: number): number {
  return s.length === 0 ? 0 : s.length * 6 * scale - scale;
}

function drawText(x: number, y: number, s: string, scale: number, c: RGB): void {
  let cx = x;
  for (const raw of s) {
    // The font is uppercase only: fold every character up at draw time so
    // mixed-case copy still renders as proper newspaper capitals.
    const ch = raw.toUpperCase();
    const g = GLYPHS[ch] ?? GLYPHS['?']!;
    for (let r = 0; r < 7; r++) {
      for (let col = 0; col < 5; col++) {
        if (g[r]![col] === '#') rect(cx + col * scale, y + r * scale, scale, scale, c);
      }
    }
    cx += 6 * scale;
  }
}

function drawCentred(y: number, s: string, scale: number, c: RGB): void {
  drawText(Math.round((W - textWidth(s, scale)) / 2), y, s, scale, c);
}

// Greedy word wrap to at most maxChars characters per line.
function wrap(s: string, maxChars: number): string[] {
  const words = s.split(' ');
  const lines: string[] = [];
  let cur = '';
  for (const w of words) {
    if (cur === '') cur = w;
    else if (cur.length + 1 + w.length <= maxChars) cur += ' ' + w;
    else {
      lines.push(cur);
      cur = w;
    }
  }
  if (cur !== '') lines.push(cur);
  return lines;
}

// Draw a paragraph wrapped to maxWidthPx; returns the y just below it.
function drawPara(x: number, y: number, s: string, scale: number, maxWidthPx: number, c: RGB, gap = 4): number {
  const maxChars = Math.max(1, Math.floor((maxWidthPx + scale) / (6 * scale)));
  const lines = wrap(s, maxChars);
  for (const ln of lines) {
    drawText(x, y, ln, scale, c);
    y += 7 * scale + gap;
  }
  return y;
}

// ---------------------------------------------------------------- pictograms

function drawSchool(cx: number, cy: number, s: number): void {
  // Schoolhouse: body, roof, door, windows, flag pole.
  rect(cx - 34 * s, cy - 8 * s, 68 * s, 30 * s, INK);
  poly(
    [
      [cx - 40 * s, cy - 8 * s],
      [cx, cy - 30 * s],
      [cx + 40 * s, cy - 8 * s],
    ],
    RED,
  );
  rect(cx - 34 * s + 4 * s, cy - 8 * s + 5 * s, 60 * s, 25 * s, PAPER);
  rect(cx - 5 * s, cy + 8 * s, 10 * s, 14 * s, INK);
  rect(cx - 26 * s, cy - 2 * s, 12 * s, 10 * s, BLUE);
  rect(cx + 14 * s, cy - 2 * s, 12 * s, 10 * s, BLUE);
  vline(cx, cy - 44 * s, 16 * s, INK, 2 * s);
  poly(
    [
      [cx, cy - 44 * s],
      [cx, cy - 34 * s],
      [cx + 14 * s, cy - 39 * s],
    ],
    RED,
  );
}

function drawDrone(cx: number, cy: number, s: number): void {
  // Quadcopter seen from the side: body, arms, four spinning rotors.
  rect(cx - 22 * s, cy - 6 * s, 44 * s, 12 * s, INK);
  rect(cx - 14 * s, cy - 3 * s, 28 * s, 6 * s, PAPER);
  circle(cx - 8 * s, cy, 3 * s, RED);
  circle(cx + 8 * s, cy, 3 * s, RED);
  line(cx - 20 * s, cy - 4 * s, cx - 34 * s, cy - 16 * s, INK);
  line(cx + 20 * s, cy - 4 * s, cx + 34 * s, cy - 16 * s, INK);
  line(cx - 20 * s, cy + 4 * s, cx - 34 * s, cy + 16 * s, INK);
  line(cx + 20 * s, cy + 4 * s, cx + 34 * s, cy + 16 * s, INK);
  for (const [rx, ry] of [
    [-34, -16],
    [34, -16],
    [-34, 16],
    [34, 16],
  ] as [number, number][]) {
    hline(cx + rx * s - 12 * s, cy + ry * s, 24 * s, INK, 2 * s);
    circle(cx + rx * s, cy + ry * s, 2 * s, RED);
  }
}

function drawBallot(cx: number, cy: number, s: number): void {
  // Ballot box with a slip going in and a red tick.
  rect(cx - 26 * s, cy - 2 * s, 52 * s, 30 * s, BLUE);
  rect(cx - 26 * s, cy - 2 * s, 52 * s, 6 * s, INK);
  rect(cx - 8 * s, cy - 1 * s, 16 * s, 3 * s, PAPER);
  poly(
    [
      [cx - 12 * s, cy - 26 * s],
      [cx + 12 * s, cy - 26 * s],
      [cx + 12 * s, cy - 2 * s],
      [cx - 12 * s, cy - 2 * s],
    ],
    PAPER,
  );
  rect(cx - 12 * s, cy - 26 * s, 24 * s, 24 * s, PAPER);
  vline(cx - 12 * s, cy - 26 * s, 24 * s, INK, 2 * s);
  vline(cx + 12 * s, cy - 26 * s, 24 * s, INK, 2 * s);
  hline(cx - 12 * s, cy - 26 * s, 24 * s, INK, 2 * s);
  line(cx - 8 * s, cy - 14 * s, cx - 2 * s, cy - 8 * s, RED);
  line(cx - 2 * s, cy - 8 * s, cx + 9 * s, cy - 20 * s, RED);
}

function drawSmoke(cx: number, cy: number, s: number): void {
  // Smoke plume over a broken roofline.
  circle(cx - 16 * s, cy - 8 * s, 12 * s, GREY);
  circle(cx + 2 * s, cy - 16 * s, 14 * s, GREY);
  circle(cx + 18 * s, cy - 6 * s, 11 * s, GREY);
  circle(cx - 4 * s, cy - 2 * s, 13 * s, [140, 140, 140]);
  poly(
    [
      [cx - 34 * s, cy + 22 * s],
      [cx - 20 * s, cy + 6 * s],
      [cx - 6 * s, cy + 18 * s],
      [cx + 10 * s, cy + 4 * s],
      [cx + 34 * s, cy + 22 * s],
    ],
    INK,
  );
}

function drawCross(cx: number, cy: number, s: number): void {
  // Medical cross in a ring.
  ring(cx, cy, 26 * s, RED, 3 * s);
  rect(cx - 6 * s, cy - 16 * s, 12 * s, 32 * s, RED);
  rect(cx - 16 * s, cy - 6 * s, 32 * s, 12 * s, RED);
}

function drawShip(cx: number, cy: number, s: number): void {
  // Freighter with containers on waves.
  poly(
    [
      [cx - 36 * s, cy + 2 * s],
      [cx + 36 * s, cy + 2 * s],
      [cx + 28 * s, cy + 18 * s],
      [cx - 28 * s, cy + 18 * s],
    ],
    INK,
  );
  rect(cx - 28 * s, cy - 10 * s, 12 * s, 12 * s, RED);
  rect(cx - 14 * s, cy - 10 * s, 12 * s, 12 * s, BLUE);
  rect(cx, cy - 10 * s, 12 * s, 12 * s, GOLD);
  rect(cx + 16 * s, cy - 18 * s, 12 * s, 20 * s, PAPER);
  vline(cx + 16 * s, cy - 18 * s, 20 * s, INK, 2 * s);
  vline(cx + 28 * s, cy - 18 * s, 20 * s, INK, 2 * s);
  for (const ox of [-30, -10, 10, 30]) {
    line(cx + ox * s - 8 * s, cy + 24 * s, cx + ox * s, cy + 28 * s, BLUE);
    line(cx + ox * s, cy + 28 * s, cx + ox * s + 8 * s, cy + 24 * s, BLUE);
  }
}

// ---------------------------------------------------------------- the page

function build(): void {
  fill(PAPER);

  // Masthead.
  drawCentred(26, 'THE WORLD TODAY', 7, INK);
  hline(28, 88, W - 56, INK, 3);
  drawCentred(100, 'SATURDAY 28 NOVEMBER 2026', 3, RED);
  hline(28, 130, W - 56, INK, 2);
  hline(28, 135, W - 56, INK, 1);

  // ---- Lead story: Afghanistan.
  const LX = 28;
  const LW = 572;
  drawText(LX, 152, 'AFGHANISTAN', 3, RED);
  drawText(LX, 186, 'BLAST BESIDE SCHOOL', 4, INK);
  drawText(LX, 220, 'KILLS 10 IN KUNAR', 4, INK);
  hline(LX, 256, LW, INK, 2);
  drawPara(
    LX,
    272,
    'An explosion at a depot storing mining explosives beside a middle school in Asadabad killed 10 people, most of them students, and wounded about 110 on Saturday. Officials blame negligence at the depot.',
    2,
    LW,
    INK,
  );
  drawPara(LX, 396, "The toll may rise. It is the day's deadliest single blast.", 2, LW, GREY);

  // Lead picture panel: school under a burst.
  const PX = 628;
  const PW = W - 28 - PX;
  rect(PX, 148, PW, 300, LIGHT);
  vline(PX, 148, 300, INK, 2);
  vline(PX + PW - 2, 148, 300, INK, 2);
  hline(PX, 148, PW, INK, 2);
  hline(PX, 446, PW, INK, 2);
  drawSchool(PX + PW / 2 - 10, 340, 2);
  burst(PX + PW / 2 + 60, 220, 46, RED);
  burst(PX + PW / 2 - 90, 210, 26, ORANGE);
  drawText(PX + 16, 410, 'ASADABAD, KUNAR PROVINCE', 2, GREY);
  drawText(PX + 16, 432, 'SCHOOL BLAST, SATURDAY', 2, GREY);

  hline(28, 470, W - 56, INK, 2);

  // ---- Row 2: Ukraine | Taiwan.
  const R2Y = 488;
  // Ukraine, left column.
  drawText(28, R2Y, 'UKRAINE', 2, RED);
  drawDrone(88, R2Y + 78, 1);
  drawText(168, R2Y + 22, 'RUSSIA CLAIMS', 3, INK);
  drawText(168, R2Y + 48, 'RECORD 1,246', 3, INK);
  drawText(168, R2Y + 74, 'DRONES DOWNED', 3, INK);
  drawPara(
    28,
    R2Y + 128,
    'Moscow claims a record 1,246 Ukrainian drones downed overnight. Nine civilians were killed. Kyiv proposes a Black Sea ceasefire; Moscow has not replied.',
    2,
    472,
    INK,
  );
  // Taiwan, right column.
  drawText(524, R2Y, 'TAIWAN', 2, RED);
  drawBallot(584, R2Y + 78, 1);
  drawText(664, R2Y + 22, 'TAIWAN VOTES AS', 3, INK);
  drawText(664, R2Y + 48, 'CHINA SENDS', 3, INK);
  drawText(664, R2Y + 74, 'WARPLANES', 3, INK);
  drawPara(
    524,
    R2Y + 128,
    'Taiwan voted for mayors in 22 cities and counties, with a vote on nuclear power, as China sent 33 warplanes and eight warships around the island.',
    2,
    472,
    INK,
  );
  vline(508, R2Y - 4, 200, GREY, 1);

  hline(28, 700, W - 56, INK, 2);

  // ---- Row 3: Myanmar | Gaza | the Gulf.
  const R3Y = 714;
  const cols: { x: number; w: number; kicker: string; head: string; body: string; pic: (cx: number, cy: number) => void }[] = [
    {
      x: 28,
      w: 304,
      kicker: 'MYANMAR',
      head: 'AIRSTRIKE ON WEDDING KILLS ABOUT 20',
      body: 'Airstrike hits a wedding venue; about 20 dead, including children.',
      pic: (cx, cy) => drawSmoke(cx, cy, 1),
    },
    {
      x: 360,
      w: 304,
      kicker: 'GAZA',
      head: 'STRIKE KILLS TWO MSF STAFF AT CLINIC',
      body: 'Israeli strike kills two MSF staff at a Gaza City clinic; 17 of its staff now dead.',
      pic: (cx, cy) => drawCross(cx, cy, 1),
    },
    {
      x: 692,
      w: 304,
      kicker: 'THE GULF',
      head: 'US DISABLES SHIP AT IRAN BLOCKADE',
      body: 'US disabled the Pacific Archer; Saudis downed a Houthi missile at Riyadh.',
      pic: (cx, cy) => drawShip(cx, cy, 1),
    },
  ];
  for (const col of cols) {
    drawText(col.x, R3Y, col.kicker, 2, RED);
    col.pic(col.x + col.w / 2, R3Y + 52);
    drawPara(col.x, R3Y + 88, col.head, 2, col.w, INK);
    drawPara(col.x, R3Y + 132, col.body, 2, col.w, INK, 2);
  }
  vline(344, R3Y - 4, 186, GREY, 1);
  vline(676, R3Y - 4, 186, GREY, 1);

  hline(28, 912, W - 56, INK, 2);

  // ---- Ticker: the rest of the day.
  rect(28, 926, W - 56, 72, INK);
  drawPara(
    44,
    938,
    'ALSO TODAY: GERMANY PASSES RECORD 556 BILLION EURO BUDGET - KENYA CULT LEADER GUILTY OVER 123 DEATHS - SPAIN VOTES SUNDAY, RIGHT AHEAD - PERU HELICOPTER CRASH KILLS 8 - UN: HUNGER TO DEEPEN IN 16 HOTSPOTS',
    2,
    W - 88,
    LIGHT,
  );
}

// ---------------------------------------------------------------- PNG out

const CRC_TABLE: Uint32Array = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();

function crc32(b: Buffer): number {
  let c = 0xffffffff;
  for (let i = 0; i < b.length; i++) c = CRC_TABLE[(c ^ b[i]!) & 0xff]! ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type: string, data: Buffer): Buffer {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const body = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body), 0);
  return Buffer.concat([len, body, crc]);
}

function encodePng(): Buffer {
  // Scanlines with filter byte 0, deflated at a fixed level: deterministic.
  const raw = Buffer.alloc(H * (1 + W * 3));
  for (let y = 0; y < H; y++) {
    raw[y * (1 + W * 3)] = 0;
    raw.set(px.subarray(y * W * 3, (y + 1) * W * 3), y * (1 + W * 3) + 1);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(W, 0);
  ihdr.writeUInt32BE(H, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // colour type RGB
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

function main(): void {
  build();
  const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
  mkdirSync(outDir, { recursive: true });
  const png = encodePng();
  writeFileSync(join(outDir, 'entry.png'), png);
  if (png.length > 1048576) {
    console.error(`picture cap: entry.png is ${png.length} bytes (max 1048576)`);
    process.exitCode = 1;
  }
  console.log(`wrote entry.png: ${png.length} bytes, ${W}x${H}`);
}

main();
