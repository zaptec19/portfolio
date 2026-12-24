"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Terminal, User, Mail, Link as LinkIcon, Copy, ClipboardPaste } from "lucide-react";
import { playThud } from "@/utils/audio";
import type { Dictionary } from "@/dictionaries";
import { cycleAboutImage } from "@/utils/aboutImage";
import SocialIcon from "@/components/SocialIcon";
import { useNeumorphicTheme } from "@/hooks/useNeumorphicTheme";

export default function CustomContextMenu({ dict }: { dict: Dictionary["menu"] }) {
  const isNeumorphic = useNeumorphicTheme();
  const [isOpen, setIsOpen] = useState(false);
  const [position, setPosition] = useState({ x: 0, y: 0 });

  // Track exactly what element was right-clicked to enable precise pasting
  const [targetElement, setTargetElement] = useState<HTMLElement | null>(null);

  useEffect(() => {
    const handleContextMenu = (e: MouseEvent) => {
      e.preventDefault();

      const safeX = Math.min(e.clientX, window.innerWidth - 220);
      const safeY = Math.min(e.clientY, window.innerHeight - 300); // Increased buffer for taller menu

      setPosition({ x: safeX, y: safeY });
      setTargetElement(e.target as HTMLElement);
      setIsOpen(true);

      // TRIGGER HEAVY BASS DROP
      playThud();
    };

    const handleClick = () => {
      if (isOpen) setIsOpen(false);
    };

    const handleScroll = () => {
      if (isOpen) setIsOpen(false);
    };

    window.addEventListener("contextmenu", handleContextMenu);
    window.addEventListener("click", handleClick);
    window.addEventListener("scroll", handleScroll, { passive: true });

    return () => {
      window.removeEventListener("contextmenu", handleContextMenu);
      window.removeEventListener("click", handleClick);
      window.removeEventListener("scroll", handleScroll);
    };
  }, [isOpen]);

  const handleCopy = () => {
    const selectedText = window.getSelection()?.toString();
    if (selectedText) navigator.clipboard.writeText(selectedText);
    setIsOpen(false);
  };

  const handlePaste = async () => {
    try {
      const text = await navigator.clipboard.readText();
      const target = targetElement as HTMLInputElement | HTMLTextAreaElement;

      // If you right-clicked directly inside an input or textarea
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) {
        target.focus();

        // Temporarily convert email inputs to text inputs so the browser allows pasting
        const isEmail = target.getAttribute('type') === 'email';
        if (isEmail) target.setAttribute('type', 'text');

        // Natively inject the text exactly where the cursor is resting
        target.setRangeText(text, target.selectionStart || 0, target.selectionEnd || 0, 'end');

        // Revert it back to an email input instantly
        if (isEmail) target.setAttribute('type', 'email');
      }
    } catch {
      console.warn("Paste permission denied or not supported.");
    }
    setIsOpen(false);
  };

  const copyUrl = () => {
    navigator.clipboard.writeText(window.location.href);
    setIsOpen(false);
  };

  if (!isOpen) return null;

  return (
    <div
      className={`fixed z-[9999] bg-white border-4 border-black flex flex-col w-[200px] hover:!transform-none context-menu-wrapper ${
        isNeumorphic ? "brutalist-shadow" : "brutalist-shadow-dark"
      }`}
      style={{ top: `${position.y}px`, left: `${position.x}px` }}
    >
      {/* Menu Header */}
      <div className="bg-black text-white px-3 py-2 text-xs font-black uppercase tracking-widest flex items-center gap-2 cursor-default">
        <Terminal size={14} /> {dict.systemMenu}
      </div>

      {/* Windows 11 Style Action Bar */}
      <div className="flex border-b-4 border-black bg-white">
        <button
          onClick={handleCopy}
          className="flex-1 flex flex-col items-center justify-center py-3 border-r-4 border-black hover:bg-black hover:text-white transition-colors group"
        >
          <Copy size={20} className="mb-1" />
          <span className="text-[10px] font-black uppercase tracking-widest">{dict.copy}</span>
        </button>

        <button
          onClick={handlePaste}
          className="flex-1 flex flex-col items-center justify-center py-3 hover:bg-black hover:text-white transition-colors group"
        >
          <ClipboardPaste size={20} className="mb-1" />
          <span className="text-[10px] font-black uppercase tracking-widest">{dict.paste}</span>
        </button>
      </div>

      {/* Menu Actions */}
      <button
        onClick={copyUrl}
        className="flex items-center gap-3 w-full text-left px-4 py-3 text-sm font-black uppercase border-b-4 border-black hover:bg-black hover:text-white transition-colors text-black"
      >
        <LinkIcon size={16} /> {dict.copyUrl}
      </button>

      <Link
        href="/about"
        onClick={() => cycleAboutImage()}
        className="flex items-center gap-3 w-full text-left px-4 py-3 text-sm font-black uppercase border-b-4 border-black hover:bg-black hover:text-white transition-colors text-black"
      >
        <User size={16} /> {dict.specs}
      </Link>

      <a
        href={dict.sourceHref}
        target="_blank"
        rel="noopener noreferrer"
        className="flex items-center gap-3 w-full text-left px-4 py-3 text-sm font-black uppercase border-b-4 border-black hover:bg-black hover:text-white transition-colors text-black"
      >
        <SocialIcon id="github" className="w-4 h-4" /> {dict.source}
        <span className="sr-only">{dict.newTab}</span>
      </a>

      <Link
        href="/#contact"
        className="flex items-center gap-3 w-full text-left px-4 py-3 text-sm font-black uppercase hover:bg-black hover:text-white transition-colors text-black"
      >
        <Mail size={16} /> {dict.contact}
      </Link>
    </div>
  );
}
