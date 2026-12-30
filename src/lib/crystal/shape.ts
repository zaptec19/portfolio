import * as THREE from "three";

/**
 * The site's folded logo as a bird cut from crystal.
 *
 * Every panel is an outline in the logo's own 24 x 24 grid, so from the side the bevelled edges
 * fall exactly on the logo's lines. The wings lean out towards and away from the viewer, which
 * only shows once it turns.
 */
type Point = [number, number];

const UNIT = 0.15;
/** Flat faces that light can bounce off inside one piece. The shader's loop has this length. */
export const MAX_PLANES = 44;

export interface Piece {
  geometry: THREE.BufferGeometry;
  center: THREE.Vector3;
  planes: THREE.Vector4[];
  /** Feathers and the body: quieter, so they do not compete with the logo's lines */
  inner: boolean;
}

interface Panel {
  outline: Point[];
  /** Height of the inner edge of the bevel, and of the peak in the middle */
  rim: number;
  peak: number;
  lean?: (x: number, y: number) => number;
  bevel?: number;
  inner?: boolean;
}

const WING: Point[] = [[4.7, 5.1], [4, 6.2], [4, 12.9], [12, 21], [18.9, 21], [20.1, 20.1]];
const shrink = (outline: Point[], [cx, cy]: Point, size: number) =>
  outline.map(([x, y]): Point => [cx + (x - cx) * size, cy + (y - cy) * size]);
const leanWing = (side: number) => (x: number, y: number) => side * (0.3 + (19.5 - x) * 0.36 + (21 - y) * 0.22);
const leanFeather = (side: number, slope: number) => (x: number, y: number) =>
  side * (0.15 + (19.5 - x) * slope + (21 - y) * slope * 0.6);

const PANELS: Panel[] = [
  ...[1, -1].flatMap((side): Panel[] => [
    { outline: WING, rim: 0.75, peak: 1.3, lean: leanWing(side) },
    { outline: shrink(WING, [17.6, 18.6], 0.72), rim: 0.5, peak: 0.9, lean: leanFeather(side, 0.21), bevel: 0.6, inner: true },
    { outline: shrink(WING, [16.8, 18.6], 0.5), rim: 0.5, peak: 0.8, lean: leanFeather(side, 0.09), bevel: 0.5, inner: true },
  ]),
  // Neck, head, tail and body
  { outline: [[12.4, 3.5], [12, 12], [20.8, 19.4]], rim: 1.7, peak: 2.3 },
  { outline: [[12.9, 3], [15.2, 8.8], [19.9, 4.7], [19.6, 3]], rim: 1.3, peak: 1.9 },
  { outline: [[3.4, 18.9], [6.2, 21], [12, 21], [8.05, 17.05], [4, 17]], rim: 1.2, peak: 1.8 },
  { outline: [[9, 16.4], [12, 20], [16.8, 20], [17.2, 19], [13, 14.6]], rim: 1.2, peak: 2.3, bevel: 0.45, inner: true },
];

const GIRDLE = 0.2;

const cut = ({ outline, rim, peak, lean = () => 0, bevel = 1, inner = false }: Panel): Piece => {
  const n = outline.length;
  const outward = (i: number): Point => {
    const [a, b] = [outline[i % n], outline[(i + 1) % n]];
    const length = Math.hypot(b[0] - a[0], b[1] - a[1]);
    return [-(b[1] - a[1]) / length, (b[0] - a[0]) / length];
  };

  // The logo's line runs along the outline, half of it on either side. Corners are cut in two.
  const inside: Point[] = [];
  const corners: { outer: Point[]; step: Point[] }[] = [];
  outline.forEach(([x, y], i) => {
    const before = outward(i + n - 1);
    const after = outward(i);
    const d = 1 + before[0] * after[0] + before[1] * after[1];
    inside.push([
      x - ((before[0] + after[0]) / d) * 0.85 * bevel,
      y - ((before[1] + after[1]) / d) * 0.85 * bevel,
    ]);
    const from = Math.atan2(before[1], before[0]);
    const turn = THREE.MathUtils.euclideanModulo(Math.atan2(after[1], after[0]) - from + Math.PI, Math.PI * 2) - Math.PI;
    const arc = (radius: number) =>
      [0, 0.5, 1].map((t): Point => [x + Math.cos(from + turn * t) * radius, y + Math.sin(from + turn * t) * radius]);
    corners.push({ outer: arc(bevel), step: arc(bevel * 0.3) });
  });

  const middle = inside.reduce<Point>((sum, p) => [sum[0] + p[0] / n, sum[1] + p[1] / n], [0, 0]);
  const towardsMiddle = (p: Point, keep: number): Point => [
    middle[0] + (p[0] - middle[0]) * keep,
    middle[1] + (p[1] - middle[1]) * keep,
  ];
  const place = ([x, y]: Point, height: number) =>
    new THREE.Vector3((x - 12) * UNIT, (12 - y) * UNIT, (height + lean(x, y)) * UNIT);
  const center = place(middle, 0);

  const positions: number[] = [];
  const edges: number[] = [];
  const facing = new THREE.Vector3();
  const normal = new THREE.Vector3();
  const side = new THREE.Vector3();
  const triangle = (a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3, edge: number) => {
    normal.subVectors(b, a).cross(side.subVectors(c, a));
    facing.copy(a).add(b).add(c).divideScalar(3).sub(center);
    for (const p of normal.dot(facing) < 0 ? [a, c, b] : [a, b, c]) positions.push(p.x, p.y, p.z);
    edges.push(edge, edge, edge);
  };

  const edge = inner ? 0 : 1;
  const rise = peak - rim;
  for (const face of [1, -1]) {
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      const a = place(inside[i], face * rim);
      const b = place(inside[j], face * rim);
      // The bevel, in two steps
      const outer = [...corners[i].outer, corners[j].outer[0]].map((p) => place(p, face * GIRDLE));
      const step = [...corners[i].step, corners[j].step[0]].map((p) => place(p, face * (GIRDLE + (rim - GIRDLE) * 0.68)));
      for (let k = 0; k < 3; k++) {
        triangle(outer[k], outer[k + 1], step[k], edge);
        triangle(outer[k + 1], step[k + 1], step[k], edge);
        triangle(a, step[k], step[k + 1], edge);
      }
      triangle(a, step[3], b, edge);

      // The star cut on the face
      const between = (k: number) => {
        const [p, q] = [inside[k], inside[(k + 1) % n]];
        return place(towardsMiddle([(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], 0.6), face * (rim + rise * 0.6));
      };
      const [next, previous] = [between(i), between((i + n - 1) % n)];
      const [near, far] = [i, j].map((k) => place(towardsMiddle(inside[k], 0.34), face * (rim + rise * 0.88)));
      triangle(a, b, next, 0);
      triangle(a, next, previous, 0);
      triangle(previous, next, near, 0);
      triangle(next, near, far, 0);
      triangle(near, far, place(middle, face * peak), 0);
    }
  }
  corners.forEach(({ outer }, i) => {
    const loop = [...outer, corners[(i + 1) % n].outer[0]];
    for (let k = 0; k < 3; k++) {
      const [a, b] = [place(loop[k], GIRDLE), place(loop[k + 1], GIRDLE)];
      const [c, d] = [place(loop[k], -GIRDLE), place(loop[k + 1], -GIRDLE)];
      triangle(a, b, c, edge);
      triangle(b, d, c, edge);
    }
  });

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute("edge", new THREE.Float32BufferAttribute(edges, 1));
  geometry.computeVertexNormals();
  return { geometry, center, planes: planesOf(geometry), inner };
};

/** The largest distinct faces, as planes. The rest are too small to matter to light inside. */
const planesOf = (geometry: THREE.BufferGeometry) => {
  const position = geometry.getAttribute("position");
  const normals = geometry.getAttribute("normal");
  const found = new Map<string, { area: number; plane: THREE.Vector4 }>();
  const [a, b, c, normal] = [0, 1, 2, 3].map(() => new THREE.Vector3());
  for (let i = 0; i < position.count; i += 3) {
    a.fromBufferAttribute(position, i);
    b.fromBufferAttribute(position, i + 1).sub(a);
    c.fromBufferAttribute(position, i + 2).sub(a);
    normal.fromBufferAttribute(normals, i);
    const area = b.cross(c).length();
    const key = normal.toArray().map((v) => Math.round(v * 9)).join();
    const same = found.get(key);
    if (same) same.area += area;
    else found.set(key, { area, plane: new THREE.Vector4(normal.x, normal.y, normal.z, normal.dot(a)) });
  }
  const planes = [...found.values()].sort((p, q) => q.area - p.area).slice(0, MAX_PLANES).map(({ plane }) => plane);
  while (planes.length < MAX_PLANES) planes.push(planes[0]);
  return planes;
};

export const cutBird = () => PANELS.map(cut);
