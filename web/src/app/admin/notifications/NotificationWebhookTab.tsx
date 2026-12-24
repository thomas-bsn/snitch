import { Clock } from "lucide-react";
import { useState, type FormEvent } from "react";
import type { components } from "../../../api.gen";
import { api, errorCode, mutation } from "../../api/client";
import { useLoaded } from "../../api/loaded";
import { ErrorAlert, StatusNotice } from "../../components/Alert";
import { ConfirmDialog } from "../../components/ConfirmDialog";
import { buttonClass } from "../../components/buttons";
import { StatusPill, type PillTone } from "../../components/StatusPill";
import { useI18n } from "../../i18n";
import { isSuperAdministrator } from "../../roles";
import { useSession } from "../../session";
import {
  AdminPage,
  AdminSection,
  AdvancedSettings,
  DiagnosticNotice,
  EmptyState,
  Fact,
  Facts,
  ItemList,
  ItemRow,
  Loaded,
  SettingRow,
  ToggleRow,
  controlClass,
} from "../AdminPage";
import { useFormatDate } from "../format";

type Webhook = components["schemas"]["NotificationWebhook"];
type Category = Webhook["categories"][number];

const CATEGORIES: Category[] = [
  "access_requests",
  "human_actions",
  "worker_offline",
  "job_failures",
  "job_blocked",
];

async function load() {
  try {
    const r = await api.GET("/api/admin/notification-webhook");
    if (r.data) return { ok: true as const, value: r.data };
    return { ok: false as const, code: errorCode(r.error) ?? "unknown" };
  } catch {
    return { ok: false as const, code: "unavailable" };
  }
}

const DELIVERY_TONES: Record<
  Webhook["deliveries"][number]["status"],
  PillTone
> = { pending: "busy", sent: "ok", failed: "bad", skipped: "idle" };

/** Admin > Notifications: the Discord webhook that relays a redacted summary of some notifications (#283). */
export function NotificationWebhookTab() {
  const { t, error } = useI18n();
  const formatDate = useFormatDate();
  const { user, session } = useSession();
  const { state, reload } = useLoaded(load);
  const [address, setAddress] = useState("");
  const [enabled, setEnabled] = useState<boolean>();
  const [categories, setCategories] = useState<Category[]>();
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState<string>();
  const [notice, setNotice] = useState<string>();
  const [confirm, setConfirm] = useState(false);
  const owner = !!user && isSuperAdministrator(user);
  const header = mutation(session?.csrf_token);

  async function run(work: () => Promise<{ error?: unknown }>, done: string) {
    setBusy(true);
    setFailure(undefined);
    setNotice(undefined);
    try {
      const r = await work();
      if (r.error) setFailure(errorCode(r.error) ?? "unknown");
      else {
        setAddress("");
        setEnabled(undefined);
        setCategories(undefined);
        setNotice(done);
      }
    } catch {
      setFailure("unavailable");
    } finally {
      setBusy(false);
      reload();
    }
  }

  const hook = state.status === "ready" ? state.value : undefined;
  const chosen = categories ?? hook?.categories ?? [];
  const on = enabled ?? hook?.enabled ?? false;

  function save(e: FormEvent) {
    e.preventDefault();
    void run(
      () =>
        api.PUT("/api/admin/notification-webhook", {
          params: { header },
          body: {
            enabled: on,
            categories: chosen,
            ...(address.trim() ? { url: address.trim() } : {}),
          },
        }),
      t("notificationWebhook.saved"),
    );
  }

  return (
    <AdminPage
      title={t("admin.screens.notifications")}
      lead={t("notificationWebhook.explain")}
    >
      <Loaded state={state} onRetry={reload}>
        {(hook) => (
          <>
            {hook.configured && hook.last_status === "failed" && (
              <DiagnosticNotice tone="bad">
                <p>
                  {t(
                    owner
                      ? "notificationWebhook.broken"
                      : "notificationWebhook.brokenAdmin",
                  )}
                </p>
              </DiagnosticNotice>
            )}
            <Facts>
              <Fact label={t("notificationWebhook.state")}>
                <span data-testid="webhook-state">
                  <StatusPill tone={hook.enabled ? "ok" : "idle"}>
                    {!hook.configured
                      ? t("notificationWebhook.notConfigured")
                      : hook.enabled
                        ? t("notificationWebhook.enabledHint", {
                            hint: hook.hint,
                          })
                        : t("notificationWebhook.disabledHint", {
                            hint: hook.hint,
                          })}
                  </StatusPill>
                </span>
              </Fact>
              <Fact label={t("notificationWebhook.lastStatus")}>
                <span data-testid="webhook-last-status">
                  {t(`notificationWebhook.status.${hook.last_status}`)}
                  {hook.last_error && ` (${hook.last_error})`}
                  {hook.last_attempt_at &&
                    ` · ${formatDate(hook.last_attempt_at)}`}
                </span>
              </Fact>
              <Fact label={t("notificationWebhook.queue")}>
                {t("notificationWebhook.queueCounts", {
                  pending: hook.pending,
                  failed: hook.failed,
                })}
              </Fact>
            </Facts>

            <AdminSection title={t("notificationWebhook.settings")}>
              <p className="max-w-2xl text-mute">
                {t("notificationWebhook.privacy")}
              </p>
              {owner ? (
                <form onSubmit={save} className="flex flex-col gap-4">
                  <div>
                    <SettingRow
                      label={t("notificationWebhook.url")}
                      help={
                        hook.configured
                          ? t("notificationWebhook.urlKept")
                          : t("notificationWebhook.urlHint")
                      }
                    >
                      {(field) => (
                        <input
                          {...field}
                          type="password"
                          value={address}
                          onChange={(e) => setAddress(e.target.value)}
                          autoComplete="off"
                          maxLength={512}
                          placeholder="https://discord.com/api/webhooks/…"
                          className={controlClass}
                        />
                      )}
                    </SettingRow>
                    <ToggleRow
                      label={t("notificationWebhook.enabled")}
                      checked={on}
                      onChange={setEnabled}
                    />
                  </div>
                  <fieldset>
                    <legend className="font-medium">
                      {t("notificationWebhook.categories")}
                    </legend>
                    {CATEGORIES.map((c) => (
                      <label
                        key={c}
                        className="flex min-h-11 items-center gap-2 md:min-h-9"
                      >
                        <input
                          type="checkbox"
                          className="size-4"
                          checked={chosen.includes(c)}
                          onChange={(e) =>
                            setCategories(
                              e.target.checked
                                ? [...chosen, c]
                                : chosen.filter((x) => x !== c),
                            )
                          }
                        />
                        {t(`notificationWebhook.category.${c}`)}
                      </label>
                    ))}
                  </fieldset>
                  {failure && <ErrorAlert>{error(failure)}</ErrorAlert>}
                  {notice && <StatusNotice>{notice}</StatusNotice>}
                  <div className="flex flex-wrap gap-2">
                    <button disabled={busy} className={buttonClass("primary")}>
                      {t("notificationWebhook.save")}
                    </button>
                    {hook.configured && (
                      <>
                        <button
                          type="button"
                          disabled={busy}
                          className={buttonClass()}
                          onClick={() =>
                            void run(
                              () =>
                                api.POST(
                                  "/api/admin/notification-webhook/test",
                                  {
                                    params: { header },
                                  },
                                ),
                              t("notificationWebhook.testOk"),
                            )
                          }
                        >
                          {t("notificationWebhook.test")}
                        </button>
                        <button
                          type="button"
                          disabled={busy}
                          className={buttonClass("danger")}
                          onClick={() => setConfirm(true)}
                        >
                          {t("notificationWebhook.remove")}
                        </button>
                      </>
                    )}
                  </div>
                </form>
              ) : (
                <p>{t("notificationWebhook.ownerOnly")}</p>
              )}
            </AdminSection>

            <AdminSection title={t("notificationWebhook.deliveries")}>
              {hook.deliveries.length === 0 ? (
                <EmptyState>{t("notificationWebhook.noDeliveries")}</EmptyState>
              ) : (
                <ItemList label={t("notificationWebhook.deliveries")}>
                  {hook.deliveries.map((d) => (
                    <ItemRow
                      key={d.id}
                      name={t(`notificationWebhook.category.${d.category}`)}
                      meta={[
                        formatDate(d.created_at),
                        t("admin.fact", {
                          label: t("notificationWebhook.attempts"),
                          value: d.attempts,
                        }),
                        ...(d.last_error ? [d.last_error] : []),
                      ].join(" · ")}
                      status={
                        <StatusPill
                          tone={DELIVERY_TONES[d.status]}
                          icon={d.status === "pending" ? Clock : undefined}
                        >
                          {t(`notificationWebhook.delivery.${d.status}`)}
                        </StatusPill>
                      }
                    />
                  ))}
                </ItemList>
              )}
              <AdvancedSettings label={t("notificationWebhook.audit")}>
                {hook.audit.length === 0 ? (
                  <p className="text-mute">
                    {t("notificationWebhook.noAudit")}
                  </p>
                ) : (
                  <ItemList label={t("notificationWebhook.audit")}>
                    {hook.audit.map((a, i) => (
                      <ItemRow
                        key={i}
                        name={t(`notificationWebhook.action.${a.action}`)}
                        meta={[
                          formatDate(a.created_at),
                          ...(a.actor_username ? [a.actor_username] : []),
                        ].join(" · ")}
                      />
                    ))}
                  </ItemList>
                )}
              </AdvancedSettings>
            </AdminSection>
          </>
        )}
      </Loaded>
      <ConfirmDialog
        open={confirm}
        onOpenChange={setConfirm}
        title={t("notificationWebhook.removeTitle")}
        cancelLabel={t("notificationWebhook.cancel")}
        confirmLabel={t("notificationWebhook.remove")}
        danger
        busy={busy}
        onConfirm={() => {
          setConfirm(false);
          void run(
            () =>
              api.DELETE("/api/admin/notification-webhook", {
                params: { header },
              }),
            t("notificationWebhook.removed"),
          );
        }}
      >
        <p>{t("notificationWebhook.removeBody")}</p>
      </ConfirmDialog>
    </AdminPage>
  );
}
