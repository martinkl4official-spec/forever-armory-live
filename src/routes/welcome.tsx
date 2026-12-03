import { useEffect, useState } from "react";
import { Link, createFileRoute, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { ArrowRight, Loader2, LogIn, ScrollText } from "lucide-react";

import { JourneyBackdrop } from "@/components/journey/JourneyBackdrop";
import { JourneyEmblem } from "@/components/journey/JourneyEmblem";
import { Button } from "@/components/ui/button";
import { guardJourney } from "@/lib/journey-guard";
import { pickTip } from "@/lib/journey-tips";
import { markWelcomeSeen } from "@/lib/journey.functions";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/welcome")({
  beforeLoad: () => guardJourney(["welcome"]),
  head: () => ({ meta: [{ title: "Welcome to Your Journey — WoW Forever" }] }),
  component: Welcome,
});

function Welcome() {
  const navigate = useNavigate();
  const markSeen = useServerFn(markWelcomeSeen);
  // Picked after mount so server and client render the same markup.
  const [tip, setTip] = useState<string | null>(null);
  const [leaving, setLeaving] = useState(false);

  useEffect(() => setTip(pickTip()), []);

  async function start() {
    setLeaving(true);
    try {
      await markSeen();
    } catch (error) {
      // Auth is still reachable; the welcome screen would just show once more.
      console.error("Could not record welcome", error);
    }
    await navigate({ to: "/auth", viewTransition: true });
  }

  return (
    <main className="armory-scroll relative h-dvh w-full overflow-y-auto overflow-x-hidden bg-background pt-(--safe-top)">
      <JourneyBackdrop />

      <div className="relative z-10 mx-auto flex min-h-full max-w-xl flex-col justify-center py-7">
        <header className="flex flex-col items-center gap-3">
          <JourneyEmblem className="w-20 shrink-0 sm:w-24" />
          <span className="font-display text-sm font-bold tracking-wide text-foreground sm:text-base">
            Forever Armory
          </span>
        </header>

        <section
          className={cn(
            "relative mx-auto flex flex-col items-center gap-5 py-5 text-center transition-opacity",
            leaving && "opacity-60",
          )}
        >
          <div className="animate-fade-up">
            <h1 className="text-3xl font-bold leading-tight text-gold sm:text-5xl">
              Welcome to Your Journey
            </h1>
            <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-foreground/85 sm:text-base">
              Every legend begins with a hero. Your adventure starts here.
            </p>
          </div>

          <div className="animate-fade-up flex flex-wrap items-center gap-2.5 sm:gap-3 [--delay:75ms]">
            <Button
              variant="hero"
              size="lg"
              onClick={start}
              disabled={leaving}
              className="h-12 px-4 sm:h-13 sm:px-6"
            >
              {leaving ? <Loader2 className="animate-spin" /> : null}
              Start Journey
              {!leaving && <ArrowRight aria-hidden />}
            </Button>
            <Button asChild variant="outline" className="h-12 px-4 sm:h-13 sm:px-6">
              <Link to="/auth" search={{ mode: "login" }} viewTransition>
                <LogIn aria-hidden />
                Log in
              </Link>
            </Button>
          </div>
        </section>

        <aside className="panel-ascended edge-lit animate-fade-up relative z-10 mx-auto flex w-full max-w-md items-start gap-3 px-4 py-3 [--delay:140ms] sm:px-5 sm:py-4">
          <ScrollText className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden />
          <p className="min-h-8 max-w-2xl text-xs leading-relaxed text-muted-foreground sm:min-h-5 sm:text-sm">
            <span className="font-semibold text-foreground">Tip: </span>
            {tip ?? "\u00a0"}
          </p>
        </aside>
      </div>
    </main>
  );
}
