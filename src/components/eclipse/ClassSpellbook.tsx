import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { ArrowUpRight, ChevronRight } from "lucide-react";
import { CatalogPagination } from "@/components/intelligence/CatalogPagination";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { fdbGetClassFn, fdbGetSpellFn } from "@/lib/foreverdb.functions";

const PAGE_SIZE = 24;
const spellUrl = (id: number) => `https://foreverdb.net/spell/${id}`;

function SpellDetails({ spellId }: { spellId: number }) {
  const load = useServerFn(fdbGetSpellFn);
  const query = useQuery({
    queryKey: ["fdb-spell", spellId],
    queryFn: () => load({ data: { spellId } }),
    staleTime: 60_000,
  });
  const spell = query.data?.ok ? query.data.spell : undefined;
  return (
    <div className="space-y-3">
      {query.isPending && <p role="status">Loading spell details…</p>}
      {query.data?.ok === false && <p role="status">{query.data.reason}</p>}
      {query.isError && (
        <p role="status">
          Could not load spell details.{" "}
          <button className="underline" type="button" onClick={() => void query.refetch()}>
            Retry
          </button>
        </p>
      )}
      {spell && (
        <div className="flex items-start gap-3">
          {spell.icon && (
            <img className="size-11 rounded" src={spell.icon} width={44} height={44} alt="" />
          )}
          <div>
            {spell.school && <p className="text-sm text-primary">{spell.school}</p>}
            <p className="text-sm leading-relaxed">
              {spell.description || "No description is available."}
            </p>
          </div>
        </div>
      )}
      <a
        className="catalog-inline-action"
        href={spellUrl(spellId)}
        target="_blank"
        rel="noreferrer"
      >
        View spell on ForeverDB <ArrowUpRight size={15} aria-hidden />
      </a>
    </div>
  );
}

export function ClassSpellbook({ className }: { className: string }) {
  const [filter, setFilter] = useState("");
  const [line, setLine] = useState("");
  const [offset, setOffset] = useState(0);
  const getFn = useServerFn(fdbGetClassFn);
  const query = useQuery({
    queryKey: ["fdb-class", className],
    queryFn: () => getFn({ data: { className } }),
    staleTime: 60_000,
    enabled: Boolean(className),
  });
  const abilities = query.data?.ok ? query.data.classData.abilities : [];
  const lines = [...new Set(abilities.map((ability) => ability.line).filter(Boolean))].sort();
  const search = filter.trim().toLowerCase();
  const ranks = abilities
    .filter(
      (ability) =>
        (!line || ability.line === line) &&
        (!search || ability.name.toLowerCase().includes(search)),
    )
    .flatMap((ability) =>
      ability.ranks.map((rank) => ({ ...rank, name: ability.name, line: ability.line })),
    );
  const visible = ranks.slice(offset, offset + PAGE_SIZE);

  return (
    <section className="space-y-3" aria-label={`${className} spellbook`}>
      <div className="catalog-toolbar">
        <Input
          value={filter}
          onChange={(event) => {
            setFilter(event.target.value);
            setOffset(0);
          }}
          placeholder={`Search ${className} abilities…`}
          aria-label="Filter abilities"
        />
        {lines.length > 1 && (
          <select
            aria-label="Ability school"
            value={line}
            onChange={(event) => {
              setLine(event.target.value);
              setOffset(0);
            }}
          >
            <option value="">All categories</option>
            {lines.map((name) => (
              <option key={name}>{name}</option>
            ))}
          </select>
        )}
      </div>
      {query.isPending && <p role="status">Loading {className} abilities…</p>}
      {query.data?.ok === false && <p role="alert">{query.data.reason}</p>}
      {query.isError && (
        <p role="alert">
          Could not load abilities.{" "}
          <button className="underline" type="button" onClick={() => void query.refetch()}>
            Retry
          </button>
        </p>
      )}
      {query.data?.ok && visible.length === 0 && (
        <p role="status">No abilities match the current filters.</p>
      )}
      <ul className="catalog-list">
        {visible.map((spell) => (
          <li key={`${spell.name}-${spell.spellId}`}>
            <Dialog>
              <DialogTrigger asChild>
                <button type="button" className="catalog-list-action">
                  <span>
                    <strong>{spell.name}</strong>
                    <small>
                      {[spell.rank, spell.level != null ? `Level ${spell.level}` : null, spell.line]
                        .filter(Boolean)
                        .join(" · ")}
                    </small>
                  </span>
                  <ChevronRight size={15} aria-hidden />
                </button>
              </DialogTrigger>
              <DialogContent variant="sheet">
                <DialogTitle className="pr-10">{spell.name}</DialogTitle>
                <DialogDescription>
                  {[spell.rank, spell.level != null ? `Level ${spell.level}` : null]
                    .filter(Boolean)
                    .join(" · ") || "Spell details"}
                </DialogDescription>
                <SpellDetails spellId={spell.spellId} />
              </DialogContent>
            </Dialog>
          </li>
        ))}
      </ul>
      <CatalogPagination
        page={{
          offset,
          total: ranks.length,
          nextOffset: offset + PAGE_SIZE < ranks.length ? offset + PAGE_SIZE : null,
        }}
        count={visible.length}
        pageSize={PAGE_SIZE}
        onChange={setOffset}
      />
      <p className="text-xs text-muted-foreground">
        Class data from{" "}
        <a className="underline" href="https://foreverdb.net" target="_blank" rel="noreferrer">
          ForeverDB.net
        </a>
      </p>
    </section>
  );
}
