import { Link } from "@tanstack/react-router";
import { ArrowUpRight } from "lucide-react";
import { WowheadItemLink } from "@/components/intelligence/WowheadItemLink";
import { qualityLabel } from "@/lib/equipment";
import { cn } from "@/lib/utils";
import type { EquippedItem, ItemStatLine, Quality } from "@/lib/wow-types";

const QUALITY_TEXT: Record<Quality, string> = {
  POOR: "text-quality-poor",
  COMMON: "text-quality-common",
  UNCOMMON: "text-quality-uncommon",
  RARE: "text-quality-rare",
  EPIC: "text-quality-epic",
  LEGENDARY: "text-quality-legendary",
  ARTIFACT: "text-quality-legendary",
  HEIRLOOM: "text-quality-rare",
};

const QUALITY_RING: Record<Quality, string> = {
  POOR: "ring-quality-poor/60",
  COMMON: "ring-quality-common/50",
  UNCOMMON: "ring-quality-uncommon/70",
  RARE: "ring-quality-rare/70",
  EPIC: "ring-quality-epic/70",
  LEGENDARY: "ring-quality-legendary/80",
  ARTIFACT: "ring-quality-legendary/80",
  HEIRLOOM: "ring-quality-rare/70",
};

const QUALITY_CSS_VAR: Record<Quality, string> = {
  POOR: "var(--quality-poor)",
  COMMON: "var(--quality-common)",
  UNCOMMON: "var(--quality-uncommon)",
  RARE: "var(--quality-rare)",
  EPIC: "var(--quality-epic)",
  LEGENDARY: "var(--quality-legendary)",
  ARTIFACT: "var(--quality-legendary)",
  HEIRLOOM: "var(--quality-rare)",
};

/**
 * Cinematic WoW-style item tooltip. Only renders fields present on the equipped
 * item payload — never invents missing Blizzard data.
 */
export function ItemInspectPanel({
  item,
  sample = false,
  catalog = false,
}: {
  item: EquippedItem;
  sample?: boolean;
  catalog?: boolean;
}) {
  const quality = item.quality;
  const statLines: ItemStatLine[] =
    item.statLines && item.statLines.length > 0
      ? item.statLines
      : item.stats
          .filter(
            (line) =>
              line !== item.armor &&
              line !== item.weaponDamage &&
              line !== item.weaponDps &&
              line !== item.weaponSpeed,
          )
          .map((text) => ({ text }) satisfies ItemStatLine);

  const hasCombatBlock = !!(
    item.armor ||
    item.weaponDamage ||
    item.weaponDps ||
    item.weaponSpeed ||
    statLines.length
  );

  return (
    <div
      className="item-inspect"
      data-quality={quality.toLowerCase()}
      style={{ ["--quality-ring" as string]: QUALITY_CSS_VAR[quality] }}
    >
      <header className="flex items-start gap-3">
        {item.iconUrl ? (
          <span
            className={cn(
              "relative size-12 shrink-0 overflow-hidden rounded-lg bg-background ring-2 sm:size-14",
              QUALITY_RING[quality],
            )}
          >
            <img src={item.iconUrl} alt="" className="size-full object-cover" draggable={false} />
          </span>
        ) : null}
        <div className="min-w-0 flex-1 pr-8">
          <h2
            className={cn("text-lg font-semibold leading-snug sm:text-xl", QUALITY_TEXT[quality])}
          >
            {item.name}
          </h2>
          <p className="mt-1 text-xs text-muted-foreground sm:text-sm">
            {[item.slotName, qualityLabel(quality), item.subclass].filter(Boolean).join(" · ")}
          </p>
        </div>
      </header>

      <dl className="item-inspect-meta mt-3 grid gap-1 text-sm">
        {item.itemLevel != null && (
          <div className="flex justify-between gap-3">
            <dt className="text-muted-foreground">Item Level</dt>
            <dd className="font-semibold text-foreground">{item.itemLevel}</dd>
          </div>
        )}
        {item.binding && (
          <div className="flex justify-between gap-3">
            <dt className="text-muted-foreground">Binding</dt>
            <dd className="text-foreground/90">{item.binding}</dd>
          </div>
        )}
        {item.inventoryType && item.inventoryType !== item.slotName && (
          <div className="flex justify-between gap-3">
            <dt className="text-muted-foreground">Type</dt>
            <dd className="text-foreground/90">{item.inventoryType}</dd>
          </div>
        )}
        {item.uniqueEquipped && <p className="text-sm text-foreground/90">{item.uniqueEquipped}</p>}
      </dl>

      {item.transmog && (
        <section className="item-inspect-section" aria-label="Transmog">
          <h3 className="item-inspect-kicker">Transmog</h3>
          <p className="text-sm text-foreground">{item.transmog}</p>
        </section>
      )}

      {hasCombatBlock && (
        <section className="item-inspect-section" aria-label="Combat stats">
          {item.weaponDamage && <p className="text-foreground">{item.weaponDamage}</p>}
          {item.weaponSpeed && <p className="text-muted-foreground">{item.weaponSpeed}</p>}
          {item.weaponDps && <p className="text-muted-foreground">{item.weaponDps}</p>}
          {item.armor && <p className="text-foreground">{item.armor}</p>}
          {statLines.length > 0 && (
            <ul className="mt-1 grid gap-0.5">
              {statLines.map((line, index) => (
                <li
                  key={`${line.text}-${index}`}
                  className={cn(
                    line.isNegated && "text-muted-foreground/70 line-through",
                    line.isEquipBonus && "text-accent",
                    !line.isNegated && !line.isEquipBonus && "text-foreground/90",
                  )}
                >
                  {line.text}
                </li>
              ))}
            </ul>
          )}
        </section>
      )}

      {item.enchantments && item.enchantments.length > 0 && (
        <section className="item-inspect-section" aria-label="Enchantments">
          <h3 className="item-inspect-kicker">Enchantments</h3>
          <ul className="grid gap-1">
            {item.enchantments.map((ench, index) => (
              <li key={`${ench.text}-${index}`} className="text-accent">
                {ench.text}
                {ench.sourceItemName ? (
                  <span className="text-muted-foreground"> ({ench.sourceItemName})</span>
                ) : null}
              </li>
            ))}
          </ul>
        </section>
      )}

      {item.sockets && item.sockets.length > 0 && (
        <section className="item-inspect-section" aria-label="Gems and sockets">
          <h3 className="item-inspect-kicker">Sockets</h3>
          <ul className="grid gap-1.5">
            {item.sockets.map((socket, index) => (
              <li key={`${socket.text}-${index}`} className="flex items-center gap-2">
                {socket.iconUrl ? (
                  <img
                    src={socket.iconUrl}
                    alt=""
                    className="size-5 rounded-sm ring-1 ring-border/60"
                    draggable={false}
                  />
                ) : (
                  <span
                    className={cn(
                      "size-5 rounded-sm border border-dashed border-border/70",
                      socket.empty && "opacity-60",
                    )}
                    aria-hidden
                  />
                )}
                <span className={socket.empty ? "text-muted-foreground" : "text-accent"}>
                  {socket.text}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {item.spells && item.spells.length > 0 && (
        <section className="item-inspect-section" aria-label="Special abilities">
          <h3 className="item-inspect-kicker">Special abilities</h3>
          <ul className="grid gap-2">
            {item.spells.map((spell, index) => (
              <li key={`${spell.text}-${index}`} className="text-sm leading-relaxed text-accent">
                {spell.spellName ? (
                  <span className="mb-0.5 block text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    {spell.spellName}
                  </span>
                ) : null}
                {spell.text}
              </li>
            ))}
          </ul>
        </section>
      )}

      {item.set && (
        <section className="item-inspect-section" aria-label="Set bonus">
          <h3 className="item-inspect-kicker text-gold">{item.set.name}</h3>
          {item.set.summary && (
            <p className="mb-2 text-xs text-muted-foreground">{item.set.summary}</p>
          )}
          {item.set.pieces.length > 0 && (
            <ul className="mb-2 grid gap-0.5 text-sm">
              {item.set.pieces.map((piece) => (
                <li
                  key={piece.name}
                  className={piece.equipped ? "text-foreground" : "text-muted-foreground/70"}
                >
                  {piece.name}
                </li>
              ))}
            </ul>
          )}
          {item.set.bonuses.length > 0 && (
            <ul className="grid gap-1.5 text-sm">
              {item.set.bonuses.map((bonus, index) => (
                <li
                  key={`${bonus.text}-${index}`}
                  className={bonus.active ? "text-accent" : "text-muted-foreground/75"}
                >
                  {bonus.text}
                </li>
              ))}
            </ul>
          )}
        </section>
      )}

      {(item.levelRequirement || item.classRequirement || item.durability) && (
        <section className="item-inspect-section item-inspect-footer" aria-label="Requirements">
          {item.levelRequirement && (
            <p className="text-sm text-foreground/85">{item.levelRequirement}</p>
          )}
          {item.classRequirement && (
            <p className="text-sm text-foreground/85">{item.classRequirement}</p>
          )}
          {item.durability && <p className="text-sm text-muted-foreground">{item.durability}</p>}
        </section>
      )}

      {item.description && (
        <p className="mt-3 border-t border-border/50 pt-3 text-sm italic leading-relaxed text-gold/90">
          &ldquo;{item.description}&rdquo;
        </p>
      )}

      {!sample && (
        <div className="mt-3 flex flex-wrap items-center gap-3 border-t border-border/40 pt-2 text-xs">
          {catalog && (
            <Link
              to="/app/intelligence"
              search={{ tab: "items", q: String(item.id) }}
              className="catalog-inline-action"
            >
              Item catalogue <ArrowUpRight size={14} aria-hidden />
            </Link>
          )}
          <WowheadItemLink
            itemId={item.id}
            name="Wowhead Forever"
            className="text-muted-foreground"
          />
        </div>
      )}
    </div>
  );
}
