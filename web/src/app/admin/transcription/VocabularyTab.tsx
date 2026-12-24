import { Plus } from "lucide-react";
import { useState, type FormEvent } from "react";
import type { components } from "../../../api.gen";
import { api, errorCode, mutation } from "../../api/client";
import { failure as refused, guard, useLoaded } from "../../api/loaded";
import { ErrorAlert } from "../../components/Alert";
import { buttonClass } from "../../components/buttons";
import { ConfirmDialog } from "../../components/ConfirmDialog";
import { Field } from "../../components/Field";
import { Modal } from "../../components/Modal";
import { StatusPill } from "../../components/StatusPill";
import { useI18n } from "../../i18n";
import { useSession } from "../../session";
import { AdminPage, EmptyState, ItemList, ItemRow, Loaded } from "../AdminPage";

type Term = components["schemas"]["VocabularyTerm"];
const load = () =>
  guard(async () => {
    const { data, error } = await api.GET("/api/admin/vocabulary");
    return data ? { ok: true, value: data } : refused(error);
  });

/** The Vocabulary screen: the terms first, one form in a window to add or change one. */
export function VocabularyTab() {
  const { t, error } = useI18n();
  const { session } = useSession();
  const { state, reload } = useLoaded(load);
  // The term in the form, "new" for an addition; the term about to be deleted.
  const [editing, setEditing] = useState<Term | "new">();
  const [removing, setRemoving] = useState<Term>();
  const [term, setTerm] = useState("");
  const [variants, setVariants] = useState("");
  const [preferred, setPreferred] = useState("");
  const [active, setActive] = useState(true);
  const [failure, setFailure] = useState<string>();
  const [busy, setBusy] = useState(false);
  function edit(item: Term | "new") {
    const known = item === "new" ? undefined : item;
    setFailure(undefined);
    setTerm(known?.term ?? "");
    setVariants(known?.variants.join(", ") ?? "");
    setPreferred(known?.preferred_spelling ?? "");
    setActive(known?.active ?? true);
    setEditing(item);
  }
  async function save(event: FormEvent) {
    event.preventDefault();
    if (!editing) return;
    setFailure(undefined);
    setBusy(true);
    try {
      const body = {
        term: term.trim(),
        variants: variants
          .split(",")
          .map((v) => v.trim())
          .filter(Boolean),
        preferred_spelling: preferred.trim(),
        active,
      };
      const result =
        editing !== "new"
          ? await api.PUT("/api/admin/vocabulary/{id}", {
              params: {
                path: { id: editing.id },
                header: mutation(session?.csrf_token),
              },
              body,
            })
          : await api.POST("/api/admin/vocabulary", {
              params: { header: mutation(session?.csrf_token) },
              body,
            });
      if (result.error) {
        setFailure(errorCode(result.error) ?? "unknown");
        return;
      }
      setEditing(undefined);
      reload();
    } catch {
      setFailure("unavailable");
    } finally {
      setBusy(false);
    }
  }
  async function remove(id: number) {
    setFailure(undefined);
    setBusy(true);
    try {
      const result = await api.DELETE("/api/admin/vocabulary/{id}", {
        params: { path: { id }, header: mutation(session?.csrf_token) },
      });
      if (result.error) {
        setFailure(errorCode(result.error) ?? "unknown");
        return;
      }
      setRemoving(undefined);
      reload();
    } catch {
      setFailure("unavailable");
    } finally {
      setBusy(false);
    }
  }
  return (
    <AdminPage
      title={t("admin.screens.vocabulary")}
      lead={t("vocabAdmin.lead")}
      action={
        <button
          type="button"
          className={buttonClass("primary")}
          onClick={() => edit("new")}
        >
          <Plus aria-hidden="true" className="size-4" />
          {t("vocabAdmin.add")}
        </button>
      }
    >
      <Loaded state={state} onRetry={reload}>
        {({ items, version }) => (
          <>
            {items.length === 0 ? (
              <EmptyState>{t("vocabAdmin.empty")}</EmptyState>
            ) : (
              <ItemList label={t("admin.screens.vocabulary")}>
                {items.map((item) => (
                  <ItemRow
                    key={item.id}
                    name={item.preferred_spelling}
                    meta={
                      <>
                        <p>
                          {t("admin.fact", {
                            label: t("vocabAdmin.term"),
                            value: item.term,
                          })}
                        </p>
                        {item.variants.length > 0 && (
                          <p>
                            {t("admin.fact", {
                              label: t("vocabAdmin.variants"),
                              value: item.variants.join(" · "),
                            })}
                          </p>
                        )}
                      </>
                    }
                    status={
                      <StatusPill tone={item.active ? "ok" : "idle"}>
                        {t(
                          item.active
                            ? "vocabAdmin.active"
                            : "vocabAdmin.inactive",
                        )}
                      </StatusPill>
                    }
                    action={
                      <div className="flex gap-2">
                        <button
                          type="button"
                          className={buttonClass()}
                          onClick={() => edit(item)}
                        >
                          {t("vocabAdmin.edit")}
                          <span className="sr-only">
                            {" "}
                            {item.preferred_spelling}
                          </span>
                        </button>
                        <button
                          type="button"
                          className={buttonClass("danger")}
                          onClick={() => {
                            setFailure(undefined);
                            setRemoving(item);
                          }}
                        >
                          {t("vocabAdmin.remove")}
                          <span className="sr-only">
                            {" "}
                            {item.preferred_spelling}
                          </span>
                        </button>
                      </div>
                    }
                  />
                ))}
              </ItemList>
            )}
            <p className="text-xs text-mute">
              {t("vocabAdmin.version", { version })}
            </p>
          </>
        )}
      </Loaded>
      <Modal
        open={editing !== undefined}
        onOpenChange={(open) => !open && setEditing(undefined)}
        title={t(editing === "new" ? "vocabAdmin.add" : "vocabAdmin.edit")}
        closeLabel={t("vocabAdmin.cancel")}
      >
        <form
          onSubmit={(event) => void save(event)}
          className="flex flex-col gap-3"
        >
          <Field
            label={t("vocabAdmin.term")}
            required
            maxLength={160}
            value={term}
            onChange={(event) => setTerm(event.target.value)}
          />
          <Field
            label={t("vocabAdmin.variants")}
            hint={t("vocabAdmin.variantsHint")}
            maxLength={4000}
            value={variants}
            onChange={(event) => setVariants(event.target.value)}
          />
          <Field
            label={t("vocabAdmin.preferred")}
            required
            maxLength={160}
            value={preferred}
            onChange={(event) => setPreferred(event.target.value)}
          />
          <label className="flex min-h-11 items-center gap-2">
            <input
              type="checkbox"
              checked={active}
              onChange={(event) => setActive(event.target.checked)}
            />
            {t("vocabAdmin.active")}
          </label>
          {failure && <ErrorAlert>{error(failure)}</ErrorAlert>}
          <div>
            <button disabled={busy} className={buttonClass("primary")}>
              {t(editing === "new" ? "vocabAdmin.add" : "vocabAdmin.save")}
            </button>
          </div>
        </form>
      </Modal>
      <ConfirmDialog
        open={removing !== undefined}
        onOpenChange={(open) => !open && setRemoving(undefined)}
        title={t("vocabAdmin.removeTitle", {
          term: removing?.preferred_spelling ?? "",
        })}
        cancelLabel={t("vocabAdmin.cancel")}
        confirmLabel={t("vocabAdmin.remove")}
        danger
        busy={busy}
        onConfirm={() => removing && void remove(removing.id)}
      >
        <p>{t("vocabAdmin.removeBody")}</p>
        {failure && <ErrorAlert>{error(failure)}</ErrorAlert>}
      </ConfirmDialog>
    </AdminPage>
  );
}
