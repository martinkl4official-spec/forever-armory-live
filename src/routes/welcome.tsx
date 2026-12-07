import { useState } from "react";
import { Link, createFileRoute, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { ArrowRight, Loader2, LogIn, Sparkles } from "lucide-react";

import { JourneyEmblem } from "@/components/journey/JourneyEmblem";
import { Button } from "@/components/ui/button";
import { guardJourney } from "@/lib/journey-guard";
import { markWelcomeSeen } from "@/lib/journey.functions";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/welcome")({
  beforeLoad: () => guardJourney(["welcome"]),
  head: () => ({ meta: [{ title: "Forever Armory Eclipse — Welcome" }] }),
  component: Welcome,
});

function Welcome() {
  const navigate = useNavigate();
  const markSeen = useServerFn(markWelcomeSeen);
  const [leaving, setLeaving] = useState(false);

  async function start() {
    setLeaving(true);
    try {
      await markSeen();
    } catch (error) {
      console.error("Could not record welcome", error);
    }
    await navigate({ to: "/auth", viewTransition: true });
  }

  return (
    <main className="eclipse-welcome eclipse-root">
      <div className="eclipse-welcome-aurora" aria-hidden />
      <div className="eclipse-welcome-content">
        <div
          className={cn(
            "mx-auto flex w-full max-w-lg flex-col items-center gap-8 text-center transition-opacity",
            leaving && "opacity-60",
          )}
        >
          <header className="eclipse-brand-mark animate-fade-up">
            <JourneyEmblem className="w-24 sm:w-28" />
            <p className="eclipse-brand-tag">Project Azeroth · Eclipse</p>
            <h1 className="eclipse-brand-name">Forever Armory</h1>
            <p className="eclipse-sub max-w-md">
              Your Forever EU companion — armory, talents, gear plans, and warband social in one
              cinematic atlas.
            </p>
          </header>

          <div className="animate-fade-up flex w-full flex-col gap-3 sm:flex-row sm:justify-center [--delay:80ms]">
            <Button
              variant="hero"
              size="lg"
              onClick={start}
              disabled={leaving}
              className="h-12 w-full sm:w-auto sm:min-w-[12rem]"
            >
              {leaving ? <Loader2 className="animate-spin" /> : <Sparkles aria-hidden />}
              Start Journey
              {!leaving && <ArrowRight aria-hidden />}
            </Button>
            <Button asChild variant="outline" className="h-12 w-full sm:w-auto sm:min-w-[10rem]">
              <Link to="/auth" search={{ mode: "login" }} viewTransition>
                <LogIn aria-hidden />
                Log in
              </Link>
            </Button>
          </div>

          <ul className="animate-fade-up eclipse-chip-row justify-center [--delay:140ms]">
            <li className="eclipse-chip">Official Blizzard armory</li>
            <li className="eclipse-chip">Forever talent calculator</li>
            <li className="eclipse-chip">Gear & build library</li>
            <li className="eclipse-chip">Warband social</li>
            <li className="eclipse-chip">Azeroth Advisor</li>
            <li className="eclipse-chip">Ctrl/Cmd+K palette</li>
          </ul>

          <div className="animate-fade-up eclipse-panel w-full text-left [--delay:180ms]">
            <p className="eclipse-kicker">What&apos;s new in Eclipse</p>
            <ul className="mt-2 space-y-1.5 text-sm text-muted-foreground">
              <li>Cinematic command center Home with live social pulse</li>
              <li>Intelligence Progression + rule-based Advisor</li>
              <li>Hero compare, Settings, shareable talent builds</li>
              <li>Smoother shell scrolling and mobile quick actions</li>
            </ul>
          </div>
        </div>
      </div>
    </main>
  );
}
