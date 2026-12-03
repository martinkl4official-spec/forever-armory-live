import heroImage from "@/assets/hero-landscape.webp";
import { cn } from "@/lib/utils";

/** Full-bleed fantasy landscape used behind onboarding screens. */
export function JourneyBackdrop({ dim = false, className }: { dim?: boolean; className?: string }) {
  return (
    <div className={cn("pointer-events-none fixed inset-0 overflow-hidden", className)} aria-hidden>
      <img
        src={heroImage}
        alt=""
        draggable={false}
        className="animate-backdrop-drift absolute inset-0 size-full object-cover object-right"
      />
      <div className="absolute inset-0 bg-hero-fade" />
      <div className="absolute inset-0 bg-bottom-fade" />
      <div
        className="absolute inset-0"
        style={{
          background:
            "radial-gradient(ellipse 60% 55% at 50% 45%, transparent 0%, color-mix(in oklab, var(--background) 55%, transparent) 70%, var(--background) 100%)",
        }}
      />
      {dim && <div className="absolute inset-0 bg-background/45" />}
    </div>
  );
}
