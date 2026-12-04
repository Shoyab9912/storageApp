import { useQuery } from "@tanstack/react-query";
import { searchApi } from "@/api/search.api";
import type { SearchParams } from "@/types/api";

export const searchKeys = {
  results: (params: SearchParams) =>
    [
      "search",
      {
        q: params.q.trim(),
        type: params.type ?? "all",
        extension: params.extension ?? "",
        limit: params.limit ?? 20,
      },
    ] as const,
};

export function useSearch(params: SearchParams) {
  const trimmedQuery = params.q.trim();
  const normalizedParams: SearchParams = {
    q: trimmedQuery,
    type: params.type ?? "all",
    ...(params.extension ? { extension: params.extension } : {}),
    limit: params.limit ?? 20,
  };

  return useQuery({
    queryKey: searchKeys.results(normalizedParams),
    enabled: trimmedQuery.length > 0,
    queryFn: async ({ signal }) => {
      const res = await searchApi.searchResources(normalizedParams, signal);
      return res.data;
    },
  });
}