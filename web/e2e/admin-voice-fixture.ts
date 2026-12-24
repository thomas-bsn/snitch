import type { Page } from "@playwright/test";

/** The row of one model type of a Worker, in "Models per Worker". */
export const workerModel = (page: Page, worker: string, type: string) =>
  page
    .getByRole("list", { name: `Models of ${worker}`, exact: true })
    .getByRole("listitem")
    .filter({ has: page.getByText(type, { exact: true }) });

/** The row of a model in the catalogue, found by its repository. */
export const catalogueModel = (page: Page, repo: string) =>
  page
    .getByRole("list", { name: "Catalogue", exact: true })
    .getByRole("listitem")
    .filter({ has: page.getByText(repo, { exact: true }) });
