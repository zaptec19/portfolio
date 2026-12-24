"use client";

import { useEffect, useRef } from "react";

const INTERACTIVE = 'a[href], button, select, summary, [role="button"], [role="menuitem"], [data-cursor="pointer"], .cursor-pointer';
const TEXT_FIELD = 'input:not([type="range"]):not([type="checkbox"]):not([type="radio"]):not([type="submit"]), textarea, [contenteditable="true"]';

// Half width and half height of each shape, the radius of the hole that makes a ring, and how
// much of a tail it may grow
const SHAPES = {
  dot: { w: 9, h: 9, hole: 0, tail: 1 },
  link: { w: 18, h: 18, hole: 15, tail: 0.45 },
  text: { w: 1.5, h: 13, hole: 0, tail: 0 },
};

const TAIL_POINTS = 10;
const TAIL_SPEED = 75; // lower = longer, lazier tail
const MAX_TAIL = 18; // px the tail can trail behind, however fast the mouse goes
const TIP = 0.4; // thickness of a fully stretched tip, as a share of the head
const BOX = 160; // px, size of .cursor-dot in globals.css

type Point = { x: number; y: number };

const roundedRect = (cx: number, cy: number, w: number, h: number) => {
  const r = Math.min(w, h);
  const arc = (x: number, y: number) => `a${r} ${r} 0 0 1 ${x} ${y}`;
  return (
    `M${cx - w + r} ${cy - h}h${2 * (w - r)}${arc(r, r)}v${2 * (h - r)}${arc(-r, r)}` +
    `h${-2 * (w - r)}${arc(-r, -r)}v${-2 * (h - r)}${arc(r, -r)}z`
  );
};

/** The strip that joins two circles along their outer edges. */
const bridge = (a: Point, ra: number, b: Point, rb: number) => {
  const distance = Math.hypot(b.x - a.x, b.y - a.y);
  if (distance <= Math.abs(ra - rb) + 0.01) return "";
  const angle = Math.atan2(b.y - a.y, b.x - a.x);
  const spread = Math.acos((ra - rb) / distance);
  const at = (p: Point, r: number, t: number) => `${p.x + r * Math.cos(t)} ${p.y + r * Math.sin(t)}`;
  return (
    `M${at(a, ra, angle - spread)}L${at(b, rb, angle - spread)}` +
    `L${at(b, rb, angle + spread)}L${at(a, ra, angle + spread)}z`
  );
};

/**
 * One outline around the head and tail with a hole cut out of the head. Used for the ring, as
 * the overlapping pieces of the plain drop cannot have a hole in them.
 */
const ring = (circles: (Point & { r: number })[], hole: number) => {
  const [head] = circles;
  // Extra circles in between keep the sides smooth
  const filled = circles.flatMap((circle, i) => {
    const next = circles[i + 1] ?? circle;
    return [0, 0.25, 0.5, 0.75].map((t) => ({
      x: circle.x + (next.x - circle.x) * t,
      y: circle.y + (next.y - circle.y) * t,
      r: circle.r + (next.r - circle.r) * t,
    }));
  });
  let outline = "";
  for (let i = 0; i < 96; i++) {
    const t = (i / 96) * Math.PI * 2;
    const dx = Math.cos(t);
    const dy = Math.sin(t);
    let edge = 0;
    for (const { x, y, r } of filled) {
      const ahead = (x - head.x) * dx + (y - head.y) * dy;
      const aside = (x - head.x) * dy - (y - head.y) * dx;
      if (Math.abs(aside) < r) edge = Math.max(edge, ahead + Math.sqrt(r * r - aside * aside));
    }
    outline += `${i ? "L" : "M"}${head.x + dx * edge} ${head.y + dy * edge}`;
  }
  // Drawn the other way round, so it cuts instead of fills
  return `${outline}zM${head.x - hole} ${head.y}a${hole} ${hole} 0 0 0 ${2 * hole} 0a${hole} ${hole} 0 0 0 ${-2 * hole} 0z`;
};

/**
 * A drop of liquid in place of the mouse pointer. The head glides after the mouse, a tail flows
 * behind it along the path it took, and the drop wobbles as it settles. It opens into a ring
 * over anything clickable and becomes a thin bar in text fields.
 *
 * Its colour comes from the .cursor-dot style: a backdrop filter turns whatever is behind the
 * drop into pure black or white, so it stays visible on plain colours, photos and 3D alike.
 *
 * The normal pointer is only hidden once a real mouse moves, so touch screens are unaffected.
 */
export default function CursorDot() {
  const moverRef = useRef<HTMLDivElement>(null);
  const dotRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const mover = moverRef.current;
    const dot = dotRef.current;
    if (!mover || !dot) return;

    const root = document.documentElement;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const target = { x: 0, y: 0 };
    const head = { x: 0, y: 0 };
    const trail: Point[] = Array.from({ length: TAIL_POINTS }, () => ({ x: 0, y: 0 }));
    const size = { ...SHAPES.dot };
    let shape: keyof typeof SHAPES = "dot";
    let visible = false;
    let frame = 0;
    let lastTime = 0;
    let angle = 0;
    let wobble = 0;
    let wobbleSpeed = 0;

    const render = (time: number) => {
      const dt = Math.min((time - lastTime) / 1000, 0.05) || 0.016;
      lastTime = time;
      const calm = reducedMotion.matches;

      // Small fixed steps keep the liquid feeling the same on any refresh rate
      const steps = Math.ceil(dt / 0.004);
      const step = dt / steps;
      const follow = calm ? 1 : 1 - Math.exp(-26 * step);
      const flow = calm ? 1 : 1 - Math.exp(-TAIL_SPEED * step);
      const morph = calm ? 1 : 1 - Math.exp(-18 * step);
      const goal = SHAPES[shape];
      const tip = trail[trail.length - 1];
      let stretch = 0;
      let length = 0;

      for (let i = 0; i < steps; i++) {
        head.x += (target.x - head.x) * follow;
        head.y += (target.y - head.y) * follow;
        let leader: Point = head;
        for (const point of trail) {
          point.x += (leader.x - point.x) * flow;
          point.y += (leader.y - point.y) * flow;
          leader = point;
        }
        size.w += (goal.w - size.w) * morph;
        size.h += (goal.h - size.h) * morph;
        size.hole += (goal.hole - size.hole) * morph;
        size.tail += (goal.tail - size.tail) * morph;

        // A loose spring chases the stretch and overshoots, which is the jiggle on stopping
        // Measured to the furthest point, as a quick turn can fold the tail back on itself
        length = Math.max(...trail.map((point) => Math.hypot(head.x - point.x, head.y - point.y)));
        stretch = Math.tanh(length / MAX_TAIL);
        wobbleSpeed += ((stretch - wobble) * 620 - wobbleSpeed * 13) * step;
        wobble += wobbleSpeed * step;
      }

      if (length > 1) angle = Math.atan2(head.y - tip.y, head.x - tip.x);

      // The head gives up some of its volume to the tail
      const shrink = 1 - 0.06 * stretch * size.tail;
      const w = size.w * shrink;
      const h = size.h * shrink;
      const reach = length > 0.01 ? (MAX_TAIL * stretch * size.tail) / length : 0;

      const center = BOX / 2;
      let path = roundedRect(center, center, w, h);
      let previous: Point = { x: center, y: center };
      let previousRadius = Math.min(w, h);
      const circles = [{ ...previous, r: previousRadius }];
      // The tail leaves the head at its full width and converges towards the tip. A short tail stays nearly as thick as the
      // head (an egg shape) and only narrows to a droplet's tip as it stretches.
      const gaps = trail.map((point, i) => {
        const before = i ? trail[i - 1] : head;
        return Math.hypot(point.x - before.x, point.y - before.y);
      });
      const total = gaps.reduce((sum, gap) => sum + gap, 0) || 1;
      const taper = (1 - TIP) * stretch * size.tail;
      let along = 0;
      trail.forEach((point, i) => {
        along += gaps[i] / total;
        const next = { x: center + (point.x - head.x) * reach, y: center + (point.y - head.y) * reach };
        const radius = Math.min(w, h) * (1 - taper * along ** 1.25);
        path += roundedRect(next.x, next.y, radius, radius) + bridge(previous, previousRadius, next, radius);
        circles.push({ ...next, r: radius });
        previous = next;
        previousRadius = radius;
      });
      if (size.hole > 0.5) path = ring(circles, size.hole * shrink);
      dot.style.clipPath = `path("${path}")`;

      const jiggle = calm ? 0 : Math.max(-0.24, Math.min(0.1, (wobble - stretch) * 0.6 * size.tail));
      mover.style.transform =
        `translate3d(${head.x}px, ${head.y}px, 0) rotate(${angle}rad) ` +
        `scale(${1 + jiggle}, ${1 - jiggle * 0.8}) rotate(${-angle}rad)`;

      const settled =
        Math.hypot(target.x - head.x, target.y - head.y) < 0.1 &&
        length < 0.1 &&
        Math.abs(wobble) < 0.004 &&
        Math.abs(wobbleSpeed) < 0.05 &&
        Math.abs(goal.w - size.w) + Math.abs(goal.h - size.h) + Math.abs(goal.hole - size.hole) < 0.05;
      frame = settled ? 0 : requestAnimationFrame(render);
    };

    const show = (next: boolean) => {
      visible = next;
      dot.dataset.visible = String(next);
    };

    const matchShape = (element: Element | null) => {
      shape = element?.closest(TEXT_FIELD) ? "text" : element?.closest(INTERACTIVE) ? "link" : "dot";
      if (!frame) {
        lastTime = performance.now();
        frame = requestAnimationFrame(render);
      }
    };

    const onMove = (event: PointerEvent) => {
      if (event.pointerType !== "mouse") return;
      const element = event.target instanceof Element ? event.target : null;

      target.x = event.clientX;
      target.y = event.clientY;
      if (!visible) {
        // Appear at the mouse instead of flying in from the last known spot
        for (const point of [head, ...trail]) {
          point.x = target.x;
          point.y = target.y;
        }
        root.classList.add("dot-cursor");
        show(true);
      }

      matchShape(element);
    };

    // Also fires when something opens or closes under a mouse that is not moving
    const onOver = (event: PointerEvent) => {
      if (event.pointerType !== "mouse" || !(event.target instanceof Element)) return;
      // Embedded pages (the CV viewer) keep their own pointer
      if (event.target.matches("iframe, object, embed")) show(false);
      else matchShape(event.target);
    };
    const onLeave = () => show(false);
    const onDown = () => { dot.dataset.pressed = "true"; };
    const onUp = () => { dot.dataset.pressed = "false"; };

    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerover", onOver, { passive: true });
    window.addEventListener("pointerdown", onDown, { passive: true });
    window.addEventListener("pointerup", onUp, { passive: true });
    window.addEventListener("blur", onLeave);
    root.addEventListener("mouseleave", onLeave);

    return () => {
      cancelAnimationFrame(frame);
      root.classList.remove("dot-cursor");
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerover", onOver);
      window.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("blur", onLeave);
      root.removeEventListener("mouseleave", onLeave);
    };
  }, []);

  return (
    <div ref={moverRef} aria-hidden="true" className="fixed top-0 left-0 z-[1000000] pointer-events-none will-change-transform">
      <div ref={dotRef} className="cursor-dot" data-visible="false" />
    </div>
  );
}
