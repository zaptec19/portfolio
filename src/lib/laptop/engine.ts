import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { AGENT_FPS, AGENT_SCALE, AGENT_SIZE, drawAgent } from "./agent";

/**
 * The hero laptop: its layers float apart with labels, slide together, then it spins,
 * opens and a small agent waves from the screen. Drawn in code, so there is no model to download.
 *
 * Parts are laid out flat: x is right, y is towards the hinge, z is up from the keyboard.
 * 1 unit is about 87 mm.
 */

export type LaptopFinish = "silver" | "black" | "blue";

const FINISHES: Record<LaptopFinish, string> = {
  silver: "#c3c5c9",
  black: "#3b3c40",
  blue: "#33435c",
};

const W = 3.6;
const D = 2.55;
const LID_OPEN = 1.87;

// Timeline, in seconds
const HOLD = 2.4;
const SLIDE = 1.05;
const STAGGER = 0.3;
const CLOSED = HOLD + 3 * STAGGER + SLIDE;
const SPIN = 2.5;
const OPEN_AT = CLOSED + 0.95;
const OPEN_FOR = 1.6;
const SCREEN_ON = OPEN_AT + OPEN_FOR - 0.35;
/** Where the timeline rests when taken apart, and the first moment everything is finished */
const APART = HOLD - 0.05;
const FINISHED = Math.max(SCREEN_ON + 0.5, OPEN_AT + OPEN_FOR);
/** Taking it apart runs the same timeline backwards, a little quicker */
const REWIND = 1.35;

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const mix = (a: number, b: number, k: number) => a + (b - a) * k;
const easeInOut = (v: number) => (v < 0.5 ? 4 * v * v * v : 1 - Math.pow(-2 * v + 2, 3) / 2);

function seeded(seed: number) {
  let s = seed;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}

/** Rounded rectangle with the soft, continuous corners of modern hardware. */
function outline<T extends THREE.Path>(path: T, w: number, h: number, r: number, cx = 0, cy = 0): T {
  const R = Math.min(r * 1.28, w / 2, h / 2);
  const c = R * 0.36;
  const [l, b, rt, t] = [cx - w / 2, cy - h / 2, cx + w / 2, cy + h / 2];
  path.moveTo(l + R, b);
  path.lineTo(rt - R, b);
  path.bezierCurveTo(rt - c, b, rt, b + c, rt, b + R);
  path.lineTo(rt, t - R);
  path.bezierCurveTo(rt, t - c, rt - c, t, rt - R, t);
  path.lineTo(l + R, t);
  path.bezierCurveTo(l + c, t, l, t - c, l, t - R);
  path.lineTo(l, b + R);
  path.bezierCurveTo(l, b + c, l + c, b, l + R, b);
  return path;
}

const rounded = (w: number, h: number, r: number, cx = 0, cy = 0) => outline(new THREE.Shape(), w, h, r, cx, cy);

function canvasTexture(w: number, h: number, paint: (c: CanvasRenderingContext2D) => void, color = true) {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const context = canvas.getContext("2d");
  if (context) paint(context);
  const texture = new THREE.CanvasTexture(canvas);
  texture.anisotropy = 8;
  if (color) texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/** The circuit board, plus a second layer with only the traces, used to make them glow */
function boardTextures(w: number, h: number, seed: number) {
  const paint = (glow: boolean) => canvasTexture(w, h, (c) => {
    const random = seeded(seed);
    c.fillStyle = glow ? "#000" : "#07110f";
    c.fillRect(0, 0, w, h);
    c.lineWidth = 1.5;
    for (let i = 0; i < 420; i++) {
      let x = random() * w;
      let y = random() * h;
      const bright = random() < 0.3;
      const cool = random() < 0.35;
      if (glow) c.strokeStyle = bright ? "#ffb84d" : cool ? "#36d6ff" : "#000";
      else c.strokeStyle = bright ? "rgba(214,160,74,0.75)" : "rgba(58,128,108,0.5)";
      c.beginPath();
      c.moveTo(x, y);
      for (let k = 0; k < 4; k++) {
        const d = 14 + random() * 74;
        const a = (Math.floor(random() * 8) * Math.PI) / 4;
        x += Math.cos(a) * d;
        y += Math.sin(a) * d;
        c.lineTo(x, y);
      }
      c.stroke();
      if (glow) continue;
      c.fillStyle = "#d6a04a";
      c.beginPath();
      c.arc(x, y, 2.4, 0, 7);
      c.fill();
    }
    if (glow) return;
    // Solder pads and silkscreen
    c.fillStyle = "rgba(226,190,110,0.85)";
    for (let i = 0; i < 26; i++) {
      const [x, y] = [random() * w, random() * h];
      for (let k = 0; k < 8; k++) c.fillRect(x + k * 6, y, 3.4, 9);
    }
    c.fillStyle = "rgba(225,235,235,0.6)";
    c.font = "600 11px ui-monospace, Menlo, monospace";
    for (let i = 0; i < 60; i++) c.fillText(`${"CRLUQ"[Math.floor(random() * 5)]}${100 + Math.floor(random() * 8900)}`, random() * w, random() * h);
  });
  return { map: paint(false), glow: paint(true) };
}

/** The processor's bare die: blocks of cores and cache with an oily shimmer */
function dieTexture() {
  const random = seeded(33);
  return canvasTexture(512, 512, (c) => {
    const base = c.createLinearGradient(0, 0, 512, 512);
    ["#2b3f7e", "#6a3f94", "#1f7f8e", "#b0703c", "#31407c"].forEach((color, i) => base.addColorStop(i / 4, color));
    c.fillStyle = base;
    c.fillRect(0, 0, 512, 512);
    const block = (x: number, y: number, w: number, h: number, depth: number) => {
      if (depth > 0 && (w > 60 || h > 60)) {
        const k = 0.35 + random() * 0.3;
        if (w > h) {
          block(x, y, w * k, h, depth - 1);
          block(x + w * k, y, w * (1 - k), h, depth - 1);
        } else {
          block(x, y, w, h * k, depth - 1);
          block(x, y + h * k, w, h * (1 - k), depth - 1);
        }
        return;
      }
      c.fillStyle = `rgba(${random() < 0.5 ? "255,255,255" : "0,0,0"},${0.05 + random() * 0.2})`;
      c.fillRect(x + 1.5, y + 1.5, w - 3, h - 3);
      c.strokeStyle = "rgba(255,226,170,0.4)";
      c.strokeRect(x + 1.5, y + 1.5, w - 3, h - 3);
      c.fillStyle = "rgba(255,255,255,0.13)";
      for (let i = 6; i < h - 6; i += 7) c.fillRect(x + 5, y + i, w - 10, 1.4);
    };
    block(0, 0, 512, 512, 7);
  });
}

/** Mini-LED backlight behind the display */
function ledTexture() {
  return canvasTexture(1600, 1100, (c) => {
    c.fillStyle = "#0a0c10";
    c.fillRect(0, 0, 1600, 1100);
    for (let y = 0; y < 44; y++) for (let x = 0; x < 64; x++) {
      c.fillStyle = "#1b222b";
      c.fillRect(6 + x * 25, 6 + y * 25, 17, 17);
      c.fillStyle = "#cfeaff";
      c.fillRect(12 + x * 25, 12 + y * 25, 5, 5);
    }
  });
}

/** Fine grain of bead-blasted aluminium */
function grainTexture() {
  const random = seeded(3);
  const texture = canvasTexture(256, 256, (c) => {
    const image = c.createImageData(256, 256);
    for (let i = 0; i < image.data.length; i += 4) {
      const v = 206 + random() * 49;
      image.data.set([v, v, v, 255], i);
    }
    c.putImageData(image, 0, 0);
  }, false);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(3, 3);
  return texture;
}

function shadowTexture() {
  return canvasTexture(256, 256, (c) => {
    const fade = c.createRadialGradient(128, 128, 10, 128, 128, 128);
    fade.addColorStop(0, "rgba(0,0,0,0.75)");
    fade.addColorStop(0.55, "rgba(0,0,0,0.35)");
    fade.addColorStop(1, "rgba(0,0,0,0)");
    c.fillStyle = fade;
    c.fillRect(0, 0, 256, 256);
  });
}

function etchedTexture(lines: string[], base: string, ink: string) {
  return canvasTexture(256, 256, (c) => {
    c.fillStyle = base;
    c.fillRect(0, 0, 256, 256);
    c.fillStyle = ink;
    c.font = "600 30px ui-monospace, Menlo, monospace";
    lines.forEach((line, i) => c.fillText(line, 26, 62 + i * 42));
    c.beginPath();
    c.arc(222, 224, 8, 0, 7);
    c.fill();
  });
}


function keyLegends(keys: Key[], w: number, h: number) {
  const k = 640;
  return canvasTexture(Math.round(w * k), Math.round(h * k), (c) => {
    c.fillStyle = "#e9ebee";
    c.textAlign = "center";
    c.textBaseline = "middle";
    keys.forEach(({ x, y, label }) => {
      if (!label) return;
      c.font = `500 ${label.length > 2 ? 19 : 38}px ui-sans-serif, system-ui, sans-serif`;
      c.fillText(label, (x + w / 2) * k, (h / 2 - y) * k);
    });
  });
}

function speakerDots() {
  const texture = canvasTexture(64, 640, (c) => {
    c.fillStyle = "rgba(8,9,11,0.85)";
    for (let y = 0; y < 80; y++) for (let x = 0; x < 8; x++) {
      c.beginPath();
      c.arc(4 + x * 8, 4 + y * 8, 2.1, 0, 7);
      c.fill();
    }
  });
  return texture;
}

function cellTexture(lines: string[]) {
  return canvasTexture(512, 512, (c) => {
    c.fillStyle = "#141518";
    c.fillRect(0, 0, 512, 512);
    c.strokeStyle = "rgba(255,255,255,0.12)";
    c.lineWidth = 3;
    c.strokeRect(20, 20, 472, 472);
    c.fillStyle = "#b9bcc1";
    c.font = "500 34px ui-monospace, Menlo, monospace";
    lines.forEach((line, i) => c.fillText(line, 50, 90 + i * 50));
  });
}

interface Key { x: number; y: number; w: number; label: string }

const SPECS: Record<string, string> = {
  "Lid": "Recycled aluminum",
  "XDR display": "Mini-LED, 120 Hz",
  "Keyboard & trackpad": "Backlit, haptic",
  "Unibody": "CNC-milled",
  "Fans & heat pipe": "Copper, dual fan",
  "Logic board": "3 nm, 14 cores",
  "Battery cells": "72.4 Wh",
  "Aluminum base": "14.2 in, 1.6 kg",
};

/** Breaks a label into short lines, for screens without room for long ones */
const wrap = (text: string, max: number) =>
  text.split(", ").flatMap((piece) => {
    const lines: string[] = [];
    piece.split(" ").forEach((word) => {
      const last = lines.length - 1;
      if (last >= 0 && `${lines[last]} ${word}`.length <= max) lines[last] += ` ${word}`;
      else lines.push(word);
    });
    return lines;
  });

const PITCH = 0.2041;
const ROW = 0.2;
const KEY_ROWS: [string, number][][] = [
  [["esc", 1.5], ...Array.from({ length: 12 }, (_, i): [string, number] => [`F${i + 1}`, 1]), ["", 1]],
  [..."`1234567890-=".split("").map((l): [string, number] => [l, 1]), ["delete", 1.5]],
  [["tab", 1.5], ..."QWERTYUIOP[]\\".split("").map((l): [string, number] => [l, 1])],
  [["caps", 1.75], ..."ASDFGHJKL;'".split("").map((l): [string, number] => [l, 1]), ["return", 1.75]],
  [["shift", 2.25], ..."ZXCVBNM,./".split("").map((l): [string, number] => [l, 1]), ["shift", 2.25]],
  [["fn", 1], ["ctrl", 1], ["opt", 1], ["cmd", 1.25], ["", 5], ["cmd", 1.25], ["opt", 1], ["\u25C0", 1], ["\u25BC", 1], ["\u25B6", 1]],
];
const KEYS: Key[] = KEY_ROWS.flatMap((row, r) => {
  let left = -7.25;
  return row.map(([label, units]) => {
    const key = { label, w: units * PITCH, x: (left + units / 2) * PITCH, y: (2.5 - r) * ROW };
    left += units;
    return key;
  });
});

interface Part {
  group: THREE.Group;
  label: string;
  /** Resting height, how far apart it starts, and when it moves. Inner layers go first, so none pass through another. */
  z: number;
  spread: number;
  order: number;
  right: boolean;
  line?: SVGPolylineElement;
  dot?: SVGCircleElement;
  text?: SVGTextElement;
  /** How many lines the label takes up */
  lines: number;
}

export interface LaptopScene {
  start: () => void;
  /** Takes the laptop apart, or puts it back together. Returns whether it is now coming apart. */
  toggle: () => boolean;
  /** Whether a point in the window is on the laptop, or on one of its floating layers */
  hits: (clientX: number, clientY: number) => boolean;
  setFinish: (finish: LaptopFinish) => void;
  setVisible: (visible: boolean) => void;
  dispose: () => void;
}

export function createLaptopScene(canvas: HTMLCanvasElement, labels: SVGSVGElement, still: boolean, textEdges: () => { top: number; right: number }): LaptopScene {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(26, 1, 0.1, 60);
  const root = new THREE.Group();
  scene.add(root);
  const flat = new THREE.Group();
  flat.rotation.x = -Math.PI / 2;
  root.add(flat);

  // --- Studio lighting: soft boxes that the metal and glass reflect ---
  const studio = new THREE.Scene();
  studio.background = new THREE.Color("#08090b");
  const softBoxes: [number, number, number, number, number, number, number][] = [
    [0, 7, 2, 10, 0.2, 4, 6], [-7, 1.5, 3, 0.2, 9, 2.4, 7], [7, 2, 0, 0.2, 7, 3.4, 4],
    [-2.6, 2.2, 9, 1.1, 5, 0.2, 5], [3.4, -1, 9, 0.5, 6, 0.2, 2.4], [0, -7, 2, 8, 0.2, 3, 0.6],
    // Behind the laptop on both sides and above: these light up the metal edge
    [7.5, 0.5, -5.5, 2.2, 11, 2.2, 2.6], [-7.5, 0.5, -5.5, 2.2, 11, 2.2, 2], [0, 8, -5, 9, 1.5, 2, 2.4],
  ];
  softBoxes.forEach(([x, y, z, w, h, d, power]) => {
    const material = new THREE.MeshBasicMaterial();
    material.color.setScalar(power);
    const box = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
    box.position.set(x, y, z);
    studio.add(box);
  });
  const pmrem = new THREE.PMREMGenerator(renderer);
  const environment = pmrem.fromScene(studio, 0.02);
  scene.environment = environment.texture;
  const key = new THREE.DirectionalLight("#ffffff", 1.5);
  key.position.set(-3, 5, 7);
  scene.add(key);
  // Lifts the dark inner parts while the laptop is apart
  const fill = new THREE.DirectionalLight("#dfe8ff", 1.6);
  fill.position.set(6, 1.5, 6);
  scene.add(fill);

  // --- Materials ---
  const textures: THREE.Texture[] = [];
  const keep = <T extends THREE.Texture>(t: T) => (textures.push(t), t);
  const standard = (color: string, metalness: number, roughness: number, extra: THREE.MeshPhysicalMaterialParameters = {}) =>
    new THREE.MeshPhysicalMaterial({ color, metalness, roughness, ...extra });

  const grain = keep(grainTexture());
  const aluminium = standard("#c3c5c9", 0.92, 0.46, { roughnessMap: grain, bumpMap: grain, bumpScale: 0.12 });
  const chamfer = standard("#e3e5e8", 1, 0.1);
  const steel = standard("#cfd2d6", 1, 0.24);
  const brushedSteel = standard("#a9adb3", 1, 0.42);
  const copper = standard("#d08048", 1, 0.3);
  const gold = standard("#dba94e", 1, 0.3);
  const black = standard("#0d0e10", 0.3, 0.42);
  const keycap = standard("#131417", 0.1, 0.55);
  const graphite = standard("#26282c", 0.7, 0.55);
  const blackGlass = standard("#030405", 0, 0.3, { specularIntensity: 0.35 });
  const portBlack = standard("#050608", 0.3, 0.5);

  // --- Geometry helpers ---
  const extrude = (shape: THREE.Shape, depth: number, bevel: number, material: THREE.Material, segments = 6) => {
    const geometry = new THREE.ExtrudeGeometry(shape, {
      depth: Math.max(0.001, depth - 2 * bevel),
      bevelEnabled: bevel > 0,
      bevelThickness: bevel,
      bevelSize: bevel,
      bevelOffset: -bevel,
      bevelSegments: segments,
      curveSegments: 24,
    });
    geometry.translate(0, 0, -depth / 2 + bevel);
    return new THREE.Mesh(geometry, material);
  };
  const at = <T extends THREE.Object3D>(parent: THREE.Object3D, object: T, x = 0, y = 0, z = 0) => {
    object.position.set(x, y, z);
    parent.add(object);
    return object;
  };
  const box = (p: THREE.Object3D, w: number, h: number, d: number, m: THREE.Material | THREE.Material[], x: number, y: number, z: number) =>
    at(p, new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m), x, y, z);
  const disc = (p: THREE.Object3D, r: number, d: number, m: THREE.Material, x: number, y: number, z: number, sides = 48) => {
    const mesh = at(p, new THREE.Mesh(new THREE.CylinderGeometry(r, r, d, sides), m), x, y, z);
    mesh.rotation.x = Math.PI / 2;
    return mesh;
  };
  /** A chip: dark body with laser-etched text on the side facing the viewer */
  const chip = (p: THREE.Object3D, w: number, h: number, x: number, y: number, z: number, lines: string[], shield = false) => {
    const face = standard("#ffffff", shield ? 0.95 : 0.35, shield ? 0.34 : 0.38, {
      map: keep(etchedTexture(lines, shield ? "#a9adb2" : "#17191c", shield ? "#6d7177" : "#8b9097")),
    });
    const side = shield ? steel : black;
    box(p, w, h, 0.045, [side, side, side, side, face, side], x, y, z);
  };

  /** A hairline of polished metal, like a diamond-cut edge */
  const rim = (p: THREE.Object3D, w: number, h: number, r: number, x: number, y: number, z: number, width = 0.011) => {
    const shape = rounded(w, h, r);
    shape.holes.push(outline(new THREE.Path(), w - width * 2, h - width * 2, r - width));
    return at(p, extrude(shape, 0.004, 0, chamfer), x, y, z);
  };
  const screw = (p: THREE.Object3D, x: number, y: number, z: number, r = 0.026) => {
    disc(p, r, 0.016, steel, x, y, z, 24);
    disc(p, r * 0.45, 0.018, black, x, y, z, 5);
  };

  // --- Layers, bottom first ---
  const parts: Part[] = [];
  const part = (label: string, order: number, z: number, spread: number, right: boolean, parent: THREE.Object3D = flat) => {
    const group = new THREE.Group();
    parent.add(group);
    parts.push({ group, label, z, spread, order, right, lines: 0 });
    return group;
  };
  // The lid turns around the hinge; its content is offset back so it lines up with the base
  const hinge = new THREE.Group();
  hinge.position.set(0, D / 2 - 0.03, 0);
  flat.add(hinge);
  const lid = new THREE.Group();
  lid.position.y = -(D / 2 - 0.03);
  hinge.add(lid);

  // Bottom case with its feet, screws and ribs
  {
    const g = part("Aluminum base", 3, -0.122, -3.6, false);
    at(g, extrude(rounded(W, D, 0.17), 0.03, 0.012, aluminium));
    at(g, extrude(rounded(W - 0.14, D - 0.14, 0.12), 0.004, 0, graphite), 0, 0, 0.0165);
    // Machined pockets, vents along the hinge, and screws
    [[-1.18, 0.62, 0.92, 0.98], [0, 0.62, 1.16, 0.98], [1.18, 0.62, 0.92, 0.98], [-1.18, -0.56, 0.92, 1.12], [0, -0.56, 1.16, 1.12], [1.18, -0.56, 0.92, 1.12]].forEach(([x, y, w, h]) => {
      at(g, extrude(rounded(w, h, 0.09), 0.006, 0, black), x, y, 0.02);
      rim(g, w, h, 0.09, x, y, 0.024, 0.008);
    });
    for (let i = 0; i < 46; i++) box(g, 0.016, 0.07, 0.008, portBlack, -1.13 + i * 0.05, 1.18, 0.019);
    rim(g, W - 0.02, D - 0.02, 0.165, 0, 0, 0.0155, 0.014);
    [-1.1, 0, 1.1].forEach((x) => screw(g, x, -1.2, 0.022));
    [[-1.5, 1.02], [1.5, 1.02], [-1.5, -1.02], [1.5, -1.02]].forEach(([x, y]) => {
      disc(g, 0.13, 0.03, black, x, y, -0.024);
      screw(g, x * 1.09, y * 1.13, 0.022);
    });
  }

  // Battery: six cells across the front, with the speakers either side
  {
    const g = part("Battery cells", 2, -0.075, -2.75, true);
    const cell = (x: number, y: number, w: number, h: number, lines: string[]) => {
      const face = standard("#ffffff", 0.15, 0.48, { map: keep(cellTexture(lines)), clearcoat: 0.4, clearcoatRoughness: 0.3 });
      at(g, extrude(rounded(w, h, 0.05), 0.055, 0.018, black, 4), x, y, 0);
      at(g, new THREE.Mesh(new THREE.PlaneGeometry(w - 0.06, h - 0.06), face), x, y, 0.028);
    };
    cell(-0.37, -0.62, 0.7, 1.05, ["Li-ion Polymer", "72.4 Wh", "", "Do not puncture"]);
    cell(0.37, -0.62, 0.7, 1.05, ["11.47 V", "6317 mAh", "", "3 cells / pair"]);
    cell(-1.08, -0.44, 0.62, 0.68, ["CELL 1"]);
    cell(-1.08, -0.99, 0.62, 0.34, ["CELL 2"]);
    cell(1.08, -0.44, 0.62, 0.68, ["CELL 5"]);
    cell(1.08, -0.99, 0.62, 0.34, ["CELL 6"]);
    // Speakers with their mesh, foil tabs and the cable that ties the cells together
    const mesh = new THREE.MeshBasicMaterial({ map: keep(speakerDots()), transparent: true });
    [-1, 1].forEach((s) => {
      at(g, extrude(rounded(0.2, 1.24, 0.06), 0.055, 0.015, graphite, 4), s * 1.56, -0.54, 0);
      rim(g, 0.15, 1.0, 0.05, s * 1.56, -0.54, 0.0285, 0.008);
      at(g, new THREE.Mesh(new THREE.PlaneGeometry(0.11, 0.94), mesh), s * 1.56, -0.54, 0.0292);
      [-0.24, -0.98].forEach((y) => screw(g, s * 1.56, y - 0.1 * Math.sign(y + 0.6), 0.03, 0.018));
    });
    at(g, extrude(rounded(2.6, 0.075, 0.02), 0.012, 0, black), 0, -0.035, 0.01);
    [-1.08, -0.52, -0.22, 0.22, 0.52, 1.08].forEach((x) => {
      at(g, extrude(rounded(0.13, 0.05, 0.012), 0.008, 0, gold), x, -0.075, 0.018);
      at(g, extrude(rounded(0.06, 0.03, 0.006), 0.02, 0, brushedSteel), x, -0.03, 0.018);
    });
  }

  // Logic board along the hinge side
  let traces: THREE.MeshPhysicalMaterial | undefined;
  {
    const g = part("Logic board", 1, -0.07, -1.85, false);
    const art = boardTextures(1860, 588, 21);
    traces = standard("#ffffff", 0.25, 0.38, { map: keep(art.map), emissiveMap: keep(art.glow), emissive: "#ffffff", emissiveIntensity: 0, clearcoat: 0.6, clearcoatRoughness: 0.2 });
    const face = traces;
    const [bw, bh, by] = [3.1, 0.98, 0.62];
    const shape = rounded(bw, bh, 0.06);
    [-1.02, 1.02].forEach((x) => shape.holes.push(new THREE.Path().absarc(x, 0.04, 0.4, 0, Math.PI * 2, true) as THREE.Path));
    const pcb = at(g, extrude(shape, 0.026, 0, black), 0, by, 0);
    const skin = new THREE.ShapeGeometry(shape, 40);
    const uv = skin.attributes.uv;
    const pos = skin.attributes.position;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, pos.getX(i) / bw + 0.5, pos.getY(i) / bh + 0.5);
    at(pcb, new THREE.Mesh(skin, face), 0, 0, 0.0135);
    at(g, extrude(rounded(0.78, 0.66, 0.03), 0.012, 0, brushedSteel), 0, by + 0.02, 0.02);
    rim(g, 0.78, 0.66, 0.03, 0, by + 0.02, 0.027, 0.01);
    const die = standard("#ffffff", 0.75, 0.2, { map: keep(dieTexture()), clearcoat: 1, clearcoatRoughness: 0.05, iridescence: 0.8, iridescenceIOR: 1.7 });
    at(g, extrude(rounded(0.4, 0.46, 0.02), 0.03, 0.004, black, 2), 0, by + 0.02, 0.034);
    at(g, new THREE.Mesh(new THREE.PlaneGeometry(0.33, 0.39), die), 0, by + 0.02, 0.0498);
    rim(g, 0.35, 0.41, 0.01, 0, by + 0.02, 0.0505, 0.006);
    [-0.29, 0.29].forEach((x) => chip(g, 0.14, 0.42, x, by + 0.02, 0.035, ["LPDDR5"]));
    chip(g, 0.26, 0.2, -0.36, by - 0.36, 0.03, ["SSD"]);
    chip(g, 0.26, 0.2, -0.06, by - 0.36, 0.03, ["SSD"]);
    chip(g, 0.24, 0.2, 0.3, by - 0.36, 0.03, ["WI-FI"], true);
    [-1.45, 1.45].forEach((x) => chip(g, 0.13, 0.5, x, by, 0.03, ["I/O"], true));
    const random = seeded(9);
    const count = 90;
    const bits = new THREE.InstancedMesh(new THREE.BoxGeometry(0.03, 0.016, 0.016), steel, count);
    const m = new THREE.Matrix4();
    const tint = new THREE.Color();
    for (let i = 0; i < count; i++) {
      m.makeRotationZ(random() < 0.5 ? 0 : Math.PI / 2);
      m.setPosition(-0.58 + random() * 1.16, by + (random() < 0.5 ? 0.38 + random() * 0.08 : -0.24 + random() * 0.05), 0.022);
      bits.setMatrixAt(i, m);
      bits.setColorAt(i, tint.set(random() < 0.4 ? "#c8953f" : random() < 0.5 ? "#3a3d42" : "#d5d8dc"));
    }
    g.add(bits);
    // Power coils, edge connectors and mounting screws
    for (let i = 0; i < 14; i++) at(g, extrude(rounded(0.064, 0.064, 0.014), 0.045, 0.008, i % 3 ? graphite : brushedSteel, 2), -0.5 + i * 0.077, by + 0.4, 0.034);
    [-0.5, 0.12, 0.52].forEach((x) => {
      at(g, extrude(rounded(0.2, 0.045, 0.01), 0.03, 0.004, black, 2), x, by - 0.46, 0.026);
      for (let i = 0; i < 9; i++) box(g, 0.008, 0.03, 0.004, gold, x - 0.08 + i * 0.02, by - 0.46, 0.042);
    });
    [[-1.5, 1.04], [1.5, 1.04], [-1.5, 0.2], [1.5, 0.2], [-0.56, 0.2], [0.58, 0.98]].forEach(([x, y]) => screw(g, x, y, 0.022, 0.03));
  }

  // Twin fans joined by a copper heat pipe
  const fans: THREE.Mesh[] = [];
  {
    const g = part("Fans & heat pipe", 0, -0.05, -0.98, true);
    const blade = new THREE.BoxGeometry(0.21, 0.012, 0.034);
    [-1.02, 1.02].forEach((x) => {
      const housing = new THREE.Shape().absarc(0, 0, 0.4, 0, Math.PI * 2, false) as THREE.Shape;
      housing.holes.push(new THREE.Path().absarc(0, 0, 0.355, 0, Math.PI * 2, true) as THREE.Path);
      at(g, extrude(housing, 0.05, 0.006, black, 3), x, 0.66, 0);
      const blades = Array.from({ length: 46 }, (_, i) => {
        const a = (i / 46) * Math.PI * 2;
        return blade.clone().rotateZ(0.5).translate(0.235, 0, 0).rotateZ(a);
      });
      fans.push(at(g, new THREE.Mesh(mergeGeometries(blades), graphite), x, 0.66, 0));
      blades.forEach((b) => b.dispose());
      disc(g, 0.13, 0.044, black, x, 0.66, 0);
      disc(g, 0.05, 0.05, steel, x, 0.66, 0, 24);
      at(g, new THREE.Mesh(new THREE.TorusGeometry(0.378, 0.007, 8, 72), chamfer), x, 0.66, 0.026);
      at(g, new THREE.Mesh(new THREE.TorusGeometry(0.105, 0.005, 8, 48), copper), x, 0.66, 0.023);
      [0.7, 2.4, 4.5].forEach((a) => screw(g, x + Math.cos(a) * 0.44, 0.66 + Math.sin(a) * 0.44, 0.012, 0.024));
      at(g, extrude(rounded(0.62, 0.1, 0.02), 0.05, 0.006, copper, 2), x, 1.12, 0);
      for (let i = 0; i < 15; i++) box(g, 0.006, 0.085, 0.052, steel, x - 0.28 + i * 0.04, 1.12, 0.002);
    });
    blade.dispose();
    const pipe = new THREE.CatmullRomCurve3([[-1.3, 1.06], [-0.62, 1.04], [-0.36, 0.72], [0.36, 0.72], [0.62, 1.04], [1.3, 1.06]].map(([x, y]) => new THREE.Vector3(x, y, 0)), false, "catmullrom", 0.35);
    at(g, new THREE.Mesh(new THREE.TubeGeometry(pipe, 90, 0.055, 14), copper)).scale.z = 0.35;
    at(g, extrude(rounded(0.52, 0.42, 0.04), 0.022, 0.004, copper, 2), 0, 0.68, -0.008);
    for (let i = 0; i < 11; i++) box(g, 0.4, 0.007, 0.012, brushedSteel, 0, 0.545 + i * 0.027, 0.02);
    [[-0.22, 0.52], [0.22, 0.52], [-0.22, 0.84], [0.22, 0.84]].forEach(([x, y]) => screw(g, x, y, 0.012, 0.022));
  }

  // Unibody: the deck with openings for the keys and trackpad, speaker grilles and ports
  {
    const g = part("Unibody", 0, -0.053, 0.45, false);
    const deck = rounded(W, D, 0.17);
    deck.holes.push(outline(new THREE.Path(), 3.04, 1.28, 0.05, 0, 0.4));
    deck.holes.push(outline(new THREE.Path(), 1.5, 0.94, 0.06, 0, -0.75));
    at(g, extrude(deck, 0.106, 0.014, aluminium, 6));
    at(g, extrude(rounded(3.1, 1.34, 0.05), 0.006, 0, black), 0, 0.4, 0.012);
    at(g, extrude(rounded(1.56, 1.0, 0.05), 0.006, 0, graphite), 0, -0.75, 0.012);
    const grille = new THREE.MeshBasicMaterial({ map: keep(speakerDots()), transparent: true });
    [-1, 1].forEach((s) => at(g, new THREE.Mesh(new THREE.PlaneGeometry(0.13, 1.24), grille), s * 1.655, 0.4, 0.0536));
    at(g, new THREE.Mesh(new THREE.CapsuleGeometry(0.034, 2.9, 6, 20), black), 0, D / 2 - 0.035, 0.03).rotation.z = Math.PI / 2;
    const port = (side: number, y: number, length: number, height: number) =>
      at(g, extrude(rounded(length, height, height / 2), 0.012, 0, portBlack), side * W / 2, y, 0.004).rotation.set(Math.PI / 2, (side * Math.PI) / 2, 0);
    port(-1, 0.95, 0.17, 0.036);
    port(-1, 0.66, 0.1, 0.034);
    port(-1, 0.46, 0.1, 0.034);
    port(-1, 0.28, 0.045, 0.04);
    port(1, 0.92, 0.17, 0.05);
    port(1, 0.66, 0.1, 0.034);
    port(1, 0.34, 0.27, 0.03);
    rim(g, W - 0.022, D - 0.022, 0.16, 0, 0, 0.0525, 0.012);
    rim(g, 3.064, 1.304, 0.06, 0, 0.4, 0.0525);
    rim(g, 1.524, 0.964, 0.07, 0, -0.75, 0.0525);
    // The scoop for opening the lid
    at(g, extrude(rounded(0.52, 0.03, 0.014), 0.02, 0, graphite), 0, -D / 2 + 0.006, 0.05);
  }

  // Keyboard with its backlight, fingerprint key and glass trackpad
  const backlight = new THREE.MeshBasicMaterial({ color: "#000000" });
  {
    const g = part("Keyboard & trackpad", 1, -0.02, 1.42, true);
    const caps = KEYS.map(({ x, y, w }) => {
      const cap = extrude(rounded(w - 0.022, ROW - 0.022, 0.024, x, y + 0.4), 0.03, 0.005, keycap, 2);
      return cap.geometry;
    });
    at(g, new THREE.Mesh(mergeGeometries(caps), keycap));
    caps.forEach((geometry) => geometry.dispose());
    at(g, new THREE.Mesh(new THREE.PlaneGeometry(2.98, 1.22), backlight), 0, 0.4, -0.012);
    const print = KEYS[KEY_ROWS[0].length - 1];
    disc(g, 0.062, 0.004, blackGlass, print.x, print.y + 0.4, 0.0165);
    at(g, new THREE.Mesh(new THREE.TorusGeometry(0.066, 0.0045, 8, 48), chamfer), print.x, print.y + 0.4, 0.0165);
    const legends = new THREE.MeshBasicMaterial({ map: keep(keyLegends(KEYS, 2.96, 1.2)), transparent: true });
    at(g, new THREE.Mesh(new THREE.PlaneGeometry(2.96, 1.2), legends), 0, 0.4, 0.0157);
    at(g, extrude(rounded(1.48, 0.92, 0.055), 0.024, 0.004, aluminium, 3), 0, -0.75, 0.004);
  }

  // Display panel, facing down while closed. Its back shows the wiring.
  const picture = document.createElement("canvas");
  picture.width = AGENT_SIZE.w * AGENT_SCALE;
  picture.height = AGENT_SIZE.h * AGENT_SCALE;
  const pen = picture.getContext("2d");
  const pictureTexture = keep(new THREE.CanvasTexture(picture));
  pictureTexture.colorSpace = THREE.SRGBColorSpace;
  pictureTexture.generateMipmaps = false;
  pictureTexture.minFilter = THREE.LinearFilter;
  const screen = new THREE.MeshBasicMaterial({ map: pictureTexture, toneMapped: false });
  const ledArt = keep(ledTexture());
  const leds = standard("#ffffff", 0.3, 0.4, { map: ledArt, emissiveMap: ledArt, emissive: "#8fd4ff", emissiveIntensity: 0 });
  const screenLight = new THREE.PointLight("#6cc8ff", 0, 5, 1.6);
  {
    const g = part("XDR display", 2, 0.012, 2.3, false, lid);
    at(g, extrude(rounded(W - 0.04, D - 0.06, 0.15), 0.014, 0.003, blackGlass, 2));
    const glass = new THREE.Mesh(new THREE.ShapeGeometry(rounded(W - 0.15, (W - 0.15) * (AGENT_SIZE.h / AGENT_SIZE.w), 0.07), 16), screen);
    const uv = glass.geometry.attributes.uv;
    const pos = glass.geometry.attributes.position;
    const [sw, sh] = [W - 0.15, (W - 0.15) * (AGENT_SIZE.h / AGENT_SIZE.w)];
    for (let i = 0; i < uv.count; i++) uv.setXY(i, pos.getX(i) / sw + 0.5, pos.getY(i) / sh + 0.5);
    at(g, glass, 0, -0.04, -0.0085).rotation.x = Math.PI;
    at(g, new THREE.Mesh(new THREE.PlaneGeometry(W - 0.22, D - 0.36), leds), 0, -0.05, 0.0085);
    rim(g, W - 0.2, D - 0.34, 0.03, 0, -0.05, 0.0095);
    at(g, extrude(rounded(2.4, 0.16, 0.03), 0.012, 0.003, brushedSteel, 2), 0, 1.02, 0.014);
    [-0.7, 0.7].forEach((x) => {
      at(g, extrude(rounded(0.2, 0.34, 0.03), 0.008, 0, gold), x, 0.88, 0.014);
      at(g, extrude(rounded(0.26, 0.09, 0.02), 0.024, 0.004, black, 2), x, 0.72, 0.018);
    });
    for (let i = 0; i < 12; i++) box(g, 0.05, 0.05, 0.016, i % 4 ? black : gold, -1.08 + i * 0.196, 1.02, 0.026);
    screenLight.position.set(0, 0, -0.9);
    g.add(screenLight);
  }

  // Lid: plain aluminium, no logo
  {
    const g = part("Lid", 3, 0.043, 3.15, true, lid);
    at(g, extrude(rounded(W, D, 0.17), 0.046, 0.016, aluminium, 8));
    rim(g, W - 0.028, D - 0.028, 0.158, 0, 0, 0.0225, 0.007);
    rim(g, W - 0.004, D - 0.004, 0.169, 0, 0, -0.0215, 0.016);
  }

  // Soft shadow under the finished laptop, visible on the light themes
  const shade = new THREE.MeshBasicMaterial({ map: keep(shadowTexture()), transparent: true, opacity: 0, depthWrite: false });
  at(flat, new THREE.Mesh(new THREE.PlaneGeometry(W * 1.35, D * 1.5), shade), 0, -0.05, -0.2);

  // Simple boxes stand in for the layers when checking for clicks, a little larger so they are easy to hit
  const targetBox = new THREE.BoxGeometry(W + 0.12, D + 0.12, 0.4);
  const targets = parts.map((p) => {
    const box = new THREE.Mesh(targetBox);
    box.visible = false;
    p.group.add(box);
    return box;
  });
  // One more box around the whole stack, so the gaps between floating layers count too
  const stackTarget = new THREE.Mesh(new THREE.BoxGeometry(W + 0.12, D + 0.12, 1));
  stackTarget.visible = false;
  flat.add(stackTarget);
  targets.push(stackTarget);
  const raycaster = new THREE.Raycaster();

  const INSIDE = new Set([1, 2, 3]);
  const END = SCREEN_ON + 2;

  // --- Labels ---
  const ns = "http://www.w3.org/2000/svg";
  labels.replaceChildren();
  parts.forEach((p) => {
    p.line = document.createElementNS(ns, "polyline");
    p.line.setAttribute("fill", "none");
    p.line.setAttribute("stroke", "currentColor");
    p.line.setAttribute("stroke-opacity", "0.55");
    p.dot = document.createElementNS(ns, "circle");
    p.dot.setAttribute("r", "2.5");
    p.dot.setAttribute("fill", "currentColor");
    p.text = document.createElementNS(ns, "text");
    p.text.setAttribute("fill", "currentColor");
    p.text.setAttribute("text-anchor", p.right ? "start" : "end");
    labels.append(p.line, p.dot, p.text);
  });

  /** Fills in every label at a text size, and returns the widest on each side */
  const writeLabels = (size: number, short: boolean, details = true) => {
    const widest = { left: 0, right: 0 };
    parts.forEach((p) => {
      if (!p.text) return;
      const spec = SPECS[p.label] ?? "";
      const names = short ? wrap(p.label, 10) : [p.label];
      const specs = !details ? [] : short ? wrap(spec, 10) : [spec];
      p.lines = names.length + specs.length;
      p.text.setAttribute("font-size", String(size));
      p.text.replaceChildren(...[...names, ...specs].map((words, i) => {
        const line = document.createElementNS(ns, "tspan");
        line.textContent = words;
        if (i) line.setAttribute("dy", "1.25em");
        if (i < names.length) line.setAttribute("font-weight", "700");
        else line.setAttribute("fill-opacity", "0.7");
        return line;
      }));
      p.text.querySelectorAll("tspan").forEach((line) => line.setAttribute("x", "0"));
      const side = p.right ? "right" : "left";
      widest[side] = Math.max(widest[side], p.text.getBBox().width);
    });
    return widest;
  };

  // --- Layout: beside the name on wide screens, above it on phones ---
  const view = { w: 0, h: 0, W: 1, H: 1, wide: true, x: 0, y: 0, apart: 1, closed: 1, open: 1, apartX: 0, size: 11, gap: 44, top: 0, bottom: 0 };
  const DISTANCE = 14;
  /** How wide the floating layers look, in model units */
  const STACK_WIDTH = 4.1;
  const labelHeight = (p: Part) => p.lines * view.size * 1.25 + 6;
  const layout = () => {
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    if (!w || !h || (w === view.w && h === view.h)) return;
    Object.assign(view, { w, h, wide: w >= 1024 });
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.position.set(0, 0, DISTANCE);
    camera.updateProjectionMatrix();
    view.H = 2 * DISTANCE * Math.tan((camera.fov * Math.PI) / 360);
    view.W = view.H * camera.aspect;
    const text = textEdges();
    let room = view.H * 0.8;
    let width = view.W * (w >= 1280 ? 0.5 : 0.44);
    if (view.wide) {
      view.x = view.W * (w >= 1280 ? 0.215 : 0.235);
      view.y = -0.2;
    } else {
      // The text sits at the bottom here, so fit the laptop between the navbar and the text
      const navbar = 92;
      const space = Math.max(140, text.top - navbar - 12);
      room = (space / h) * view.H;
      width = view.W * 0.8;
      view.x = 0;
      view.y = view.H / 2 - ((navbar + space / 2) / h) * view.H;
    }
    // Rough outer size of each pose, in model units
    view.closed = Math.min(0.95, room / 3, width / 4.5);
    view.open = Math.min(1.3, room / 3.3, width / 3.9);

    // Taken apart, it leaves room for the labels on both sides, clear of the name and the screen's edge
    const short = w < 640 || (view.wide && w < 1280);
    view.size = short ? 10 : w < 1440 ? 12 : 13;
    view.gap = short ? 14 : 40;
    view.top = 84;
    view.bottom = view.wide ? h - 16 : text.top - 10;
    let widest = writeLabels(view.size, short);
    // On a very short screen there is only room for the names
    const tallest = Math.max(...[true, false].map((side) =>
      parts.reduce((sum, p) => sum + (p.right === side ? labelHeight(p) : 0), 0)));
    if (tallest > view.bottom - view.top) widest = writeLabels(view.size, short, false);
    const unit = view.W / w;
    const from = ((view.wide ? text.right + 20 : 10) + widest.left + view.gap + 6) * unit - view.W / 2;
    const to = (w - 10 - widest.right - view.gap - 6) * unit - view.W / 2;
    view.apart = Math.min(0.74, room / 8, Math.max(1, to - from) / STACK_WIDTH);
    const half = (view.apart * STACK_WIDTH) / 2;
    view.apartX = to - from < half * 2 ? (from + to) / 2 : Math.min(to - half, Math.max(from + half, view.x));
  };

  // --- Drawing ---
  // `time` is the position on the timeline, which can run backwards. `idle` only ever moves forward.
  let time = still ? END : 0;
  let idle = 0;
  let rewinding = false;
  let started = still;
  let visible = true;
  let frame = 0;
  let last = 0;
  // The agent's own clock, kept in step with the screen so each drawing stays up equally long
  const agentClock = { tick: -1, phase: 0, step: AGENT_FPS / 60 };
  const target = { x: 0, y: 0 };
  const tilt = { x: 0, y: 0 };
  const gaze = { x: 0, y: 0 };
  let cursor: { x: number; y: number } | undefined;
  const point = new THREE.Vector3();

  const drawLabels = (opacity: number) => {
    labels.style.opacity = String(opacity);
    if (opacity <= 0) return;
    const spots = parts.map((p) => {
      p.group.localToWorld(point.set(p.right ? W / 2 - 0.1 : -W / 2 + 0.1, p.right ? 0.2 : -0.2, 0)).project(camera);
      return { p, x: ((point.x + 1) / 2) * view.w, y: ((1 - point.y) / 2) * view.h };
    });
    // The outline of the stack, so no label touches a layer
    const corners = [parts[0], parts[4], parts[7]].flatMap((p) =>
      [[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([sx, sy]) => {
        p.group.localToWorld(point.set((sx * W) / 2, (sy * D) / 2, 0)).project(camera);
        return ((point.x + 1) / 2) * view.w;
      }));
    [true, false].forEach((onRight) => {
      const side = spots.filter(({ p }) => p.right === onRight).sort((a, b) => a.y - b.y);
      const outward = onRight ? 1 : -1;
      const furthest = onRight ? Math.max : Math.min;
      const edge = furthest(furthest(...side.map(({ x }) => x)) + outward * view.gap, furthest(...corners) + outward * 2);

      // Beside its layer, but never on top of another label, the navbar or the text below
      const tops = side.map(({ y }) => y - view.gap * 0.36);
      const tall = side.map(({ p }) => labelHeight(p));
      tops.forEach((_, i) => {
        tops[i] = Math.max(tops[i], i ? tops[i - 1] + tall[i - 1] : view.top);
      });
      for (let i = tops.length - 1; i >= 0; i--) {
        tops[i] = Math.min(tops[i], (i < tops.length - 1 ? tops[i + 1] : view.bottom) - tall[i]);
      }

      side.forEach(({ p, x, y }, i) => {
        const ty = tops[i];
        p.text?.setAttribute("transform", `translate(${edge + outward * 6} ${ty + view.size * 0.36})`);
        p.line?.setAttribute("points", `${edge},${ty} ${edge - outward * view.gap * 0.36},${ty} ${x},${y}`);
        p.dot?.setAttribute("cx", String(x));
        p.dot?.setAttribute("cy", String(y));
      });
    });
  };

  const draw = () => {
    layout();
    if (!view.w) return;
    const sway = still ? 0 : 1;
    const arrive = 1 - Math.pow(1 - clamp01(time / 1.2), 3);
    const shut = easeInOut(clamp01((time - HOLD) / (CLOSED - HOLD)));
    const spin = easeInOut(clamp01((time - CLOSED + 0.1) / SPIN));
    const lift = easeInOut(clamp01((time - OPEN_AT) / OPEN_FOR));
    const flip = Math.sin(spin * Math.PI);
    tilt.x += (target.x - tilt.x) * 0.06;
    tilt.y += (target.y - tilt.y) * 0.06;

    root.rotation.set(
      mix(mix(0.42, 0.72, shut), 0.2, spin) + flip * 0.42 + tilt.y * mix(0.5, 1, spin) + Math.sin(idle * 0.9) * 0.012 * sway,
      mix(-0.62, Math.PI * 2 - 0.32, spin) + tilt.x * mix(0.4, 1, spin) + Math.sin(idle * 0.6) * 0.05 * spin * sway,
      flip * -0.3,
    );
    const size = mix(mix(view.apart, view.closed, shut), view.open, spin);
    root.scale.setScalar(size);
    // Once open, the lid stands tall, so the base moves down to keep it centred
    root.position.set(mix(view.apartX, view.x, shut), view.y - lift * 1.02 * size + Math.sin(idle * 1.1) * 0.025 * sway, 0);
    hinge.rotation.x = -LID_OPEN * lift;
    // The layers face the overhead light, so dim it until the laptop turns to the viewer
    scene.environmentIntensity = mix(0.56, 1, spin);
    key.intensity = mix(0.7, 1.5, spin);
    fill.intensity = mix(1.1, 0.5, shut);

    const together = time >= CLOSED;
    parts.forEach((p, i) => {
      const e = easeInOut(clamp01((time - HOLD - p.order * STAGGER) / SLIDE));
      p.group.position.set(0, 0, p.z + p.spread * (1 - e) * mix(1.5, 1, arrive) + Math.sin(idle * 1.2 + i) * 0.03 * (1 - e));
      p.group.rotation.z = Math.sin(idle * 0.8 + i * 1.3) * 0.01 * (1 - e);
      // Once closed, skip what the case hides
      p.group.visible = !together || !INSIDE.has(i);
    });
    const heights = parts.map((p) => p.group.position.z);
    const lowest = Math.min(...heights);
    const highest = Math.max(...heights);
    stackTarget.position.z = (lowest + highest) / 2;
    stackTarget.scale.z = highest - lowest + 0.1;
    fans.forEach((f, i) => (f.rotation.z = idle * (i ? -9 : 9)));

    // While apart, light runs through the board and the backlight grid
    const alive = (1 - shut) * arrive;
    if (traces) traces.emissiveIntensity = alive * (1.5 + Math.sin(idle * 3.4) * 0.7);
    leds.emissiveIntensity = alive * (0.9 + Math.sin(idle * 2.1 + 1) * 0.25);
    shade.opacity = 0.7 * lift;

    const on = still ? Number(!rewinding) : clamp01((time - SCREEN_ON) / 0.5);
    screen.color.setScalar(on);
    screenLight.intensity = on * 2.2;
    backlight.color.set("#8fdcff").multiplyScalar(on * 0.2);
    // One redraw for each of its drawings, so they all stay up equally long
    const clock = (time - SCREEN_ON) * AGENT_FPS + agentClock.phase;
    const tick = Math.max(0, Math.floor(clock));
    // While the lid closes, the last picture stays as the screen fades. Opening again starts it from the hello.
    if (pen && on > 0 && !rewinding && (still || tick !== agentClock.tick)) {
      agentClock.tick = tick;
      // Nudge the clock so refreshes land midway between ticks, never right on the edge of one
      agentClock.phase += (agentClock.step / 2 - (clock - tick)) * 0.15;
      // Aim its eyes from where it really is on the page to the visitor's cursor
      if (cursor) {
        parts[6].group.localToWorld(point.set(0, 0, 0)).project(camera);
        const [dx, dy] = [cursor.x - ((point.x + 1) / 2) * view.w, cursor.y - ((1 - point.y) / 2) * view.h];
        const reach = Math.max(1, Math.hypot(dx, dy) / Math.min(260, view.w * 0.3));
        const near = Math.min(260, view.w * 0.3);
        gaze.x += (dx / near / reach - gaze.x) * 0.22;
        gaze.y += (dy / near / reach - gaze.y) * 0.22;
      }
      drawAgent(pen, (tick + 0.01) / AGENT_FPS, still, gaze);
      pictureTexture.needsUpdate = true;
    }

    root.updateMatrixWorld();
    drawLabels(clamp01((time - 0.8) / 0.5) * (1 - clamp01((time - HOLD) / 0.4)));
    renderer.render(scene, camera);
  };

  const loop = (now: number) => {
    frame = 0;
    const passed = Math.min(0.05, (now - last) / 1000 || 0);
    idle += passed;
    if (rewinding) time = Math.max(APART, time - passed * REWIND);
    else if (started) time += passed;
    agentClock.step += (Math.min(1, passed * AGENT_FPS) - agentClock.step) * 0.1;
    last = now;
    draw();
    schedule();
  };
  const schedule = () => {
    if (!still && visible && !frame) frame = requestAnimationFrame(loop);
  };

  const onPointer = (event: PointerEvent) => {
    if (event.pointerType === "touch") return;
    const bounds = canvas.getBoundingClientRect();
    cursor = { x: event.clientX - bounds.left, y: event.clientY - bounds.top };
    target.x = (event.clientX / window.innerWidth - 0.5) * 0.7;
    target.y = (event.clientY / window.innerHeight - 0.5) * 0.35;
  };
  const resize = new ResizeObserver(() => still && draw());
  resize.observe(canvas);
  if (!still) window.addEventListener("pointermove", onPointer, { passive: true });
  const onLost = (event: Event) => event.preventDefault();
  canvas.addEventListener("webglcontextlost", onLost);

  draw();
  schedule();

  return {
    start() {
      started = true;
    },
    toggle() {
      rewinding = !rewinding;
      if (still) {
        // No motion: switch straight between the two states
        time = rewinding ? APART : END;
        draw();
      } else if (rewinding) time = Math.min(time, FINISHED);
      return rewinding;
    },
    hits(clientX, clientY) {
      const bounds = canvas.getBoundingClientRect();
      if (!started || !bounds.width || !bounds.height) return false;
      raycaster.setFromCamera(new THREE.Vector2(((clientX - bounds.left) / bounds.width) * 2 - 1, 1 - ((clientY - bounds.top) / bounds.height) * 2), camera);
      return raycaster.intersectObjects(targets, false).length > 0;
    },
    setFinish(finish) {
      aluminium.color.set(FINISHES[finish]);
      chamfer.color.set(FINISHES[finish]).lerp(new THREE.Color("#ffffff"), 0.45);
      if (still) draw();
    },
    setVisible(next) {
      visible = next;
      if (next) schedule();
      else if (frame) {
        cancelAnimationFrame(frame);
        frame = 0;
      }
    },
    dispose() {
      visible = false;
      if (frame) cancelAnimationFrame(frame);
      resize.disconnect();
      window.removeEventListener("pointermove", onPointer);
      canvas.removeEventListener("webglcontextlost", onLost);
      [scene, studio].forEach((s) => s.traverse((o) => {
        if (!(o instanceof THREE.Mesh)) return;
        o.geometry.dispose();
        [o.material].flat().forEach((m: THREE.Material) => m.dispose());
      }));
      textures.forEach((t) => t.dispose());
      environment.dispose();
      pmrem.dispose();
      renderer.dispose();
      labels.replaceChildren();
    },
  };
}
