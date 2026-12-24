"use client";

import { useAnimationConfig } from "@/context/AnimationContext";
import ReaderModeView from "@/components/ReaderModeView";
import type { Dictionary } from "@/dictionaries";

export default function ReaderModeWrapper({ children, dict }: { children: React.ReactNode; dict: Dictionary }) {
  const { isReaderMode, toggleReaderMode } = useAnimationConfig();

  if (isReaderMode) {
    return <ReaderModeView dict={dict} onExit={toggleReaderMode} />;
  }

  return <>{children}</>;
}
