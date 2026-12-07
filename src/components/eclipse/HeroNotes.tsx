import { useEffect, useState } from "react";

import { loadHeroNote, saveHeroNote } from "@/lib/eclipse-notes";

/** Local-only scratch notes for a hero — never synced, never treated as game data. */
export function HeroNotes({ heroId }: { heroId: string }) {
  const [value, setValue] = useState("");
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    setValue(loadHeroNote(heroId));
    setSaved(false);
  }, [heroId]);

  return (
    <section className="eclipse-panel space-y-2 px-2" data-print-hide>
      <div className="flex items-center justify-between gap-2">
        <p className="eclipse-kicker">Local notes</p>
        {saved && <span className="text-[11px] text-primary">Saved on device</span>}
      </div>
      <textarea
        value={value}
        onChange={(e) => setValue(e.target.value)}
        onBlur={() => {
          saveHeroNote(heroId, value);
          setSaved(true);
          window.setTimeout(() => setSaved(false), 1400);
        }}
        rows={3}
        maxLength={2000}
        placeholder="Personal reminders for this hero (device only)…"
        className="w-full resize-y rounded-xl border border-border/60 bg-background/70 px-3 py-2 text-sm outline-none placeholder:text-muted-foreground focus:border-primary/50"
      />
    </section>
  );
}
