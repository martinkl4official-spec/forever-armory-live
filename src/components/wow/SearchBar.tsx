import { useEffect, useState, type FormEvent } from "react";
import { Search, Loader2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const NAME_PART = /^\p{L}{2,12}$/u;

export function SearchBar({
  initialFirst = "",
  initialLast = "",
  loading,
  onSearch,
  compact = false,
}: {
  initialFirst?: string | undefined;
  initialLast?: string | undefined;
  loading?: boolean | undefined;
  onSearch: (firstName: string, lastName: string) => void;
  compact?: boolean;
}) {
  const [firstName, setFirstName] = useState(initialFirst);
  const [lastName, setLastName] = useState(initialLast);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => setFirstName(initialFirst), [initialFirst]);
  useEffect(() => setLastName(initialLast), [initialLast]);

  function submit(e: FormEvent) {
    e.preventDefault();
    const first = firstName.trim();
    const last = lastName.trim();
    if (!NAME_PART.test(first) || !NAME_PART.test(last)) {
      setError("First and last names are each 2–12 letters.");
      return;
    }
    setError(null);
    onSearch(first, last);
  }

  return (
    <form onSubmit={submit} className="w-full" role="search" aria-label="Search characters">
      <div
        className={cn(
          "flex items-center gap-1.5 rounded-xl border border-border/60 bg-background/70 p-1 shadow-inner sm:gap-2",
          compact ? "sm:p-1" : "p-2",
        )}
      >
        <label
          className={cn(
            "flex min-w-0 flex-1 items-center gap-2 rounded-lg bg-background/50 px-2 focus-within:ring-2 focus-within:ring-ring/50",
            compact ? "py-1.5 sm:px-3" : "px-3 py-2.5",
          )}
        >
          <Search
            className={cn("shrink-0 text-primary", compact ? "size-3.5 sm:size-4" : "size-5")}
            aria-hidden
          />
          <span className="sr-only">First name</span>
          <input
            value={firstName}
            onChange={(e) => setFirstName(e.target.value)}
            placeholder="First"
            autoComplete="off"
            spellCheck={false}
            maxLength={12}
            className={cn(
              "w-full bg-transparent text-foreground outline-none placeholder:text-muted-foreground/70",
              compact ? "text-sm" : "text-base",
            )}
          />
        </label>
        <label
          className={cn(
            "flex min-w-0 flex-1 items-center gap-2 rounded-lg bg-background/50 px-2 focus-within:ring-2 focus-within:ring-ring/50",
            compact ? "py-1.5 sm:px-3" : "px-3 py-2.5",
          )}
        >
          <span className="sr-only">Last name</span>
          <input
            value={lastName}
            onChange={(e) => setLastName(e.target.value)}
            placeholder="Last"
            autoComplete="off"
            spellCheck={false}
            maxLength={12}
            className={cn(
              "w-full bg-transparent text-foreground outline-none placeholder:text-muted-foreground/70",
              compact ? "text-sm" : "text-base",
            )}
          />
        </label>
        <Button
          type="submit"
          variant="hero"
          size={compact ? "sm" : "xl"}
          disabled={loading}
          className={cn(compact && "h-8 shrink-0 px-2.5 sm:h-9 sm:px-4")}
        >
          {loading ? <Loader2 className="size-4 animate-spin" /> : <Search className="size-4" />}
          <span className="hidden sm:inline">Search</span>
        </Button>
      </div>
      {error && (
        <p className="mt-1 truncate pl-1 text-[11px] text-destructive sm:text-xs">{error}</p>
      )}
    </form>
  );
}
