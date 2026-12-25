/**
 * The agent on the laptop screen: a small round pixel-art character.
 *
 * It drops in and waves hello once, then repeats the same routine for as long as the page is
 * open: work on a laptop, drink a coffee, listen to music. It rests between each one, and while
 * it rests its eyes follow the visitor's cursor.
 *
 * Everything sits on a coarse grid and moves in whole pixels, 30 drawings a second, so each one
 * stays up for exactly two refreshes of a 60 Hz screen.
 */

/** The pixel grid. The canvas is this size times AGENT_SCALE. */
export const AGENT_SIZE = { w: 96, h: 62 };
export const AGENT_SCALE = 10;

type Ctx = CanvasRenderingContext2D;
type Point = [number, number];
type Keys = [time: number, value: number][];

/** Drawings a second. The caller should redraw once per tick. */
export const AGENT_FPS = 30;
const GROUND = 54;

// The routine, in seconds
const START = 1.6;
const REST = 5;
const LANDING = 0.5;
const HELLO = 3;
const LAPTOP = 9.4;
const COFFEE = 8.6;
const MUSIC = 10.4;
const ROUTINE = LAPTOP + REST + COFFEE + REST + MUSIC + REST;

const SKIN = { shine: "#e4f5ff", light: "#7cc6ff", base: "#3a9bfd", shade: "#1f70e2", deep: "#154fb4" };
const PALETTE: Record<string, string> = {
  w: "#ffffff", g: "#dbe4ee", s: "#a9b8ca", d: "#74859b", k: "#5a3420", h: "#c4d0de",
  c: "#7ff0ff", n: "#bfe9ff", b: "#1c2432", m: "#3a475c",
};

const clamp = (v: number, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, v));
const mix = (a: number, b: number, k: number) => a + (b - a) * k;
const ease = (v: number) => {
  const k = clamp(v);
  return k * k * (3 - 2 * k);
};
/** Follows a list of [time, value] keys, easing between them */
function track(t: number, keys: Keys) {
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) {
    const [from, before] = keys[i - 1];
    const [at, value] = keys[i];
    if (t < at) return mix(before, value, ease((t - from) / (at - from)));
  }
  return keys[keys.length - 1][1];
}
/** Rises to 1 between `a` and `b`, and falls back to 0 between `c` and `d` */
const during = (t: number, a: number, b: number, c: number, d: number) => track(t, [[a, 0], [b, 1], [c, 1], [d, 0]]);
const between = (a: Point, b: Point, k: number): Point => [mix(a[0], b[0], k), mix(a[1], b[1], k)];

/** Fills whole pixels */
function px(c: Ctx, x: number, y: number, w: number, h: number, color: string) {
  c.fillStyle = color;
  c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}
/** Draws a picture written as rows of letters. A dot is empty. */
function sprite(c: Ctx, rows: string[], x: number, y: number) {
  rows.forEach((row, r) => [...row].forEach((key, i) => key !== "." && px(c, Math.round(x) + i, Math.round(y) + r, 1, 1, PALETTE[key])));
}

const MUG = [
  "wwwwwwww...",
  "wkkkkkkw...",
  "wwwwwwwghh.",
  "wwwwwwgg..h",
  "wwwwwwgg..h",
  "wwwwwwgs..h",
  "wwwwwggshh.",
  ".wwggss....",
];
const MUG_TIPPED = [
  "...ww......",
  ".wwkww.....",
  "wkkwwwwhh..",
  ".wkwwwwg.h.",
  "..wwwwwg.h.",
  "..wwwwgghh.",
  "...wwggs...",
  "....gss....",
];
const NOTE = ["..nn.", "..n.n", "..n..", "nnn..", "nnn.."];
const NOTES = ["..nnnn", "..n..n", "..n..n", "nnn.nn", "nnn.nn"];

interface Pose {
  /** Centre of the feet, how high it is off the ground, and how squashed it is */
  x: number;
  lift: number;
  squash: number;
  /** How far the top of the body leans, in pixels */
  lean: number;
  left: Point;
  right: Point;
  /** Whether each arm is in front of the body */
  leftFront: boolean;
  rightFront: boolean;
  /** Holding something with both hands: the hands go on top of it, and the arms stay behind the body */
  grip: boolean;
  feet: Point;
  smile: number;
  look: Point;
  follow: number;
  behind?: () => void;
  front?: () => void;
  over?: () => void;
}

// Hands are measured from the middle of the body's feet; up is negative
const HAND: Point = [18, -9];
const SHOULDER: Point = [13, -12];

const bodyHeight = (pose: Pose) => Math.round(26 - pose.squash * 2);
/** How far things held at arm height move when the body leans */
const sway = (pose: Pose) => Math.round(pose.lean * 0.45);

/** The round body, shaded in flat bands with the light from the upper left */
function body(c: Ctx, pose: Pose) {
  const h = bodyHeight(pose);
  const rx = 16 + (26 - h) / 2;
  const top = GROUND - 3 - pose.lift - h;
  for (let r = 0; r < h; r++) {
    const v = ((r + 0.5) / h) * 2 - 1;
    const half = Math.round(rx * Math.pow(1 - Math.pow(Math.abs(v), 2.5), 1 / 2.5));
    const shift = Math.round(pose.lean * (1 - r / h));
    for (let i = -half; i < half; i++) {
      const u = (i + 0.5) / rx;
      // Distance from the lit spot, so the bands curve around the body
      const far = Math.hypot((u + 0.34) * 0.92, v + 0.5);
      // A thin crescent of light along the upper left edge
      const rim = u + v < -0.4 && Math.hypot(u - 0.13, v - 0.2) > 0.95;
      const color = far > 1.5 ? SKIN.deep : far > 1.22 ? SKIN.shade : rim ? SKIN.light : SKIN.base;
      px(c, pose.x + i + shift, top + r, 1, 1, color);
    }
  }
  const sheen = Math.round(pose.lean * 0.85);
  px(c, pose.x - 8 + sheen, top + 3, 5, 1, SKIN.shine);
  px(c, pose.x - 10 + sheen, top + 4, 5, 1, SKIN.shine);
  px(c, pose.x - 11 + sheen, top + 6, 1, 2, SKIN.shine);
}

function feet(c: Ctx, pose: Pose) {
  [-1, 1].forEach((side, i) => {
    const x = pose.x + (side < 0 ? -10 : 4);
    const y = GROUND - 4 - pose.lift - pose.feet[i];
    px(c, x, y, 6, 3, SKIN.shade);
    px(c, x, y + 3, 6, 1, SKIN.deep);
  });
}

/** Where a hand is on the grid */
function handAt(pose: Pose, side: 1 | -1): Point {
  const [x, y] = side < 0 ? pose.left : pose.right;
  return [pose.x + side * Math.round(x) + sway(pose), GROUND - pose.lift + Math.round(y)];
}

/**
 * A stubby arm: square blocks from the shoulder to a rounded hand. In front of the body it starts
 * at the body's edge, so it looks the same as it did from behind and does not pop.
 */
function arm(c: Ctx, pose: Pose, side: 1 | -1, front: boolean) {
  const ground = GROUND - pose.lift;
  const lean = sway(pose);
  const [sx, sy] = [pose.x + side * (front ? 15 : SHOULDER[0]) + lean, ground + SHOULDER[1]];
  const [hx, hy] = handAt(pose, side);
  const steps = Math.max(1, Math.ceil(Math.max(Math.abs(hx - sx), Math.abs(hy - sy))));
  for (const [dy, color] of [[0, SKIN.shade], [-1, SKIN.base]] as const) {
    // Skip the shade near the shoulder, where it would draw a line across the body
    for (let i = front && dy === 0 ? 3 : 0; i <= steps; i++) {
      const k = i / steps;
      px(c, mix(sx, hx, k) - 2, mix(sy, hy, k) - 1 + dy, 4, 3, color);
    }
  }
  hand(c, hx, hy);
}

function hand(c: Ctx, hx: number, hy: number) {
  const [x, y] = [hx - 3, hy - 3];
  px(c, x + 1, y, 4, 6, SKIN.base);
  px(c, x, y + 1, 6, 4, SKIN.base);
  px(c, x + 1, y, 3, 1, SKIN.light);
  px(c, x, y + 1, 1, 2, SKIN.light);
  px(c, x + 1, y + 5, 4, 1, SKIN.shade);
  px(c, x + 5, y + 3, 1, 2, SKIN.shade);
}

function eyes(c: Ctx, pose: Pose, t: number, gaze: { x: number; y: number }) {
  const h = bodyHeight(pose);
  const x = pose.x + Math.round(clamp(gaze.x * pose.follow + pose.look[0], -1, 1) * 5) + Math.round(pose.lean * 0.62);
  const y = GROUND - 3 - pose.lift - (h - 10) + Math.round(clamp(gaze.y * pose.follow + pose.look[1], -1, 1) * 3);
  const since = (t + 0.9) % 3.6;
  const shut = since < 0.17 && pose.smile < 0.3;
  [-5, 5].forEach((side) => {
    const left = x + side;
    if (pose.smile > 0.65) {
      // Happy arcs
      px(c, left - 1, y - 2, 2, 1, "#fff");
      px(c, left - 2, y - 1, 4, 1, "#fff");
      px(c, left - 3, y, 2, 2, "#fff");
      px(c, left + 1, y, 2, 2, "#fff");
    } else if (shut || pose.smile > 0.3) {
      px(c, left - 2, y, 4, 1, "#fff");
    } else {
      px(c, left - 1, y - 3, 3, 7, "#fff");
    }
  });
}

/**
 * Its laptop, seen from behind: a dark metal lid with one small light, and the hinge at the bottom.
 * The screen and keys face the agent, so all we see of them is the light. The origin is the
 * middle of the bottom edge.
 */
function laptop(c: Ctx, x: number, y: number, open: number) {
  const [left, top] = [Math.round(x) - 12, Math.round(y) - 14];
  const metal = { edge: "#c6d0dd", face: "#8493a8", low: "#6d7c92", dark: "#46536a" };
  for (let r = 0; r < 13; r++) {
    // Open, the lid leans towards us, so it is a little wider at the top
    const inset = open > 0.5 ? Math.floor(r / 7) : 0;
    const corner = r === 0 ? 1 : 0;
    const width = 24 - (inset + corner) * 2;
    px(c, left + inset + corner, top + r, width, 1, r === 0 ? metal.edge : r > 8 ? metal.low : metal.face);
    if (r > 0) px(c, left + inset, top + r, 1, 1, metal.edge);
    px(c, left + 23 - inset - corner, top + r, 1, 1, r === 0 ? metal.edge : metal.dark);
  }
  // A small light in the middle of the lid
  px(c, left + 11, top + 5, 2, 2, "#e8f3ff");
  // Hinge, with the thin back edge of the base under it
  const base = open > 0.5 ? 22 : 24;
  px(c, x - base / 2, y - 1, base, 1, metal.dark);
  if (open > 0.5) px(c, x - 5, y - 2, 10, 1, metal.dark);
}

/** The screen's light on the agent, strongest just above the lid */
function screenlight(c: Ctx, pose: Pose, lidTop: number, strength: number) {
  const bands: [number, number, number][] = [[1, 12, 0.6], [2, 12, 0.42], [3, 11, 0.3], [4, 10, 0.2], [5, 9, 0.13], [6, 7, 0.08]];
  bands.forEach(([up, half, alpha]) => {
    c.globalAlpha = alpha * strength;
    px(c, pose.x - half, lidTop - up, half * 2, 1, "#b8f7ff");
  });
  c.globalAlpha = 1;
}

function steam(c: Ctx, x: number, y: number, frame: number) {
  for (let i = 0; i < 3; i++) {
    const age = (Math.floor(frame / 2) + i * 3) % 9;
    c.globalAlpha = 0.7 - age * 0.075;
    px(c, x + i * 3 + (Math.floor(age / 2) % 2), y - age, 1, 2, "#ffffff");
  }
  c.globalAlpha = 1;
}

/** Headphones. `rx` is how far they are stretched; the origin is midway between the ear cups. */
function headphones(c: Ctx, x: number, y: number, rx: number, lit: boolean) {
  const ry = rx * 0.98;
  for (const [grow, color] of [[1, PALETTE.b], [0, PALETTE.m]] as const) {
    let last: Point | undefined;
    for (let a = 0; a <= 90; a++) {
      const angle = Math.PI + (a / 90) * Math.PI;
      const at: Point = [Math.round(x + Math.cos(angle) * (rx + grow) - 0.5), Math.round(y - 2 + Math.sin(angle) * (ry + grow))];
      if (last && last[0] === at[0] && last[1] === at[1]) continue;
      px(c, at[0], at[1], 2, 2, color);
      last = at;
    }
  }
  for (let i = -3; i < 3; i++) px(c, x + i - rx * 0.32, y - 2 - ry - (Math.abs(i) < 3 ? 0 : -1), 1, 1, PALETTE.s);
  [-1, 1].forEach((side) => {
    const left = Math.round(x + side * (rx + 1)) - (side < 0 ? 3 : 2);
    px(c, left + (side < 0 ? 3 : -1), y - 4, 2, 9, PALETTE.b);
    px(c, left, y - 5, 4, 11, PALETTE.g);
    px(c, left + (side < 0 ? -1 : 4), y - 4, 1, 9, side < 0 ? PALETTE.w : PALETTE.s);
    px(c, left, y + 5, 4, 1, PALETTE.s);
    px(c, left + (side < 0 ? 0 : 3), y - 2, 1, 5, lit ? "#ffffff" : PALETTE.c);
  });
}

/** A quick dip and recovery, for reaching, landing and swallowing */
const dip = (u: number, at: number) => during(u, at, at + 0.12, at + 0.16, at + 0.36);

/** One raise of the arm and exactly two swings */
function hello(pose: Pose, u: number) {
  const up = during(u, 0.1, 0.6, 2.35, 2.85);
  const swing = u > 0.6 && u < 2.3 ? Math.sin(((u - 0.6) / 1.7) * Math.PI * 4) : 0;
  pose.right = between(HAND, [22 + swing * 3.4, -23 + swing * 1.5], up);
  pose.smile = during(u, 0.15, 0.45, 2.4, 2.7);
  pose.lean = up * -1.6 - swing * 0.6;
  pose.squash = dip(u, 0) + dip(u, 2.6);
  pose.follow = 1 - up;
}

/**
 * Carries a prop out from behind the body, round to the front, and later back the same way.
 * Positions are whole pixels, so a hand that holds the prop moves in step with it.
 */
function carry(u: number, end: number, out: Point, place: Point) {
  const path = (hidden: number, side: number, rest: number): Keys => [
    [0.3, hidden], [1.05, side], [1.15, side], [1.9, rest], [end - 1.9, rest], [end - 1.15, side], [end - 1.05, side], [end - 0.3, hidden],
  ];
  return {
    x: Math.round(track(u, path(4, out[0], place[0]))),
    y: Math.round(track(u, path(out[1] - 5, out[1], place[1]))),
    // It changes layers while it is clear of the body
    isFront: u > 1.1 && u < end - 1.1,
    // The hand reaches back first, then holds on
    held: during(u, 0, 0.3, end - 0.3, end),
    placed: during(u, 1.15, 1.9, end - 1.9, end - 1.15),
    reach: dip(u, 0.05) + dip(u, end - 0.4),
  };
}

function work(c: Ctx, pose: Pose, u: number, frame: number) {
  const end = LAPTOP;
  const prop = carry(u, end, [32, -3], [0, 1]);
  const open = during(u, 1.95, 2.3, end - 2.3, end - 1.95);
  // Types in bursts, then stops for a moment to think. Each burst fades in and out.
  const typing = during(u, 2.5, 2.7, end - 3.1, end - 2.9);
  const cycle = (u - 2.5) % 1.7;
  const busy = typing * during(cycle, 0, 0.12, 1.15, 1.27);
  const tap = (phase: number) => Math.max(0, Math.sin(u * 19 + phase)) * 2.4 * busy;
  const paint = () => {
    if (open > 0) screenlight(c, pose, GROUND + prop.y - 14, open);
    laptop(c, pose.x + prop.x, GROUND + prop.y, open);
    if (busy < 0.5) return;
    // Little sparks of code
    for (let i = 0; i < 4; i++) {
      const age = (frame + i * 4) % 16;
      if (age > 8) continue;
      c.globalAlpha = 1 - age / 9;
      px(c, pose.x + (i % 2 ? 21 : -23) + ((i * 5 + Math.floor((frame + i * 4) / 16) * 3) % 6), GROUND - 12 - age, i > 1 ? 2 : 1, 1, PALETTE.c);
      c.globalAlpha = 1;
    }
  };
  if (prop.isFront) pose.over = paint;
  else pose.behind = paint;
  const ready = prop.placed;
  pose.right = between(HAND, between([Math.max(14, prop.x - 11), -9], [13, -5 - tap(0)], ready), prop.held);
  pose.left = between(HAND, [13, -5 - tap(Math.PI)], ready);
  pose.rightFront = prop.isFront;
  pose.leftFront = ready > 0.02;
  // Reads along the lines, and looks up to think
  const reading = ready * open;
  const thinking = typing * (1 - busy);
  pose.look = [
    mix(mix(0.8 * prop.held * (1 - ready), Math.sin(u * 2.6) * 0.45, reading), 0.5, thinking),
    mix(mix(0.2 * prop.held, -0.3, ready), -0.8, thinking),
  ];
  pose.follow = 1 - prop.held;
  pose.smile = during(u, end - 2.95, end - 2.7, end - 1.35, end - 1.1);
  pose.squash = prop.reach + busy * Math.max(0, Math.sin(u * 9.5)) * 0.6;
  pose.lift = during(u, end - 2.75, end - 2.6, end - 2.55, end - 2.4) * 3;
  pose.x -= 4 * during(u, 0.3, 1, 1.15, 1.9) + 4 * during(u, end - 1.9, end - 1.15, end - 1, end - 0.3);
}

function drink(c: Ctx, pose: Pose, u: number, frame: number) {
  const end = COFFEE;
  const prop = carry(u, end, [24, -11], [16, -11]);
  // Two sips, with a happy pause after each
  const sip = during(u, 2.2, 2.75, 3.55, 4.05) + during(u, 4.8, 5.3, 6, 6.45);
  const x = Math.round(mix(prop.x, 2, sip));
  const y = Math.round(mix(prop.y, -10, sip));
  const paint = () => {
    const [left, top] = [pose.x + x + sway(pose) - 4, GROUND - pose.lift + y - 4];
    if (sip < 0.5 && prop.placed > 0.5) steam(c, left + 1, top - 2, frame);
    sprite(c, sip > 0.8 ? MUG_TIPPED : MUG, left, top);
  };
  if (prop.isFront) pose.over = paint;
  else pose.behind = paint;
  pose.right = between(HAND, [x + 8, y + 2], prop.held);
  pose.rightFront = prop.isFront;
  pose.look = [0.7 * prop.held * (1 - sip), 0.3 * prop.held * (1 - sip)];
  pose.follow = 1 - prop.held;
  pose.smile = during(u, 2.5, 2.75, 4.6, 4.8) + during(u, 5.05, 5.3, 6.95, 7.15);
  // Leans back to drink, swallows twice, then gives a contented wiggle
  const wiggle = during(u, 4.05, 4.15, 4.6, 4.75) + during(u, 6.45, 6.55, 7, 7.15);
  pose.lean = sip * -2.2 + Math.sin(u * 15) * 1.7 * wiggle;
  pose.squash = prop.reach + dip(u, 2.85) + dip(u, 3.2) + dip(u, 5.4) + dip(u, 5.7);
}

function listen(c: Ctx, pose: Pose, u: number) {
  const end = MUSIC;
  // Up from behind its back, stretched open, and down over its ears
  const off = Math.round(track(u, [[0.3, 4], [1.05, -21], [1.2, -21], [2.15, 0], [end - 2.15, 0], [end - 1.2, -21], [end - 1.05, -21], [end - 0.3, 4]]));
  const rx = Math.round(track(u, [[1.15, 9], [1.55, 17], [end - 1.55, 17], [end - 1.15, 9]]));
  // Two beats a second. It rocks from side to side and dips on every beat.
  const vibe = during(u, 2.6, 3.1, end - 3.1, end - 2.6);
  const beat = (u - 2.6) * 2;
  const rock = Math.sin(beat * Math.PI);
  const pump = Math.pow(Math.abs(Math.cos(beat * Math.PI)), 3);
  pose.lean = rock * 3 * vibe;
  pose.squash = pump * vibe + dip(u, 0.05) + dip(u, 2.05) + dip(u, end - 0.4);
  pose.feet = [Math.max(0, rock) * 2.2 * vibe, Math.max(0, -rock) * 2.2 * vibe];

  const paint = () => {
    const drop = 26 - bodyHeight(pose);
    headphones(c, pose.x + Math.round(pose.lean * 0.55), GROUND - pose.lift - 16 + off + (off === 0 ? Math.round(drop / 2) : 0), rx, vibe > 0.5 && pump > 0.5);
  };
  if (u > 1.1 && u < end - 1.1) pose.front = paint;
  else pose.behind = paint;

  const cups: Point = [rx + 1, -13 + off];
  const hold = during(u, 0, 0.3, 2.2, 2.6) + during(u, end - 2.6, end - 2.2, end - 0.3, end);
  const swayed = (way: number): Point => [HAND[0] + vibe, HAND[1] - (2 + way * 2.6) * vibe];
  pose.left = between(swayed(rock), cups, hold);
  pose.right = between(swayed(-rock), cups, hold);
  pose.grip = hold > 0;
  pose.look = [0, -0.8 * hold];
  pose.follow = 1 - during(u, 0, 0.3, end - 0.3, end);
  pose.smile = during(u, 2.2, 2.45, end - 2.5, end - 2.25);
  if (vibe > 0) {
    pose.over = () => {
      for (let i = 0; i < 4; i++) {
        const age = (u * 6 + i * 6) % 24;
        const side = i % 2 ? 1 : -1;
        c.globalAlpha = vibe * Math.min(clamp(age / 3), clamp((22 - age) / 8));
        sprite(c, i % 3 ? NOTE : NOTES, pose.x + side * 27 - 3 + Math.sin(age * 0.8) * 1.4, GROUND - 18 - age);
        c.globalAlpha = 1;
      }
    };
  }
}

/** What it is doing `t` seconds after the screen turned on. `frame` counts tenths of a second, for looping details. */
function poseAt(c: Ctx, t: number, frame: number): Pose {
  const pose: Pose = {
    x: AGENT_SIZE.w / 2, lift: 0, squash: 0, lean: 0,
    left: [...HAND], right: [...HAND], leftFront: false, rightFront: false, grip: false,
    feet: [0, 0], smile: 0, look: [0, 0], follow: 1,
  };
  if (t < START) {
    // Drops in with its arms up, lands with a squash, and springs back
    const fall = clamp((t - 0.2) / LANDING);
    const landed = t - 0.2 - LANDING;
    pose.lift = (1 - fall * fall) * 60 + during(landed, 0.24, 0.36, 0.4, 0.54) * 3;
    pose.squash = fall < 1 ? -1 : track(landed, [[0, -1], [0.08, 3], [0.24, 0], [0.36, -0.6], [0.54, 0.7], [0.72, 0]]);
    const arms = landed < 0 ? 1 : 1 - during(landed, 0, 0.3, 9, 10);
    pose.left = pose.right = between(HAND, [18, -17], arms);
    return pose;
  }
  let u = t - START;
  if (u < HELLO) {
    hello(pose, u);
    return pose;
  }
  u -= HELLO;
  if (u < REST) return breathe(pose, u);
  const phase = (u - REST) % ROUTINE;
  const steps = [[LAPTOP, work], [COFFEE, drink], [MUSIC, listen]] as const;
  let from = 0;
  for (const [length, act] of steps) {
    if (phase < from + length) {
      act(c, pose, phase - from, frame);
      return pose;
    }
    from += length;
    if (phase < from + REST) return breathe(pose, phase - from);
    from += REST;
  }
  return pose;
}

/** At rest it settles by a pixel and rises again, starting and ending each pause at full height */
function breathe(pose: Pose, u: number) {
  const level = 0.5 - 0.5 * Math.cos((u / REST) * Math.PI * 6);
  pose.squash = level * 0.62;
  pose.left[1] += level * 0.9;
  pose.right[1] += level * 0.9;
  return pose;
}

function backdrop(c: Ctx, frame: number) {
  const { w, h } = AGENT_SIZE;
  px(c, 0, 0, w, h, "#070b16");
  // A stepped glow behind it, like an old screen
  [[34, "#0a1122"], [27, "#0c162d"], [20, "#0f1c3a"]].forEach(([r, color]) => {
    const radius = r as number;
    for (let y = -radius; y < radius; y++) {
      const half = Math.round(Math.sqrt(radius * radius - (y + 0.5) * (y + 0.5)) * 1.25);
      px(c, w / 2 - half, 36 + y, half * 2, 1, color as string);
    }
  });
  // A few stars that blink slowly
  [[9, 12], [20, 28], [14, 45], [30, 8], [78, 14], [87, 30], [70, 6], [83, 47]].forEach(([x, y], i) => {
    if ((Math.floor(frame / 9) + i * 3) % 8 > 1) px(c, x, y, 1, 1, i % 3 ? "#24406f" : "#3f6bb0");
  });
}

/** Draws one frame. `time` is seconds since the screen turned on; `gaze` points from the agent to the visitor's cursor, from -1 to 1. */
export function drawAgent(c: Ctx, time: number, still: boolean, gaze = { x: 0, y: 0 }) {
  // The still version holds the middle of the hello
  const tick = Math.max(0, Math.floor((still ? START + 0.9 : time) * AGENT_FPS + 0.001));
  const t = tick / AGENT_FPS;
  const frame = Math.floor(tick / 3);
  c.setTransform(AGENT_SCALE, 0, 0, AGENT_SCALE, 0, 0);
  c.imageSmoothingEnabled = false;
  backdrop(c, frame);

  const pose = poseAt(c, t, frame);
  // Snap the whole body to the grid once, so its parts never drift apart by a pixel
  pose.x = Math.round(pose.x);
  pose.lift = Math.round(pose.lift);

  // Shadow on the ground, smaller the higher it is
  const reach = Math.round(clamp(17 - pose.lift * 0.45 + pose.squash, 5, 20));
  px(c, pose.x - reach, GROUND, reach * 2, 1, "#040812");
  px(c, pose.x - reach + 3, GROUND + 1, reach * 2 - 6, 1, "#040812");
  // Dust from the landing
  const landed = t - 0.2 - LANDING;
  if (landed > 0 && landed < 0.45) {
    const spread = ease(landed / 0.45) * 9;
    c.globalAlpha = 1 - landed / 0.5;
    [-1, 1].forEach((side) => {
      px(c, pose.x + side * (20 + spread) - 1, GROUND - 1 - spread * 0.3, 2, 1, "#7f9fd4");
      px(c, pose.x + side * (18 + spread * 0.6) - 1, GROUND - 2 - spread * 0.7, 1, 1, "#5f80bc");
    });
    c.globalAlpha = 1;
  }

  if (pose.grip) pose.behind?.();
  if (!pose.leftFront) arm(c, pose, -1, false);
  if (!pose.rightFront) arm(c, pose, 1, false);
  if (!pose.grip) pose.behind?.();
  feet(c, pose);
  body(c, pose);
  eyes(c, pose, t, gaze);
  pose.front?.();
  if (pose.leftFront) arm(c, pose, -1, true);
  if (pose.rightFront) arm(c, pose, 1, true);
  if (pose.grip && pose.front) {
    hand(c, ...handAt(pose, -1));
    hand(c, ...handAt(pose, 1));
  }
  pose.over?.();

  // Camera notch
  px(c, AGENT_SIZE.w / 2 - 6, 0, 12, 2, "#000");
}
