// src/components/GlitchText.tsx
"use client";

import { useState, useRef, useEffect } from "react";

// Premium Brutalist / Cyberpunk Palette (high-contrast on both white and black backgrounds)
const COLORS = [
  "#38BDF8", // Light blue (Matches Ember Theme)
  "#00B0FF", // Vivid Electric Blue
  "#00E676", // Toxic/Neon Green
  "#BD00FF", // Synthwave Purple
  "#FF2A85", // Neon Rose/Pink
];

let colorIndex = 0;

/**
 * Letters that light up under the mouse. A heading made of several layers needs its text only once,
 * so the extra layers are "decorative": CSS draws their letters, and the page's text does not repeat.
 */
export default function GlitchText({ text, decorative = false }: { text: string; decorative?: boolean }) {
  const parts = text.split("");
  return (
    <>
      {parts.map((char, index) => (
        <HoverChar key={index} char={char === " " ? "\u00A0" : char} decorative={decorative} />
      ))}
    </>
  );
}

function HoverChar({ char, decorative }: { char: string; decorative: boolean }) {
  const [color, setColor] = useState<string | undefined>(undefined);
  const timeoutRef = useRef<NodeJS.Timeout | null>(null);
  const lastHoverRef = useRef<number>(0);

  const handleMouseEnter = () => {
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }
    const now = Date.now();
    if (now - lastHoverRef.current < 150) return; // Prevent repaint infinite render loops
    lastHoverRef.current = now;

    const nextColor = COLORS[colorIndex];
    colorIndex = (colorIndex + 1) % COLORS.length;
    setColor(nextColor);
  };

  const handleMouseLeave = () => {
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
    }
    timeoutRef.current = setTimeout(() => {
      setColor(undefined);
    }, 2000); // 2-second delay on mouse leave before snapping back
  };

  // Cleanup timeout on component unmount
  useEffect(() => {
    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
    };
  }, []);

  return (
    <span
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      style={{
        color: color || "inherit",
        // Instant color change on hover, smooth 0.1s transition when the JS timer clears it
        transition: color ? "none" : "color 0.1s ease",
      }}
      data-char={decorative ? char : undefined}
      className={`relative z-10 ${decorative ? "before:content-[attr(data-char)]" : ""}`}
    >
      {decorative ? null : char}
    </span>
  );
}
