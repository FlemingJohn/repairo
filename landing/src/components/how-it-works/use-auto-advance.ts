import { useCallback, useEffect, useState } from "react";

function prefersReducedMotion(): boolean {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export function useAutoAdvance(stepCount: number, stepDurationMs: number) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [isMotionReduced] = useState(prefersReducedMotion);

  useEffect(() => {
    if (isPaused || isMotionReduced) {
      return;
    }
    const timer = window.setTimeout(() => {
      setActiveIndex((currentIndex) => (currentIndex + 1) % stepCount);
    }, stepDurationMs);
    return () => window.clearTimeout(timer);
  }, [activeIndex, isPaused, isMotionReduced, stepCount, stepDurationMs]);

  const selectStep = useCallback((index: number) => setActiveIndex(index), []);
  const pause = useCallback(() => setIsPaused(true), []);
  const resume = useCallback(() => setIsPaused(false), []);

  return { activeIndex, isPaused, isMotionReduced, selectStep, pause, resume };
}
