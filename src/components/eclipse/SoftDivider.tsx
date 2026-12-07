import { cn } from "@/lib/utils";

export function SoftDivider({ className }: { className?: string }) {
  return (
    <hr
      className={cn(
        "my-4 border-0 border-t border-[color:var(--eclipse-line)] opacity-80",
        className,
      )}
    />
  );
}
