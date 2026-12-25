"use client";

import { useState, useEffect, useRef } from "react";
import { useInView, useReducedMotion } from "framer-motion";

// The characters used for the scrambling effect
const CHARS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!@#$%^&*()_+-=[]{}|;:,.<>?";

/**
 * Text that unscrambles when it comes into view. The real text is in the page once, for screen
 * readers and search engines. The letters on screen are drawn with CSS, so they never repeat it.
 */
export default function DecryptText({
  text,
  className = "",
  decorative = false,
}: {
  text: string;
  className?: string;
  /** For extra layers of a heading that already has its text */
  decorative?: boolean;
}) {
  const [scrambledText, setScrambledText] = useState(text);
  const ref = useRef<HTMLSpanElement>(null);
  const prefersReducedMotion = useReducedMotion();

  // Triggers once when the element comes into the viewport
  const isInView = useInView(ref, { once: true, margin: "-10% 0px" });

  useEffect(() => {
    // Skip animation when animations are disabled
    if (prefersReducedMotion || !isInView) return;

    let iteration = 0;
    let interval: NodeJS.Timeout;

    const startDecrypt = () => {
      clearInterval(interval);

      // Runs every 30 milliseconds for a rapid, mechanical flicker
      interval = setInterval(() => {
        setScrambledText(
          text
            .split("")
            .map((letter, index) => {
              // Ignore spaces to keep word structure intact
              if (letter === " ") return " ";

              // Reveal the actual character if the iteration has passed its index
              if (index < iteration) {
                return text[index];
              }

              // Otherwise, show a random scrambling character
              return CHARS[Math.floor(Math.random() * CHARS.length)];
            })
            .join("")
        );

        // Stop the interval when the whole word is revealed
        if (iteration >= text.length) {
          clearInterval(interval);
        }

        // Increase iteration (lower number = slower reveal)
        iteration += 1 / 3;
      }, 30);
    };

    startDecrypt();

    return () => clearInterval(interval);
  }, [text, isInView, prefersReducedMotion]);

  // Derived: when animations are disabled (or not yet in view), always show the real text.
  const displayText = prefersReducedMotion ? text : scrambledText;

  return (
    <span ref={ref} className={`inline-flex items-baseline ${className}`}>
      {!decorative && <span className="sr-only">{text}</span>}
      {text.split("").map((realChar, index) => {
        if (realChar === " ") {
          return (
            <span key={index} aria-hidden="true" data-char=" " className="inline-block whitespace-pre before:content-[attr(data-char)]" />
          );
        }

        const currentChar = displayText[index] || realChar;

        return (
          <span
            key={index}
            aria-hidden="true"
            className="relative inline-block align-baseline select-none"
          >
            {/* Ghost invisible element: locks the exact layout width of this character */}
            <span data-char={realChar} className="invisible opacity-0 pointer-events-none before:content-[attr(data-char)]" />

            {/* Scrambled element: absolute top-0 left-0 cannot affect container layout width */}
            <span data-char={currentChar} className="absolute top-0 left-0 whitespace-nowrap before:content-[attr(data-char)]" />
          </span>
        );
      })}
    </span>
  );
}
