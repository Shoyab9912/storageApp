import { api } from "@/api/client.api";
import type { ApiResponse, SearchParams, SearchResults } from "@/types/api";

export const searchApi = {
  searchResources: (params: SearchParams, signal?: AbortSignal) =>
    api.get<unknown, ApiResponse<SearchResults>>("/search", {
      params,
      signal,
    }),
};