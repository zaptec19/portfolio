// src/context/AnimationContext.tsx
"use client";

import React, { createContext, useContext, useState } from "react";
import { MotionConfig } from "framer-motion";

interface AnimationContextType {
  isReaderMode: boolean;
  toggleReaderMode: () => void;
}

const AnimationContext = createContext<AnimationContextType | undefined>(undefined);

// Kept in a cookie so the server renders the same view the browser expects.
const saveSetting = (name: string, value: boolean) => {
  document.cookie = `${name}=${value}; path=/; max-age=${60 * 60 * 24 * 365}; SameSite=Lax`;
};

export function AnimationProvider({
  children,
  initialReaderMode = false,
}: {
  children: React.ReactNode;
  initialReaderMode?: boolean;
}) {
  const [isReaderMode, setIsReaderMode] = useState(initialReaderMode);

  const toggleReaderMode = () => {
    saveSetting("reader-mode", !isReaderMode);
    setIsReaderMode(!isReaderMode);
  };

  return (
    <AnimationContext.Provider value={{ isReaderMode, toggleReaderMode }}>
      <MotionConfig reducedMotion="user">
        {children}
      </MotionConfig>
    </AnimationContext.Provider>
  );
}

export function useAnimationConfig() {
  const context = useContext(AnimationContext);
  if (context === undefined) {
    throw new Error("useAnimationConfig must be used within an AnimationProvider");
  }
  return context;
}
