import { Link } from "@tanstack/react-router";
import { Plus, Search, Sparkles } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";

export function QuickFab({ heroId }: { heroId?: string }) {
  return <div className="personal-fab eclipse-fab">
    <Popover>
      <PopoverTrigger asChild>
        <button className="personal-fab-trigger" type="button" aria-label="Quick actions"><Plus size={20} aria-hidden /></button>
      </PopoverTrigger>
      <PopoverContent align="end" side="top" className="personal-fab-menu">
        <Link to="/lookup"><Search size={16} aria-hidden /> Character lookup</Link>
        <Link to="/app/intelligence" search={{ tab: "talents", ...(heroId && { hero: heroId }) }}><Sparkles size={16} aria-hidden /> Talent calculator</Link>
        <Link to="/onboarding/hero"><Plus size={16} aria-hidden /> Add a hero</Link>
      </PopoverContent>
    </Popover>
  </div>;
}
