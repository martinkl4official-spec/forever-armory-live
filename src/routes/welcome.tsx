import { useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { ArrowRight, Loader2 } from "lucide-react";

import { PublicHeader } from "@/components/journey/PublicHeader";
import { SearchBar } from "@/components/wow/SearchBar";
import { guardJourney } from "@/lib/journey-guard";
import { markWelcomeSeen } from "@/lib/journey.functions";

export const Route = createFileRoute("/welcome")({
  beforeLoad: () => guardJourney(["welcome"]),
  head: () => ({ meta: [{ title: "Forever Armory — World of Warcraft Forever EU" }] }),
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
    <div className="public-page">
      <PublicHeader />
      <main className="public-wrap public-entry">
        <section className="public-landscape">
          <img src="/art/armory-pass.webp" alt="" fetchPriority="high" />
          <div className="public-intro">
            <p className="public-overline">World of Warcraft Forever · EU</p>
            <h1>Forever Armory</h1>
            <p>Your characters, equipment and builds for Forever EU.</p>
            <button type="button" className="public-cta" disabled={leaving} onClick={start}>
              Create account{" "}
              {leaving ? <Loader2 className="animate-spin" size={17} /> : <ArrowRight size={17} />}
            </button>
          </div>
        </section>
        <section className="public-search">
          <div>
            <h2>Find a character</h2>
          </div>
          <SearchBar
            compact
            onSearch={(first, last) => void navigate({ to: "/lookup", search: { first, last } })}
          />
        </section>
      </main>
    </div>
  );
}
