import { useEffect, useState } from "react";
import { Link, createFileRoute, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { ArrowRight, Loader2, ScrollText } from "lucide-react";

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
    <main className="relative h-dvh w-full overflow-y-auto overflow-x-hidden bg-background px-5">
      <JourneyBackdrop />

      <div
        className={cn(
          "relative z-10 mx-auto flex min-h-full w-full max-w-xl flex-col items-center justify-center py-8 text-center transition-all duration-500 ease-out",
          leaving && "scale-[1.03] opacity-0 blur-[2px]",
        )}
      >
        <JourneyEmblem className="w-20 shrink-0 sm:w-28" />

        <p className="animate-fade-up mt-5 text-[11px] font-semibold uppercase tracking-[0.32em] text-accent [--delay:120ms]">
          The Forever Armory
        </p>
        <h1 className="animate-fade-up mt-2 text-[1.75rem] font-bold leading-tight text-gold sm:text-5xl [--delay:200ms]">
          Welcome to Your Journey
        </h1>
        <p className="animate-fade-up mt-3 max-w-md text-sm text-foreground/85 sm:text-base [--delay:300ms]">
          Every legend begins with a hero. Your adventure starts here.
        </p>

        <div className="animate-fade-up mt-5 flex min-h-[3.25rem] w-full max-w-md items-center gap-3 rounded-xl border border-border/50 bg-background/55 px-4 py-2.5 text-left backdrop-blur-md [--delay:400ms]">
          <ScrollText className="size-4 shrink-0 text-primary" aria-hidden />
          <p className="text-xs text-muted-foreground sm:text-sm">
            <span className="font-semibold text-foreground">Tip: </span>
            <span
              className={cn("transition-opacity duration-500", tip ? "opacity-100" : "opacity-0")}
            >
              {tip ?? "\u00a0"}
            </span>
          </p>
        </div>

        <Button
          variant="hero"
          size="xl"
          onClick={start}
          disabled={leaving}
          className="animate-fade-up group mt-7 px-10 [--delay:520ms]"
        >
          {leaving ? <Loader2 className="animate-spin" /> : null}
          Start Journey
          {!leaving && (
            <ArrowRight className="transition-transform duration-300 group-hover:translate-x-1" />
          )}
        </Button>

        <p className="animate-fade-up mt-5 text-xs text-muted-foreground [--delay:620ms]">
          Already on a journey?{" "}
          <Link
            to="/auth"
            search={{ mode: "login" }}
            viewTransition
            className="font-semibold text-primary hover:underline"
          >
            Log in
          </Link>
        </p>
      </div>
    </main>
  );
}
