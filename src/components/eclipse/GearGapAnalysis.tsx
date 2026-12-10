import { ArrowUpRight, Check } from "lucide-react";
import { useHeroBis } from "@/components/intelligence/use-hero-bis";
import { foreverDbSlotLabel, getForeverDbSlot } from "@/lib/intelligence/foreverdb-slots";
import type { EquippedItem } from "@/lib/wow-types";

export function GearGapAnalysis({
  className,
  spec,
  level,
  equipped,
}: {
  className: string;
  spec: string | null | undefined;
  level?: number | null;
  equipped: EquippedItem[];
}) {
  const query = useHeroBis(className, spec, level);
  if (!className || !spec)
    return (
      <p className="catalog-note">
        The hero needs a known specialization. Browse Best in Slot to choose one manually.
      </p>
    );
  if (query.isPending) return <p role="status">Loading ForeverDB rankings…</p>;
  if (!query.data?.ok)
    return (
      <p role="alert">
        {query.data?.reason ?? "Could not load rankings."}{" "}
        <button type="button" className="underline" onClick={() => void query.refetch()}>
          Retry
        </button>
      </p>
    );
  const items = new Map(equipped.map((item) => [item.slot, item]));
  const slots = query.data.bis.slots.flatMap((slot) => {
    const slotType = getForeverDbSlot(slot.slot);
    if (!slotType || !slot.best?.itemId) return [];
    const current = items.get(slotType);
    const matches = current?.id === slot.best.itemId;
    const listed = slot.alternatives?.some((item) => item.itemId === current?.id);
    const difference = current?.itemLevel != null ? slot.best.itemLevel - current.itemLevel : null;
    return [{ slot, current, matches, listed, difference }];
  });
  const matches = slots.filter((entry) => entry.matches).length;

  return (
    <section className="space-y-3" aria-label="Equipped items compared with ForeverDB rankings">
      <p className="catalog-note">
        {matches} of {slots.length} ranked slots match the top pick.
      </p>
      {!slots.length && <p role="status">No comparable slots were returned.</p>}
      <ul className="catalog-list">
        {slots.map(({ slot, current, matches: matchesTop, listed, difference }) => (
          <li key={slot.slot} className="gear-gap-row">
            <div>
              <span className="workspace-label">{foreverDbSlotLabel(slot.slot)}</span>
              <strong>{current?.name ?? "Empty slot"}</strong>
              <small>
                {matchesTop
                  ? "Matches top pick"
                  : listed
                    ? "Ranked alternative"
                    : current
                      ? "Different equipped item"
                      : "No item equipped"}
              </small>
            </div>
            <a
              href={slot.best.url || `https://foreverdb.net/item/${slot.best.itemId}`}
              target="_blank"
              rel="noreferrer"
            >
              <span>
                <strong>{slot.best.name}</strong>
                <small>
                  {difference != null && difference !== 0
                    ? `${difference > 0 ? "+" : ""}${difference} item level · top pick`
                    : "Top pick"}
                </small>
              </span>
              {matchesTop ? (
                <Check size={17} aria-hidden />
              ) : (
                <ArrowUpRight size={17} aria-hidden />
              )}
            </a>
          </li>
        ))}
      </ul>
      <p className="text-xs text-muted-foreground">
        Recommendations from{" "}
        <a className="underline" href="https://foreverdb.net" target="_blank" rel="noreferrer">
          ForeverDB.net
        </a>
        . Item level is shown for comparison.
      </p>
    </section>
  );
}
