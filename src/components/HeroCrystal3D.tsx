"use client";

import { useEffect, useRef, useState } from "react";
import { useNeumorphicTheme } from "@/hooks/useNeumorphicTheme";
import type { CrystalBackdrop, CrystalScene } from "@/lib/crystal/engine";

const currentBackdrop = (): CrystalBackdrop => {
  const { classList } = document.documentElement;
  if (classList.contains("theme-color")) return "sky";
  return classList.contains("invert-theme") || classList.contains("theme-neumorphic") ? "pale" : "dark";
};

/** The logo as a crystal bird. Its pieces fly together once the loader is done, and it can be turned by hand. */
export default function HeroCrystal3D() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [ready, setReady] = useState(false);
  const isNeumorphic = useNeumorphicTheme();

  useEffect(() => {
    const canvas = canvasRef.current;
    const hero = canvas?.closest("section");
    if (!canvas || !hero) return;

    const html = document.documentElement;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let crystal: CrystalScene | undefined;
    let cancelled = false;

    // Begin only when the loader opens, so nobody misses the pieces coming together
    const sync = () => {
      crystal?.setBackdrop(currentBackdrop());
      if (html.classList.contains("loader-exiting") || html.classList.contains("loader-complete")) crystal?.start();
    };
    const classes = new MutationObserver(sync);
    const onScreen = new IntersectionObserver(([entry]) => crystal?.setVisible(entry.isIntersecting));

    // The text lies over the crystal, so listen on the whole hero and check what is under the pointer
    const onCrystal = (event: MouseEvent) =>
      !(event.target instanceof Element && event.target.closest("a, button, [role='button'], input, .cursor-help")) &&
      Boolean(crystal?.hits(event.clientX, event.clientY));
    // Press and move to turn it. A press that hardly moves is a click, which spins it.
    let press: { id: number; x: number; y: number; moved: boolean } | undefined;
    const onDown = (event: PointerEvent) => {
      if (press || event.button !== 0 || !onCrystal(event)) return;
      press = { id: event.pointerId, x: event.clientX, y: event.clientY, moved: false };
      crystal?.grab(event.clientX, event.clientY);
    };
    const onMove = (event: PointerEvent) => {
      if (press?.id === event.pointerId) {
        press.moved ||= Math.hypot(event.clientX - press.x, event.clientY - press.y) > 6;
        crystal?.drag(event.clientX, event.clientY);
      } else if (event.pointerType === "mouse") {
        // The site's cursor turns into a ring over anything with this class
        hero.classList.toggle("cursor-pointer", onCrystal(event));
      }
    };
    const onUp = (event: PointerEvent) => {
      if (press?.id !== event.pointerId) return;
      const clicked = event.type === "pointerup" && !press.moved;
      press = undefined;
      crystal?.release();
      if (clicked && !still) crystal?.spin();
      // It may have been let go somewhere else
      hero.classList.toggle("cursor-pointer", event.pointerType === "mouse" && onCrystal(event));
    };
    // Turning it should not select the text beside it
    const onSelect = (event: Event) => {
      if (press) event.preventDefault();
    };
    const onLeave = () => {
      if (!press) hero.classList.remove("cursor-pointer");
    };
    // On touch screens, swiping sideways turns it while swiping up or down still scrolls the page
    hero.style.touchAction = "pan-y pinch-zoom";
    hero.addEventListener("pointerdown", onDown, { passive: true });
    hero.addEventListener("pointerleave", onLeave);
    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
    document.addEventListener("selectstart", onSelect);

    // Build it early in the loader countdown, so it is ready behind the doors
    const warmUp = setTimeout(async () => {
      const { createCrystalScene } = await import("@/lib/crystal/engine");
      if (cancelled) return;
      try {
        const text = hero.querySelector<HTMLElement>("[data-hero-text]");
        crystal = createCrystalScene(canvas, still, () => text?.offsetTop ?? canvas.clientHeight / 2);
      } catch {
        return; // No WebGL: the hero still works without the crystal
      }
      sync();
      classes.observe(html, { attributes: true, attributeFilter: ["class"] });
      onScreen.observe(canvas);
      setReady(true);
    }, html.classList.contains("loader-complete") ? 0 : 350);

    return () => {
      cancelled = true;
      clearTimeout(warmUp);
      classes.disconnect();
      onScreen.disconnect();
      hero.removeEventListener("pointerdown", onDown);
      hero.removeEventListener("pointerleave", onLeave);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
      document.removeEventListener("selectstart", onSelect);
      hero.classList.remove("cursor-pointer");
      hero.style.touchAction = "";
      crystal?.dispose();
    };
  }, []);

  const lines = isNeumorphic ? "#475569" : "#ffffff";

  return (
    <div className="absolute inset-0 z-0 overflow-hidden pointer-events-none" aria-hidden="true">
      {/* Concentric circles behind the crystal */}
      <div
        className={`absolute inset-0 transition-opacity duration-300 ${isNeumorphic ? "opacity-[0.28]" : "opacity-[0.12]"}`}
        style={{
          backgroundImage: `repeating-radial-gradient(circle at 50% 50%, transparent 0, transparent 40px, ${lines} 40px, ${lines} 41.5px)`,
        }}
      />
      <canvas
        ref={canvasRef}
        className={`hero-crystal block w-full h-full transition-opacity duration-700 ${ready ? "opacity-100" : "opacity-0"}`}
      />
    </div>
  );
}
