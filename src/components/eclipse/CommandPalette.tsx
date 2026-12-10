import { useEffect, useMemo, useState } from "react";
import { useNavigate, useRouter } from "@tanstack/react-router";
import { Search } from "lucide-react";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { loadLastEclipseRoute } from "@/lib/eclipse-last-route";
import { loadRecentLookups } from "@/lib/eclipse-recents";
import { cn } from "@/lib/utils";

type PaletteItem = {
  id: string;
  label: string;
  hint: string;
  keywords: string;
  run: () => void;
};

/** Ctrl/Cmd+K command palette for Eclipse desktop navigation. */
export function CommandPalette() {
  const navigate = useNavigate();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);

  const items = useMemo<PaletteItem[]>(() => {
    if (!open) return [];
    const base: PaletteItem[] = [
      {
        id: "home",
        label: "Home",
        hint: "Personal overview",
        keywords: "home dashboard roster",
        run: () => void navigate({ to: "/app", viewTransition: true }),
      },
      {
        id: "heroes",
        label: "Heroes",
        hint: "Armory roster",
        keywords: "heroes armory paperdoll",
        run: () => void navigate({ to: "/app/heroes", viewTransition: true }),
      },
      {
        id: "intel",
        label: "Intelligence",
        hint: "Talents · gear · advisor",
        keywords: "intelligence talents gear builds advisor",
        run: () => void navigate({ to: "/app/intelligence", viewTransition: true }),
      },
      {
        id: "social",
        label: "Social",
        hint: "Friends and invitations",
        keywords: "social friends warband",
        run: () => void navigate({ to: "/app/social", viewTransition: true }),
      },
      {
        id: "compare",
        label: "Compare",
        hint: "Side-by-side heroes",
        keywords: "compare duel",
        run: () => void navigate({ to: "/app/compare", viewTransition: true }),
      },
      {
        id: "settings",
        label: "Settings",
        hint: "Motion · density · accent",
        keywords: "settings prefs motion density",
        run: () => void navigate({ to: "/app/settings", viewTransition: true }),
      },
      {
        id: "lookup",
        label: "Lookup",
        hint: "Public character search",
        keywords: "lookup search character",
        run: () => void navigate({ to: "/lookup", viewTransition: true }),
      },
      {
        id: "items",
        label: "Item Explorer",
        hint: "ForeverDB item search & dungeons",
        keywords: "items foreverdb bis dungeon loot search",
        run: () => void navigate({ to: "/app/items", viewTransition: true }),
      },
      {
        id: "intel-foreverdb",
        label: "ForeverDB BiS",
        hint: "Best-in-slot from ForeverDB",
        keywords: "bis best in slot foreverdb gear",
        run: () =>
          void navigate({
            to: "/app/intelligence",
            search: { tab: "bis" },
            viewTransition: true,
          }),
      },
      {
        id: "intel-foreverdb-spellbook",
        label: "Class Spellbook",
        hint: "All abilities for your class",
        keywords: "spellbook abilities spells class",
        run: () =>
          void navigate({
            to: "/app/intelligence",
            search: { tab: "spellbook" },
            viewTransition: true,
          }),
      },
      {
        id: "hero-journey",
        label: "Personal Journey",
        hint: "Hero milestones & achievements",
        keywords: "journey milestones achievements hero",
        run: () =>
          void navigate({ to: "/app/heroes", search: { view: "journey" }, viewTransition: true }),
      },
      {
        id: "wishlist",
        label: "Gear Wishlist",
        hint: "Items saved from explorer",
        keywords: "wishlist gear items saved",
        run: () =>
          void navigate({
            to: "/app/intelligence",
            search: { tab: "wishlist" },
            viewTransition: true,
          }),
      },
      {
        id: "add-hero",
        label: "Add hero",
        hint: "Claim another Forever character",
        keywords: "add claim onboarding hero",
        run: () => void navigate({ to: "/onboarding/hero", viewTransition: true }),
      },
      {
        id: "intel-talents",
        label: "Talent calculator",
        hint: "Intelligence · talents",
        keywords: "talents calculator tree",
        run: () =>
          void navigate({
            to: "/app/intelligence",
            search: { tab: "talents" },
            viewTransition: true,
          }),
      },
      {
        id: "intel-advisor",
        label: "Advisor",
        hint: "Rule-based tips only",
        keywords: "advisor tips progression",
        run: () =>
          void navigate({
            to: "/app/intelligence",
            search: { tab: "advisor" },
            viewTransition: true,
          }),
      },
    ];

    const recents = loadRecentLookups()
      .slice(0, 5)
      .map((r) => ({
        id: `recent-${r.first}-${r.last}`,
        label: `${r.first} ${r.last}`,
        hint: "Recent lookup",
        keywords: `lookup recent ${r.first} ${r.last}`.toLowerCase(),
        run: () =>
          void navigate({
            to: "/lookup",
            search: { first: r.first, last: r.last },
            viewTransition: true,
          }),
      }));

    const last = loadLastEclipseRoute();
    const resume: PaletteItem[] =
      last && last !== "/app"
        ? [
            {
              id: "resume",
              label: "Resume last screen",
              hint: last,
              keywords: "resume last continue",
              run: () => {
                router.history.push(last);
              },
            },
          ]
        : [];

    return [...resume, ...base, ...recents];
  }, [navigate, router, open]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items;
    return items.filter(
      (item) =>
        item.label.toLowerCase().includes(q) ||
        item.hint.toLowerCase().includes(q) ||
        item.keywords.includes(q),
    );
  }, [items, query]);

  useEffect(() => {
    setActive(0);
  }, [query, open]);

  useEffect(() => {
    function onOpenEvent() {
      setOpen(true);
      setQuery("");
    }
    window.addEventListener("eclipse:open-palette", onOpenEvent);
    return () => window.removeEventListener("eclipse:open-palette", onOpenEvent);
  }, []);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((v) => !v);
        setQuery("");
        return;
      }
      if (!open) return;
      if (e.key === "Escape") setOpen(false);
      if (e.key === "ArrowDown") {
        e.preventDefault();
        setActive((i) => Math.min(i + 1, Math.max(0, filtered.length - 1)));
      }
      if (e.key === "ArrowUp") {
        e.preventDefault();
        setActive((i) => Math.max(i - 1, 0));
      }
      if (e.key === "Enter") {
        const hit = filtered[active];
        if (hit) {
          e.preventDefault();
          hit.run();
          setOpen(false);
          setQuery("");
        }
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, filtered, active]);

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) setQuery("");
      }}
    >
      <DialogContent variant="center" className="gap-3 p-4 sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Command palette</DialogTitle>
          <DialogDescription>Search heroes, tools and destinations.</DialogDescription>
        </DialogHeader>
        <label className="flex items-center gap-2 rounded-xl border border-border/70 bg-background px-3 py-2">
          <Search className="size-4 shrink-0 text-muted-foreground" aria-hidden />
          <input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search routes…"
            className="min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground"
            aria-label="Filter commands"
          />
          <kbd className="hidden rounded border border-border/60 px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground sm:inline">
            esc
          </kbd>
        </label>
        <ul className="max-h-72 space-y-1 overflow-y-auto" role="listbox" aria-label="Commands">
          {filtered.length === 0 && (
            <li className="px-2 py-6 text-center text-sm text-muted-foreground">No matches.</li>
          )}
          {filtered.map((item, index) => (
            <li key={item.id}>
              <button
                type="button"
                role="option"
                aria-selected={index === active}
                className={cn(
                  "pressable flex w-full items-center justify-between gap-3 rounded-xl border px-3 py-2.5 text-left transition-colors",
                  index === active
                    ? "border-primary/50 bg-primary/10"
                    : "border-transparent hover:border-border/50 hover:bg-foreground/5",
                )}
                onMouseEnter={() => setActive(index)}
                onClick={() => {
                  item.run();
                  setOpen(false);
                  setQuery("");
                }}
              >
                <span>
                  <span className="block text-sm font-semibold text-foreground">{item.label}</span>
                  <span className="block text-xs text-muted-foreground">{item.hint}</span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      </DialogContent>
    </Dialog>
  );
}
