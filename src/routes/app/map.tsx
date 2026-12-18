import { useEffect, useRef, useState } from "react";
import { Link, createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { ArrowLeft, ArrowUpRight, ChevronLeft, ChevronRight, MapPin } from "lucide-react";
import { z } from "zod";

import { AppShell } from "@/components/eclipse/AppShell";
import { SkeletonBlock } from "@/components/eclipse/SkeletonBlock";
import { Button } from "@/components/ui/button";
import { loadWishlist, type WishlistEntry } from "@/lib/eclipse-wishlist";
import { listMyHeroes } from "@/lib/heroes.functions";
import { listMyGearSets } from "@/lib/intelligence.functions";
import { guardJourney } from "@/lib/journey-guard";
import { SLOT_LABELS, type SlotType } from "@/lib/wow-types";

export const Route = createFileRoute("/app/map")({
  validateSearch: z.object({ hero: z.string().optional().catch(undefined) }),
  beforeLoad: () => guardJourney(["app"]),
  head: () => ({ meta: [{ title: "Map Table — Forever Armory" }] }),
  component: MapTable,
});

const PAGE_SIZE = 6;
const NOTE_LIMIT = 1200;

interface GearPin {
  key: string;
  itemId: number;
  name: string;
  slot?: string | null;
  iconUrl?: string | null;
  source: string;
  planNotes?: string | null;
  itemLevel?: number;
  quality?: string;
}

function MapTable() {
  const { journey } = Route.useRouteContext();
  const { hero } = Route.useSearch();
  const loadSets = useServerFn(listMyGearSets);
  const loadHeroes = useServerFn(listMyHeroes);
  const query = useQuery({
    queryKey: ["intel-gear-sets"],
    queryFn: () => loadSets(),
    staleTime: 60_000,
  });
  const heroes = useQuery({
    queryKey: ["my-heroes"],
    queryFn: () => loadHeroes(),
    staleTime: 30_000,
    enabled: Boolean(hero),
  });
  const chosenHero = heroes.data?.find((entry) => entry.id === hero);
  const [wishlist, setWishlist] = useState<WishlistEntry[] | null>(null);
  useEffect(() => setWishlist(loadWishlist()), []);

  const localKey = JSON.stringify(["fa-map-goals", journey.user?.id, hero]);
  const [local, setLocal] = useState<GearPin[]>([]);
  const [localError, setLocalError] = useState("");
  useEffect(() => {
    try {
      const value: unknown = JSON.parse(localStorage.getItem(localKey) ?? "[]");
      setLocal(
        Array.isArray(value)
          ? value.filter(
              (pin) => pin && typeof pin.name === "string" && Number.isSafeInteger(pin.itemId),
            )
          : [],
      );
    } catch {
      setLocal([]);
    }
    setLocalError("");
  }, [localKey]);

  function updateLocal(next: GearPin[]) {
    try {
      localStorage.setItem(localKey, JSON.stringify(next));
      setLocal(next);
      setLocalError("");
    } catch {
      setLocalError("Couldn’t save this goal on your device.");
    }
  }

  const sets = query.data?.sets.filter((set) => !hero || !set.heroId || set.heroId === hero) ?? [];
  const pins: GearPin[] = [
    ...local,
    ...sets.flatMap((set) =>
      Object.entries(set.slots)
        .filter(([, item]) => !item.obtained)
        .map(([slot, item]) => ({
          key: `set:${set.id}:${slot}:${item.itemId}`,
          itemId: item.itemId,
          name: item.itemName ?? `Item ${item.itemId}`,
          iconUrl: item.iconUrl ?? null,
          slot: SLOT_LABELS[slot as SlotType] ?? slot,
          source: set.name,
          planNotes: set.notes,
        })),
    ),
    ...(wishlist ?? []).map((item) => ({
      key: `wishlist:${item.itemId}`,
      itemId: item.itemId,
      name: item.itemName,
      iconUrl: item.iconUrl ?? null,
      slot: item.slot,
      itemLevel: item.itemLevel,
      quality: item.quality,
      source: "Wishlist",
    })),
  ];

  return (
    <AppShell profile={journey.profile} active="learning" wide className="map-room-shell">
      <div className="map-room">
        <nav className="lodge-path" aria-label="Room navigation">
          <Link to="/app/learning" search={{ hero }}>
            <ArrowLeft size={16} aria-hidden /> Learning Room
          </Link>
          <Link to="/app" search={{ hero }}>
            Campsite
          </Link>
        </nav>
        <details className="map-add-goal">
          <summary>Add gear goal</summary>
          <form
            onSubmit={(event) => {
              event.preventDefault();
              const form = event.currentTarget;
              const data = new FormData(form);
              const itemId = Number(data.get("itemId"));
              const name = String(data.get("name") ?? "").trim();
              if (!name || !Number.isSafeInteger(itemId) || itemId < 1) return;
              updateLocal([
                { key: `local:${itemId}`, itemId, name, source: "Personal goal" },
                ...local.filter((pin) => pin.itemId !== itemId),
              ]);
            }}
          >
            <label>
              Item name
              <input name="name" required maxLength={100} />
            </label>
            <label>
              Item ID
              <input name="itemId" required inputMode="numeric" pattern="[0-9]+" />
            </label>
            <Button type="submit">Pin item</Button>
          </form>
          {localError && <p role="alert">{localError}</p>}
        </details>
        <Pinboard
          key={hero ?? ""}
          hero={hero}
          heroName={chosenHero ? `${chosenHero.firstName} ${chosenHero.lastName}` : undefined}
          owner={journey.user?.id}
          pins={pins}
          loading={query.isPending || wishlist === null}
          failed={query.isError || query.data?.ok === false}
          onRemove={(key) => updateLocal(local.filter((pin) => pin.key !== key))}
          failureMessage={query.data?.ok === false ? query.data.message : undefined}
          retry={() => void query.refetch()}
        />
      </div>
    </AppShell>
  );
}

function Pinboard({
  hero,
  heroName,
  owner,
  pins,
  loading,
  failed,
  retry,
  failureMessage,
  onRemove,
}: {
  hero: string | undefined;
  heroName: string | undefined;
  owner: string | undefined;
  pins: GearPin[];
  loading: boolean;
  failed: boolean;
  retry: () => void;
  failureMessage: string | undefined;
  onRemove: (key: string) => void;
}) {
  const [page, setPage] = useState(0);
  const [selectedKey, setSelectedKey] = useState<string>();
  const detail = useRef<HTMLElement>(null);
  const pageCount = Math.max(1, Math.ceil(pins.length / PAGE_SIZE));
  const currentPage = Math.min(page, pageCount - 1);
  const first = currentPage * PAGE_SIZE;
  const visible = pins.slice(first, first + PAGE_SIZE);
  const selected = visible.find((pin) => pin.key === selectedKey) ?? visible[0];

  function selectPin(pin: GearPin, scroll: boolean) {
    setSelectedKey(pin.key);
    if (scroll && window.matchMedia("(max-width: 700px)").matches) {
      requestAnimationFrame(() => detail.current?.scrollIntoView({ block: "nearest" }));
    }
  }

  return (
    <>
      <header className="lodge-scene map-scene pinboard-scene">
        <div className="lodge-scene-copy">
          <h1>Map Table</h1>
          {heroName && <p>{heroName}’s gear goals</p>}
        </div>
        {visible.length > 0 && (
          <ol className="pinboard-markers" aria-label="Map pins" start={first + 1}>
            {visible.map((pin, index) => (
              <li key={pin.key}>
                <button
                  type="button"
                  aria-label={`Pin ${first + index + 1}: ${pin.name}`}
                  aria-pressed={selected?.key === pin.key}
                  aria-controls="map-pin-details"
                  title={pin.name}
                  onClick={(event) => selectPin(pin, event.detail > 0)}
                >
                  <MapPin aria-hidden />
                  <span>{first + index + 1}</span>
                </button>
              </li>
            ))}
          </ol>
        )}
      </header>
      <div className="pinboard-workspace">
        <section className="learning-book map-pins" aria-labelledby="map-pins-heading">
          <header className="learning-book-header">
            <h2 id="map-pins-heading">Gear goals</h2>
            <Link to="/app/intelligence" search={{ tab: "builds", hero }}>
              Manage gear sets <ArrowUpRight size={16} aria-hidden />
            </Link>
          </header>
          {failed && (
            <p role="status">
              {failureMessage ?? "Gear sets couldn’t load."} Personal goals and wishlist pins are
              available on this device.{" "}
              <button className="underline" type="button" onClick={retry}>
                Retry
              </button>
            </p>
          )}
          {loading && !visible.length && (
            <div role="status" aria-label="Loading gear goals">
              <SkeletonBlock className="h-20" />
            </div>
          )}
          {!loading && !failed && pins.length === 0 && (
            <p>Save a gear set or wishlist item to place your first pin.</p>
          )}
          <ul className="catalog-list">
            {visible.map((pin, index) => (
              <li key={pin.key}>
                <button
                  type="button"
                  className="catalog-list-action pinboard-row"
                  aria-pressed={selected?.key === pin.key}
                  aria-controls="map-pin-details"
                  onClick={(event) => selectPin(pin, event.detail > 0)}
                >
                  <span className="pinboard-index" aria-hidden>
                    {first + index + 1}
                  </span>
                  <span>
                    <strong>{pin.name}</strong>
                    <small>{[pin.source, pin.slot].filter(Boolean).join(" · ")}</small>
                  </span>
                </button>
              </li>
            ))}
          </ul>
          {pageCount > 1 && (
            <nav className="pinboard-pagination" aria-label="Gear goal pages">
              <Button
                variant="outline"
                size="icon"
                aria-label="Previous pins"
                disabled={currentPage === 0}
                onClick={() => setPage(currentPage - 1)}
              >
                <ChevronLeft aria-hidden />
              </Button>
              <span role="status">
                {first + 1}–{first + visible.length} of {pins.length}
              </span>
              <Button
                variant="outline"
                size="icon"
                aria-label="Next pins"
                disabled={currentPage === pageCount - 1}
                onClick={() => setPage(currentPage + 1)}
              >
                <ChevronRight aria-hidden />
              </Button>
            </nav>
          )}
        </section>
        {selected && (
          <section
            className="learning-book pinboard-details"
            id="map-pin-details"
            aria-labelledby="map-pin-heading"
            ref={detail}
          >
            <PinDetails key={selected.key} pin={selected} hero={hero} owner={owner} />
            {selected.key.startsWith("local:") && (
              <Button variant="ghost" onClick={() => onRemove(selected.key)}>
                Remove personal pin
              </Button>
            )}
          </section>
        )}
      </div>
    </>
  );
}

function PinDetails({
  pin,
  hero,
  owner,
}: {
  pin: GearPin;
  hero: string | undefined;
  owner: string | undefined;
}) {
  const storageKey = JSON.stringify(["fa-map-note", owner ?? null, hero ?? null, pin.key]);
  const [note, setNote] = useState(() => {
    try {
      return localStorage.getItem(storageKey) ?? "";
    } catch {
      return "";
    }
  });
  const [notice, setNotice] = useState("");
  const heading = [pin.slot, pin.itemLevel && `Item level ${pin.itemLevel}`, pin.quality].filter(
    Boolean,
  );

  function saveNote() {
    try {
      if (note.trim()) localStorage.setItem(storageKey, note.trim());
      else localStorage.removeItem(storageKey);
      setNotice(note.trim() ? "Farm note saved on this device." : "Farm note cleared.");
    } catch {
      setNotice("Couldn’t save the note on this device.");
    }
  }

  return (
    <>
      <div className="pinboard-item">
        {pin.iconUrl && <img src={pin.iconUrl} alt="" width={48} height={48} />}
        <div>
          <h2 id="map-pin-heading">{pin.name}</h2>
          <p>{heading.join(" · ") || `Item #${pin.itemId}`}</p>
          <p>From {pin.source}</p>
        </div>
      </div>
      <Link
        className="pinboard-item-link"
        to="/app/intelligence"
        search={{ tab: "items", q: String(pin.itemId), hero }}
      >
        Full item details <ArrowUpRight size={16} aria-hidden />
      </Link>
      {pin.planNotes?.trim() && (
        <div className="pinboard-plan-note">
          <h3>Gear set notes</h3>
          <p>{pin.planNotes}</p>
        </div>
      )}
      <form
        className="pinboard-note"
        onSubmit={(event) => {
          event.preventDefault();
          saveNote();
        }}
      >
        <label htmlFor="map-farm-note">Farm notes</label>
        <textarea
          id="map-farm-note"
          rows={3}
          maxLength={NOTE_LIMIT}
          value={note}
          placeholder="Boss, dungeon, or next step"
          onChange={(event) => {
            setNote(event.target.value);
            setNotice("");
          }}
        />
        <div>
          <Button type="submit" variant="outline">
            Save note
          </Button>
          <span role="status">{notice}</span>
        </div>
      </form>
    </>
  );
}
