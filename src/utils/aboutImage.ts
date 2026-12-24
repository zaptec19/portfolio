import { dict } from "@/dictionaries";

export const getAboutImageIndex = (): number => {
  if (typeof window === "undefined") return 1;
  const saved = Number(sessionStorage.getItem("aboutImageIndex"));
  // Ignore a saved position that no longer exists, for example after removing an image
  return saved >= 1 && saved <= dict.about.images.length ? saved : 1;
};

export const cycleAboutImage = () => {
  if (typeof window === "undefined") return;
  const currentIndex = getAboutImageIndex();
  const nextIndex = (currentIndex % dict.about.images.length) + 1;
  sessionStorage.setItem("aboutImageIndex", nextIndex.toString());
  window.dispatchEvent(new CustomEvent("cycle-about-image"));
};
