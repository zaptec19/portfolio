"use client";

import { motion } from "framer-motion";
import { ArrowDownRight } from "lucide-react";
import Link from "next/link";
import RippleButton from "./animata/button/ripple-button";
import { useEffect, useState } from "react";
import type { Dictionary } from "@/dictionaries";

export default function CTA({ dict }: { dict: Dictionary["cta"] }) {
  const [isNeumorphic, setIsNeumorphic] = useState(false);
  const [isHovered, setIsHovered] = useState(false);

  useEffect(() => {
    const checkTheme = () => {
      setIsNeumorphic(document.documentElement.classList.contains("theme-neumorphic"));
    };
    checkTheme();

    const observer = new MutationObserver(checkTheme);
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });

    return () => observer.disconnect();
  }, []);

  const handleScroll = (e: React.MouseEvent<HTMLElement>) => {
    e.preventDefault();
    const contactSection = document.getElementById("contact");
    if (contactSection) {
      contactSection.scrollIntoView({ behavior: "smooth" });
      window.history.pushState(null, "", "/#contact");
    }
  };

  return (
    // Stacked (below xl), the top padding and gap are set so the quote sits roughly midway
    // between the project cards and the box, with the box a touch closer. Side by side, the section is about three quarters of the screen and centres.
    <section
      className={`relative w-full xl:min-h-[74dvh] flex flex-col items-center justify-center pt-[1.7rem] md:pt-8 lg:pt-[2.4rem] xl:pt-12 pb-16 xl:pb-10 px-6 md:px-12 lg:px-24 overflow-hidden border-t-8 border-b-8 border-black transition-colors duration-300 ${
        isNeumorphic ? "bg-white text-black" : "bg-black text-white"
      }`}
    >

      {/* --- LAYER 1: MECHANICAL ARROW BACKGROUND (z-0) --- */}
      <div
        className="absolute inset-0 z-0 pointer-events-none"
        style={{
          backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='100' height='100' viewBox='0 0 100 100'%3E%3Cg stroke='${isNeumorphic ? "%23a3b1c6" : "%23161616"}' stroke-width='6' fill='none' stroke-linecap='square' stroke-linejoin='miter'%3E%3Cline x1='25' y1='75' x2='72' y2='28' /%3E%3Cpolyline points='50,25 75,25 75,50' /%3E%3Cline x1='65' y1='5' x2='95' y2='35' /%3E%3C/g%3E%3C/svg%3E")`,
          backgroundSize: "100px 100px"
        }}
      ></div>

      {/* --- LAYER 2: CONTENT BOX (z-10) --- */}
      <div className="relative z-10 w-full max-w-[75rem] mx-auto flex flex-col xl:flex-row items-center justify-between gap-[5.25rem] md:gap-[6.5rem] xl:gap-16 pointer-events-none">

        {/* LEFT SIDE: The Quote */}
        <div className="flex-1 flex flex-col relative w-full">
          <div className="absolute -top-8 -left-2 md:-top-16 md:-left-8 text-current font-black text-[10rem] md:text-[18rem] leading-none opacity-5 pointer-events-none select-none">
            &ldquo;
          </div>
          <motion.blockquote
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className={`text-4xl sm:text-5xl md:text-6xl lg:text-[4.5rem] xl:text-7xl font-black uppercase tracking-tighter leading-none relative z-10 p-4 quote-backdrop ${
              isNeumorphic ? "bg-white/90 text-black" : "bg-black/90 text-white"
            }`}
          >
            &ldquo;{dict.quote}&rdquo;
          </motion.blockquote>

          <motion.div
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            viewport={{ once: true }}
            transition={{ delay: 0.3 }}
            className={`flex items-center gap-3 relative z-10 px-4 py-1 max-w-max quote-backdrop ${
              isNeumorphic ? "mt-2 bg-white/90 text-zinc-700" : "bg-black/90 text-zinc-300"
            }`}
          >
            {/* Thin dash and name share one colour, a step softer than the quote */}
            <span aria-hidden="true" className="block h-[3px] w-4 sm:w-6 md:w-7 shrink-0 bg-current" />
            <span className="text-xs sm:text-base md:text-xl font-bold tracking-widest uppercase whitespace-nowrap pe-1">
              {dict.attribution}
            </span>
          </motion.div>
        </div>

        {/* RIGHT SIDE: The CTA Box */}
        <motion.div
          initial={{ opacity: 0, y: 40 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="w-full xl:w-[29.35rem] shrink-0"
        >
          <div className={`text-center flex flex-col items-center gap-6 pointer-events-auto w-full static-card-container ${
            isNeumorphic
              ? "brutalist-container bg-white text-black border-4 md:border-8 border-black brutalist-shadow p-8 md:p-12"
              : "brutalist-container-dark md:border-8 p-8 md:p-12"
          }`}>
            <h2 className="text-4xl md:text-5xl lg:text-6xl font-black uppercase tracking-tighter leading-none">
              {dict.title}
            </h2>
            <p className={`text-base md:text-lg lg:text-xl font-bold uppercase ${
              isNeumorphic ? "text-zinc-600" : "text-zinc-400"
            }`}>
              {dict.description}
            </p>
            <RippleButton
              as={Link}
              href="#contact"
              onClick={handleScroll}
              onHoverChange={setIsHovered}
              className={`group/btn relative inline-flex items-center justify-center px-8 py-4 text-lg md:text-xl font-black uppercase tracking-widest border-4 mt-4 ${
                isNeumorphic
                  ? "bg-black text-white border-black"
                  : "bg-white text-black border-white"
              }`}
            >
              <span>{dict.button}</span>
              <ArrowDownRight className={`ms-3 w-6 h-6 transition-transform ${isHovered ? "[animation:arrow-snap-sequence_0.8s_ease-in-out_forwards]" : ""}`} />
            </RippleButton>
          </div>
        </motion.div>

      </div>

    </section>
  );
}
