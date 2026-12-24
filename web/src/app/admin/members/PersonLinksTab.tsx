import { useState } from "react";
import type { components } from "../../../api.gen";
import { api, errorCode, mutation } from "../../api/client";
import { useLoaded } from "../../api/loaded";
import { ErrorAlert, StatusNotice } from "../../components/Alert";
import { buttonClass } from "../../components/buttons";
import { useI18n } from "../../i18n";
import { useSession } from "../../session";
import { AdminPage, EmptyState, ItemList, ItemRow, Loaded } from "../AdminPage";
import { useFormatDate } from "../format";

type PersonLinkRequest = components["schemas"]["PersonLinkRequest"];

async function load() {
  try {
    const r = await api.GET("/api/admin/person-link-requests", {
      params: { query: { status: "pending" } },
    });
    if (r.data) return { ok: true as const, value: r.data.items };
    return { ok: false as const, code: errorCode(r.error) ?? "unknown" };
  } catch {
    return { ok: false as const, code: "unavailable" };
  }
}

/**
 * The administrators' queue of account↔Person link requests. Approving links the
 * requesting account to the person, replacing any existing link for that person;
 * refusing links nothing. Both decisions are traced server-side.
 */
export function PersonLinksTab() {
  const { t, error } = useI18n();
  const formatDate = useFormatDate();
  const { session } = useSession();
  const header = mutation(session?.csrf_token);
  const { state, reload } = useLoaded(load);
  const [busy, setBusy] = useState<{
    id: number;
    kind: "approve" | "refuse";
  }>();
  const [failure, setFailure] = useState<string>();
  const [notice, setNotice] = useState<string>();

  async function decide(id: number, kind: "approve" | "refuse") {
    setBusy({ id, kind });
    setFailure(undefined);
    setNotice(undefined);
    try {
      const r =
        kind === "approve"
          ? await api.POST("/api/admin/person-link-requests/{id}/approve", {
              params: { path: { id }, header },
            })
          : await api.POST("/api/admin/person-link-requests/{id}/refuse", {
              params: { path: { id }, header },
            });
      if (r.error) {
        setFailure(errorCode(r.error) ?? "unknown");
      } else {
        setNotice(
          kind === "approve"
            ? t("personLinks.approved")
            : t("personLinks.refused"),
        );
        reload();
      }
    } catch {
      setFailure("unavailable");
    } finally {
      setBusy(undefined);
    }
  }

  return (
    <AdminPage
      title={t("admin.screens.personLinks")}
      lead={t("personLinks.intro")}
    >
      {failure && <ErrorAlert>{error(failure)}</ErrorAlert>}
      {notice && <StatusNotice>{notice}</StatusNotice>}
      <Loaded state={state} onRetry={reload}>
        {(requests: PersonLinkRequest[]) =>
          requests.length === 0 ? (
            <EmptyState>{t("personLinks.empty")}</EmptyState>
          ) : (
            <ItemList label={t("admin.screens.personLinks")}>
              {requests.map((request) => (
                <ItemRow
                  key={request.id}
                  name={`${request.account.username} → ${request.person.display_name}`}
                  meta={
                    <>
                      <p>{formatDate(request.created_at)}</p>
                      {request.message && (
                        <p className="whitespace-pre-wrap text-ink">
                          {request.message}
                        </p>
                      )}
                    </>
                  }
                  action={
                    <div className="flex flex-wrap gap-2">
                      {(["approve", "refuse"] as const).map((kind) => (
                        <button
                          key={kind}
                          type="button"
                          disabled={busy !== undefined}
                          className={buttonClass()}
                          aria-label={`${t(`personLinks.${kind}`)} ${request.account.username} → ${request.person.display_name}`}
                          onClick={() => void decide(request.id, kind)}
                        >
                          {busy?.id === request.id && busy.kind === kind
                            ? t(
                                kind === "approve"
                                  ? "personLinks.approving"
                                  : "personLinks.refusing",
                              )
                            : t(`personLinks.${kind}`)}
                        </button>
                      ))}
                    </div>
                  }
                />
              ))}
            </ItemList>
          )
        }
      </Loaded>
    </AdminPage>
  );
}
