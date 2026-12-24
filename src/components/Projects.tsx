"use client";

import { ExternalLink, ArrowUp, ArrowDown, ChevronLeft, ChevronRight } from "lucide-react";
import React, { useCallback, useRef, useState } from "react";
import Image from "next/image";
import { motion, AnimatePresence } from "framer-motion";
import { playTick } from "@/utils/audio";
import { dict as siteDict, socialHref, type Dictionary, type Project } from "@/dictionaries";
import DecryptText from "@/components/DecryptText";
import ProjectModal, { measureCard, type CardOrigin } from "@/components/ProjectModal";
import { useNeumorphicTheme } from "@/hooks/useNeumorphicTheme";

// Custom inline SVG for Github with animated tail wag on hover
const GithubIcon = ({ size = 20 }: { size?: number }) => (
  <>
    <style dangerouslySetInnerHTML={{ __html: `
      @keyframes github-tail-wag {
        0%, 100% { transform: rotate(0deg); }
        15% { transform: rotate(-18deg); }
        30% { transform: rotate(12deg); }
        45% { transform: rotate(-12deg); }
        60% { transform: rotate(8deg); }
        75% { transform: rotate(-4deg); }
      }
      .github-tail {
        transform-origin: 9px 18px;
        transform-box: view-box;
        transition: transform 0.2s ease-in-out;
      }
      .group:hover .github-tail {
        animation: github-tail-wag 2s ease-in-out 1;
      }
    `}} />
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      style={{ overflow: "visible" }}
    >
      <path d="M15 22v-4a4.8 4.8 0 0 0-1-3.5c3 0 6-2 6-5.5.08-1.25-.27-2.48-1-3.5.28-1.15.28-2.35 0-3.5 0 0-1 0-3 1.5-2.64-.5-5.36-.5-8 0C6 2 5 2 5 2c-.3 1.15-.3 2.35 0 3.5A5.403 5.403 0 0 0 4 9c0 3.5 3 5.5 6 5.5-.39.49-.68 1.05-.85 1.65-.17.6-.22 1.23-.15 1.85v4" />
      <path d="M9 18c-4.51 2-5-2-7-2" className="github-tail" />
    </svg>
  </>
);

interface HoveredImageOverlayProps {
  cardIndex: number;
  hoveredIndex: number;
  imageSrc: string;
  isNeumorphic: boolean;
}

const HoveredImageOverlay = ({
  cardIndex,
  hoveredIndex,
  imageSrc,
  isNeumorphic,
}: HoveredImageOverlayProps) => {
  const colTarget = cardIndex % 2;
  const rowTarget = Math.floor(cardIndex / 2);
  const colSource = hoveredIndex % 2;
  const rowSource = Math.floor(hoveredIndex / 2);

  const deltaCol = colSource - colTarget;
  const deltaRow = rowSource - rowTarget;

  const startX = deltaCol === 0 ? "0%" : deltaCol > 0 ? "105%" : "-105%";
  const startY = deltaRow === 0 ? "0%" : deltaRow > 0 ? "105%" : "-105%";

  return (
    <motion.div
      initial={{
        x: startX,
        y: startY,
        scale: 0.35,
        opacity: 0,
      }}
      animate={{
        x: "0%",
        y: "0%",
        scale: 1,
        opacity: 1,
      }}
      exit={{
        x: startX,
        y: startY,
        scale: 0.35,
        opacity: 0,
      }}
      transition={{
        duration: 0.28,
        ease: [0.16, 1, 0.3, 1],
      }}
      className={`absolute inset-0 z-30 overflow-hidden pointer-events-none ${
        isNeumorphic ? "bg-white" : "bg-black"
      }`}
    >
      {imageSrc ? (
        <Image
          src={imageSrc}
          alt={siteDict.projects.previewAlt}
          fill
          sizes="(max-width: 1024px) 100vw, 50vw"
          className={`w-full h-full object-cover border-4 ${
            isNeumorphic ? "border-black" : "border-white"
          }`}
        />
      ) : (
        <div
          className={`w-full h-full flex items-center justify-center border-4 ${
            isNeumorphic ? "border-black bg-zinc-100" : "border-white bg-zinc-900"
          }`}
        >
          <span
            className={`font-black uppercase tracking-widest text-sm text-center px-4 ${
              isNeumorphic ? "text-zinc-400" : "text-zinc-600"
            }`}
          >
            {siteDict.projects.missingImage}
          </span>
        </div>
      )}
    </motion.div>
  );
};

type ProjectsDictionary = Dictionary["projects"];

const subtitleOf = (project: Project) => [project.subtitle, project.dates].filter(Boolean).join(" • ");

/** The working site and the page to read more, whichever of them exist. */
const webLinksOf = (project: Project, dict: ProjectsDictionary) =>
  [
    { href: project.live, label: dict.live },
    { href: project.demo, label: dict.demo },
  ].filter((link) => link.href && link.href !== "#");

interface ProjectLinksProps {
  project: Project;
  dict: ProjectsDictionary;
  isNeumorphic: boolean;
}

const ProjectLinks = ({ project, dict, isNeumorphic }: ProjectLinksProps) => {
  // Cleanly check if valid links exist (ignoring empty strings and "#" placeholders)
  const hasGithub = project.github && project.github !== "" && project.github !== "#";
  const webLinks = webLinksOf(project, dict);

  return (
    <>
      {hasGithub && (
        <a
          href={project.github}
          target="_blank"
          rel="noopener noreferrer"
          className={`pointer-events-auto group flex items-center gap-1.5 text-sm md:text-base font-bold uppercase px-3 py-1.5 transition-all duration-300 ease-in-out shrink-0 ${
            isNeumorphic
              ? "bg-[#e0e5ec] text-[#4b5563] rounded-xl border border-transparent shadow-[6px_6px_12px_rgba(163,177,198,0.6),_-6px_-6px_12px_rgba(255,255,255,0.5)] hover:bg-[#d1d9e6] hover:text-[#1e293b] hover:shadow-[8px_8px_16px_rgba(163,177,198,0.7),_-8px_-8px_16px_rgba(255,255,255,0.6)] active:shadow-[inset_4px_4px_8px_rgba(163,177,198,0.6),_inset_-4px_-4px_8px_rgba(255,255,255,0.5)]"
              : "border-2 border-white text-white hover:bg-white hover:text-black"
          }`}
        >
          <GithubIcon size={20} /> {dict.repo}
          <span className="sr-only">{dict.newTab}</span>
        </a>
      )}

      {webLinks.map(({ href, label }, i) => (
        <a
          key={href}
          href={href}
          target="_blank"
          rel="noopener noreferrer"
          className={`pointer-events-auto group flex items-center gap-1.5 text-sm md:text-base font-bold uppercase px-3 py-1.5 transition-all duration-300 ease-in-out shrink-0 ${
            isNeumorphic
              ? "bg-[#e0e5ec] text-[#4b5563] rounded-xl border border-transparent shadow-[6px_6px_12px_rgba(163,177,198,0.6),_-6px_-6px_12px_rgba(255,255,255,0.5)] hover:bg-[#d1d9e6] hover:text-[#1e293b] hover:shadow-[8px_8px_16px_rgba(163,177,198,0.7),_-8px_-8px_16px_rgba(255,255,255,0.6)] active:shadow-[inset_4px_4px_8px_rgba(163,177,198,0.6),_inset_-4px_-4px_8px_rgba(255,255,255,0.5)]"
              : "border-2 border-white text-white hover:bg-white hover:text-black"
          }`}
        >
          {i === 0 && (
            <svg
              className="w-3.5 h-3.5 me-1 shrink-0 overflow-visible"
              viewBox="0 0 16 16"
              fill="none"
              aria-hidden="true"
            >
              <circle
                cx="8"
                cy="8"
                r="7"
                className={`animate-ping opacity-60 ${
                  isNeumorphic ? "fill-black" : "fill-current"
                }`}
                style={{ transformOrigin: "8px 8px" }}
              />
              <circle
                cx="8"
                cy="8"
                r="3.5"
                className={isNeumorphic ? "fill-black" : "fill-current"}
              />
            </svg>
          )}
          {label} <ExternalLink size={16} className="group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
          <span className="sr-only">{dict.newTab}</span>
        </a>
      ))}

      {/* Fallback state when both links are missing */}
      {!hasGithub && webLinks.length === 0 && (
        <span className="text-sm md:text-base font-bold uppercase text-zinc-500 flex items-center cursor-not-allowed">
          {dict.offline}
        </span>
      )}
    </>
  );
};

interface ProjectCardProps {
  project: Project;
  dict: ProjectsDictionary;
  animate?: boolean;
  disableObserver?: boolean;
  isNeumorphic?: boolean;
  asHeading?: boolean;
  hoveredImages?: string[] | null;
  hoveredTitle?: string | null;
  cardIndex?: number;
  hoveredIndex?: number | null;
  onHover?: (images: string[], title: string, index: number) => void;
  onLeave?: () => void;
  isOpen?: boolean;
  onOpen?: (card: HTMLElement, byKeyboard: boolean) => void;
}

const ProjectCard = ({ 
  project, 
  dict, 
  animate = false, 
  disableObserver = false, 
  isNeumorphic = false, 
  asHeading = true,
  hoveredImages = null,
  hoveredTitle = null,
  cardIndex,
  hoveredIndex = null,
  onHover,
  onLeave,
  isOpen = false,
  onOpen
}: ProjectCardProps) => {
  const [isToggled, setIsToggled] = useState(false);
  const cardRef = useRef<HTMLDivElement>(null);

  const mainImage = project.images?.[0] || "";
  const title = project.title;
  const subtitle = subtitleOf(project);

  let otherImage = "";
  if (hoveredImages && hoveredIndex !== null && cardIndex !== undefined) {
    const imageIndex = cardIndex < hoveredIndex ? cardIndex : cardIndex - 1;
    otherImage = hoveredImages[imageIndex] || "";
  }

  const cardContent = (
    <div 
      ref={cardRef}
      // The expanded card stands in for this one while it is open
      style={isOpen ? { visibility: "hidden", transition: "none" } : undefined}
      className={`relative overflow-hidden group/card flex flex-col justify-between gap-3 lg:h-full lg:min-h-[17rem] lg:!pt-6 lg:!pb-4 w-full ${!disableObserver ? 'project-card' : ''} ${isToggled ? 'mobile-force-hover' : ''} ${
        isNeumorphic ? "brutalist-container bg-white border-black p-3" : "brutalist-container-dark p-3"
      }`}
      onMouseEnter={() => {
        if (window.innerWidth >= 1024) {
          onHover?.(project.images, title, cardIndex ?? 0);
        }
      }}
      onMouseLeave={() => {
        if (window.innerWidth >= 1024) {
          onLeave?.();
        }
      }}
    >
      {onOpen && (
        <button
          type="button"
          aria-haspopup="dialog"
          aria-label={dict.expand.replace("{title}", title)}
          // Pressing Enter or Space reports zero clicks
          onClick={(event) => cardRef.current && onOpen(cardRef.current, event.detail === 0)}
          className="absolute inset-0 z-10 cursor-pointer outline-none"
        />
      )}

      {/* OTHER CARD HOVERED IMAGE OVERLAY WITH ANIMATED FLY-OUT */}
      <AnimatePresence>
        {hoveredTitle && hoveredTitle !== title && hoveredIndex !== null && cardIndex !== undefined && (
          <HoveredImageOverlay
            cardIndex={cardIndex}
            hoveredIndex={hoveredIndex}
            imageSrc={otherImage}
            isNeumorphic={isNeumorphic}
          />
        )}
      </AnimatePresence>

      <div 
        className="relative flex-1 flex flex-col min-h-0 pb-1 max-lg:cursor-pointer justify-between overflow-hidden"
        onClick={() => {
          if (window.innerWidth < 1024 && disableObserver) {
            setIsToggled(!isToggled);
          }
        }}
      >

        {/* Default Content Block */}
        <div className="flex flex-col flex-1 min-h-0 justify-between">
          <div className="flex-1 min-h-0 flex flex-col justify-start">
            {asHeading ? (
              <h3 data-card-title className="w-fit text-lg sm:text-xl xl:text-2xl font-black uppercase mb-0.5 tracking-tight leading-none">
                {title}
              </h3>
            ) : (
              <div data-card-title className="w-fit text-lg sm:text-xl xl:text-2xl font-black uppercase mb-0.5 tracking-tight leading-none">
                {title}
              </div>
            )}

            {project.role && (
              <p className="mt-1.5 text-sm md:text-base font-bold leading-snug">{project.role}</p>
            )}

            {subtitle && (
              <p className={`${project.role ? "mt-0.5" : "mt-1.5"} text-xs sm:text-sm font-bold tracking-wide ${
                isNeumorphic ? "text-zinc-500" : "text-zinc-400"
              }`}>
                {subtitle}
              </p>
            )}

            {project.summary && (
              <p className={`mt-3 text-sm font-medium leading-snug text-pretty ${
                isNeumorphic ? "text-zinc-800" : "text-zinc-300"
              }`}>
                {project.summary}
              </p>
            )}

            {project.tech.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-1.5">
                {project.tech.map((tech) => (
                  <span
                    key={tech}
                    className={`px-2 py-1 text-[10px] xl:text-[11px] font-bold uppercase tracking-wide leading-none ${
                      isNeumorphic ? "bg-[#d1d9e6]/70 text-[#4b5563] rounded-md" : "bg-white text-black"
                    }`}
                  >
                    {tech}
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* INSTANT HOVER IMAGE OVERLAY (Mobile/CSS active state) */}
        <div className={`project-image-overlay hidden absolute inset-0 z-10 ${
          isNeumorphic ? "bg-white" : "bg-black"
        }`}>
          {mainImage ? (
            <Image
              src={mainImage}
              alt={title}
              fill
              sizes="(max-width: 1024px) 100vw, 50vw"
              className={`w-full h-full object-cover border-4 ${
                isNeumorphic ? "border-black" : "border-white"
              }`}
            />
          ) : (
            <div className={`w-full h-full border-4 flex items-center justify-center ${
              isNeumorphic ? "border-black bg-zinc-100" : "border-white bg-zinc-900"
            }`}>
              <span className={`font-black uppercase tracking-widest text-sm text-center px-4 ${
                isNeumorphic ? "text-zinc-400" : "text-zinc-600"
              }`}>{dict.missingImage}</span>
            </div>
          )}
        </div>


      </div>

      {/* The hint fades in on hover or keyboard focus, and always shows on screens that cannot hover */}
      <p className={`relative z-20 flex-none pointer-events-none text-center text-xs font-bold uppercase tracking-widest ${
        isNeumorphic ? "text-zinc-500" : "text-zinc-400"
      } ${
        onOpen
          ? "opacity-0 transition-opacity duration-300 group-hover/card:opacity-100 group-has-[:focus-visible]/card:opacity-100 [@media(hover:none)]:opacity-100"
          : ""
      }`}>
        {dict.clickHint}
      </p>
    </div>
  );

  if (animate) {
    return (
      <div className="animate-slide-up h-full w-full">
        {cardContent}
      </div>
    );
  }

  return cardContent;
};

interface PlaceholderCardProps {
  index: number;
  hoveredTitle: string | null;
  hoveredImages: string[] | null;
  hoveredIndex: number | null;
  isNeumorphic: boolean;
}

const PlaceholderCard = ({
  index,
  hoveredTitle,
  hoveredImages,
  hoveredIndex,
  isNeumorphic
}: PlaceholderCardProps) => {
  // Find the image for this slot from the hovered card's images
  let otherImage = "";
  if (hoveredImages && hoveredIndex !== null) {
    const imageIndex = index < hoveredIndex ? index : index - 1;
    otherImage = hoveredImages[imageIndex] || "";
  }

  return (
    <div className="animate-slide-up h-full w-full">
      <div 
        className={`relative overflow-hidden w-full h-full min-h-[17rem] ${
          isNeumorphic ? "brutalist-container bg-white border-black" : "brutalist-container-dark"
        }`}
      >
        <div className={`flex h-full items-center justify-center text-2xl font-black uppercase tracking-tight select-none ${
          isNeumorphic ? "text-zinc-500" : "text-zinc-400"
        }`}>
          {siteDict.projects.comingSoon}
        </div>

        <AnimatePresence>
          {hoveredTitle && hoveredIndex !== null && (
            <HoveredImageOverlay
              cardIndex={index}
              hoveredIndex={hoveredIndex}
              imageSrc={otherImage}
              isNeumorphic={isNeumorphic}
            />
          )}
        </AnimatePresence>
      </div>
    </div>
  );
};

interface MobileProjectCardProps {
  project: Project;
  dict: ProjectsDictionary;
  index: number;
  isExpanded: boolean;
  onToggle: () => void;
  isNeumorphic: boolean;
}

const MobileProjectCard = ({
  project,
  dict,
  index,
  isExpanded,
  onToggle,
  isNeumorphic,
}: MobileProjectCardProps) => {
  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const images = project.images && project.images.length > 0 ? project.images.filter(Boolean) : [];
  const totalImages = images.length;
  const currentImage = images[activeImageIndex] || "";
  const thumb = images[0] || "";
  const title = project.title;
  const subtitle = subtitleOf(project);

  const hasGithub = project.github && project.github !== "" && project.github !== "#";
  const webLinks = webLinksOf(project, dict);

  const nextImage = (e?: React.MouseEvent) => {
    e?.stopPropagation();
    if (totalImages <= 1) return;
    playTick();
    setActiveImageIndex((prev: number) => (prev + 1) % totalImages);
  };

  const prevImage = (e?: React.MouseEvent) => {
    e?.stopPropagation();
    if (totalImages <= 1) return;
    playTick();
    setActiveImageIndex((prev: number) => (prev - 1 + totalImages) % totalImages);
  };

  return (
    <div
      className={`relative w-full overflow-hidden transition-shadow duration-300 ${
        isNeumorphic
          ? `bg-white border-4 border-black ${isExpanded ? "shadow-[4px_4px_0px_0px_rgba(0,0,0,0.5)]" : ""}`
          : `bg-black border-4 border-white ${isExpanded ? "shadow-[4px_4px_0px_0px_rgba(255,255,255,0.3)]" : ""}`
      }`}
    >
      {/* ── Collapsed Header Row: tap to expand ── */}
      <button
        type="button"
        aria-expanded={isExpanded}
        onClick={onToggle}
        className={`w-full flex items-stretch gap-0 text-left cursor-pointer select-none ${
          isNeumorphic
            ? `transition-colors duration-200 ${isExpanded ? "bg-black text-white" : "bg-white text-black active:bg-zinc-100"}`
            : `transition-colors duration-200 ${isExpanded ? "bg-white text-black" : "bg-black text-white active:bg-zinc-900"}`
        }`}
      >
        {/* Thumbnail on left */}
        <div className="relative shrink-0 w-[84px] min-h-[84px]">
          {thumb ? (
            <Image
              src={thumb}
              alt={title}
              fill
              sizes="84px"
              className={`object-cover border-e-4 ${
                isNeumorphic
                  ? isExpanded ? "border-white" : "border-black"
                  : isExpanded ? "border-black" : "border-white"
              }`}
            />
          ) : (
            <div className={`absolute inset-0 flex items-center justify-center border-e-4 ${
              isNeumorphic ? "border-black bg-zinc-100" : "border-white bg-zinc-900"
            }`}>
              <span className="text-[8px] font-black uppercase tracking-wider text-center leading-tight px-1 opacity-40">
                {dict.noImage}
              </span>
            </div>
          )}

          {/* Index badge */}
          <span className={`absolute top-0.5 start-0.5 text-[9px] font-black tabular-nums px-1 leading-none py-0.5 ${
            isExpanded
              ? isNeumorphic ? "bg-white text-black" : "bg-black text-white"
              : isNeumorphic ? "bg-black text-white" : "bg-white text-black"
          }`}>
            {String(index + 1).padStart(2, "0")}
          </span>
        </div>

        {/* Title + Subtitle + Primary Tags */}
        <div className="flex-1 flex flex-col justify-center px-3 py-2 min-w-0">
          <span className="text-sm sm:text-base font-black uppercase tracking-tight leading-tight truncate">
            {title}
          </span>
          {project.role && (
            <span className="text-[11px] font-bold mt-0.5 leading-snug">{project.role}</span>
          )}
          {subtitle && (
            <span className={`text-[10px] font-bold mt-0.5 tracking-wide truncate ${
              isExpanded
                ? isNeumorphic ? "text-zinc-300" : "text-zinc-500"
                : isNeumorphic ? "text-zinc-500" : "text-zinc-400"
            }`}>
              {subtitle}
            </span>
          )}
          {project.summary && (
            <span className={`text-[11px] font-medium mt-1 leading-snug ${
              isExpanded
                ? isNeumorphic ? "text-zinc-300" : "text-zinc-600"
                : isNeumorphic ? "text-zinc-600" : "text-zinc-300"
            }`}>
              {project.summary}
            </span>
          )}
        </div>

        {/* Expand / Collapse Chevron indicator */}
        <div className={`flex items-center px-3 shrink-0 border-s-4 ${
          isExpanded
            ? isNeumorphic ? "border-white" : "border-black"
            : isNeumorphic ? "border-black" : "border-white"
        }`}>
          <motion.div
            animate={{ rotate: isExpanded ? 180 : 0 }}
            transition={{ duration: 0.22, ease: "easeInOut" }}
          >
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
              <path d="M3 6l5 5 5-5" stroke="currentColor" strokeWidth="2.5" strokeLinecap="square" strokeLinejoin="miter"/>
            </svg>
          </motion.div>
        </div>
      </button>

      {/* ── Expanded Detail Panel ── */}
      <AnimatePresence initial={false}>
        {isExpanded && (
          <motion.div
            key="expanded"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
            className="overflow-hidden"
          >
            <div className={`border-t-4 ${isNeumorphic ? "border-black" : "border-white"}`}>
              {/* Swipable Image Gallery */}
              {totalImages > 0 && (
                <div className="relative w-full aspect-video sm:aspect-[16/9] bg-zinc-950 overflow-hidden select-none touch-pan-y">
                  {/* Framer motion draggable image with key to trigger slide/fade transition on swipe */}
                  <motion.div
                    key={activeImageIndex}
                    drag="x"
                    dragConstraints={{ left: 0, right: 0 }}
                    dragElastic={0.25}
                    onDragEnd={(_e: unknown, { offset, velocity }: { offset: { x: number; y: number }; velocity: { x: number; y: number } }) => {
                      if (offset.x < -30 || velocity.x < -200) {
                        nextImage();
                      } else if (offset.x > 30 || velocity.x > 200) {
                        prevImage();
                      }
                    }}
                    initial={{ opacity: 0, scale: 0.97 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.97 }}
                    transition={{ duration: 0.2 }}
                    className="absolute inset-0 w-full h-full cursor-grab active:cursor-grabbing"
                  >
                    <Image
                      src={currentImage}
                      alt={`${title} ${activeImageIndex + 1}`}
                      fill
                      sizes="100vw"
                      className="object-cover object-top pointer-events-none"
                    />
                  </motion.div>

                  {/* Left / Right Tap Arrows (shown if multiple images) */}
                  {totalImages > 1 && (
                    <>
                      <button
                        type="button"
                        aria-label={dict.prevImage}
                        onClick={prevImage}
                        className={`absolute left-2.5 top-1/2 -translate-y-1/2 z-20 w-8 h-8 flex items-center justify-center border-2 transition-transform active:scale-90 ${
                          isNeumorphic
                            ? "bg-white text-black border-black shadow-[2px_2px_0px_0px_rgba(0,0,0,1)]"
                            : "bg-black text-white border-white shadow-[2px_2px_0px_0px_rgba(255,255,255,1)]"
                        }`}
                      >
                        <ChevronLeft size={18} strokeWidth={3} />
                      </button>

                      <button
                        type="button"
                        aria-label={dict.nextImage}
                        onClick={nextImage}
                        className={`absolute right-2.5 top-1/2 -translate-y-1/2 z-20 w-8 h-8 flex items-center justify-center border-2 transition-transform active:scale-90 ${
                          isNeumorphic
                            ? "bg-white text-black border-black shadow-[2px_2px_0px_0px_rgba(0,0,0,1)]"
                            : "bg-black text-white border-white shadow-[2px_2px_0px_0px_rgba(255,255,255,1)]"
                        }`}
                      >
                        <ChevronRight size={18} strokeWidth={3} />
                      </button>
                    </>
                  )}

                  {/* Top-Right Image Counter Badge */}
                  {totalImages > 1 && (
                    <div className={`absolute top-2 right-2 z-20 px-2 py-0.5 text-[10px] font-black uppercase tracking-wider border-2 ${
                      isNeumorphic
                        ? "bg-white text-black border-black"
                        : "bg-black text-white border-white"
                    }`}>
                      {activeImageIndex + 1} / {totalImages}
                    </div>
                  )}

                  {/* Multi-image interactive Dots Indicator */}
                  {totalImages > 1 && (
                    <div className="absolute bottom-2.5 left-1/2 -translate-x-1/2 z-20 flex items-center gap-1.5 px-2.5 py-1 bg-black/70 backdrop-blur-sm border border-white/20 rounded-full">
                      {images.map((_: string, di: number) => {
                        const isActive = di === activeImageIndex;
                        return (
                          <button
                            key={di}
                            type="button"
                            aria-label={dict.jumpImage.replace("{n}", String(di + 1))}
                            onClick={(e: React.MouseEvent) => {
                              e.stopPropagation();
                              playTick();
                              setActiveImageIndex(di);
                            }}
                            className={`transition-all duration-200 rounded-full ${
                              isActive
                                ? "w-5 h-2 bg-white"
                                : "w-2 h-2 bg-white/40 hover:bg-white/70"
                            }`}
                          />
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {/* Description + Complete Tech Stack + Action Buttons */}
              <div className="p-3.5 flex flex-col gap-3">
                {/* Description */}
                <div>
                  <h4 className={`text-[10px] font-black uppercase tracking-widest mb-1 ${
                    isNeumorphic ? "text-zinc-500" : "text-zinc-400"
                  }`}>
                    {dict.overview}
                  </h4>
                  <p className={`text-xs sm:text-sm leading-relaxed font-medium whitespace-pre-line ${
                    isNeumorphic ? "text-zinc-800" : "text-zinc-200"
                  }`}>
                    {project.description}
                  </p>
                </div>

                {/* All Tech Stack Tags */}
                <div className={`pt-2.5 border-t-2 ${
                  isNeumorphic ? "border-zinc-200" : "border-zinc-800"
                }`}>
                  <div className="flex flex-wrap gap-1.5">
                    {project.tech.map((t: string, i: number) => (
                      <span
                        key={i}
                        className={`px-2 py-1 text-[10px] sm:text-xs font-bold uppercase tracking-wider border ${
                          isNeumorphic
                            ? "bg-[#e0e5ec] text-[#1e293b] border-zinc-400/80"
                            : "bg-zinc-900 text-white border-zinc-700"
                        }`}
                      >
                        {t}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Action Buttons: Repo & Live Demo */}
                <div className={`flex flex-wrap gap-2 pt-3 border-t-4 ${
                  isNeumorphic ? "border-black" : "border-white"
                }`}>
                  {hasGithub && (
                    <a
                      href={project.github}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={`group flex items-center justify-center gap-2 text-xs sm:text-sm font-black uppercase whitespace-nowrap px-3 py-2.5 flex-1 transition-all duration-200 ${
                        isNeumorphic
                          ? "border-2 border-black text-black hover:bg-black hover:text-white active:bg-black active:text-white shadow-[2px_2px_0px_0px_rgba(0,0,0,1)]"
                          : "border-2 border-white text-white hover:bg-white hover:text-black active:bg-white active:text-black shadow-[2px_2px_0px_0px_rgba(255,255,255,1)]"
                      }`}
                    >
                      <GithubIcon size={16} /> {dict.repo}
                      <span className="sr-only">{dict.newTab}</span>
                    </a>
                  )}
                  {webLinks.map(({ href, label }, i) => (
                    <a
                      key={href}
                      href={href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={`group flex items-center justify-center gap-2 text-xs sm:text-sm font-black uppercase whitespace-nowrap px-3 py-2.5 flex-1 transition-all duration-200 ${
                        isNeumorphic
                          ? "bg-black text-white border-2 border-black hover:bg-zinc-800 shadow-[2px_2px_0px_0px_rgba(0,0,0,1)]"
                          : "bg-white text-black border-2 border-white hover:bg-zinc-100 shadow-[2px_2px_0px_0px_rgba(255,255,255,1)]"
                      }`}
                    >
                      {i === 0 && (
                        <svg className="w-3 h-3 shrink-0 overflow-visible" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                          <circle cx="8" cy="8" r="7" className="animate-ping opacity-60 fill-current" style={{ transformOrigin: "8px 8px" }} />
                          <circle cx="8" cy="8" r="3.5" className="fill-current" />
                        </svg>
                      )}
                      {label} <ExternalLink size={14} className="group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
                      <span className="sr-only">{dict.newTab}</span>
                    </a>
                  ))}
                  {!hasGithub && webLinks.length === 0 && (
                    <span className="text-xs font-bold uppercase text-zinc-500 py-2.5 px-3 border-2 border-zinc-700 w-full text-center">
                      {dict.offline}
                    </span>
                  )}
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default function Projects({ dict }: { dict: ProjectsDictionary }) {
  const [page, setPage] = useState(0);
  const isNeumorphic = useNeumorphicTheme();
  const [expandedMobileIndex, setExpandedMobileIndex] = useState<number | null>(null);
  const mobileSwipeRef = useRef<HTMLDivElement>(null);
  const [hoveredImages, setHoveredImages] = useState<string[] | null>(null);
  const [hoveredTitle, setHoveredTitle] = useState<string | null>(null);
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);

  // The card that is popped out, and whether it is still on screen (it stays until it has shrunk back)
  const [opened, setOpened] = useState<{ project: Project; card: HTMLElement; origin: CardOrigin; byKeyboard: boolean } | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

  const closeModal = useCallback(() => {
    playTick();
    setIsModalOpen(false);
  }, []);

  const projects = dict.list;

  const itemsPerPage = 4;
  const totalPages = Math.ceil(projects.length / itemsPerPage) || 1;

  const nextSlide = () => {
    playTick();
    setHoveredImages(null);
    setHoveredTitle(null);
    setHoveredIndex(null);
    setPage((p: number) => (p + 1) % totalPages);
  };

  const prevSlide = () => {
    playTick();
    setHoveredImages(null);
    setHoveredTitle(null);
    setHoveredIndex(null);
    setPage((p: number) => (p - 1 + totalPages) % totalPages);
  };

  const currentProjects = projects.slice(page * itemsPerPage, (page + 1) * itemsPerPage);

  // Handle title splitting dynamically for languages (first word on top, rest on bottom)
  const titleWords = (dict.title).split(" ");
  const titleFirst = titleWords[0];
  const titleRest = titleWords.slice(1).join(" ");

  return (
    <section id="projects" className={`relative w-full min-h-[100svh] flex flex-col justify-between pt-12 lg:pt-16 pb-8 md:pb-12 px-6 md:px-12 lg:px-24 border-b-8 border-black ${
      isNeumorphic ? "bg-white text-black" : "bg-black text-white"
    }`}>
      {/* --- CREATIVE ENGINEERING BLUEPRINT & DOT MATRIX BACKGROUND --- */}
      <div className="absolute inset-0 pointer-events-none z-0 overflow-hidden select-none" aria-hidden="true">
        {/* Subtle Top Ambient Lighting */}
        <div 
          className={`absolute top-0 left-1/2 -translate-x-1/2 w-full h-[500px] pointer-events-none ${
            isNeumorphic ? "opacity-30" : "opacity-20"
          }`}
          style={{
            background: isNeumorphic 
              ? "radial-gradient(ellipse at 50% 0%, rgba(0,0,0,0.06), transparent 70%)"
              : "radial-gradient(ellipse at 50% 0%, rgba(255,255,255,0.12), transparent 70%)"
          }}
        />

        {/* Micro Technical Dot Matrix */}
        <div 
          className={`absolute inset-0 ${isNeumorphic ? "opacity-20" : "opacity-25"}`}
          style={{
            backgroundImage: isNeumorphic
              ? "radial-gradient(rgba(0, 0, 0, 0.4) 1.2px, transparent 1.2px)"
              : "radial-gradient(rgba(255, 255, 255, 0.35) 1.2px, transparent 1.2px)",
            backgroundSize: "32px 32px"
          }}
        />

        {/* Subtle Crosshair Plus Markers */}
        <div 
          className={`absolute inset-0 ${isNeumorphic ? "opacity-15" : "opacity-20"}`}
          style={{
            backgroundImage: `url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='96' height='96' viewBox='0 0 96 96'><path d='M48 42v12M42 48h12' stroke='${isNeumorphic ? '%23000000' : '%23ffffff'}' stroke-width='1.5' stroke-linecap='square'/></svg>")`,
            backgroundSize: "96px 96px"
          }}
        />
      </div>

      {/* --- 1200px CONTENT WRAPPER --- */}
      <div className="w-full max-w-[75rem] mx-auto flex flex-col flex-1 min-h-0">

      {/* --- HEADER --- */}
      <div className="relative z-10 flex flex-col md:flex-row md:items-end justify-between mb-4 lg:mb-6 gap-2 md:gap-4 flex-none">
        <div className="w-full md:w-auto">
          <h2 className="text-4xl sm:text-5xl md:text-7xl font-black uppercase tracking-tighter leading-none">
            <DecryptText text={titleFirst} />
            <br />
            {titleRest && <DecryptText text={titleRest} />}
          </h2>

          <p className={`hidden lg:block text-lg font-bold uppercase mt-4 tracking-widest ${
            isNeumorphic ? "text-zinc-500" : "text-zinc-400"
          }`}>
            {dict.pageFormat.replace('{current}', `0${page + 1}`).replace('{total}', `0${totalPages}`)}
          </p>
        </div>

        <a
          href={socialHref("github")}
          target="_blank"
          rel="noopener noreferrer"
          className={`hidden md:block text-xl font-bold uppercase border-b-4 pb-1 transition-colors ${
            isNeumorphic ? "border-black hover:bg-black hover:text-white" : "border-white hover:bg-white hover:text-black"
          }`}
        >
          {dict.viewGithub}
          <span className="sr-only">{dict.newTab}</span>
        </a>
      </div>

      {/* --- DESKTOP VIEW: Paginated Grid & Controls --- */}
      <div className="relative z-10 hidden lg:grid grid-cols-[1fr_5rem] gap-5 xl:gap-6 flex-1 min-h-0 w-full items-center mb-2 projects-grid-magnet">

        {/* The 2x2 Grid container */}
        <div className="grid auto-rows-fr grid-cols-2 gap-4 xl:gap-5 w-full">
          {Array.from({ length: 4 }).map((_, index) => {
            const project = currentProjects[index];
            // Entries without a title in en.json hold a place for a project to come
            if (project?.title) {
              return (
                <ProjectCard 
                  key={`desktop-${page}-${index}`} 
                  project={project} 
                  dict={dict} 
                  animate={true} 
                  isNeumorphic={isNeumorphic} 
                  hoveredImages={hoveredImages}
                  hoveredTitle={hoveredTitle}
                  cardIndex={index}
                  hoveredIndex={hoveredIndex}
                  onHover={(images, title, idx) => {
                    setHoveredImages(images);
                    setHoveredTitle(title);
                    setHoveredIndex(idx);
                  }}
                  isOpen={opened?.project.id === project.id}
                  onOpen={(card, byKeyboard) => {
                    playTick();
                    setHoveredImages(null);
                    setHoveredTitle(null);
                    setHoveredIndex(null);
                    setOpened({ project, card, origin: measureCard(card), byKeyboard });
                    setIsModalOpen(true);
                  }}
                  onLeave={() => {
                    setHoveredImages(null);
                    setHoveredTitle(null);
                    setHoveredIndex(null);
                  }}
                />
              );
            } else {
              return (
                <PlaceholderCard
                  key={`desktop-placeholder-${page}-${index}`}
                  index={index}
                  hoveredTitle={hoveredTitle}
                  hoveredImages={hoveredImages}
                  hoveredIndex={hoveredIndex}
                  isNeumorphic={isNeumorphic}
                />
              );
            }
          })}
        </div>

        {/* The Sidebar Controls */}
        <div className={`flex flex-col border-4 h-full w-full transition-all duration-200 ease-in-out ${
          isNeumorphic
            ? "border-black bg-white brutalist-shadow-static"
            : "border-white bg-black shadow-[8px_8px_0px_rgba(255,255,255,0.3)] hover:translate-x-1 hover:translate-y-1 hover:shadow-[4px_4px_0px_rgba(255,255,255,0.3)] active:translate-x-2 active:translate-y-2 active:shadow-none"
        }`}>
          <button onClick={prevSlide} className={`flex-1 flex flex-col items-center justify-center gap-2 border-b-4 transition-colors group ${
            isNeumorphic ? "border-black hover:bg-black hover:text-white" : "border-white hover:bg-white hover:text-black"
          }`}>
            <ArrowUp size={32} className="group-hover:-translate-y-2 transition-transform" />
            <span className="font-black uppercase tracking-widest text-xs rotate-180 [writing-mode:vertical-rl]">{dict.prev}</span>
          </button>
          <button onClick={nextSlide} className={`flex-1 flex flex-col items-center justify-center gap-2 transition-colors group ${
            isNeumorphic ? "hover:bg-black hover:text-white" : "hover:bg-white hover:text-black"
          }`}>
            <span className="font-black uppercase tracking-widest text-xs [writing-mode:vertical-rl]">{dict.next}</span>
            <ArrowDown size={32} className="group-hover:translate-y-2 transition-transform" />
          </button>
        </div>
      </div>

      {/* --- MOBILE VIEW: Vertical stacked list --- */}
      <div className="relative z-10 flex lg:hidden flex-col gap-2 flex-1 pt-2 pb-4 projects-grid-magnet" ref={mobileSwipeRef}>

        {/* Mobile project count indicator */}
        <p className={`text-[10px] font-bold uppercase tracking-[0.2em] mb-1 ${
          isNeumorphic ? "text-zinc-400" : "text-zinc-500"
        }`}>
          {dict.countFormat.replace("{count}", String(projects.filter((p) => p.title).length))}
        </p>

        {projects.map((project: Project, index: number) => !project.title ? (
          <div
            key={project.id}
            className={`flex min-h-[84px] items-center justify-center border-4 text-sm font-black uppercase tracking-tight ${
              isNeumorphic ? "bg-white border-black text-zinc-500" : "bg-black border-white text-zinc-400"
            }`}
          >
            {dict.comingSoon}
          </div>
        ) : (
          <MobileProjectCard
            key={`mobile-card-${project.id || index}`}
            project={project}
            dict={dict}
            index={index}
            isExpanded={expandedMobileIndex === index}
            onToggle={() => setExpandedMobileIndex(expandedMobileIndex === index ? null : index)}
            isNeumorphic={isNeumorphic}
          />
        ))}

        {/* Mobile GitHub CTA */}
        <a
          href={socialHref("github")}
          target="_blank"
          rel="noopener noreferrer"
          className={`flex items-center justify-center gap-2 w-full mt-2 p-4 text-base font-black uppercase text-center transition-all duration-200 ${
            isNeumorphic
              ? "bg-black text-white border-4 border-black active:bg-zinc-800"
              : "bg-white text-black border-4 border-white active:bg-zinc-100"
          }`}
        >
          <GithubIcon size={18} />
          {dict.viewGithub}
          <span className="sr-only">{dict.newTab}</span>
        </a>
      </div>

      </div>{/* end 1200px wrapper */}

      <AnimatePresence
        onExitComplete={() => {
          const trigger = opened?.byKeyboard ? opened.card.querySelector<HTMLElement>("button") : null;
          setOpened(null);
          // Give keyboard users their place back. The small card's own transition keeps it hidden for
          // an instant, and a hidden button cannot be focused, hence the short wait.
          setTimeout(() => trigger?.focus({ preventScroll: true }), 60);
        }}
      >
        {isModalOpen && opened && (
          <ProjectModal
            key={opened.project.id}
            project={opened.project}
            subtitle={subtitleOf(opened.project)}
            card={opened.card}
            origin={opened.origin}
            dict={dict}
            isNeumorphic={isNeumorphic}
            links={<ProjectLinks project={opened.project} dict={dict} isNeumorphic={isNeumorphic} />}
            onClose={closeModal}
          />
        )}
      </AnimatePresence>

    </section>
  );
}
