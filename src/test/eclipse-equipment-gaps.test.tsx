import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";

import { EquipmentGaps } from "@/components/eclipse/EquipmentGaps";
import type { EquippedItem } from "@/lib/wow-types";

describe("EquipmentGaps", () => {
  it("lists missing core slots from verified gear", () => {
    const items: EquippedItem[] = [
      {
        id: 1,
        slot: "HEAD",
        slotName: "Head",
        name: "Helm",
        quality: "RARE",
        stats: [],
      },
    ];
    const html = renderToStaticMarkup(<EquipmentGaps items={items} />);
    expect(html).toContain("Empty core slots");
    expect(html).toContain("Chest");
    expect(html).not.toContain(">Head<");
  });
});
