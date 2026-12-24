"use client";

import { playClack, playTick, prewarmAudio } from "@/utils/audio";
import { Origami, Download, Menu, X, Palette } from "lucide-react";
import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { cycleAboutImage } from "@/utils/aboutImage";
import EmailCopy from "@/components/EmailCopy";
import SocialIcon from "@/components/SocialIcon";
import { usePathname, useRouter } from "next/navigation";
import Smoke from "@/components/Smoke";
import { MouseFollowTooltip } from "@/components/ui/mouse-follow-tooltip";
import { AnimatedThemeToggler } from "@/components/ui/animated-theme-toggler";
import { StaggeredMenu } from "@/components/StaggeredMenu";
import { HoverCard, HoverCardTrigger, HoverCardContent } from "@/components/animate-ui/components/radix/hover-card";
import type { Dictionary } from "@/dictionaries";

export default function Navbar({
  dict,
  contact,
  logo,
  empty,
  cvFile,
}: {
  dict: Dictionary["nav"];
  contact: Dictionary["contact"];
  logo: string;
  empty: string;
  cvFile: string;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const pathname = usePathname();
  const router = useRouter();

  const cvHref = cvFile || "/cv";
  const [activeHash, setActiveHash] = useState("");
  const navRef = useRef<HTMLElement>(null);
  const [isVisible, setIsVisible] = useState(true);
  const isVisibleRef = useRef(true);
  const activeHashRef = useRef("");
  const lastScrollY = useRef(0);
  const ticking = useRef(false);



  const isHome = pathname === "/";

  useEffect(() => {
    const updateScroll = () => {
      const currentScrollY = window.scrollY;

      // If mobile menu is open, keep navbar visible
      if (isOpen) {
        if (!isVisibleRef.current) {
          isVisibleRef.current = true;
          setIsVisible(true);
        }
        lastScrollY.current = currentScrollY;
        ticking.current = false;
        return;
      }

      // Always show navbar at top of page (<= 80px)
      if (currentScrollY <= 80) {
        if (!isVisibleRef.current) {
          isVisibleRef.current = true;
          setIsVisible(true);
        }
      }
      // Hide if scrolling down past 80px
      else if (currentScrollY > lastScrollY.current) {
        if (isVisibleRef.current) {
          isVisibleRef.current = false;
          setIsVisible(false);
        }
      }
      // Show if scrolling up
      else if (currentScrollY < lastScrollY.current) {
        if (!isVisibleRef.current) {
          isVisibleRef.current = true;
          setIsVisible(true);
        }
      }

      lastScrollY.current = currentScrollY;
      ticking.current = false;
    };

    const handleScroll = () => {
      if (!ticking.current) {
        ticking.current = true;
        requestAnimationFrame(updateScroll);
      }
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, [isOpen]);

  useEffect(() => {
    if (!isHome) {
      if (activeHashRef.current !== "") {
        activeHashRef.current = "";
        requestAnimationFrame(() => setActiveHash(""));
      }
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const id = entry.target.id;

            if (id === 'hero') {
              if (activeHashRef.current !== "") {
                activeHashRef.current = "";
                setActiveHash("");
              }
              window.history.replaceState(null, '', "/");
            }
            else if (id === 'projects' || id === 'contact') {
              const newHash = `#${id}`;
              if (activeHashRef.current !== newHash) {
                activeHashRef.current = newHash;
                setActiveHash(newHash);
              }
              window.history.replaceState(null, '', `/${newHash}`);
            }
          }
        });
      },
      { rootMargin: "-20% 0px -40% 0px" }
    );

    const hero = document.getElementById("hero");
    const projects = document.getElementById("projects");
    const contact = document.getElementById("contact");

    if (hero) observer.observe(hero);
    if (projects) observer.observe(projects);
    if (contact) observer.observe(contact);

    return () => observer.disconnect();
  }, [pathname, isHome]);

  // Close mobile menu when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent | TouchEvent) => {
      // Ignore if clicking inside nav
      if (navRef.current && navRef.current.contains(event.target as Node)) {
        return;
      }

      // Ignore if clicking inside StaggeredMenu panel
      const panel = document.getElementById('staggered-menu-panel');
      if (panel && panel.contains(event.target as Node)) {
        return;
      }

      setIsOpen(false);
    };

    if (isOpen) {
      document.addEventListener("mousedown", handleClickOutside);
      document.addEventListener("touchstart", handleClickOutside);
    }

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("touchstart", handleClickOutside);
    };
  }, [isOpen]);

  const cycleTheme = () => {
    playClack();
    const html = document.documentElement;

    if (html.classList.contains("invert-theme")) {
      html.classList.remove("invert-theme");
      html.classList.add("theme-color");
    } else if (html.classList.contains("theme-color")) {
      html.classList.remove("theme-color");
      html.classList.add("theme-neumorphic");
    } else if (html.classList.contains("theme-neumorphic")) {
      html.classList.remove("theme-neumorphic");
    } else {
      html.classList.add("invert-theme");
    }
  };

  const toggleMobileMenu = () => {
    playTick();
    setIsOpen(!isOpen);
  };

  const handleLogoClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    setIsOpen(false);

    if (isHome) {
      e.preventDefault();
      window.scrollTo({ top: 0, behavior: 'smooth' });
      router.replace("/", { scroll: false });
      setActiveHash("");
    }
  };

  const handleHashClick = (e: React.MouseEvent<HTMLAnchorElement>, hash: string) => {
    if (isHome) {
      e.preventDefault();
      const element = document.getElementById(hash.substring(1));
      if (element) {
        element.scrollIntoView({ behavior: 'smooth' });
      }
      router.replace(`/${hash}`, { scroll: false });
    }
    setActiveHash(hash);
    setIsOpen(false);
  };

  const handleAboutClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    cycleAboutImage();
    if (pathname === "/about") {
      e.preventDefault();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
    setIsOpen(false);
  };

  return (
    <>
      <nav id="navbar-container" ref={navRef} className={`animate-slide-down fixed top-0 left-0 z-50 w-full px-6 md:px-12 lg:px-24 py-6 pointer-events-none flex flex-col transition-transform duration-300 ease-in-out ${isVisible ? 'translate-y-0' : '-translate-y-full'}`}>
        <div className="flex justify-between items-start w-full max-w-[75rem] mx-auto relative z-10">

          {/* --- Left Column: Logo & Tools (Total height exactly 64px / h-16) --- */}
          <div className="pointer-events-auto flex brutalist-shadow-static h-16">
            <Link
              href="/"
              onClick={handleLogoClick}
              className="group logo-link bg-white border-4 border-black px-4 flex items-center gap-3 h-full"
            >
              <Origami size={32} className="origami-icon text-black" />
              <span className="text-4xl font-black tracking-tighter leading-none text-black">{logo}</span>

            </Link>

            <MouseFollowTooltip content={dict.cycleTheme} className="flex items-stretch h-full">
              <AnimatedThemeToggler
                variant="rectangle"
                onToggle={cycleTheme}
                onMouseEnter={prewarmAudio}
                onTouchStart={prewarmAudio}
                aria-label={dict.cycleTheme}
                className="group bg-black text-white border-4 border-s-0 border-black px-3.5 flex items-center justify-center hover:bg-white hover:text-black active:bg-white active:text-black transition-colors h-full"
              >
                <Palette size={18} className="theme-icon-creative" />
              </AnimatedThemeToggler>
            </MouseFollowTooltip>
          </div>

          {/* --- Desktop Nav Links Block (Locked to exactly 64px / h-16 height) --- */}
          <div className="pointer-events-auto hidden md:flex items-stretch gap-1.5 bg-white border-4 border-black p-1.5 brutalist-shadow-static h-16">

            <MouseFollowTooltip content={dict.readMoreAboutMe} className="flex items-stretch">
              <Link
                href="/about"
                onClick={handleAboutClick}
                className={`relative group overflow-hidden isolate text-lg font-bold uppercase px-4 flex items-center border-2 transition-all ${pathname === "/about"
                  ? 'bg-black text-white border-black'
                  : 'border-transparent hover:border-black hover:bg-black hover:text-white active:border-black active:bg-black active:text-white'
                  }`}
              >
                <Smoke isActive={pathname === "/about"} />
                <span className="relative z-10">{dict.about}</span>
              </Link>
            </MouseFollowTooltip>

            <Link
              href="/#projects"
              onClick={(e) => handleHashClick(e, '#projects')}
              className={`relative group overflow-hidden isolate text-lg font-bold uppercase px-4 flex items-center border-2 transition-all ${isHome && activeHash === '#projects'
                ? 'bg-black text-white border-black'
                : 'border-transparent hover:border-black hover:bg-black hover:text-white active:border-black active:bg-black active:text-white'
                }`}
            >
              <Smoke isActive={isHome && activeHash === '#projects'} />
              <span className="relative z-10">{dict.work}</span>
            </Link>

            {/* Downloads cv.file from en.json, or opens the CV page while that is empty */}
            <a
              href={cvHref}
              download={cvFile ? true : undefined}
              className={`relative group overflow-hidden isolate flex items-center text-lg font-bold uppercase px-4 border-2 transition-all ${pathname === "/cv"
                ? 'bg-black text-white border-black'
                : 'border-transparent hover:border-black hover:bg-black hover:text-white active:border-black active:bg-black active:text-white'
                }`}
            >
              <Smoke isActive={pathname === "/cv"} />
              <span className="relative z-10 flex items-center gap-1.5">
                {dict.getCV}
                <Download size={20} />
              </span>
            </a>

            <HoverCard>
              <HoverCardTrigger asChild>
                <Link
                  href="/#contact"
                  onClick={(e) => handleHashClick(e, '#contact')}
                  className={`relative group overflow-hidden isolate px-5 flex items-center text-lg font-bold uppercase border-2 transition-all ms-1 ${isHome && activeHash === '#contact'
                    ? 'bg-white text-black border-black'
                    : 'bg-black text-white border-black hover:bg-white hover:text-black active:bg-white active:text-black'
                    }`}
                >
                  <Smoke inverse={true} isActive={isHome && activeHash === '#contact'} />
                  <span className="relative z-10">{dict.contact}</span>
                </Link>
              </HoverCardTrigger>
              <HoverCardContent className="bg-white text-black border-4 border-black brutalist-shadow-static rounded-none w-72 p-4 z-[99999] flex flex-col gap-3 text-start pointer-events-auto">
                <EmailCopy dict={contact} />
              </HoverCardContent>
            </HoverCard>
          </div>

          {/* Mobile Toggle Button */}
          <button
            onClick={toggleMobileMenu}
            onMouseEnter={prewarmAudio}
            onTouchStart={prewarmAudio}
            className="relative z-[60] pointer-events-auto md:hidden bg-white border-4 border-black p-3 brutalist-shadow-static active:translate-x-1 active:translate-y-1 active:shadow-[4px_4px_0px_0px_rgba(255,255,255,0.2)] transition-all"
            aria-label={dict.toggleMenu}
          >
            {isOpen ? <X size={32} className="text-black" /> : <Menu size={32} className="text-black" />}
          </button>
        </div>
      </nav>

      {/* --- Mobile Menu Dropdown (StaggeredMenu) --- */}
      <div className="md:hidden">
        <StaggeredMenu
          externalOpen={isOpen}
          onMenuClose={() => setIsOpen(false)}
          isFixed={true}
          position="right"
          colors={['#000000', '#ffffff']}
          items={[
            {
              label: dict.about,
              link: "/about",
              onClick: handleAboutClick
            },
            {
              label: dict.work,
              link: "/#projects",
              onClick: (e) => handleHashClick(e, '#projects')
            },
            {
              label: (
                <span className="flex items-center gap-2">
                  {dict.getCV}
                  <Download size="1em" />
                </span>
              ),
              link: cvHref,
              download: Boolean(cvFile)
            },
            {
              label: dict.contact,
              link: "/#contact",
              onClick: (e) => handleHashClick(e, '#contact')
            },
          ]}
          displaySocials={true}
          socialTitle={contact.networks}
          socialsLabel={dict.socialLinks}
          socialItems={contact.social.map((link) => ({
            label: <SocialIcon id={link.id} className="w-5 h-5" />,
            ariaLabel: link.href ? `${link.name}${contact.newTab}` : empty,
            link: link.href,
          }))}
        />
      </div>
    </>
  );
}
