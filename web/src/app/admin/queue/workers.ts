import type { components } from "../../../api.gen";
import { api } from "../../api/client";
import { failure, guard } from "../../api/loaded";

/** The registered Workers: their names, and the steps each one can take. */
export const fetchWorkers = () =>
  guard<components["schemas"]["Worker"][]>(async () => {
    const { data, error } = await api.GET("/api/admin/workers");
    return data ? { ok: true, value: data.items } : failure(error);
  });
