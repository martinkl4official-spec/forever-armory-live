import { Component, lazy, Suspense, useId, useState, type ReactNode } from "react";
import { ClientOnly } from "@tanstack/react-router";
import { Box, ExternalLink, Flag, List, Maximize, RefreshCw, ScanLine, Shield } from "lucide-react";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { ArmoryTools } from "@/components/eclipse/ArmoryTools";
import { chooseHands, chooseModel } from "@/lib/character-model";
import { SLOT_LABELS, characterFullName, type Character, type SlotType } from "@/lib/wow-types";
import { CharacterPortrait } from "./CharacterPortrait";
import { EquipmentSlot } from "./EquipmentSlot";
import { FactionBackdrop } from "./FactionBackdrop";

const CharacterViewer = lazy(() => import("./CharacterViewer"));

const RACKS = [
  {
    id: "armor",
    label: "Armor",
    slots: ["HEAD", "NECK", "SHOULDER", "BACK", "CHEST", "SHIRT", "TABARD", "WRIST"],
  },
  {
    id: "accessories",
    label: "Accessories",
    slots: ["HANDS", "WAIST", "LEGS", "FEET", "FINGER_1", "FINGER_2", "TRINKET_1", "TRINKET_2"],
  },
  { id: "weapons", label: "Weapons", slots: ["MAIN_HAND", "OFF_HAND", "RANGED"] },
] as const satisfies readonly { id: string; label: string; slots: readonly SlotType[] }[];
export function ArmoryLoading() {
  return (
    <div role="status" aria-busy="true" className="armory-loading">
      <Shield size={22} aria-hidden /> Loading character sheet…
    </div>
  );
}

class ViewerErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  override state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }

  override render() {
    return this.state.failed ? (
      <p className="armory-model-status" role="status">
        3D preview unavailable on this device.
      </p>
    ) : (
      this.props.children
    );
  }
}

function CharacterIdentity({
  character,
  source,
}: {
  character: Character;
  source: "blizzard" | "sample";
}) {
  const lastSeen = character.lastLogin
    ? new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: "UTC" }).format(
        character.lastLogin,
      )
    : null;
  const coverage = character.itemLevelCoverage;
  const itemLevelLabel = coverage
    ? `Average of ${coverage.known} of ${coverage.equipped} equipped pieces with known item levels`
    : undefined;
  return (
    <header className="armory-profile-details">
      <div className="armory-identity">
        <p className="armory-eyebrow">
          {source === "sample" ? "Sample character" : "Forever EU"} · {character.realm}
        </p>
        <h2>{characterFullName(character)}</h2>
        <p>
          {[character.race, character.spec, character.className].filter(Boolean).join(" ")}
          {character.guild && <span className="armory-guild"> · {character.guild}</span>}
        </p>
      </div>
      <dl className="armory-stats">
        <div>
          <dt>Level</dt>
          <dd>{character.level}</dd>
        </div>
        <div>
          <dt>Item level</dt>
          <dd title={itemLevelLabel}>
            {coverage && coverage.known < coverage.equipped && (
              <>
                <span aria-hidden>≈</span>
                <span className="sr-only">Approximately </span>
              </>
            )}
            {character.itemLevel ?? "—"}
          </dd>
        </div>
        <div>
          <dt>Last seen</dt>
          <dd>{lastSeen ?? "—"}</dd>
        </div>
      </dl>
      <ArmoryTools
        firstName={character.name}
        lastName={character.surname ?? ""}
        className={character.className}
        level={character.level}
        itemLevel={character.itemLevel}
        realm={character.realm}
        source={source}
      />
    </header>
  );
}

function CharacterStage({
  character,
  source,
  imageVersion,
}: {
  character: Character;
  source: "blizzard" | "sample";
  imageVersion: number;
}) {
  const [preview, setPreview] = useState(false);
  const hands = chooseHands(character);
  const faction = { HORDE: "Horde", ALLIANCE: "Alliance", NEUTRAL: "Neutral" }[character.faction];
  const hasPortrait = Boolean(character.renderUrl || character.avatarUrl);
  const officialProfile =
    source === "blizzard" && character.surname
      ? `https://worldofwarcraft.blizzard.com/en-gb/forever/eu/armory/character/${encodeURIComponent(
          `${character.name}-${character.surname}`.toLowerCase(),
        )}/`
      : undefined;
  return (
    <div className="armory-picture" data-faction={character.faction.toLowerCase()}>
      {character.renderUrl || character.avatarUrl ? (
        <CharacterPortrait character={character} imageVersion={imageVersion} />
      ) : (
        <>
          <FactionBackdrop faction={character.faction} living={false} />
          {preview ? (
            <ClientOnly fallback={<p className="armory-model-status">Loading 3D preview…</p>}>
              <ViewerErrorBoundary>
                <Suspense fallback={<p className="armory-model-status">Loading 3D preview…</p>}>
                  <CharacterViewer
                    model={chooseModel(character.race, character.className)}
                    right={hands.right}
                    left={hands.left}
                    faction={character.faction}
                  />
                </Suspense>
              </ViewerErrorBoundary>
            </ClientOnly>
          ) : (
            <button type="button" className="armory-preview" onClick={() => setPreview(true)}>
              <Box size={17} aria-hidden /> View class model
            </button>
          )}
        </>
      )}
      <div className="armory-gallery-top">
        <span className="armory-faction">
          <Flag size={12} aria-hidden />
          {faction}
        </span>
        {hasPortrait && (
          <Dialog>
            <DialogTrigger asChild>
              <button type="button" className="armory-action" aria-label="Enlarge portrait">
                <Maximize size={17} aria-hidden />
              </button>
            </DialogTrigger>
            <DialogContent className="armory-portrait-dialog">
              <DialogTitle>{characterFullName(character)}</DialogTitle>
              <DialogDescription className="sr-only">
                Official Blizzard character portrait
              </DialogDescription>
              <div className="armory-picture">
                <CharacterPortrait character={character} imageVersion={imageVersion} />
              </div>
              {officialProfile && (
                <a
                  className="armory-text-action"
                  href={officialProfile}
                  target="_blank"
                  rel="noreferrer"
                >
                  View on Blizzard Armory <ExternalLink size={15} aria-hidden />
                </a>
              )}
            </DialogContent>
          </Dialog>
        )}
      </div>
    </div>
  );
}
function CharacterProfessions({ professions }: { professions: Character["professions"] }) {
  const heading = useId();
  return (
    <section className="armory-professions" aria-labelledby={heading}>
      <h2 id={heading}>Professions</h2>
      {professions?.length ? (
        <div className="armory-profession-groups">
          {(["primary", "secondary"] as const).map((category) => {
            const entries = professions.filter((profession) => profession.category === category);
            return (
              entries.length > 0 && (
                <div key={category}>
                  <h3>{category === "primary" ? "Primary" : "Secondary"}</h3>
                  <dl>
                    {entries.map(({ name, rank, maxRank, specialization }) => (
                      <div className="armory-profession-row" key={name}>
                        <dt>
                          {name}
                          {specialization && <small>{specialization}</small>}
                        </dt>
                        <dd>
                          {rank}
                          {maxRank !== undefined && <span> / {maxRank}</span>}
                        </dd>
                      </div>
                    ))}
                  </dl>
                </div>
              )
            );
          })}
        </div>
      ) : (
        <p>
          {professions
            ? "Blizzard reports no learned professions."
            : "Profession ranks are currently unavailable."}
        </p>
      )}
    </section>
  );
}

export function CharacterArmory({
  character,
  source,
  catalog = false,
  onRefresh,
  fetching = false,
}: {
  character: Character;
  source: "blizzard" | "sample";
  catalog?: boolean;
  onRefresh?: (() => Promise<string | undefined>) | undefined;
  fetching?: boolean;
}) {
  const [layout, setLayout] = useState<"stage" | "list">("stage");
  const [previewedSlot, setPreviewedSlot] = useState<SlotType>();
  const [refreshing, setRefreshing] = useState(false);
  const [refreshStatus, setRefreshStatus] = useState("");
  const [imageVersion, setImageVersion] = useState(0);
  const items = new Map(character.items.map((item) => [item.slot, item]));
  const previewed = previewedSlot ? items.get(previewedSlot) : undefined;
  const slotCount = RACKS.reduce((count, rack) => count + rack.slots.length, 0);
  const equippedCount = RACKS.reduce(
    (count, rack) => count + rack.slots.filter((slot) => items.has(slot)).length,
    0,
  );

  async function refresh() {
    if (!onRefresh || refreshing || fetching) return;
    setRefreshing(true);
    setRefreshStatus("Refreshing character…");
    try {
      const error = await onRefresh();
      if (error) {
        setRefreshStatus(error);
      } else {
        setImageVersion(Date.now());
        setRefreshStatus(
          "Character refreshed. Blizzard may publish portrait changes later than gear.",
        );
      }
    } catch {
      setRefreshStatus("Could not refresh the character. Try again.");
    } finally {
      setRefreshing(false);
    }
  }

  return (
    <section aria-label={characterFullName(character) + " armory"} className="armory-spread">
      <CharacterIdentity character={character} source={source} />
      <section className="armory-inventory" aria-label="Equipped items">
        <header className="armory-inventory-heading">
          <div className="armory-equipment-title">
            <h2>Equipment</h2>
            <span>
              {equippedCount} / {slotCount}
            </span>
          </div>
          <div className="armory-inventory-actions">
            {source === "blizzard" && onRefresh && (
              <button
                type="button"
                className="armory-refresh"
                disabled={refreshing || fetching}
                onClick={() => void refresh()}
              >
                <RefreshCw size={16} aria-hidden />
                <span>Refresh</span>
              </button>
            )}
            <div className="armory-layout-switch" role="group" aria-label="Equipment layout">
              <button
                type="button"
                onClick={() => setLayout("stage")}
                aria-pressed={layout === "stage"}
                aria-label="Character layout"
                title="Character layout"
              >
                <ScanLine size={17} aria-hidden />
              </button>
              <button
                type="button"
                onClick={() => setLayout("list")}
                aria-pressed={layout === "list"}
                aria-label="Equipment list"
                title="Equipment list"
              >
                <List size={17} aria-hidden />
              </button>
            </div>
          </div>
        </header>
        <p className={refreshStatus ? "armory-refresh-status" : "sr-only"} role="status">
          {refreshStatus}
        </p>
        <div className="armory-display" data-layout={layout}>
          {layout === "stage" && (
            <CharacterStage
              key={characterFullName(character)}
              character={character}
              source={source}
              imageVersion={imageVersion}
            />
          )}
          {RACKS.map((rack) => (
            <section
              key={rack.id}
              className="armory-rack"
              data-rack={rack.id}
              aria-label={rack.label}
            >
              {layout === "list" && <h3>{rack.label}</h3>}
              <ul className="armory-equipment">
                {rack.slots.map((slot) => (
                  <EquipmentSlot
                    key={slot}
                    slot={slot}
                    item={items.get(slot)}
                    sample={source === "sample"}
                    onPreview={setPreviewedSlot}
                    focused={previewedSlot === slot}
                    catalog={catalog}
                  />
                ))}
              </ul>
            </section>
          ))}
        </div>
        {layout === "stage" && (
          <div className="armory-readout">
            {previewed && previewedSlot ? (
              <>
                <span>{SLOT_LABELS[previewedSlot]}</span>
                <strong>{previewed.name}</strong>
                {previewed.itemLevel != null && <small>Item level {previewed.itemLevel}</small>}
              </>
            ) : (
              <span>Choose an item to inspect</span>
            )}
          </div>
        )}
      </section>
      {source === "blizzard" && <CharacterProfessions professions={character.professions} />}
      {character.itemLevelsFromForeverDb && (
        <p className="armory-refresh-status">
          Item level data from{" "}
          <a className="underline" href="https://foreverdb.net" target="_blank" rel="noreferrer">
            ForeverDB.net
          </a>
          .
        </p>
      )}
    </section>
  );
}
