import { useEffect, useId, useState, type FormEvent } from "react";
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
  const errorId = useId();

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
          "character-search-fields flex items-stretch gap-1.5 rounded-xl border border-input bg-background/80 p-1 shadow-inner sm:gap-2",
          !compact && "p-2",
        )}
      >
        <label
          className={cn(
            "character-search-field flex min-w-0 flex-1 flex-col items-start justify-center rounded-lg bg-background/50 px-2 focus-within:ring-2 focus-within:ring-ring/50",
            compact ? "min-h-(--touch-target) py-1.5 sm:px-3" : "px-3 py-2.5",
          )}
        >
          <span>First name</span>
          <input
            value={firstName}
            onChange={(e) => setFirstName(e.target.value)}
            autoComplete="off"
            spellCheck={false}
            maxLength={12}
            aria-describedby={error ? errorId : undefined}
            className="min-w-0 w-full bg-transparent text-base text-foreground outline-none placeholder:text-muted-foreground"
          />
        </label>
        <label
          className={cn(
            "character-search-field flex min-w-0 flex-1 flex-col items-start justify-center rounded-lg bg-background/50 px-2 focus-within:ring-2 focus-within:ring-ring/50",
            compact ? "min-h-(--touch-target) py-1.5 sm:px-3" : "px-3 py-2.5",
          )}
        >
          <span>Last name</span>
          <input
            value={lastName}
            onChange={(e) => setLastName(e.target.value)}
            autoComplete="off"
            spellCheck={false}
            maxLength={12}
            aria-describedby={error ? errorId : undefined}
            className="min-w-0 w-full bg-transparent text-base text-foreground outline-none placeholder:text-muted-foreground"
          />
        </label>
        <Button
          type="submit"
          variant="hero"
          size={compact ? "sm" : "xl"}
          disabled={loading}
          aria-label="Search"
          className={cn("self-center", compact && "h-11 min-w-11 shrink-0 px-2.5 sm:px-4")}
        >
          {loading ? <Loader2 className="size-4 animate-spin" /> : <Search className="size-4" />}
          <span className="hidden sm:inline">Search</span>
        </Button>
      </div>
      {error && (
        <p id={errorId} role="alert" className="mt-1 pl-1 text-xs text-destructive">
          {error}
        </p>
      )}
    </form>
  );
}
