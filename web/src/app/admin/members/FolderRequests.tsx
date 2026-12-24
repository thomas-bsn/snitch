import { useCallback, useState } from "react";
import { useLoaded } from "../../api/loaded";
import { ErrorAlert } from "../../components/Alert";
import { buttonClass } from "../../components/buttons";
import { useI18n } from "../../i18n";
import { useSession } from "../../session";
import {
  AdminSection,
  EmptyState,
  ItemList,
  ItemRow,
  Loaded,
} from "../AdminPage";
import { useFormatDate } from "../format";

type FolderRequest = {
  id: number;
  path: string;
  requester: string;
  created_at: string;
};

/**
 * Folder requests waiting for a decision (ADR 0033, #225), next to the sign-ups waiting for approval.
 * Approving creates the folder in the Racine vidéo; refusing creates nothing. The requester is notified.
 */
export function FolderRequests() {
  const { t, error } = useI18n();
  const formatDate = useFormatDate();
  const { session } = useSession();
  const csrf = session?.csrf_token ?? "";
  const [failure, setFailure] = useState<string>();
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      const response = await fetch("/api/admin/folder-requests", {
        headers: { "X-CSRF-Token": csrf },
      });
      const data = await response.json();
      return response.ok
        ? { ok: true as const, value: data.items as FolderRequest[] }
        : { ok: false as const, code: data.error ?? "unavailable" };
    } catch {
      return { ok: false as const, code: "unavailable" };
    }
  }, [csrf]);
  const { state, reload } = useLoaded(load);

  async function decide(id: number, outcome: "approve" | "refuse") {
    setBusy(true);
    setFailure(undefined);
    try {
      const response = await fetch(
        `/api/admin/folder-requests/${id}/${outcome}`,
        {
          method: "POST",
          headers: { "X-CSRF-Token": csrf },
        },
      );
      const data = await response.json().catch(() => ({}));
      if (response.ok) reload();
      else setFailure(data.error ?? "unavailable");
    } catch {
      setFailure("unavailable");
    } finally {
      setBusy(false);
    }
  }

  return (
    <AdminSection title={t("members.folderRequests")}>
      {failure && <ErrorAlert>{error(failure)}</ErrorAlert>}
      <Loaded state={state} onRetry={reload}>
        {(items) =>
          items.length === 0 ? (
            <EmptyState>{t("members.noFolderRequests")}</EmptyState>
          ) : (
            <ItemList label={t("members.folderRequests")}>
              {items.map((item) => (
                <ItemRow
                  key={item.id}
                  name={t("members.folderRequest", {
                    name: item.requester,
                    path: `/${item.path}`,
                  })}
                  meta={formatDate(item.created_at)}
                  action={
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        disabled={busy}
                        className={buttonClass()}
                        aria-label={t("members.folderApprove", {
                          path: `/${item.path}`,
                        })}
                        onClick={() => void decide(item.id, "approve")}
                      >
                        {t("personLinks.approve")}
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        className={buttonClass()}
                        aria-label={t("members.folderRefuse", {
                          path: `/${item.path}`,
                        })}
                        onClick={() => void decide(item.id, "refuse")}
                      >
                        {t("personLinks.refuse")}
                      </button>
                    </div>
                  }
                />
              ))}
            </ItemList>
          )
        }
      </Loaded>
    </AdminSection>
  );
}
