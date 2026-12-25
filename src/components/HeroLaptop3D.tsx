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

/** A laptop that assembles itself, opens and waves once the loader is done. Clicking it takes it apart, or rebuilds it. */
export default function HeroLaptop3D() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const labelsRef = useRef<SVGSVGElement>(null);
  const laptopRef = useRef<LaptopScene | undefined>(undefined);
  const [ready, setReady] = useState(false);
  const [apart, setApart] = useState(false);
  const isNeumorphic = useNeumorphicTheme();
  const isEmber = useEmberTheme();

  useEffect(() => {
    const canvas = canvasRef.current;
    const labels = labelsRef.current;
    const hero = canvas?.closest("section");
    if (!canvas || !labels || !hero) return;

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

    // The text lies over the laptop, so listen on the whole hero and check what is under the pointer
    const onLaptop = (event: MouseEvent) =>
      !(event.target instanceof Element && event.target.closest("a, button, [role='button'], input, .cursor-help")) &&
      Boolean(laptop?.hits(event.clientX, event.clientY));
    let pressed = { x: 0, y: 0 };
    const onDown = (event: PointerEvent) => {
      pressed = { x: event.clientX, y: event.clientY };
    };
    const onClick = (event: MouseEvent) => {
      // Dragging across it, to select text for example, is not a click
      if (Math.hypot(event.clientX - pressed.x, event.clientY - pressed.y) > 8) return;
      if (laptop && onLaptop(event)) setApart(laptop.toggle());
    };
    // The site's cursor turns into a ring over anything with this class
    const onMove = (event: PointerEvent) => {
      if (event.pointerType === "mouse") hero.classList.toggle("cursor-pointer", onLaptop(event));
    };
    const onLeave = () => hero.classList.remove("cursor-pointer");
    hero.addEventListener("pointerdown", onDown, { passive: true });
    hero.addEventListener("click", onClick);
    hero.addEventListener("pointermove", onMove, { passive: true });
    hero.addEventListener("pointerleave", onLeave);

    // Build it early in the loader countdown, so it is ready behind the doors
    const warmUp = setTimeout(async () => {
      const { createLaptopScene } = await import("@/lib/laptop/engine");
      if (cancelled) return;
      try {
        const text = hero.querySelector<HTMLElement>("[data-hero-text]");
        laptop = createLaptopScene(canvas, labels, still, () => {
          const title = document.createRange();
          title.selectNodeContents(text?.querySelector("h1") ?? hero);
          return {
            top: text?.offsetTop ?? canvas.clientHeight / 2,
            right: title.getBoundingClientRect().right - hero.getBoundingClientRect().left,
          };
        });
      } catch {
        return; // No WebGL: the hero still works without the laptop
      }
      laptopRef.current = laptop;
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
      hero.removeEventListener("click", onClick);
      hero.removeEventListener("pointermove", onMove);
      hero.removeEventListener("pointerleave", onLeave);
      onLeave();
      laptop?.dispose();
      laptopRef.current = undefined;
    };
  }, []);

  const lines = isNeumorphic ? "#475569" : "#ffffff";

  return (
    <>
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
      {/* The same action for keyboards and screen readers. It only shows while focused. */}
      {ready && (
        <button
          type="button"
          onClick={() => laptopRef.current && setApart(laptopRef.current.toggle())}
          className="sr-only focus-visible:not-sr-only focus-visible:absolute focus-visible:bottom-6 focus-visible:right-6 focus-visible:z-20 focus-visible:bg-white focus-visible:text-black focus-visible:px-4 focus-visible:py-2 focus-visible:font-bold"
        >
          {apart ? "Put the laptop back together" : "Take the laptop apart"}
        </button>
      )}
    </>
  );
}
