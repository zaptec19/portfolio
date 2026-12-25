"use client";

import { Check, Loader2 } from "lucide-react";
import Image from "next/image";
import { useState, useRef, useEffect } from "react";
import { sendContactMessage } from "@/utils/sendContactMessage";
import { playPowerUp, playKeyClick, prewarmAudio } from "@/utils/audio";
import EmailCopy from "@/components/EmailCopy";
import SocialIcon from "@/components/SocialIcon";
import type { Dictionary } from "@/dictionaries";
import DecryptText from "@/components/DecryptText";
import { useNeumorphicTheme } from "@/hooks/useNeumorphicTheme";
import { InteractiveHoverButton } from "@/components/ui/interactive-hover-button";

function StealthGliderIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <polygon points="22 2 2 10 9.5 13 13 14.5 22 2" fill="currentColor" fillOpacity="0.2" />
      <polyline points="22 2 9.5 13 8 21 13 14.5" />
      <line x1="22" y1="2" x2="13" y2="14.5" />
    </svg>
  );
}

function BongoCat({ pawState }: { pawState: 'idle' | 'left' | 'right' }) {
  const isNeumorphic = useNeumorphicTheme();

  const isLeftTapped = pawState === 'left';
  const isRightTapped = pawState === 'right';

  return (
    <div
      className="absolute -top-[48px] sm:-top-[58px] right-2 sm:right-6 z-30 pointer-events-none select-none w-[130px] sm:w-[160px] aspect-[447/262] rotate-[-4.5deg] origin-bottom-right"
      aria-hidden="true"
    >
      <div className="relative w-full h-full">

        {/* --- NEUMORPHIC THEME VARIANT (Black Line Art + White Silhouette) --- */}
        <div className={`absolute inset-0 transition-opacity duration-200 ${isNeumorphic ? "opacity-100" : "opacity-0"}`}>
          <Image fill unoptimized src="/bongo/parts/group-white.svg" alt="" className="absolute inset-0 w-full h-full object-contain pointer-events-none" />
          <Image fill unoptimized src="/bongo/parts/cat-black.png" alt="" className="absolute inset-0 w-full h-full object-contain pointer-events-none" />
          <Image fill unoptimized src="/bongo/parts/mouth-open-black.png" alt="" className="absolute inset-0 w-full h-full object-contain pointer-events-none" />
          <Image fill unoptimized src="/bongo/parts/paw-left-down-black.png" alt="" className={`absolute inset-0 w-full h-full object-contain pointer-events-none transition-opacity duration-75 ${isLeftTapped ? "opacity-0" : "opacity-100"}`} />
          <Image fill unoptimized src="/bongo/parts/paw-left-up-black.png" alt="" className={`absolute inset-0 w-full h-full object-contain pointer-events-none transition-opacity duration-75 ${isLeftTapped ? "opacity-100" : "opacity-0"}`} />
          <Image fill unoptimized src="/bongo/parts/paw-right-up-black.png" alt="" className={`absolute inset-0 w-full h-full object-contain pointer-events-none transition-opacity duration-75 ${isRightTapped ? "opacity-0" : "opacity-100"}`} />
          <Image fill unoptimized src="/bongo/parts/paw-right-down-black.png" alt="" className={`absolute inset-0 w-full h-full object-contain pointer-events-none transition-opacity duration-75 ${isRightTapped ? "opacity-100" : "opacity-0"}`} />
        </div>

        {/* --- BRUTALIST / DARK THEME VARIANT (White Line Art + Black Silhouette) --- */}
        <div className={`absolute inset-0 transition-opacity duration-200 ${!isNeumorphic ? "opacity-100" : "opacity-0"}`}>
          <Image fill unoptimized src="/bongo/parts/group.svg" alt="" className="absolute inset-0 w-full h-full object-contain pointer-events-none" />
          <Image fill unoptimized src="/bongo/parts/cat-white.png" alt="" className="absolute inset-0 w-full h-full object-contain pointer-events-none" />
          <Image fill unoptimized src="/bongo/parts/mouth-open-white.png" alt="" className="absolute inset-0 w-full h-full object-contain pointer-events-none" />
          <Image fill unoptimized src="/bongo/parts/paw-left-down-white.png" alt="" className={`absolute inset-0 w-full h-full object-contain pointer-events-none transition-opacity duration-75 ${isLeftTapped ? "opacity-0" : "opacity-100"}`} />
          <Image fill unoptimized src="/bongo/parts/paw-left-up-white.png" alt="" className={`absolute inset-0 w-full h-full object-contain pointer-events-none transition-opacity duration-75 ${isLeftTapped ? "opacity-100" : "opacity-0"}`} />
          <Image fill unoptimized src="/bongo/parts/paw-right-up-white.png" alt="" className={`absolute inset-0 w-full h-full object-contain pointer-events-none transition-opacity duration-75 ${isRightTapped ? "opacity-0" : "opacity-100"}`} />
          <Image fill unoptimized src="/bongo/parts/paw-right-down-white.png" alt="" className={`absolute inset-0 w-full h-full object-contain pointer-events-none transition-opacity duration-75 ${isRightTapped ? "opacity-100" : "opacity-0"}`} />
        </div>

      </div>
    </div>
  );
}

export default function Contact({ dict, empty }: { dict: Dictionary["contact"]; empty: string }) {
  const [status, setStatus] = useState<"idle" | "loading" | "success" | "error">("idle");
  const [errors, setErrors] = useState<{ email?: string; message?: string }>({});
  const [touched, setTouched] = useState<{ email?: boolean; message?: boolean }>({});
  const [values, setValues] = useState({ name: "", email: "", message: "" });
  const isNeumorphic = useNeumorphicTheme();
  const [isFlying, setIsFlying] = useState(false);
  const [pawState, setPawState] = useState<'idle' | 'left' | 'right'>('idle');
  const typingTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastKeyRef = useRef<string | null>(null);
  const lastPawRef = useRef<'left' | 'right'>('left');

  // Preload all Bongo Cat assets on initial mount so offline/slow connections never show empty placeholders
  useEffect(() => {
    const parts = [
      "cat-black.png", "cat-white.png",
      "mouth-open-black.png", "mouth-open-white.png",
      "paw-left-down-black.png", "paw-left-down-white.png",
      "paw-left-up-black.png", "paw-left-up-white.png",
      "paw-right-down-black.png", "paw-right-down-white.png",
      "paw-right-up-black.png", "paw-right-up-white.png",
      "group.svg", "group-white.svg",
    ];
    parts.forEach((file) => {
      const img = new window.Image();
      img.src = `/bongo/parts/${file}`;
    });
  }, []);

  const handleFormKeyDown = (e: React.KeyboardEvent) => {
    // Ignore control / modifier keys
    if (['Shift', 'Control', 'Alt', 'Meta', 'CapsLock', 'Tab', 'Escape'].includes(e.key)) return;

    let nextPaw: 'left' | 'right';
    if (e.key === lastKeyRef.current) {
      // Same key repeated or held continuously: use the SAME paw!
      nextPaw = lastPawRef.current;
    } else {
      // Different key: alternate paws!
      nextPaw = lastPawRef.current === 'left' ? 'right' : 'left';
    }

    lastKeyRef.current = e.key;
    lastPawRef.current = nextPaw;

    // Play a soft mechanical click on every keystroke
    playKeyClick(nextPaw);

    // Single atomic state update — zero requestAnimationFrame double-render thrashing
    setPawState(nextPaw);

    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }

    typingTimeoutRef.current = setTimeout(() => {
      setPawState('idle');
    }, 125);
  };

  const emailErrorText = dict.errEmail;
  const messageErrorText = dict.errMessage;
  const useSmallErrorFont = emailErrorText.length > 25 || messageErrorText.length > 25;

  const isSubmitting = useRef(false);

  const isNameFilled = values.name.trim().length > 0;
  const isEmailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email);
  const isMessageValid = values.message.trim().length >= 13;

  const showEmailError = !!errors.email;
  const showMessageError = !!errors.message;

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setValues(prev => ({ ...prev, [name]: value }));

    if (touched[name as keyof typeof touched]) {
      let isValid = false;
      if (name === "email") isValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
      if (name === "message") isValid = value.trim().length >= 13;

      setErrors(prev => ({
        ...prev,
        [name]: isValid ? undefined : (name === "email" ? dict.errEmail : dict.errMessage)
      }));
    }
  };

  const handleBlur = (e: React.FocusEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    if (name !== "email" && name !== "message") return;

    setTouched(prev => ({ ...prev, [name]: true }));

    let isValid = false;
    if (name === "email") isValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
    if (name === "message") isValid = value.trim().length >= 13;

    setErrors(prev => ({
      ...prev,
      [name]: isValid ? undefined : (name === "email" ? dict.errEmail : dict.errMessage)
    }));
  };

  // Replaced clientAction with a synchronous DOM event handler
  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault(); // 1. Instantly stop the browser

    if (isSubmitting.current) return; // 2. Check the gate
    isSubmitting.current = true;      // 3. LOCK THE GATE IMMEDIATELY

    const formData = new FormData(e.currentTarget);
    const newErrors: { email?: string; message?: string } = {};

    if (!isEmailValid) newErrors.email = dict.errEmail;
    if (!isMessageValid) newErrors.message = dict.errMessage;

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      setTouched({ email: true, message: true });
      isSubmitting.current = false; // Unlock the gate so they can fix their errors
      return;
    }

    setErrors({});

    // Start the flying animation
    setIsFlying(true);

    // Wait for the animation to finish (matching the 0.6s in CSS)
    await new Promise(resolve => setTimeout(resolve, 600));

    setStatus("loading");

    const sent = await sendContactMessage(formData, dict);

    if (!sent) {
      setStatus("error");
      isSubmitting.current = false; // Unlock the gate so they can try sending again
      setIsFlying(false); // Reset flying state
    } else {
      setStatus("success");
      setIsFlying(false); // Reset flying state
    }
  }

  const inputBaseStyle = "p-3 md:p-4 border-4 text-lg md:text-xl resize-none focus:outline-none transition-colors duration-150 relative z-20";

  const getInputStyle = (isValid: boolean, isError: boolean) => {
    if (isError) return `${inputBaseStyle} border-red-600 bg-red-50 text-black`;
    if (isValid) return `${inputBaseStyle} border-green-600 bg-white text-black focus:ring-4 focus:ring-green-600/20`;
    return `${inputBaseStyle} border-black bg-white text-black focus:ring-4 focus:ring-black/20`;
  };

  return (
    <section id="contact" className="min-h-[80vh] flex flex-col justify-center pt-24 pb-16 px-6 md:px-12 lg:px-24 bg-black text-white overflow-hidden">
      <div className="w-full max-w-[75rem] mx-auto flex flex-col lg:flex-row gap-8 lg:gap-12 items-center lg:items-stretch">

        {/* --- LEFT COLUMN: TEXT & SOCIALS --- */}
        <div className="flex-1 w-full relative z-30 flex flex-col justify-between">
          <div>
            {/* One line at every size: the text scales down to fit its column */}
            <h2 className="text-[clamp(2.5rem,16vw,6rem)] lg:text-7xl xl:text-8xl font-black uppercase tracking-tighter leading-none whitespace-nowrap mb-8 relative z-30">
              <DecryptText text={dict.lets} /> <DecryptText text={dict.talk} />
            </h2>
            <p className="text-2xl font-bold max-w-md text-zinc-400 uppercase mb-8 lg:mb-12 relative z-30">
              {dict.description}
            </p>
          </div>

          {/* Direct Email Copy Card (Mobile Only) */}
          <div className="lg:hidden bg-white text-black border-4 border-black p-4 mb-10 w-full max-w-md shadow-[6px_6px_0px_rgba(255,255,255,0.2)] flex flex-col gap-3 relative z-30 select-none">
            <EmailCopy dict={dict} />
          </div>

          <div className="flex flex-col gap-4 relative z-30">
            <h3 className="text-xl font-black uppercase tracking-widest text-zinc-400 mb-2 border-b-4 border-white pb-2 inline-block self-start">
              {dict.networks}
            </h3>

            <div className="grid grid-cols-2 sm:flex sm:flex-row sm:flex-wrap gap-2.5 sm:gap-4">
              {dict.social.map((link) => (
                <InteractiveHoverButton
                  key={link.id}
                  {...(link.href ? { href: link.href, target: "_blank", rel: "noopener noreferrer", "aria-label": `${link.name}${dict.newTab}` } : {})}
                  icon={<SocialIcon id={link.id} className="w-full h-full" />}
                  className="!w-full sm:!w-48 text-base sm:text-xl p-2.5 sm:p-3 px-3 sm:px-6"
                >
                  {link.name || empty}
                </InteractiveHoverButton>
              ))}
            </div>
          </div>
        </div>

        {/* --- RIGHT COLUMN: STATIC FORM ENGINE --- */}
        <div className="flex-1 w-full relative max-w-md mx-auto lg:mx-0">
          <form
            onSubmit={handleSubmit}
            noValidate
            onKeyDown={handleFormKeyDown}
            className="relative z-10 bg-white text-black border-4 border-black flex flex-col gap-2 md:gap-3 p-6 lg:p-8 shadow-[8px_8px_0px_rgba(255,255,255,0.3)] hover:translate-x-1 hover:translate-y-1 hover:shadow-none transition-all duration-300"
          >
            <BongoCat pawState={pawState} />
            {status === "success" ? (
              <div className="p-8 border-4 border-black bg-green-400 text-black text-2xl font-black uppercase text-center flex flex-col items-center gap-4 relative z-20">
                <Check size={48} className="text-black" />
                {dict.success}
              </div>
            ) : (
              <>
                {/* Spam trap: people never see it, bots tick it */}
                <input type="checkbox" name="botcheck" className="hidden" tabIndex={-1} autoComplete="off" aria-hidden="true" />

                <div className="flex flex-col gap-1.5 relative z-20 pb-5 md:pb-6">
                  <label htmlFor="name" className="text-lg md:text-xl font-black uppercase tracking-wide flex items-center select-none">
                    {dict.nameLabel}
                  </label>
                  <input
                    type="text"
                    id="name"
                    name="name"
                    value={values.name}
                    onChange={handleChange}
                    onFocus={prewarmAudio}
                    className={getInputStyle(isNameFilled, false)}
                    placeholder=""
                    aria-invalid="false"
                    autoComplete="name"
                  />
                </div>

                <div className="flex flex-col gap-1.5 relative z-20 pb-5 md:pb-6">
                  <label htmlFor="email" className="text-lg md:text-xl font-black uppercase tracking-wide flex items-center select-none">
                    {dict.emailLabel}<span className="text-red-600 ms-1 font-black">*</span>
                  </label>
                  <input
                    type="email"
                    id="email"
                    name="email"
                    value={values.email}
                    onChange={handleChange}
                    onBlur={handleBlur}
                    onFocus={prewarmAudio}
                    className={`${getInputStyle(isEmailValid, showEmailError)} text-left`}
                    placeholder={dict.emailPlaceholder}
                    aria-invalid={showEmailError ? "true" : "false"}
                    aria-describedby={errors.email ? "email-error" : undefined}
                    autoComplete="email"
                    dir="ltr"
                  />
                  <span
                    id="email-error"
                    className={`absolute bottom-0 left-0 text-red-600 ${useSmallErrorFont ? "text-[clamp(9.2px,2.4vw,13px)]" : "text-[clamp(10px,3.2vw,14px)]"} md:text-base font-black uppercase tracking-wide whitespace-nowrap border-s-4 border-red-600 ps-2 transition-all duration-300 ease-out ${errors.email ? "opacity-100 translate-y-0" : "opacity-0 -translate-y-2 pointer-events-none"
                      }`}
                  >
                    {errors.email}
                  </span>
                </div>

                <div className="flex flex-col gap-1.5 relative z-20 pb-5 md:pb-6">
                  <label htmlFor="message" className="text-lg md:text-xl font-black uppercase tracking-wide flex items-center select-none">
                    {dict.messageLabel}<span className="text-red-600 ms-1 font-black">*</span>
                  </label>
                  <textarea
                    id="message"
                    name="message"
                    rows={3}
                    value={values.message}
                    onChange={handleChange}
                    onBlur={handleBlur}
                    onFocus={prewarmAudio}
                    className={getInputStyle(isMessageValid, showMessageError)}
                    placeholder={dict.messagePlaceholder}
                    aria-invalid={showMessageError ? "true" : "false"}
                    aria-describedby={errors.message ? "message-error" : undefined}
                  />
                  <span
                    id="message-error"
                    className={`absolute bottom-0 left-0 text-red-600 ${useSmallErrorFont ? "text-[clamp(9.2px,2.4vw,13px)]" : "text-[clamp(10px,3.2vw,14px)]"} md:text-base font-black uppercase tracking-wide whitespace-nowrap border-s-4 border-red-600 ps-2 transition-all duration-300 ease-out ${errors.message ? "opacity-100 translate-y-0" : "opacity-0 -translate-y-2 pointer-events-none"
                      }`}
                  >
                    {errors.message}
                  </span>
                </div>

                <button
                  type="submit"
                  onMouseEnter={prewarmAudio}
                  onTouchStart={prewarmAudio}
                  onClick={() => {
                    // Added gate to prevent audio from spamming on multiple clicks
                    if (status !== "loading" && !isSubmitting.current) playPowerUp();
                  }}
                  disabled={status === "loading"}
                  className={`mt-2 flex items-center justify-center py-3 px-5 text-xl md:text-2xl font-black uppercase transition-all duration-300 ease-in-out group relative z-20 ${isNeumorphic
                    ? "bg-[#e0e5ec] text-[#4b5563] rounded-2xl border border-transparent shadow-[6px_6px_12px_rgba(163,177,198,0.6),_-6px_-6px_12px_rgba(255,255,255,0.5)] hover:bg-[#d1d9e6] hover:text-[#1e293b] hover:shadow-[8px_8px_16px_rgba(163,177,198,0.7),_-8px_-8px_16px_rgba(255,255,255,0.6)] active:shadow-[inset_4px_4px_8px_rgba(163,177,198,0.6),_inset_-4px_-4px_8px_rgba(255,255,255,0.5)]"
                    : `bg-black text-white border-4 border-black ${status === "loading"
                      ? "opacity-80 cursor-wait translate-x-1 translate-y-1 shadow-[4px_4px_0px_#000]"
                      : "shadow-[8px_8px_0px_#000] hover:bg-white hover:text-black hover:shadow-[4px_4px_0px_#000] hover:translate-x-1 hover:translate-y-1 active:shadow-none active:translate-x-2 active:translate-y-2"
                    }`
                    }`}
                >
                  <span className="transition-transform duration-300">
                    {status === "loading" ? dict.btnSending : dict.btnSend}
                  </span>

                  <div className={`flex items-center transition-all duration-300 ease-out ${status === "loading" || isFlying
                    ? "w-6 md:w-8 ms-3 opacity-100 overflow-visible"
                    : "w-0 opacity-0 overflow-hidden group-hover:w-6 group-active:w-6 md:group-hover:w-8 group-hover:ms-2 group-active:ms-2 md:group-hover:ms-3 group-hover:opacity-100 group-active:opacity-100"
                    }`}>
                    {status === "loading" ? (
                      <Loader2 className="w-5 h-5 md:w-6 md:h-6 shrink-0 animate-spin" />
                    ) : (
                      <StealthGliderIcon className={`w-5 h-5 md:w-6 md:h-6 shrink-0 ${isFlying ? 'animate-fly-out' : ' -translate-x-full group-hover:translate-x-0 group-active:translate-x-0 transition-transform duration-300 ease-out'}`} />
                    )}
                  </div>
                </button>

                {status === "error" && (
                  <p className="text-red-600 font-black uppercase text-center mt-2 border-4 border-red-600 p-2 bg-red-100 relative z-20">
                    {dict.errSend}
                  </p>
                )}
              </>
            )}
          </form>
        </div>
      </div>
    </section>
  );
}
