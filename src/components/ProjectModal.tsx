"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState, type RefObject } from "react";
import { createPortal } from "react-dom";
import Image from "next/image";
import { animate, AnimatePresence, motion, usePresence, useReducedMotion, type Variants } from "framer-motion";
import { X } from "lucide-react";
import { playTick } from "@/utils/audio";
import type { Dictionary, Project } from "@/dictionaries";

/** Where the small card sits on screen, and its title inside it. The big card grows out of this. */
export interface CardOrigin {
  box: { left: number; top: number; width: number; height: number };
  title: { x: number; y: number; size: number };
}

export const measureCard = (card: HTMLElement): CardOrigin => {
  const { left, top, width, height } = card.getBoundingClientRect();
  const title = card.querySelector<HTMLElement>("[data-card-title]") ?? card;
  const titleBox = title.getBoundingClientRect();
  return {
    box: { left, top, width, height },
    title: { x: titleBox.left - left, y: titleBox.top - top, size: parseFloat(getComputedStyle(title).fontSize) },
  };
};

const BORDER = 4;
const PADDING = 32;
const TITLE_SIZE = 28;
const EASE = [0.16, 1, 0.3, 1] as const;

const list: Variants = {
  hidden: { transition: { duration: 0.12 } },
  shown: { transition: { delayChildren: 0.16, staggerChildren: 0.055 } },
};
const item: Variants = {
  hidden: { opacity: 0, y: 18, transition: { duration: 0.12 } },
  shown: { opacity: 1, y: 0, transition: { duration: 0.45, ease: EASE } },
};

type Rect = CardOrigin["box"];

/**
 * Grows a box out of the element it came from to its place in the middle of the screen, and
 * shrinks it back into that element when it leaves.
 */
const useGrowFrom = (boxRef: RefObject<HTMLElement | null>, source: HTMLElement, targetOf: (box: HTMLElement) => Rect) => {
  const [isPresent, safeToRemove] = usePresence();
  const reducedMotion = useReducedMotion();

  useLayoutEffect(() => {
    const box = boxRef.current;
    if (!box) return;
    const { left, top, width, height } = source.getBoundingClientRect();
    const from = { left, top, width, height };

    if (!isPresent) {
      const closing = animate(box, from, { duration: reducedMotion ? 0 : 0.38, ease: EASE });
      closing.then(() => safeToRemove());
      return () => closing.stop();
    }

    for (const side of ["left", "top", "width", "height"] as const) box.style[side] = `${from[side]}px`;
    const opening = animate(
      box,
      targetOf(box),
      reducedMotion ? { duration: 0 } : { type: "spring", stiffness: 260, damping: 24 },
    );
    const onResize = () => {
      opening.stop();
      animate(box, targetOf(box), { duration: 0 });
    };
    window.addEventListener("resize", onResize);
    return () => {
      opening.stop();
      window.removeEventListener("resize", onResize);
    };
  }, [isPresent, safeToRemove, reducedMotion, boxRef, source, targetOf]);

  return isPresent;
};

const centered = (width: number, height: number): Rect => ({
  left: (window.innerWidth - width) / 2,
  top: (window.innerHeight - height) / 2,
  width,
  height,
});

/** The card is as big as its content. */
const cardTarget = (box: HTMLElement) => {
  const content = box.firstElementChild as HTMLElement;
  return centered(content.offsetWidth + BORDER * 2, content.offsetHeight + BORDER * 2);
};

/** An image is as big as the screen allows, in its own proportions. */
const imageTarget = (box: HTMLElement) => {
  const ratio = Number(box.dataset.ratio);
  const width = Math.min(window.innerWidth - 96, 1440, (window.innerHeight - 64) * ratio);
  return centered(width, width / ratio);
};

interface ProjectModalProps {
  project: Project;
  subtitle: string;
  card: HTMLElement;
  origin: CardOrigin;
  dict: Dictionary["projects"];
  isNeumorphic: boolean;
  links: React.ReactNode;
  onClose: () => void;
}

// The card keeps clear space on both sides of itself for the images
const CARD_WIDTH = "max(34rem, min(44rem, 100vw - 40rem))";
const IMAGE_WIDTH = "min(28rem, calc((100vw - var(--card)) / 2 - 3rem))";
const IMAGE_SPREAD = "min(42rem, 84svh)"; // height shared by the images on one side

interface ZoomedImage {
  src: string;
  alt: string;
  /** The small image it grows out of. */
  source: HTMLElement;
  /** The already loaded small version, shown until the sharp one arrives. */
  preview: string;
  ratio: number;
  byKeyboard: boolean;
}

interface ZoomedViewProps {
  image: ZoomedImage;
  closeLabel: string;
  isNeumorphic: boolean;
  onClose: () => void;
}

/** One image at full quality, popped out over the expanded card. Closing it goes back to the card. */
const ZoomedView = ({ image, closeLabel, isNeumorphic, onClose }: ZoomedViewProps) => {
  const boxRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const { source, byKeyboard } = image;
  const isPresent = useGrowFrom(boxRef, source, imageTarget);

  useEffect(() => {
    if (!isPresent) return;
    closeRef.current?.focus({ preventScroll: true });

    // Runs before the card's own listener, so Escape closes only the image
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape" && event.key !== "Tab") return;
      event.preventDefault();
      event.stopPropagation();
      if (event.key === "Escape") onClose();
      else closeRef.current?.focus();
    };
    window.addEventListener("keydown", onKeyDown, true);
    return () => {
      window.removeEventListener("keydown", onKeyDown, true);
      if (byKeyboard) source.focus({ preventScroll: true });
    };
  }, [isPresent, onClose, source, byKeyboard]);

  return (
    <div role="dialog" aria-modal="true" aria-label={image.alt} className="fixed inset-0 z-20">
      <motion.div
        onClick={onClose}
        initial={{ opacity: 0 }}
        animate={{ opacity: isPresent ? 1 : 0 }}
        transition={{ duration: 0.3 }}
        className={`absolute inset-0 backdrop-blur-sm ${isNeumorphic ? "bg-[#a3b1c6]/60" : "bg-black/80"}`}
      />
      <div
        ref={boxRef}
        data-ratio={image.ratio}
        className="project-card-modal fixed overflow-hidden bg-cover bg-left-top bg-no-repeat bg-origin-border"
        style={{ backgroundImage: `url("${image.preview}")` }}
      >
        <Image src={image.src} alt={image.alt} fill unoptimized className="object-cover object-left-top" />
        <motion.button
          ref={closeRef}
          type="button"
          aria-label={closeLabel}
          onClick={onClose}
          initial={{ opacity: 0, rotate: -90 }}
          animate={isPresent ? { opacity: 1, rotate: 0 } : { opacity: 0, rotate: -90 }}
          transition={{ duration: 0.3, delay: isPresent ? 0.15 : 0 }}
          className="project-modal-close absolute top-4 right-4 z-10 flex h-11 w-11 items-center justify-center"
        >
          <X size={26} strokeWidth={3} aria-hidden="true" />
        </motion.button>
      </div>
    </div>
  );
};

/** The project's images, flying out from behind the card to either side of it. */
interface SurroundingImagesProps {
  images: string[];
  title: string;
  label: string;
  isPresent: boolean;
  onZoom: (image: ZoomedImage) => void;
}

const SurroundingImages = ({ images, title, label, isPresent, onZoom }: SurroundingImagesProps) => {
  const half = Math.floor(images.length / 2);
  return images.map((src, i) => {
    const onLeft = i < half;
    const column = onLeft ? half : images.length - half;
    const row = onLeft ? i : i - half;
    const top = ((row + 0.5) / column) * 100;
    const tucked = { opacity: 0, scale: 0.4, x: onLeft ? "85%" : "-85%", y: `${50 - top}%` };
    return (
      <div
        key={src}
        className="absolute -translate-y-1/2"
        style={{
          top: `calc(50% + ${(top - 50) / 100} * ${IMAGE_SPREAD})`,
          // Never so big that the images on one side touch
          width: `min(${IMAGE_WIDTH}, (${IMAGE_SPREAD} / ${column} - 1.5rem) * 1.6)`,
          [onLeft ? "right" : "left"]: "calc(50% + var(--card) / 2 + 1.5rem)",
        }}
      >
        <motion.button
          type="button"
          aria-haspopup="dialog"
          aria-label={label.replace("{n}", String(i + 1))}
          onClick={(event) => {
            const picture = event.currentTarget.querySelector("img");
            if (!picture?.naturalWidth) return;
            playTick();
            onZoom({
              src,
              alt: `${title} ${i + 1}`,
              source: event.currentTarget,
              preview: picture.currentSrc,
              ratio: picture.naturalWidth / picture.naturalHeight,
              // Pressing Enter or Space reports zero clicks
              byKeyboard: event.detail === 0,
            });
          }}
          initial={tucked}
          animate={isPresent ? { opacity: 1, scale: 1, x: "0%", y: "0%" } : tucked}
          transition={
            isPresent
              ? { type: "spring", stiffness: 190, damping: 21, delay: 0.12 + i * 0.08 }
              : { duration: 0.28, ease: EASE }
          }
          className="project-card-modal group relative block w-full aspect-[16/10] overflow-hidden cursor-pointer"
        >
          <Image src={src} alt={`${title} ${i + 1}`} fill sizes="28rem" className="object-cover object-left-top transition-transform duration-500 group-hover:scale-105" />
        </motion.button>
      </div>
    );
  });
};

/** The expanded version of a project card, with everything written about it. */
export default function ProjectModal({
  project,
  subtitle,
  card,
  origin,
  dict,
  isNeumorphic,
  links,
  onClose,
}: ProjectModalProps) {
  const dialogRef = useRef<HTMLDivElement>(null);
  const boxRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const [zoomed, setZoomed] = useState<ZoomedImage | null>(null);
  const closeZoom = useCallback(() => {
    playTick();
    setZoomed(null);
  }, []);
  const isPresent = useGrowFrom(boxRef, card, cardTarget);

  // Hold the page still behind the card, and keep the keyboard inside it
  useEffect(() => {
    if (!isPresent) return;
    const { lenis } = window as unknown as { lenis?: { stop: () => void; start: () => void } };
    const root = document.documentElement;
    const overflow = root.style.overflow;
    lenis?.stop();
    root.style.overflow = "hidden";
    closeRef.current?.focus({ preventScroll: true });

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
      if (event.key !== "Tab") return;
      const stops = Array.from(dialogRef.current?.querySelectorAll<HTMLElement>("a[href], button") ?? []);
      const edge = event.shiftKey ? stops[0] : stops[stops.length - 1];
      if (document.activeElement === edge || !dialogRef.current?.contains(document.activeElement)) {
        event.preventDefault();
        (event.shiftKey ? stops[stops.length - 1] : stops[0])?.focus();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      root.style.overflow = overflow;
      lenis?.start();
    };
  }, [isPresent, onClose]);

  const lines = project.description.split("\n").filter(Boolean);
  const label = `text-xs font-black uppercase tracking-widest mb-2 ${isNeumorphic ? "text-zinc-500" : "text-zinc-400"}`;
  const divider = isNeumorphic ? "border-black/20" : "border-white/25";
  const smallTitle = {
    x: origin.title.x - BORDER - PADDING,
    y: origin.title.y - BORDER - PADDING,
    scale: origin.title.size / TITLE_SIZE,
  };

  return createPortal(
    <div ref={dialogRef} role="dialog" aria-modal="true" aria-labelledby="project-modal-title" className="fixed inset-0 z-[9990] overflow-hidden"
      style={{ "--card": CARD_WIDTH } as React.CSSProperties}
    >
      <motion.div
        onClick={onClose}
        initial={{ opacity: 0 }}
        animate={{ opacity: isPresent ? 1 : 0 }}
        transition={{ duration: 0.3 }}
        className={`absolute inset-0 backdrop-blur-sm ${isNeumorphic ? "bg-[#a3b1c6]/50" : "bg-black/75"}`}
      />

      <SurroundingImages images={project.images.filter(Boolean)} title={project.title} label={dict.openImage} isPresent={isPresent} onZoom={setZoomed} />

      <div ref={boxRef} className="project-card-modal fixed overflow-hidden">
        <motion.div
          data-lenis-prevent
          variants={list}
          initial="hidden"
          animate={isPresent ? "shown" : "hidden"}
          className="custom-scrollbar overflow-y-auto overscroll-contain"
          style={{
            padding: PADDING,
            width: `calc(var(--card) - ${BORDER * 2}px)`,
            maxHeight: `calc(100svh - 3rem - ${BORDER * 2}px)`,
          }}
        >
          <motion.h3
            id="project-modal-title"
            initial={smallTitle}
            animate={isPresent ? { x: 0, y: 0, scale: 1 } : smallTitle}
            transition={isPresent ? { type: "spring", stiffness: 260, damping: 26 } : { duration: 0.38, ease: EASE }}
            style={{ fontSize: TITLE_SIZE, transformOrigin: "0 0" }}
            className="font-black uppercase tracking-tight leading-none pe-14"
          >
            {project.title}
          </motion.h3>

          {project.role && (
            <motion.p variants={item} className="mt-3 text-lg font-bold leading-snug">{project.role}</motion.p>
          )}

          {subtitle && (
            <motion.p
              variants={item}
              className={`${project.role ? "mt-1" : "mt-3"} text-sm font-bold tracking-wide ${isNeumorphic ? "text-zinc-600" : "text-zinc-300"}`}
            >
              {subtitle}
            </motion.p>
          )}

          <div className={`mt-4 pt-4 border-t-4 ${isNeumorphic ? "border-black" : "border-white"}`}>
            <motion.h4 variants={item} className={label}>{dict.overview}</motion.h4>
            <ul className={`flex flex-col gap-2 text-base font-medium leading-normal ${isNeumorphic ? "text-zinc-800" : "text-zinc-300"}`}>
              {lines.map((line) => (
                <motion.li key={line} variants={item} className="flex gap-3">
                  {line.startsWith("- ") && (
                    <span aria-hidden="true" className="mt-[0.5em] h-2 w-2 shrink-0 bg-current" />
                  )}
                  {line.replace(/^- /, "")}
                </motion.li>
              ))}
            </ul>
          </div>

          {project.stats && (
            <motion.dl variants={item} className={`mt-5 pt-4 border-t-2 grid grid-cols-3 gap-x-6 gap-y-4 ${divider}`}>
              {project.stats.map((stat) => (
                <div key={stat.label}>
                  <dt className={`${label} !mb-1`}>{stat.label}</dt>
                  <dd className="text-base font-bold leading-snug">{stat.value}</dd>
                </div>
              ))}
            </motion.dl>
          )}

          <motion.div
            variants={item}
            className={`mt-5 flex flex-wrap items-center justify-between gap-x-6 gap-y-4 ${
              project.tech.length > 0 ? `pt-4 border-t-2 ${divider}` : ""
            }`}
          >
            {project.tech.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {project.tech.map((tech) => (
                  <span
                    key={tech}
                    className={`px-2.5 py-1 text-xs font-bold uppercase tracking-wider ${
                      isNeumorphic ? "bg-[#d1d9e6]/70 text-[#4b5563] rounded-md" : "bg-white text-black"
                    }`}
                  >
                    {tech}
                  </span>
                ))}
              </div>
            )}
            <div className="flex flex-wrap gap-3">{links}</div>
          </motion.div>
        </motion.div>

        <motion.button
          ref={closeRef}
          type="button"
          aria-label={dict.close}
          onClick={onClose}
          initial={{ opacity: 0, rotate: -90 }}
          animate={isPresent ? { opacity: 1, rotate: 0 } : { opacity: 0, rotate: -90 }}
          transition={{ duration: 0.3, delay: isPresent ? 0.15 : 0 }}
          className="project-modal-close absolute top-6 right-6 z-10 flex h-11 w-11 items-center justify-center"
        >
          <X size={26} strokeWidth={3} aria-hidden="true" />
        </motion.button>
      </div>

      <AnimatePresence>
        {zoomed && <ZoomedView key={zoomed.src} image={zoomed} closeLabel={dict.close} isNeumorphic={isNeumorphic} onClose={closeZoom} />}
      </AnimatePresence>
    </div>,
    document.body,
  );
}
