import * as THREE from "three";
import { cutBird, MAX_PLANES } from "./shape";

/** What the crystal stands on: the black page, the light blue one, or a pale one */
export type CrystalBackdrop = "dark" | "sky" | "pale";

export interface CrystalScene {
  start: () => void;
  /** A quick turn with a flash of light */
  spin: () => void;
  /** Holding it: it stops, follows the pointer in every direction, and keeps its speed when let go */
  grab: (clientX: number, clientY: number) => void;
  drag: (clientX: number, clientY: number) => void;
  release: () => void;
  /** Whether a point in the window is on the crystal */
  hits: (clientX: number, clientY: number) => boolean;
  setBackdrop: (backdrop: CrystalBackdrop) => void;
  setVisible: (visible: boolean) => void;
  dispose: () => void;
}

const DISTANCE = 24;
const TURN = Math.PI * 2;
/** Seconds the pieces take to fly in, and the wait between one and the next */
const FLY_IN = 1.5;
const STAGGER = 0.09;
const GLINTS = 150;
const DUST = 90;
/** How fast it turns by itself, in radians a second on average */
const IDLE_TURN = 0.42;
/** How far it turns for each pixel dragged, sideways and up or down */
const DRAG_TURN = 0.0085;
const DRAG_TIP = 0.0065;
const MOST_TIP = 1.2;

/** Each fragment follows the light through its piece of crystal, bouncing off the real faces */
const VERTEX = /* glsl */ `
  attribute float edge;
  varying vec3 vPosition;
  varying vec3 vNormal;
  varying float vEdge;
  void main() {
    vEdge = edge;
    vPosition = position;
    vNormal = normal;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;
const FRAGMENT = /* glsl */ `
  uniform samplerCube room;
  uniform vec4 planes[${MAX_PLANES}];
  uniform vec3 eye;
  uniform float inner;
  uniform float fade;
  uniform vec3 paper; // sky, pale
  uniform mat4 modelMatrix;
  varying vec3 vPosition;
  varying vec3 vNormal;
  varying float vEdge;

  vec3 look(vec3 direction, float blur) {
    vec3 d = mat3(modelMatrix) * direction;
    return textureCube(room, vec3(-d.x, d.yz), blur).rgb;
  }

  void main() {
    vec3 view = normalize(vPosition - eye);
    vec3 n = normalize(vNormal);
    float facing = max(dot(-view, n), 0.0);
    float mirror = 0.05 + 0.95 * pow(1.0 - facing, 5.0);

    vec3 origin = vPosition;
    vec3 ray = refract(view, n, 0.62);
    vec3 light = vec3(0.0);
    float left = 1.0;
    float travelled = 0.0;
    for (int bounce = 0; bounce < BOUNCES; bounce++) {
      float nearest = 9.0;
      vec3 wall = -ray;
      for (int i = 0; i < ${MAX_PLANES}; i++) {
        float towards = dot(ray, planes[i].xyz);
        if (towards > 0.001) {
          float t = (planes[i].w - dot(origin, planes[i].xyz)) / towards;
          if (t > -0.02 && t < nearest) {
            nearest = t;
            wall = planes[i].xyz;
          }
        }
      }
      origin += ray * max(nearest, 0.0);
      travelled += max(nearest, 0.0);
      // Colours leave at slightly different angles, which makes the small rainbows
      vec3 leaving = refract(ray, -wall, 1.6);
      if (dot(leaving, leaving) > 0.1) {
        float kept = 0.06 + 0.94 * pow(1.0 - max(dot(leaving, wall), 0.0), 4.0);
        light += left * (1.0 - kept) * vec3(
          look(refract(ray, -wall, 1.588), 1.3).r,
          look(leaving, 1.3).g,
          look(refract(ray, -wall, 1.612), 1.3).b
        );
        left *= kept;
      }
      ray = reflect(ray, wall);
    }
    light += left * look(ray, 2.0) * 0.8;

    float brightness = dot(light, vec3(0.33));
    light = mix(vec3(brightness), light, 0.7);
    light *= mix(vec3(1.0), vec3(0.5, 0.82, 1.0), clamp(travelled * 0.6, 0.0, 1.0));
    light += brightness * brightness * vec3(0.5, 0.6, 0.7);

    float lamp = max(dot(mat3(modelMatrix) * n, normalize(vec3(0.35, 0.7, 0.62))), 0.0);
    vec3 color = light * (1.0 - mirror) * 1.45 + look(reflect(view, n), 0.8) * (mirror + 0.3);
    color += vEdge * vec3(0.62, 0.85, 1.0) * (0.14 + pow(lamp, 1.7) * 0.6);
    color += (1.0 - vEdge) * vec3(0.02, 0.1, 0.22) * (0.5 + lamp);
    color += vec3(0.4, 0.75, 1.0) * pow(1.0 - facing, 3.0) * 0.35;
    color /= 1.0 + max(max(color.r, color.g), color.b) * 0.18;
    color *= mix(1.0, 0.8, inner);

    float alpha = mix(0.62, 0.82, vEdge) * (1.0 - inner * 0.25);
    alpha = clamp(alpha + dot(color, vec3(0.12)), 0.0, 0.97);

    // White light vanishes on a bright page, so there the crystal is deeper and more solid
    float bright = paper.x + paper.y;
    vec3 deep = pow(clamp(color, 0.0, 1.0), vec3(1.35)) * mix(vec3(0.62, 0.8, 0.98), vec3(1.0), vEdge * 0.35);
    color = mix(color, deep, bright);
    alpha = mix(alpha, mix(0.93, 0.8, inner), bright);
    gl_FragColor = vec4(color * mix(1.0, alpha, bright), alpha) * fade;
  }
`;

const HALO_FRAGMENT = /* glsl */ `
  uniform float strength;
  varying vec2 vUv;
  void main() {
    float glow = pow(max(1.0 - length(vUv * 2.0 - 1.0), 0.0), 2.4) * strength;
    gl_FragColor = vec4(vec3(0.05, 0.24, 0.5) * glow, glow);
  }
`;
const SPARK_VERTEX = /* glsl */ `
  attribute vec2 spark; // brightness, size
  uniform float scale;
  varying float vBright;
  void main() {
    vBright = spark.x;
    vec4 p = modelViewMatrix * vec4(position, 1.0);
    gl_PointSize = spark.x < 0.01 ? 0.0 : scale * spark.y / -p.z;
    gl_Position = projectionMatrix * p;
  }
`;
const SPARK_FRAGMENT = /* glsl */ `
  varying float vBright;
  void main() {
    vec2 p = abs(gl_PointCoord * 2.0 - 1.0);
    float k = max(1.0 - length(p), 0.0);
    float rays = 0.016 / (p.x + 0.016) * pow(1.0 - p.y, 3.0) + 0.016 / (p.y + 0.016) * pow(1.0 - p.x, 3.0);
    float a = (pow(k, 7.0) + rays * 0.55 * k) * vBright;
    gl_FragColor = vec4(vec3(0.86, 0.95, 1.0) * a, a);
  }
`;

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const easeOut = (t: number) => 1 - Math.pow(1 - t, 4);

/** A dark room full of small lamps. The crystal is only as lively as what it reflects. */
const lightRoom = (renderer: THREE.WebGLRenderer) => {
  const room = new THREE.Scene();
  const flat = (color: string, strength: number) =>
    new THREE.MeshBasicMaterial({
      color: new THREE.Color().setStyle(color, THREE.LinearSRGBColorSpace).multiplyScalar(strength),
      side: THREE.DoubleSide,
    });
  const lamp = (color: string, strength: number, w: number, h: number, x: number, y: number, z: number) => {
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), flat(color, strength));
    mesh.position.set(x, y, z);
    mesh.lookAt(0, 0, 0);
    room.add(mesh);
  };
  room.add(new THREE.Mesh(new THREE.SphereGeometry(40, 16, 12), flat("#0a1626", 1)));
  lamp("#ffffff", 1.7, 9, 3, 0, 9, 3);
  lamp("#dbeafe", 1.2, 2, 9, -9, 1, 4);
  lamp("#38bdf8", 1.2, 2.4, 8, 9, 0, 2);
  lamp("#9fb4ff", 0.6, 8, 2, 0, -8, -3);

  // Always the same scattering, so the crystal looks the same on every visit
  let seed = 7;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const tints = ["#ffffff", "#ffffff", "#e4f2ff", "#a9dcff", "#ffffff", "#d9d0ff", "#ffe6f2"];
  for (let i = 0; i < 260; i++) {
    const up = random() * 2 - 1;
    const around = random() * TURN;
    const flatness = Math.sqrt(1 - up * up);
    const w = 0.25 + random() * 1.15;
    const strength = 0.7 + random() * 2.1;
    const h = 0.2 + random() * 0.9;
    lamp(tints[i % tints.length], strength, w, h, Math.cos(around) * flatness * 10, up * 10, Math.sin(around) * flatness * 10);
  }

  const target = new THREE.WebGLCubeRenderTarget(512, { generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
  new THREE.CubeCamera(0.1, 100, target).update(renderer, room);
  room.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return;
    o.geometry.dispose();
    o.material.dispose();
  });
  return target;
};

/**
 * @param still   Draws one picture and never moves, for people who prefer less motion
 * @param textTop Where the hero's text starts. On small screens the crystal goes above it.
 */
export function createCrystalScene(canvas: HTMLCanvasElement, still: boolean, textTop: () => number): CrystalScene {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance" });
  const small = window.matchMedia("(pointer: coarse)").matches;
  let sharpness = Math.min(window.devicePixelRatio, small ? 1.5 : 1.75);
  let bounces = small ? 3 : 4;
  renderer.setPixelRatio(sharpness);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(10, 1, 1, 60);
  camera.position.z = DISTANCE;
  const room = lightRoom(renderer);

  // --- The bird ---
  const bird = new THREE.Group();
  scene.add(bird);
  const paper = { value: new THREE.Vector3() };
  const lineMaterial = new THREE.LineBasicMaterial({ transparent: true, depthWrite: false });
  const pieces = cutBird().map((piece, i) => {
    const material = new THREE.ShaderMaterial({
      vertexShader: VERTEX,
      fragmentShader: FRAGMENT,
      defines: { BOUNCES: bounces },
      transparent: true,
      depthWrite: false,
      premultipliedAlpha: true,
      uniforms: {
        room: { value: room.texture },
        planes: { value: piece.planes },
        eye: { value: new THREE.Vector3() },
        inner: { value: Number(piece.inner) },
        fade: { value: 1 },
        paper,
      },
    });
    const group = new THREE.Group();
    const mesh = new THREE.Mesh(piece.geometry, material);
    const lines = new THREE.LineSegments(new THREE.EdgesGeometry(piece.geometry, 4), lineMaterial);
    group.add(mesh, lines);
    bird.add(group);
    // Where it flies in from: outwards, and a little random
    const away = piece.center.clone().normalize().multiplyScalar(3.2).add(new THREE.Vector3(Math.sin(i * 5), Math.cos(i * 3), Math.sin(i * 7)));
    return { ...piece, group, mesh, lines, material, away, depth: 0 };
  });

  const halo = new THREE.Mesh(
    new THREE.PlaneGeometry(8, 8),
    new THREE.ShaderMaterial({
      vertexShader: "varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
      fragmentShader: HALO_FRAGMENT,
      uniforms: { strength: { value: 0 } },
      transparent: true,
      depthWrite: false,
      premultipliedAlpha: true,
    }),
  );
  halo.renderOrder = -1;
  scene.add(halo);

  // --- Glints on the corners, and dust in the air ---
  const outerPieces = pieces.filter((p) => !p.inner);
  const glints = Array.from({ length: GLINTS }, (_, i) => {
    const { geometry } = outerPieces[i % outerPieces.length];
    const position = geometry.getAttribute("position");
    const corner = Math.floor((Math.random() * position.count) / 3) * 3;
    return {
      at: new THREE.Vector3().fromBufferAttribute(position, corner),
      normal: new THREE.Vector3().fromBufferAttribute(geometry.getAttribute("normal"), corner),
      size: 0.6 + Math.random() * 0.8,
    };
  });
  const dust = Array.from({ length: DUST }, () => ({
    at: new THREE.Vector3((Math.random() - 0.5) * 6, Math.random() * 4, (Math.random() - 0.5) * 5),
    phase: Math.random() * TURN,
  }));
  const sparkPositions = new THREE.BufferAttribute(new Float32Array((GLINTS + DUST) * 3), 3);
  const sparkLooks = new THREE.BufferAttribute(new Float32Array((GLINTS + DUST) * 2), 2);
  const sparkGeometry = new THREE.BufferGeometry();
  sparkGeometry.setAttribute("position", sparkPositions);
  sparkGeometry.setAttribute("spark", sparkLooks);
  const sparkMaterial = new THREE.ShaderMaterial({
    vertexShader: SPARK_VERTEX,
    fragmentShader: SPARK_FRAGMENT,
    uniforms: { scale: { value: 1 } },
    transparent: true,
    depthTest: false,
    depthWrite: false,
    premultipliedAlpha: true,
  });
  const sparks = new THREE.Points(sparkGeometry, sparkMaterial);
  sparks.frustumCulled = false;
  sparks.renderOrder = 100;
  scene.add(sparks);
  const lamps = [[0.3, 0.62, 0.72], [-0.55, 0.25, 0.8], [0.75, 0.1, 0.65], [0, -0.35, 0.94]].map(([x, y, z]) =>
    new THREE.Vector3(x, y, z).normalize(),
  );

  // --- Layout: beside the name on wide screens, above the text on phones ---
  const view = { w: 0, h: 0, x: 0, y: 0, size: 1 };
  const layout = () => {
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    if (!w || !h || (w === view.w && h === view.h)) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    const H = 2 * DISTANCE * Math.tan((camera.fov * Math.PI) / 360);
    const unit = H / h;
    let height = h * 0.62;
    let width = w * (w < 1280 ? 0.34 : 0.38);
    let [x, y] = [w * (w < 1280 ? 0.765 : 0.735), h * 0.53];
    if (w < 1024) {
      const navbar = 92;
      const space = Math.max(150, textTop() - navbar - 12);
      height = space * 0.94;
      width = w * 0.8;
      [x, y] = [w / 2, navbar + space / 2];
    }
    // The bird is about three units each way
    Object.assign(view, { w, h, x: (x - w / 2) * unit, y: (h / 2 - y) * unit, size: (Math.min(height, width) * unit) / 3 });
    sparkMaterial.uniforms.scale.value = h * sharpness * 5.4 * view.size;
  };

  // --- Motion ---
  let started = still;
  let visible = true;
  let frame = 0;
  let last = 0;
  let time = still ? 99 : 0;
  let idle = 0;
  /** How far round it is (0 shows the logo), how far it is tipped, and which way it turns by itself */
  let angle = still ? 0 : -0.45;
  let tip = 0;
  let direction = 1;
  let kick = 0;
  let flash = 0;
  let nod = 0;
  let glow = 1;
  let pointerY = 0;
  /** While held: the last point, and the speed it is being turned at. `ease` brings its own turning back. */
  let held: { x: number; y: number; at: number; speed: number } | undefined;
  let ease = 1;
  const inverse = new THREE.Matrix4();
  const spot = new THREE.Vector3();
  const facing = new THREE.Vector3();

  const draw = () => {
    layout();
    if (!view.w) return;

    // Standing beside the middle, it is seen at a slight angle. Turn it back, so the logo is seen straight on.
    bird.rotation.set(nod + tip + Math.atan2(view.y, DISTANCE), angle - Math.atan2(view.x, DISTANCE), 0);
    bird.position.set(view.x, view.y + Math.sin(idle * 1.2) * 0.04 * view.size, 0);
    bird.scale.setScalar(view.size);
    halo.position.set(view.x, view.y, -3);
    halo.scale.setScalar(view.size);

    pieces.forEach((p, i) => {
      const arrived = easeOut(clamp01((time - i * STAGGER) / FLY_IN));
      p.group.position.copy(p.away).multiplyScalar(1 - arrived);
      p.group.rotation.set((1 - arrived) * 2.4, (1 - arrived) * (i % 2 ? 3 : -3), 0);
      p.material.uniforms.fade.value = clamp01(arrived * 1.6);
      p.lines.visible = arrived > 0.9;
    });
    bird.updateMatrixWorld(true);

    // See-through pieces have to be drawn from back to front
    pieces.forEach((p) => {
      p.depth = spot.copy(p.center).applyMatrix4(p.group.matrixWorld).z;
      p.material.uniforms.eye.value.copy(camera.position).applyMatrix4(inverse.copy(p.group.matrixWorld).invert());
    });
    [...pieces].sort((a, b) => a.depth - b.depth).forEach((p, i) => {
      p.mesh.renderOrder = i * 2;
      p.lines.renderOrder = i * 2 + 1;
    });

    const settled = clamp01((time - FLY_IN) / 0.6);
    halo.material.uniforms.strength.value = 0.55 * glow * clamp01(time);
    glints.forEach(({ at, normal, size }, i) => {
      spot.copy(at).applyMatrix4(bird.matrixWorld);
      facing.copy(normal).transformDirection(bird.matrixWorld);
      const aim = facing.z > 0 ? Math.max(...lamps.map((lamp) => facing.dot(lamp))) : 0;
      const bright = clamp01((aim - 0.985 + flash * 0.05) / (0.015 + flash * 0.05));
      sparkPositions.setXYZ(i, spot.x, spot.y, spot.z);
      sparkLooks.setXY(i, bright * bright * settled, size * (0.5 + bright * 0.8));
    });
    dust.forEach(({ at, phase }, i) => {
      const y = ((at.y + idle * 0.05 * (1 + phase * 0.1)) % 4) - 2;
      sparkPositions.setXYZ(
        GLINTS + i,
        view.x + (at.x + Math.sin(idle * 0.2 + phase) * 0.3) * view.size,
        view.y + y * view.size,
        at.z,
      );
      sparkLooks.setXY(GLINTS + i, (0.35 + 0.35 * Math.sin(idle * 1.4 + phase * 5)) * glow * clamp01(time) * (1 - Math.abs(y) / 2), 0.1);
    });
    sparkPositions.needsUpdate = sparkLooks.needsUpdate = true;
    renderer.render(scene, camera);
  };

  // If a device cannot keep up, first lose some sharpness, then some of the light's bounces
  let slow = 0;
  const keepUp = (passed: number) => {
    if (time < FLY_IN + 1 || document.hidden) return;
    slow = passed > 0.024 ? slow + 1 : Math.max(0, slow - 0.5);
    if (slow < 30) return;
    slow = 0;
    if (sharpness > 1) {
      sharpness = Math.max(1, sharpness * 0.75);
      renderer.setPixelRatio(sharpness);
      view.w = 0;
    } else if (bounces > 2) {
      bounces = 2;
      pieces.forEach(({ material }) => {
        material.defines.BOUNCES = bounces;
        material.needsUpdate = true;
      });
    }
  };

  const loop = (now: number) => {
    frame = 0;
    const gap = (now - last) / 1000 || 0;
    const passed = Math.min(0.05, gap);
    last = now;
    idle += passed;
    if (started) {
      time += passed;
      if (!held) {
        ease = Math.min(1, ease + passed / 1.8);
        // It lingers on the side that shows the logo, and turns faster past the others
        angle += passed * (direction * IDLE_TURN * (1 - 0.55 * Math.cos(angle)) * ease + kick);
        tip *= Math.exp(-1.1 * ease * passed);
      }
    }
    kick *= Math.exp(-1.8 * passed);
    flash *= Math.exp(-2.6 * passed);
    nod += ((held ? 0 : pointerY * 0.3) + 0.05 - nod) * Math.min(1, passed * 5);
    if (gap < 0.25) keepUp(gap);
    draw();
    schedule();
  };
  const schedule = () => {
    if (!still && visible && !frame) frame = requestAnimationFrame(loop);
  };

  const raycaster = new THREE.Raycaster();
  const hits = (clientX: number, clientY: number) => {
    const bounds = canvas.getBoundingClientRect();
    if (!started || !bounds.width || !bounds.height) return false;
    raycaster.setFromCamera(
      new THREE.Vector2(((clientX - bounds.left) / bounds.width) * 2 - 1, 1 - ((clientY - bounds.top) / bounds.height) * 2),
      camera,
    );
    return raycaster.intersectObjects(outerPieces.map((p) => p.mesh), false).length > 0;
  };

  // It tips a little towards the pointer
  const onPointer = (event: PointerEvent) => {
    if (event.pointerType !== "touch") pointerY = (event.clientY / window.innerHeight - 0.5) * 2;
  };

  const resize = new ResizeObserver(() => still && draw());
  resize.observe(canvas);
  if (!still) window.addEventListener("pointermove", onPointer, { passive: true });
  const onLost = (event: Event) => event.preventDefault();
  canvas.addEventListener("webglcontextlost", onLost);

  const setBackdrop = (backdrop: CrystalBackdrop) => {
    paper.value.set(Number(backdrop === "sky"), Number(backdrop === "pale"), 0);
    glow = backdrop === "dark" ? 1 : 0;
    lineMaterial.color.set(backdrop === "dark" ? "#d8efff" : "#ffffff");
    lineMaterial.opacity = backdrop === "dark" ? 0.2 : 0.4;
    if (still) draw();
  };
  setBackdrop("dark");
  draw();
  schedule();

  return {
    start() {
      started = true;
    },
    grab(x, y) {
      held = { x, y, at: performance.now(), speed: 0 };
      kick = 0;
    },
    drag(x, y) {
      if (!held) return;
      const now = performance.now();
      const moved = (x - held.x) * DRAG_TURN;
      angle += moved;
      tip = THREE.MathUtils.clamp(tip + (y - held.y) * DRAG_TIP, -MOST_TIP, MOST_TIP);
      if (Math.abs(moved) > 0.004) direction = Math.sign(moved);
      const seconds = Math.max(0.008, (now - held.at) / 1000);
      held = { x, y, at: now, speed: THREE.MathUtils.lerp(held.speed, moved / seconds, Math.min(1, seconds * 20)) };
      if (still) draw();
    },
    release() {
      if (!held) return;
      // Holding it still before letting go means it should stay there for a moment
      if (performance.now() - held.at < 80) kick = THREE.MathUtils.clamp(held.speed, -9, 9);
      held = undefined;
      ease = 0;
    },
    spin() {
      kick += direction * 7;
      flash = 1;
    },
    hits,
    setBackdrop,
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
      pieces.forEach(({ geometry, lines, material }) => {
        geometry.dispose();
        lines.geometry.dispose();
        material.dispose();
      });
      [halo.geometry, halo.material, sparkGeometry, sparkMaterial, lineMaterial, room].forEach((o) => o.dispose());
      renderer.dispose();
    },
  };
}
