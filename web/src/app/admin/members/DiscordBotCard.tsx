import { useState, type FormEvent } from "react";
import { api, errorCode, mutation } from "../../api/client";
import { useLoaded } from "../../api/loaded";
import { ErrorAlert, StatusNotice } from "../../components/Alert";
import { ConfirmDialog } from "../../components/ConfirmDialog";
import { buttonClass } from "../../components/buttons";
import { StatusPill } from "../../components/StatusPill";
import { useI18n } from "../../i18n";
import { isSuperAdministrator } from "../../roles";
import { useSession } from "../../session";
import {
  AdvancedSettings,
  DiagnosticNotice,
  Fact,
  Facts,
  Loaded,
  SettingRow,
  controlClass,
} from "../AdminPage";
import { useFormatDate } from "../format";

async function load() {
  try {
    const r = await api.GET("/api/admin/discord-bot");
    if (r.data) return { ok: true as const, value: r.data };
    return { ok: false as const, code: errorCode(r.error) ?? "unknown" };
  } catch {
    return { ok: false as const, code: "unavailable" };
  }
}

/** The Discord bot that keeps profile pictures up to date. Its token is independent of the OAuth credentials. */
export function DiscordBotCard() {
  const { t, error } = useI18n();
  const formatDate = useFormatDate();
  const { user, session } = useSession();
  const { state, reload } = useLoaded(load);
  const [token, setToken] = useState("");
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState<string>();
  const [notice, setNotice] = useState<string>();
  const [confirm, setConfirm] = useState(false);
  const owner = !!user && isSuperAdministrator(user);
  const header = mutation(session?.csrf_token);

  async function run(work: () => Promise<unknown>, done: string) {
    setBusy(true);
    setFailure(undefined);
    setNotice(undefined);
    try {
      const r = (await work()) as { error?: unknown };
      if (r.error) setFailure(errorCode(r.error) ?? "unknown");
      else setNotice(done);
    } catch {
      setFailure("unavailable");
    } finally {
      setBusy(false);
      reload();
    }
  }
  function connect(e: FormEvent) {
    e.preventDefault();
    void run(async () => {
      const r = await api.PUT("/api/admin/discord-bot", {
        params: { header },
        body: { token },
      });
      if (!r.error) setToken("");
      return r;
    }, t("members.bot.connected"));
  }

  const bot = state.status === "ready" ? state.value : undefined;
  return (
    <div>
      {/* Outside the fold: a broken bot is seen without opening it. */}
      {bot?.status === "error" && (
        <DiagnosticNotice tone="bad">
          <p>
            {t("members.bot.broken", {
              cause: bot.last_error ? error(bot.last_error) : "",
            })}
          </p>
        </DiagnosticNotice>
      )}
      <AdvancedSettings label={t("members.bot.title")}>
        <p className="max-w-2xl text-mute">{t("members.bot.explain")}</p>
        <Loaded state={state} onRetry={reload}>
          {(bot) => {
            const configured = bot.status !== "not_configured";
            return (
              <>
                <Facts>
                  <Fact label={t("members.bot.state")}>
                    {bot.status === "connected" ? (
                      <StatusPill tone="ok">
                        {t("members.bot.statusConnected")}
                      </StatusPill>
                    ) : bot.status === "error" ? (
                      <StatusPill tone="bad">
                        {t("members.bot.statusError")}
                      </StatusPill>
                    ) : (
                      <StatusPill tone="idle">
                        {t("members.bot.statusNotConfigured")}
                      </StatusPill>
                    )}
                  </Fact>
                  {bot.bot_name && (
                    <Fact label={t("members.bot.name")}>{bot.bot_name}</Fact>
                  )}
                  {configured && (
                    <Fact label={t("members.bot.lastSync")}>
                      {bot.running
                        ? t("members.bot.running")
                        : bot.last_sync_at
                          ? t("members.bot.lastSyncResult", {
                              date: formatDate(bot.last_sync_at),
                              refreshed: bot.last_refreshed,
                              failed: bot.last_failed,
                            })
                          : t("members.bot.never")}
                    </Fact>
                  )}
                </Facts>
                {!owner && (
                  <p className="text-mute">{t("members.bot.ownerOnly")}</p>
                )}
                <form onSubmit={connect} className="flex flex-col gap-3">
                  {owner && (
                    <SettingRow
                      label={t("members.bot.token")}
                      help={configured ? t("members.bot.tokenKept") : undefined}
                    >
                      {(field) => (
                        <input
                          {...field}
                          type="password"
                          value={token}
                          onChange={(e) => setToken(e.target.value)}
                          autoComplete="off"
                          maxLength={128}
                          className={controlClass}
                        />
                      )}
                    </SettingRow>
                  )}
                  {failure && <ErrorAlert>{error(failure)}</ErrorAlert>}
                  {notice && <StatusNotice>{notice}</StatusNotice>}
                  <div className="flex flex-wrap gap-2">
                    {owner && (
                      <button
                        disabled={busy || token.trim() === ""}
                        className={buttonClass("primary")}
                      >
                        {configured
                          ? t("members.bot.replace")
                          : t("members.bot.connect")}
                      </button>
                    )}
                    {configured && (
                      <button
                        type="button"
                        disabled={busy || bot.running}
                        className={buttonClass()}
                        onClick={() =>
                          void run(
                            () =>
                              api.POST("/api/admin/discord-bot/sync", {
                                params: { header },
                              }),
                            t("members.bot.syncStarted"),
                          )
                        }
                      >
                        {t("members.bot.sync")}
                      </button>
                    )}
                    {owner && configured && (
                      <>
                        <button
                          type="button"
                          disabled={busy}
                          className={buttonClass()}
                          onClick={() =>
                            void run(
                              () =>
                                api.POST("/api/admin/discord-bot/test", {
                                  params: { header },
                                }),
                              t("members.bot.testOk"),
                            )
                          }
                        >
                          {t("members.bot.test")}
                        </button>
                        <button
                          type="button"
                          disabled={busy}
                          className={buttonClass("danger")}
                          onClick={() => setConfirm(true)}
                        >
                          {t("members.bot.disconnect")}
                        </button>
                      </>
                    )}
                  </div>
                </form>
              </>
            );
          }}
        </Loaded>
      </AdvancedSettings>
      <ConfirmDialog
        open={confirm}
        onOpenChange={setConfirm}
        title={t("members.bot.disconnectTitle")}
        cancelLabel={t("members.bot.cancel")}
        confirmLabel={t("members.bot.disconnect")}
        danger
        busy={busy}
        onConfirm={() => {
          setConfirm(false);
          void run(
            () => api.DELETE("/api/admin/discord-bot", { params: { header } }),
            t("members.bot.disconnected"),
          );
        }}
      >
        <p>{t("members.bot.disconnectBody")}</p>
      </ConfirmDialog>
    </div>
  );
}
