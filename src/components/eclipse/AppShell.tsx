import type { ReactNode } from "react";
import { JourneyTopBar } from "@/components/journey/JourneyTopBar";
import type { AppArea } from "@/components/journey/AppTabs";
import type { Profile } from "@/lib/journey-types";
import { cn } from "@/lib/utils";

export function AppShell({
  profile,
  active,
  children,
  socialBadge = 0,
  wide = false,
  className,
  hero,
}: {
  profile: Profile | null;
  active: AppArea;
  children: ReactNode;
  socialBadge?: number;
  wide?: boolean;
  className?: string;
  hero?: string | undefined;
}) {
  return (
    <div className={cn("rb-shell eclipse-root", className)}>
      <a href="#eclipse-main" className="eclipse-skip-link">
        Skip to content
      </a>
      <JourneyTopBar profile={profile} active={active} socialBadge={socialBadge} hero={hero} />
      <main className={cn("rb-content", wide && "is-wide")} id="eclipse-main" tabIndex={-1}>
        {children}
      </main>
    </div>
  );
}
