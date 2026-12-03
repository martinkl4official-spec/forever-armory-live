import { useEffect, useRef, useState } from "react";

import { shouldAnimateAtmosphere, shouldShowParticles } from "@/lib/ascension";
import { useVisualQuality } from "@/hooks/use-visual-quality";
import { cn } from "@/lib/utils";

type AtmosphereMood = "alliance" | "horde" | "journey" | "neutral";

/**
 * Lightweight living-world layer: fog wash + optional CSS particles.
 * Pauses when the document is hidden, the layer is offscreen, or quality is low.
 */
export function Atmosphere({
  mood = "neutral",
  className,
}: {
  mood?: AtmosphereMood;
  className?: string;
}) {
  const { quality, documentVisible } = useVisualQuality();
  const rootRef = useRef<HTMLDivElement>(null);
  const [inView, setInView] = useState(true);
  const animate = shouldAnimateAtmosphere(quality) && documentVisible && inView;
  const particles = shouldShowParticles(quality) && documentVisible && inView;

  useEffect(() => {
    const node = rootRef.current;
    if (!node || typeof IntersectionObserver === "undefined") return;

    const observer = new IntersectionObserver(
      ([entry]) => setInView(entry?.isIntersecting ?? true),
      { rootMargin: "48px", threshold: 0.01 },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const node = rootRef.current;
    if (!node) return;
    node.dataset["animate"] = animate ? "1" : "0";
  }, [animate]);

  return (
    <div
      ref={rootRef}
      className={cn("atmosphere pointer-events-none absolute inset-0 overflow-hidden", className)}
      data-mood={mood}
      data-animate={animate ? "1" : "0"}
      aria-hidden
    >
      <div className="atmosphere-fog" />
      <div className="atmosphere-bloom" />
      {particles && (
        <>
          <span className="atmosphere-ember atmosphere-ember-a" />
          <span className="atmosphere-ember atmosphere-ember-b" />
          <span className="atmosphere-ember atmosphere-ember-c" />
        </>
      )}
    </div>
  );
}
