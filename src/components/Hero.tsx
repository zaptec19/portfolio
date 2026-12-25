"use client";

import SplitText from "@/components/animata/text/split-text";
import GlitchText from "@/components/GlitchText";
import HeroLaptop3D from "@/components/HeroLaptop3D";
import LocationMapTooltip from "@/components/LocationMapTooltip";
import type { Dictionary } from "@/dictionaries";
import { useNeumorphicTheme } from "@/hooks/useNeumorphicTheme";

// --- HERO DESCRIPTION RENDERER ---
// Splits the description on its <br/> tags and wraps the country name with the map tooltip.
function HeroDescription({ dict, className }: { dict: Dictionary["hero"]; className: string }) {
  const lines = dict.description.split(/<br\s*\/?>/);
  const { word } = dict.map;

  return (
    <p className={className}>
      {lines.map((line, idx) => (
        <span key={idx}>
          {line.split(word).map((part, partIdx) => (
            <span key={partIdx}>
              {partIdx > 0 && (
                <LocationMapTooltip dict={dict.map}>
                  <span className="underline decoration-4 decoration-zinc-800 underline-offset-2 cursor-help">
                    {word}
                  </span>
                </LocationMapTooltip>
              )}
              {part}
            </span>
          ))}
          {idx < lines.length - 1 && <br />}
        </span>
      ))}
    </p>
  );
}

export default function Hero({ dict }: { dict: Dictionary["hero"] }) {
  const isNeumorphic = useNeumorphicTheme();

  return (
    // Added 'relative' to contain the absolute background
    <section id="hero" className="relative min-h-[100svh] flex flex-col justify-end lg:justify-center items-start px-6 md:px-12 lg:px-24 border-b-8 border-black pt-24 md:pt-28 pb-12 md:pb-16 lg:pb-11 overflow-hidden bg-black">

      {/* --- 3D LAPTOP THAT ASSEMBLES ITSELF, OPENS AND WAVES --- */}
      <HeroLaptop3D />

      {/* Added 'relative z-10' so the content sits above the 3D grid */}
      <div data-hero-text className="relative z-10 w-full max-w-[75rem] mx-auto">

        <div className="animate-slide-up relative z-10">

          <div className="flex items-center gap-4 mb-4 md:mb-6">
            <span className={`text-[clamp(0.65rem,3.8vw,1.25rem)] whitespace-nowrap font-bold uppercase tracking-widest border-b-4 pb-1 ${isNeumorphic ? "bg-[#e0e5ec] border-[#a3b1c6] text-[#4b5563]" : "text-white border-white bg-transparent"
              }`}>
              {dict.availability}
            </span>
          </div>

          {/* --- DESKTOP DESCRIPTION (Hidden on mobile) --- */}
          <HeroDescription
            dict={dict}
            className={`hidden md:block w-fit text-lg md:text-2xl font-bold max-w-2xl leading-snug -ms-2 ps-2 hero-subtitle-backdrop mb-6 ${
              isNeumorphic ? "text-[#2d3748]" : "text-white/80"
            }`}
          />

          <h1 className="text-[15vw] sm:text-6xl md:text-8xl lg:text-[7.5rem] xl:text-[9rem] font-black uppercase tracking-tighter leading-[0.85]">
            <SplitText text={dict.firstName} className="text-white hero-first-name z-10" />{" "}

            <br />

            <span className="inline-flex mt-4 md:mt-4 transform -skew-x-6 z-20 relative">
              {/* Bottom Layer: Solid white text, unclipped, overflows naturally against the black hero bg */}
              <span className="absolute inset-0 text-white px-2 sm:px-4 z-0 pointer-events-none flex items-center" aria-hidden="true">
                <GlitchText text={dict.lastName} decorative />
              </span>

              {/* Top Layer: White bg, black text, clipped to padding box */}
              <span className="absolute inset-0 bg-white text-black px-2 sm:px-4 z-10 overflow-hidden flex items-center">
                <GlitchText text={dict.lastName} />
              </span>

              {/* Structural Layer: Invisible, sets wrapper dimensions */}
              <span className="relative invisible px-2 sm:px-4 z-[-1] pointer-events-none flex items-center" aria-hidden="true">
                <GlitchText text={dict.lastName} decorative />
              </span>
            </span>
          </h1>

          {/* --- MOBILE DESCRIPTION (Hidden on desktop) --- */}
          <div className="block md:hidden mt-4">
            <div className={`w-12 h-1 mb-3 ${isNeumorphic ? "bg-zinc-400" : "bg-white/40"}`} />
            <HeroDescription
              dict={dict}
              className={`text-sm font-semibold leading-relaxed tracking-wide hero-subtitle-backdrop ${
                isNeumorphic ? "text-[#2d3748]" : "text-white/75"
              }`}
            />
          </div>
        </div>

      </div>
    </section>
  );
}
