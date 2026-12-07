import { formatRelative } from "@/components/intelligence/intel-utils";

export function SyncStamp({
  at,
  label = "Synced",
}: {
  at: string | null | undefined;
  label?: string;
}) {
  if (!at) {
    return <span className="text-[11px] text-muted-foreground">{label}: never</span>;
  }
  return (
    <span className="text-[11px] text-muted-foreground">
      {label}: {formatRelative(at)}
    </span>
  );
}
