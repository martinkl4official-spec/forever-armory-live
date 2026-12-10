import { useState } from "react";
import { ChevronRight, Shield } from "lucide-react";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { SLOT_LABELS, type EquippedItem, type SlotType } from "@/lib/wow-types";
import { ItemInspectPanel } from "./ItemInspectPanel";

export function EquipmentSlot({
  slot,
  item,
  sample,
  onPreview,
  focused = false,
  catalog = false,
}: {
  slot: SlotType;
  item: EquippedItem | undefined;
  sample: boolean;
  focused?: boolean;
  catalog?: boolean;
  onPreview: (slot: SlotType) => void;
}) {
  const [failedUrl, setFailedUrl] = useState<string>();
  const label =
    slot.startsWith("FINGER_") || slot.startsWith("TRINKET_")
      ? `${SLOT_LABELS[slot]} ${slot.slice(-1)}`
      : SLOT_LABELS[slot];
  const contents = (
    <>
      <span className="gear-art" data-quality={item?.quality.toLowerCase()}>
        {item?.iconUrl && failedUrl !== item.iconUrl ? (
          <img
            src={item.iconUrl}
            alt=""
            width="42"
            height="42"
            loading="lazy"
            onError={() => setFailedUrl(item.iconUrl)}
          />
        ) : (
          <Shield size={17} aria-hidden />
        )}
      </span>
      <span className="gear-text">
        <span className="gear-slot-name">{label}</span>
        <span className="gear-name">{item?.name ?? "Empty"}</span>
      </span>
      {item && <ChevronRight className="gear-chevron" size={14} aria-hidden />}
    </>
  );
  return (
    <li className="armory-slot">
      {item ? (
        <Dialog>
          <DialogTrigger asChild>
            <button
              type="button"
              className="gear-row"
              data-focused={focused || undefined}
              aria-label={`Inspect ${label}: ${item.name}`}
              onFocus={() => onPreview(slot)}
              onPointerEnter={(event) => {
                if (event.pointerType === "mouse") onPreview(slot);
              }}
              onClick={() => onPreview(slot)}
            >
              {contents}
            </button>
          </DialogTrigger>
          <DialogContent variant="sheet" className="item-inspect-dialog rebirth-item-sheet">
            <DialogTitle className="sr-only">{item.name}</DialogTitle>
            <DialogDescription className="sr-only">{label} equipment details</DialogDescription>
            <ItemInspectPanel item={item} sample={sample} catalog={catalog} />
          </DialogContent>
        </Dialog>
      ) : (
        <div className="gear-row is-empty" title={`${label}: empty`}>
          {contents}
        </div>
      )}
    </li>
  );
}
