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
  accountPortrait,
}: {
  profile: Profile | null;
  active: AppArea;
  children: ReactNode;
  socialBadge?: number;
  wide?: boolean;
  className?: string;
  hero?: string | undefined;
  accountPortrait?: ReactNode;
}) {
  return (
    <div className={cn("rb-shell eclipse-root armory-shell", className)} data-armory-area={active}>
      <a href="#eclipse-main" className="eclipse-skip-link">
        Skip to content
      </a>
      <JourneyTopBar
        profile={profile}
        active={active}
        socialBadge={socialBadge}
        hero={hero}
        accountPortrait={accountPortrait}
      />
      <main className={cn("rb-content", wide && "is-wide")} id="eclipse-main" tabIndex={-1}>
        {children}
      </main>
    </div>
  );
}
