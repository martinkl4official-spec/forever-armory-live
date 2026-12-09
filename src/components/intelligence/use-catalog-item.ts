import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { fdbLookupItem } from "@/lib/foreverdb.functions";

/** Explorer and gear comparison share the same item record and cache. */
export function useCatalogItem(itemId: number | null) {
  const lookup = useServerFn(fdbLookupItem);
  return useQuery({
    queryKey: ["fdb-item-detail", itemId],
    queryFn: () => lookup({ data: { itemId: itemId! } }),
    enabled: itemId != null,
    staleTime: 600_000,
  });
}
