import { useEffect, useRef, useState } from "react";

export function useScrollStep(stepCount: number) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    const container = containerRef.current;
    if (container === null) {
      return;
    }

    function update() {
      if (container === null) {
        return;
      }
      const rect = container.getBoundingClientRect();
      const scrollDistance = rect.height - window.innerHeight;
      const scrolled = Math.min(Math.max(-rect.top, 0), Math.max(scrollDistance, 1));
      const progress = scrollDistance > 0 ? scrolled / scrollDistance : 0;
      const index = Math.min(stepCount - 1, Math.floor(progress * stepCount));
      setActiveIndex(index);
    }

    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, [stepCount]);

  function scrollToStep(index: number) {
    const container = containerRef.current;
    if (container === null) {
      return;
    }
    const rect = container.getBoundingClientRect();
    const scrollDistance = rect.height - window.innerHeight;
    const target = window.scrollY + rect.top + (scrollDistance * (index + 0.5)) / stepCount;
    window.scrollTo({ top: target, behavior: "smooth" });
  }

  return { containerRef, activeIndex, scrollToStep };
}
