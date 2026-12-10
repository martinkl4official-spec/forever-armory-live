import { Component, lazy, Suspense, useId, useState, type ReactNode } from "react";
import { ClientOnly } from "@tanstack/react-router";
import { ArrowDown, Box, Flag, Shield } from "lucide-react";

import { ArmoryTools } from "@/components/eclipse/ArmoryTools";
import { chooseHands, chooseModel } from "@/lib/character-model";
import { characterFullName, type Character, type SlotType } from "@/lib/wow-types";
import { CharacterPortrait } from "./CharacterPortrait";
import { EquipmentSlot } from "./EquipmentSlot";
import { FactionBackdrop } from "./FactionBackdrop";
import "@/styles/heroes-rebirth.css";

const CharacterViewer = lazy(() => import("./CharacterViewer"));

const GROUPS = {
  Armor: [
    "HEAD",
    "SHOULDER",
    "BACK",
    "CHEST",
    "WRIST",
    "HANDS",
    "WAIST",
    "LEGS",
    "FEET",
    "SHIRT",
    "TABARD",
  ],
  Jewelry: ["NECK", "FINGER_1", "FINGER_2", "TRINKET_1", "TRINKET_2"],
  Weapons: ["MAIN_HAND", "OFF_HAND", "RANGED"],
} satisfies Record<string, SlotType[]>;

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

function CharacterStage({
  character,
  source,
  equipmentId,
}: {
  character: Character;
  source: "blizzard" | "sample";
  equipmentId: string;
}) {
  const [preview, setPreview] = useState(false);
  const hands = chooseHands(character);
  const faction = { HORDE: "Horde", ALLIANCE: "Alliance", NEUTRAL: "Neutral" }[character.faction];
  const lastSeen = character.lastLogin
    ? new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: "UTC" }).format(
        character.lastLogin,
      )
    : null;
  return (
    <section className="armory-gallery" aria-label="Character profile">
      <div className="armory-profile-details">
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
            <dd>{character.itemLevel ?? "—"}</dd>
          </div>
          <div>
            <dt>Last seen</dt>
            <dd>{lastSeen ?? "—"}</dd>
          </div>
        </dl>
        <a className="armory-equipment-jump" href={`#${equipmentId}`}>
          View equipment <ArrowDown size={16} aria-hidden />
        </a>
      </div>
      <div className="armory-picture" data-class={character.className.toLowerCase()}>
        {character.renderUrl || character.avatarUrl ? (
          <CharacterPortrait character={character} />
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
          <ArmoryTools
            firstName={character.name}
            lastName={character.surname ?? ""}
            className={character.className}
            level={character.level}
            itemLevel={character.itemLevel}
            realm={character.realm}
            source={source}
          />
        </div>
      </div>
    </section>
  );
}

export function CharacterArmory({
  character,
  source,
}: {
  character: Character;
  source: "blizzard" | "sample";
}) {
  const equipmentId = useId();
  const [group, setGroup] = useState<keyof typeof GROUPS>("Armor");
  const bySlot = new Map(character.items.map((item) => [item.slot, item]));
  return (
    <section aria-label={`${characterFullName(character)} armory`} className="armory-spread">
      <CharacterStage
        key={characterFullName(character)}
        character={character}
        source={source}
        equipmentId={equipmentId}
      />
      <section
        id={equipmentId}
        tabIndex={-1}
        className="armory-inventory"
        aria-label="Equipped items"
      >
        <header className="armory-inventory-heading">
          <h2>Equipment</h2>
          <span>{bySlot.size} / 19 equipped</span>
        </header>
        <div className="armory-groups" role="group" aria-label="Equipment categories">
          {(Object.keys(GROUPS) as Array<keyof typeof GROUPS>).map((name) => (
            <button
              type="button"
              key={name}
              onClick={() => setGroup(name)}
              aria-pressed={group === name}
            >
              {name}
            </button>
          ))}
        </div>
        {Object.entries(GROUPS).map(([name, slots]) => (
          <ul
            key={name}
            className="armory-equipment"
            aria-label={name}
            data-visible={name === group}
          >
            {slots.map((slot) => (
              <EquipmentSlot
                key={slot}
                slot={slot}
                item={bySlot.get(slot)}
                sample={source === "sample"}
              />
            ))}
          </ul>
        ))}
      </section>
    </section>
  );
}
