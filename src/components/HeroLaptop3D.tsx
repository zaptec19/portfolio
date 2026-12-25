"use client";

import { useEffect, useRef, useState } from "react";
import { useEmberTheme } from "@/hooks/useEmberTheme";
import { useNeumorphicTheme } from "@/hooks/useNeumorphicTheme";
import type { LaptopFinish, LaptopScene } from "@/lib/laptop/engine";

const currentFinish = (): LaptopFinish => {
  const { classList } = document.documentElement;
  if (classList.contains("invert-theme")) return "black";
  return classList.contains("theme-color") ? "blue" : "silver";
};

/** The hero's background: a laptop that assembles itself, opens and waves once the loader is done. */
export default function HeroLaptop3D() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const labelsRef = useRef<SVGSVGElement>(null);
  const [ready, setReady] = useState(false);
  const isNeumorphic = useNeumorphicTheme();
  const isEmber = useEmberTheme();

  useEffect(() => {
    const canvas = canvasRef.current;
    const labels = labelsRef.current;
    if (!canvas || !labels) return;

    const html = document.documentElement;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let laptop: LaptopScene | undefined;
    let cancelled = false;

    // Begin only when the loader opens, so nobody misses the parts coming together
    const sync = () => {
      laptop?.setFinish(currentFinish());
      if (html.classList.contains("loader-exiting") || html.classList.contains("loader-complete")) laptop?.start();
    };
    const classes = new MutationObserver(sync);
    const onScreen = new IntersectionObserver(([entry]) => laptop?.setVisible(entry.isIntersecting));

    // Build it early in the loader countdown, so it is ready behind the doors
    const warmUp = setTimeout(async () => {
      const { createLaptopScene } = await import("@/lib/laptop/engine");
      if (cancelled) return;
      try {
        const text = canvas.closest("section")?.querySelector<HTMLElement>("[data-hero-text]");
        laptop = createLaptopScene(canvas, labels, still, () => text?.offsetTop ?? canvas.clientHeight / 2);
      } catch {
        return; // No WebGL: the hero still works without the laptop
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
      laptop?.dispose();
    };
  }, []);

  const lines = isNeumorphic ? "#475569" : "#ffffff";

  return (
    <div className="absolute inset-0 z-0 overflow-hidden pointer-events-none" aria-hidden="true">
      {/* Concentric circles behind the laptop */}
      <div
        className={`absolute inset-0 transition-opacity duration-300 ${isNeumorphic ? "opacity-[0.28]" : "opacity-[0.12]"}`}
        style={{
          backgroundImage: `repeating-radial-gradient(circle at 50% 50%, transparent 0, transparent 40px, ${lines} 40px, ${lines} 41.5px)`,
        }}
      />
      <div className={`absolute inset-0 transition-opacity duration-700 ${ready ? "opacity-100" : "opacity-0"}`}>
        <canvas ref={canvasRef} className="hero-laptop block w-full h-full" />
        <svg
          ref={labelsRef}
          className="absolute inset-0 w-full h-full font-mono text-[11px] uppercase tracking-wide"
          style={{ color: isNeumorphic ? "#374151" : isEmber ? "#12181F" : "#ffffff" }}
        />
      </div>
    </div>
  );
}
