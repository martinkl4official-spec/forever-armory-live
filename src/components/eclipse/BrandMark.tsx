import { JourneyEmblem } from "@/components/journey/JourneyEmblem";

export function BrandMark({ subtitle }: { subtitle?: string | undefined }) {
  return (
    <span className="rb-brand">
      <JourneyEmblem />
      <span className="rb-brand-name">
        Forever Armory
        {subtitle && <small>{subtitle}</small>}
      </span>
    </span>
  );
}
