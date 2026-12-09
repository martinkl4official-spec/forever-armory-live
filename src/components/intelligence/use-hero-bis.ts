import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { fdbGetHeroBisFn } from "@/lib/foreverdb.functions";

export function useHeroBis(className: string, spec?: string | null, level?: number | null) {
  const load = useServerFn(fdbGetHeroBisFn);
  return useQuery({
    queryKey: ["fdb-bis", className, spec, level],
    queryFn: () => load({ data: { className, spec: spec ?? undefined, level: level ?? undefined } }),
    enabled: Boolean(className && spec),
    staleTime: 600_000,
  });
}
