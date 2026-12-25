"use client";

import { ArrowLeft, LayoutTemplate, Database, Server, Wrench, Workflow, PenTool, Cpu, Cloud, FlaskConical, GitBranch, Brain, Bot } from "lucide-react";
import Link from "next/link";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { motion, useReducedMotion, useScroll, useTransform, useMotionValue } from "framer-motion";
import type { Dictionary } from "@/dictionaries";
import AudioPlayer from "@/components/AudioPlayer";
import DecryptText from "@/components/DecryptText";
import { useNeumorphicTheme } from "@/hooks/useNeumorphicTheme";
import Footer from "@/components/Footer";
import CarouselSection from "@/components/ui/CarouselSection";
import { AnimatedTimeline } from "@/components/animata/progress/animatedtimeline";
import { MorphingText } from "@/components/ui/morphing-text";
import { cycleAboutImage, getAboutImageIndex } from "@/utils/aboutImage";

const BACKGROUND_INTERVAL_MS = 10000;

function EducationIcon({ size = 40, className = "" }: { size?: number; className?: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 256 256"
      width={size}
      height={size}
      className={className}
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth="16"
    >
      <rect width="256" height="256" fill="none" stroke="none" />
      <line x1="32" y1="64" x2="32" y2="144" />
      <path d="M56,216c15.7-24.08,41.11-40,72-40s56.3,15.92,72,40" />
      <polygon points="224 64 128 96 32 64 128 32 224 64" />
      <path d="M169.34,82.22a56,56,0,1,1-82.68,0" />
    </svg>
  );
}

function ClearancesIcon({ size = 40, className = "" }: { size?: number; className?: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 256 256"
      width={size}
      height={size}
      className={className}
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth="16"
    >
      <rect width="256" height="256" fill="none" stroke="none" />
      <line x1="72" y1="136" x2="120" y2="136" />
      <line x1="72" y1="104" x2="120" y2="104" />
      <circle cx="196" cy="124" r="44" />
      <path d="M168,192H40a8,8,0,0,1-8-8V56a8,8,0,0,1,8-8H216a8,8,0,0,1,8,8V90.06" />
      <polyline points="168 157.94 168 224 196 208 224 224 224 157.94" />
    </svg>
  );
}

function CategoryIconMorph({
  icon: DefaultIcon,
  hoverIcon: HoverIcon,
  isHovered,
  isNeumorphic
}: {
  icon: React.ComponentType<{ size?: number; className?: string }>;
  hoverIcon: React.ComponentType<{ size?: number; className?: string }>;
  isHovered: boolean;
  isNeumorphic: boolean;
}) {
  return (
    <div
      className={`relative w-9 h-9 flex items-center justify-center p-1.5 border-2 transition-all duration-300 ${
        isNeumorphic
          ? "border-transparent text-black rounded-lg shadow-[inset_2px_2px_5px_rgba(163,177,198,0.5),_inset_-2px_-2px_5px_rgba(255,255,255,0.7)]"
          : "border-white text-white bg-white/10"
      }`}
    >
      {/* Default Icon */}
      <div
        className={`transition-all duration-300 transform ${
          isHovered
            ? "opacity-0 scale-50 rotate-90 pointer-events-none absolute"
            : "opacity-100 scale-100 rotate-0"
        }`}
      >
        <DefaultIcon size={22} />
      </div>

      {/* Hover Morph Icon */}
      <div
        className={`transition-all duration-300 transform ${
          isHovered
            ? "opacity-100 scale-100 rotate-0"
            : "opacity-0 scale-50 -rotate-90 pointer-events-none absolute"
        }`}
      >
        <HoverIcon size={22} />
      </div>
    </div>
  );
}

type SkillItem = Dictionary["about"]["stack"][number]["items"][number];

/**
 * Sizes itself by its text: half a row if the text fits, otherwise a full row.
 * A label left without a neighbour also fills its row.
 */
function SkillKeycap({ item, color, empty, isNeumorphic }: { item: SkillItem; color: string; empty: string; isNeumorphic: boolean }) {
  const [isHovered, setIsHovered] = useState(false);
  const showRole = isHovered && Boolean(item.role);
  const name = item.name || empty;
  const [imgError, setImgError] = useState(false);

  return (
    <a
      href={item.url || undefined}
      target="_blank"
      rel="noopener noreferrer"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      className={`group/keycap relative flex grow shrink basis-[calc(50%-0.25rem)] min-w-fit max-w-full min-h-9.5 rounded-none transition-all duration-200 select-none overflow-hidden ${
        isNeumorphic
          ? isHovered
            ? "bg-[#d1d9e6] text-[#1e293b]"
            : "bg-[#e0e5ec] text-black"
          : isHovered
            ? "border-2 border-white bg-white text-black"
            : "border-2 border-white/80 bg-zinc-950 text-white"
      }`}
      title={[name, item.role].filter(Boolean).join(" // ")}
    >
      <div className="w-full flex items-center justify-between px-2 sm:px-2.5 py-1 relative">
        {/* Left: Brand Color Dot Indicator */}
        <span
          className="w-2 h-2 rounded-full shrink-0 shadow-sm"
          style={{ backgroundColor: color }}
        />

        {/* Center Content: Name vs Role Swap */}
        <div className="flex-1 mx-1.5 relative flex items-center justify-center text-center text-balance">
          <span
            className={`font-mono font-black uppercase leading-tight tracking-tight transition-all duration-200 transform ${
              name.length > 25 ? "text-[10.5px]" : "text-[11.5px]"
            } ${
              showRole
                ? "opacity-0 -translate-y-4 pointer-events-none"
                : "opacity-100 translate-y-0"
            }`}
          >
            {name}
          </span>

          <span
            className={`absolute font-mono font-bold text-[9px] sm:text-[9.5px] uppercase tracking-tight transition-all duration-200 transform whitespace-nowrap px-0.5 ${
              showRole
                ? "opacity-100 translate-y-0"
                : "opacity-0 translate-y-4 pointer-events-none"
            }`}
          >
            {item.role}
          </span>
        </div>

        {/* Right: Authentic Brand Vector Logo */}
        {item.icon && !imgError ? (
          <Image
            src={item.icon}
            alt=""
            width={16}
            height={16}
            onError={() => setImgError(true)}
            className="w-4.5 h-4.5 shrink-0 object-contain"
          />
        ) : (
          <span
            className="w-2 h-2 rounded-full shrink-0"
            style={{ backgroundColor: color }}
          />
        )}
      </div>
    </a>
  );
}

// Icons and dot colours for the six skill cards, in order
const CARD_STYLES = [
  { icon: Wrench, hoverIcon: FlaskConical, color: "#61dafb" },
  { icon: Server, hoverIcon: Cloud, color: "#f8981d" },
  { icon: Database, hoverIcon: Cpu, color: "#47a248" },
  { icon: LayoutTemplate, hoverIcon: PenTool, color: "#ff6c37" },
  { icon: Workflow, hoverIcon: GitBranch, color: "#e01e5a" },
  { icon: Brain, hoverIcon: Bot, color: "#8b5cf6" },
];

export default function AboutClient({
  dict,
  quote,
  footerDict,
  empty,
}: {
  dict: Dictionary["about"];
  quote: Pick<Dictionary["cta"], "quote" | "attribution">;
  footerDict: Dictionary["footer"];
  empty: string;
}) {
  const [isSummaryCardHovered, setIsSummaryCardHovered] = useState(false);
  const [isSkillsCardHovered, setIsSkillsCardHovered] = useState(false);
  const [hoveredCardIndex, setHoveredCardIndex] = useState<number | null>(null);
  const isNeumorphic = useNeumorphicTheme();
  const [imageIndex, setImageIndex] = useState(1);
  // The first background loads with the page, the rest right after it
  const [loadAllImages, setLoadAllImages] = useState(false);
  const prefersReducedMotion = useReducedMotion();

  useEffect(() => {
    const handleCycle = () => {
      setImageIndex(getAboutImageIndex());
    };

    // Read after mount, so the first render matches the server
    const frame = requestAnimationFrame(() => {
      handleCycle();
      setLoadAllImages(true);
    });
    window.addEventListener("cycle-about-image", handleCycle);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("cycle-about-image", handleCycle);
    };
  }, []);

  // Move to the next background every 10 seconds. Changing it by hand restarts the wait,
  // and it stays still for anyone who has "reduce motion" on in their device settings.
  useEffect(() => {
    if (prefersReducedMotion) return;
    const timer = setTimeout(cycleAboutImage, BACKGROUND_INTERVAL_MS);
    return () => clearTimeout(timer);
  }, [imageIndex, prefersReducedMotion]);

  // --- FRAMER MOTION CLIP-PATH SETUP ---
  const { scrollY } = useScroll();

  // Where the reveal starts and ends, in px scrolled. Measured from the section, so it suits any screen size.
  const headerRef = useRef<HTMLDivElement>(null);
  const clipStartScroll = useMotionValue(0);
  const clipEndScroll = useMotionValue(1);
  const parallaxEndScroll = useMotionValue(600);

  useEffect(() => {
    const header = headerRef.current;
    if (!header) return;

    const measure = () => {
      const height = header.offsetHeight;
      const viewport = window.innerHeight;
      // Finish just before the section leaves the screen.
      const end = height - viewport * 0.05;
      // Wait until the bottom of the Education and Experience boxes is in view and has
      // moved a further 28% of the screen up, so there is time to read them first.
      // Always leave 250px for the effect itself, for very tall screens.
      const boxesInView = Math.max(height - viewport, 0);
      clipStartScroll.set(Math.min(boxesInView + viewport * 0.28, end - 250));
      clipEndScroll.set(end);
      parallaxEndScroll.set(height);
    };

    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(header);
    window.addEventListener("resize", measure);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, [clipStartScroll, clipEndScroll, parallaxEndScroll]);

  // Helper to calculate progress between start and end
  const getProgress = (y: number, start: number, end: number) => {
    const range = end - start;
    if (range <= 0) return 0;
    return Math.min(Math.max((y - start) / range, 0), 1);
  };

  // 1. Animates the parallax clipping mask for the image (from bottom up).
  const imageBottomInset = useTransform(scrollY, (y) => {
    return getProgress(y, clipStartScroll.get(), clipEndScroll.get()) * 115;
  });
  const clipPathImage = useTransform(imageBottomInset, (val) => `inset(0% 0% ${val}% 0%)`);

  // 2. Animates the exact inverse clipping mask for the backdrop-filter!
  const filterTopInset = useTransform(scrollY, (y) => {
    const progress = getProgress(y, clipStartScroll.get(), clipEndScroll.get());
    return 100 - (progress * 115);
  });
  const clipPathFilter = useTransform(filterTopInset, (val) => `inset(${val}% 0% 0% 0%)`);

  // 3. Parallax effect specifically for the background image inside the mask.
  const imageY = useTransform(scrollY, (y) => {
    // Parallax can start from 0 for a continuous smooth background scroll
    const progress = getProgress(y, 0, parallaxEndScroll.get());
    return progress * -40;
  });

  // Fix the refresh scroll-creep
  useEffect(() => {
    // Tell the browser to turn off its automatic scroll memory
    if ('scrollRestoration' in history) {
      history.scrollRestoration = 'manual';
    }
  }, []);

  const stack = dict.stack.map((group, i) => ({ ...group, ...CARD_STYLES[i % CARD_STYLES.length] }));

  const timelineStyles = {
    lineColor: isNeumorphic ? "#a3b1c6" : "#d1d5db",
    activeLineColor: isNeumorphic ? "#1e293b" : "#000000",
    dotColor: isNeumorphic ? "#a3b1c6" : "#d1d5db",
    activeDotColor: isNeumorphic ? "#1e293b" : "#000000",
    dotSize: "1rem",
    titleColor: "inherit",
    activeTitleColor: "inherit",
    descriptionColor: "inherit",
    dateColor: "inherit",
  };

  // Same line and dots on the black Education box
  const darkTimelineColors = {
    lineColor: "#52525b",
    activeLineColor: "#ffffff",
    dotColor: "#a1a1aa",
    activeDotColor: "#ffffff",
    dotFill: "#000000",
  };



  const topContent = (
    <>
      {/* --- HEADER --- */}
      <div className="animate-slide-up max-w-7xl mx-auto mb-8 md:mb-10 flex flex-col md:flex-row md:items-end justify-between gap-12 md:gap-6">
        {/* LEFT SIDE: Title & Back Button */}
        <div>
          <Link href="/" className="inline-flex items-center gap-2 text-xl font-bold uppercase mb-6 bg-white text-black hover:bg-black hover:text-white px-3 py-1 border-4 border-transparent hover:border-black transition-all">
            <ArrowLeft size={24} /> {dict.returnGrid}
          </Link>
          <h1 className="text-6xl md:text-8xl font-black uppercase tracking-tighter leading-none flex flex-wrap items-baseline gap-4 text-white about-title">
            <DecryptText text={dict.about} />{" "}
            <span className="relative inline-block align-baseline transform -skew-x-2">
              {/* Bottom Layer: Solid white text, unclipped, overflows naturally as white text against dark page bg */}
              <span className="absolute inset-0 text-white px-4 z-0 pointer-events-none flex items-center" aria-hidden="true">
                <DecryptText text={dict.me} decorative />
              </span>

              {/* Top Layer: White bg, black text, clipped to padding box */}
              <span className="absolute inset-0 bg-white text-black px-4 z-10 overflow-hidden flex items-center">
                <DecryptText text={dict.me} />
              </span>

              {/* Structural Layer: Invisible, sets wrapper dimensions */}
              <span className="relative invisible px-4 z-[-1] pointer-events-none flex items-center" aria-hidden="true">
                <DecryptText text={dict.me} decorative />
              </span>
            </span>
          </h1>
        </div>

        {/* RIGHT SIDE: The Music Player */}
        <div className="w-full md:w-auto shrink-0 relative z-10">
          <AudioPlayer dict={dict.player} />
        </div>
      </div>

      {/* Sized naturally to the content to end right below the cards */}
      <div className="max-w-7xl mx-auto flex flex-col gap-8 md:gap-10 relative z-10">

        {/* --- EDUCATION & CERTS ROW --- */}
        <div className="animate-slide-up-delay-1 grid grid-cols-1 lg:grid-cols-2 gap-12">

          <section className={`brutalist-container lg:!pb-[4.25rem] flex flex-col justify-between education-card ${
            isNeumorphic
              ? ""
              : "!bg-black !text-white brutalist-container-dark"
          }`}>
            <div>
              <div className={`flex items-center gap-4 border-b-4 pb-4 mb-6 transition-all duration-300 ${
                isNeumorphic ? "border-[#a3b1c6]" : "border-white"
              }`}>
                <EducationIcon size={40} />
                <h2 className="text-4xl font-black uppercase">{dict.education}</h2>
              </div>
              <AnimatedTimeline
                events={dict.educationList.map((entry, i) => ({ id: String(i), title: entry.school }))}
                styles={isNeumorphic ? timelineStyles : { ...timelineStyles, ...darkTimelineColors }}
                className="py-0 my-0"
                itemClassName="mb-6"
                reverseDirection={true}
                customEventRender={({ id }) => {
                  const { school, logo, degree, description } = dict.educationList[Number(id)];
                  return (
                    <>
                      {school && (
                        <div className="flex items-center gap-3 mb-2">
                          {logo && (
                            <Image src={logo} alt="" width={36} height={36} className="w-8 h-8 sm:w-9 sm:h-9 object-contain shrink-0" priority />
                          )}
                          <h3 className="text-3xl font-bold uppercase leading-tight">{school}</h3>
                        </div>
                      )}
                      {degree && <p className="education-degree text-xl font-bold uppercase">{degree}</p>}
                      {description && <p className="text-lg md:text-xl font-medium leading-relaxed md:pt-1">{description}</p>}
                    </>
                  );
                }}
              />
            </div>
          </section>

          <section className={`brutalist-container lg:!pb-[4.25rem] flex flex-col text-black overflow-hidden ${
            isNeumorphic ? "" : "brutalist-shadow-dark"
          }`}>
            <div className={`flex items-center gap-4 border-b-4 pb-3 mb-4 transition-all duration-300 ${
              isNeumorphic ? "border-[#a3b1c6]" : "border-black"
            }`}>
              <ClearancesIcon size={40} />
              <h2 className="text-4xl font-black uppercase">{dict.clearances}</h2>
            </div>

            <AnimatedTimeline
              events={dict.timeline.map((role, i) => ({ id: String(i), ...role }))}
              styles={timelineStyles}
              className="py-0 my-0"
              itemClassName="mb-3"
              reverseDirection={true}
              customEventRender={({ title, organization, dates }) => (
                <div
                  className={`border-s-8 ps-4 pe-3 py-1 w-full text-left ${isNeumorphic ? "border-[#a3b1c6]" : "border-black"}`}
                >
                  <h3 className="text-xl font-black uppercase leading-tight">{title || empty}</h3>
                  <div className="flex flex-wrap items-center gap-x-3 mt-0.5">
                    <p className="text-base font-bold text-zinc-500 uppercase leading-tight">{organization || empty}</p>
                    <span className="text-base font-bold text-zinc-600 leading-tight whitespace-nowrap">{`// ${dates || empty}`}</span>
                  </div>
                </div>
              )}
            />
          </section>

        </div>
      </div>
    </>
  );

  const section1 = (
      <div ref={headerRef} className={`relative w-full ${isNeumorphic ? 'bg-[#e0e5ec]' : 'bg-white'}`}>

        {/* Inline SVG filter defs for the glass overlay */}
        <svg className="absolute w-0 h-0 overflow-hidden" aria-hidden="true">
          <defs>
            <filter id="about-glass-filter">
              <feTurbulence type="fractalNoise" baseFrequency="0.12 0.12" numOctaves="1" result="warp" />
              <feDisplacementMap xChannelSelector="R" yChannelSelector="G" scale="15" in="SourceGraphic" in2="warp" />
            </filter>
          </defs>
        </svg>

        {/* Layer 1: Parallax image with clip-path */}
        <motion.div
          style={{ clipPath: clipPathImage }}
          className="absolute top-0 left-0 w-full h-full z-0 pointer-events-none"
        >
          {/* All backgrounds are stacked and fade into each other. They are decorative, so no alt text.
              They overlap over black, so the change dims softly without going fully black or flashing white. */}
          <motion.div style={{ y: imageY }} className="absolute -top-[5%] h-[110%] left-0 w-full bg-black">
            {dict.images.map((src, i) => (i === 0 || loadAllImages) && (
              <Image
                key={src}
                src={src}
                alt=""
                fill
                sizes="100vw"
                priority={i === 0}
                className={`object-cover object-center transition-opacity ease-in-out ${
                  i === imageIndex - 1 ? "opacity-100 duration-[2000ms] delay-[300ms]" : "opacity-0 duration-[1600ms]"
                }`}
              />
            ))}
          </motion.div>
          <div className="absolute -top-[5%] h-[110%] left-0 bg-black/30 w-full"></div>
        </motion.div>

        {/* Layer 2: Content */}
        <div className="relative z-10 px-6 md:px-12 lg:px-24 pt-36 md:pt-30 pb-6">
          {topContent}
        </div>

        {/* Layer 3: Inverted color filter overlay + Full-height glass distortion.
             It uses clipPathFilter to grow from the bottom as you scroll. */}
        <motion.div
          style={{ 
            clipPath: clipPathFilter,
            backdropFilter: 'invert(1) hue-rotate(180deg)'
          }}
          className="absolute top-0 left-0 w-full h-full z-20 pointer-events-none about-glass-overlay"
          aria-hidden="true"
        />
      </div>
  );


  const section2 = (
      <div className="relative w-full">
        {/* --- STAGE 1: SIMPLE PROGRESSIVE DRAWING (SINGLE WAVE) --- */}
        <svg className="absolute inset-0 w-full h-full pointer-events-none z-0" preserveAspectRatio="none" viewBox="0 0 1440 800" fill="none" aria-hidden="true">
          <path 
            d="M -100,400 Q 360,200 720,400 T 1540,400" 
            stroke={isNeumorphic ? "rgba(0, 0, 0, 0.18)" : "rgba(255, 255, 255, 0.22)"} 
            strokeWidth="3" 
            strokeLinecap="round"
          />
        </svg>
        <div className="w-full relative z-10 max-w-7xl mx-auto px-6 md:px-12 lg:px-24">
          <section className="animate-slide-up-delay-2">
            <div className="inline-block bg-black text-white px-6 py-2 mb-8 transform -skew-x-2">
              <MorphingText 
                texts={[dict.whoIAm, dict.summary]}
                className="text-4xl font-black uppercase tracking-widest text-white m-0 p-0"
                forceHover={isSummaryCardHovered}
              />
            </div>

            <div 
              onMouseEnter={() => setIsSummaryCardHovered(true)}
              onMouseLeave={() => setIsSummaryCardHovered(false)}
              className={`p-8 md:p-10 transition-all duration-300 hover:!transform-none ${
                isNeumorphic 
                  ? "brutalist-container bg-white text-black static-card-container" 
                  : "brutalist-container-dark !shadow-[8px_8px_0px_0px_rgba(255,255,255,0.3)]"
              }`}>
              <div className="flex flex-col gap-6 text-lg md:text-xl font-medium leading-relaxed">
                <p>
                  {(() => {
                    const text = dict.intro;
                    const first = text.charAt(0);
                    const rest = text.slice(1);
                    return (
                      <>
                        <span
                          className="drop-cap-first select-none"
                          aria-hidden="true"
                          style={{ color: isNeumorphic ? "#111" : "#fff" }}
                        >
                          {first}
                        </span>
                        <span className="sr-only">{first}</span>
                        {rest}
                      </>
                    );
                  })()}
                </p>
                <p style={{ clear: "both" }}>
                  &ldquo;{quote.quote}&rdquo; — {quote.attribution}. {dict.bioP1}
                </p>
                <p>
                  {dict.bioP2}
                </p>
              </div>

            </div>
          </section>
        </div>
      </div>
  );

  const section3 = (
      <div className="relative w-full py-6 md:py-8">
        {/* --- STAGE 2: STRUCTURED PROGRESSIVE DRAWING (DOUBLE WAVES) --- */}
        <svg className="absolute inset-0 w-full h-full pointer-events-none z-0" preserveAspectRatio="none" viewBox="0 0 1440 800" fill="none" aria-hidden="true">
          <path 
            d="M -100,300 C 300,100 600,600 1000,200 T 1540,500" 
            stroke={isNeumorphic ? "rgba(0, 0, 0, 0.16)" : "rgba(255, 255, 255, 0.20)"} 
            strokeWidth="3" 
            strokeLinecap="round"
          />
          <path 
            d="M -100,500 C 400,700 700,200 1100,600 T 1540,300" 
            stroke={isNeumorphic ? "rgba(0, 0, 0, 0.10)" : "rgba(255, 255, 255, 0.12)"} 
            strokeWidth="2" 
            strokeDasharray="8,8"
            strokeLinecap="round"
          />
        </svg>
        <div className="w-full relative z-10 max-w-[85rem] mx-auto px-4 sm:px-6 md:px-8 py-4">
          <section className="animate-slide-up-delay-2">
            <div className="inline-block bg-black text-white px-5 py-1.5 mb-6 transform -skew-x-2">
              <MorphingText 
                texts={[dict.techArsenal, dict.skills]}
                className="text-3xl md:text-4xl font-black uppercase tracking-widest text-white m-0 p-0"
                forceHover={isSkillsCardHovered}
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
              {stack.map((category, index) => (
                <div
                  key={index}
                  onMouseEnter={() => {
                    setIsSkillsCardHovered(true);
                    setHoveredCardIndex(index);
                  }}
                  onMouseLeave={() => {
                    setIsSkillsCardHovered(false);
                    setHoveredCardIndex(null);
                  }}
                  className={`group transition-all duration-300 flex flex-col justify-between p-3.5 sm:p-4 ${
                    isNeumorphic
                      ? "brutalist-container hover:!bg-[#d1d9e6] hover:!text-[#1e293b] hover:!translate-x-1 hover:!translate-y-1 hover:!shadow-none"
                      : "brutalist-container-dark hover:!translate-x-1 hover:!translate-y-1 hover:!shadow-none"
                  }`}
                >
                  <div>
                    <div className={`flex items-center gap-3 border-b-2 pb-2.5 mb-3 transition-all duration-300 ${
                      isNeumorphic ? "border-[#a3b1c6]" : "border-white/30"
                    }`}>
                      <CategoryIconMorph
                        icon={category.icon}
                        hoverIcon={category.hoverIcon}
                        isHovered={hoveredCardIndex === index}
                        isNeumorphic={isNeumorphic}
                      />
                      <h3 className="text-sm sm:text-base font-black uppercase tracking-tight leading-tight">
                        {category.title || empty}
                      </h3>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      {category.items.map((item, i) => (
                        <SkillKeycap key={i} item={item} color={category.color} empty={empty} isNeumorphic={isNeumorphic} />
                      ))}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>
      </div>
  );

  return (
    <main className={`min-h-screen flex flex-col overflow-x-hidden transition-colors duration-300 ${
      isNeumorphic ? "bg-[#e0e5ec]" : "bg-black text-white"
    }`}>
      <div className="flex-grow flex flex-col">
        {section1}
        <div className="w-full flex flex-col gap-16 mt-8 mb-12 relative z-10">
          {section2}
          {section3}
        </div>
      </div>
      <CarouselSection footer={<Footer dict={footerDict} overlay={true} />} />
    </main>
  );
}
