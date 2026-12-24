import type { components } from "../../api.gen";
import { api, mutation } from "../api/client";

export type SearchHistoryItem = components["schemas"]["SearchHistoryItem"];

// The plain fetch: a history that does not answer must not put the whole interface in its
// "server unreachable" state, the search itself may still work.
const quiet = { fetch: (request: Request) => fetch(request) };

const items = (answer: { data?: { items: SearchHistoryItem[] } }) =>
  answer.data?.items ?? null;

/** Every call answers the account's history up to date, or null when the server refused. */
export const searchHistoryApi = {
  list: async () => items(await api.GET("/api/account/searches", quiet)),
  record: async (query: string, csrfToken?: string) =>
    items(
      await api.POST("/api/account/searches", {
        ...quiet,
        params: { header: mutation(csrfToken) },
        body: { query },
      }),
    ),
  remove: async (id: number, csrfToken?: string) =>
    items(
      await api.DELETE("/api/account/searches/{id}", {
        ...quiet,
        params: { header: mutation(csrfToken), path: { id } },
      }),
    ),
  clear: async (csrfToken?: string) =>
    items(
      await api.DELETE("/api/account/searches", {
        ...quiet,
        params: { header: mutation(csrfToken) },
      }),
    ),
};
