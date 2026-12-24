import { useState, type FormEvent } from "react";
import type { components } from "../../../api.gen";
import { api, errorCode, mutation } from "../../api/client";
import { useLoaded } from "../../api/loaded";
import { ErrorAlert, StatusNotice } from "../../components/Alert";
import { ConfirmDialog } from "../../components/ConfirmDialog";
import { buttonClass } from "../../components/buttons";
import { useI18n } from "../../i18n";
import { isSuperAdministrator } from "../../roles";
import { useSession } from "../../session";
import {
  AdminPage,
  AdminSection,
  AdvancedSettings,
  DiagnosticNotice,
  EmptyState,
  ItemList,
  ItemRow,
  Loaded,
  SettingRow,
  ToggleRow,
  controlClass,
} from "../AdminPage";
import { DiscordBotCard } from "./DiscordBotCard";
import { FolderRequests } from "./FolderRequests";

async function load() {
  try {
    const [users, settings] = await Promise.all([
      api.GET("/api/admin/users"),
      api.GET("/api/admin/settings"),
    ]);
    if (users.data && settings.data)
      return {
        ok: true as const,
        value: { users: users.data, settings: settings.data },
      };
    return {
      ok: false as const,
      code: errorCode(users.error ?? settings.error) ?? "unknown",
    };
  } catch {
    return { ok: false as const, code: "unavailable" };
  }
}

/** The Sign-ups screen: the decisions waiting first, then the settings of the sign-ups, folded. */
export function SignupsTab() {
  const { t, error } = useI18n();
  const { session } = useSession();
  const { state, reload } = useLoaded(load);
  const [failure, setFailure] = useState<string>();
  const [notice, setNotice] = useState(false);
  const [busy, setBusy] = useState(false);
  const [refusing, setRefusing] = useState<{ id: number; name: string }>();
  async function decide(id: number, decision: "approve" | "refuse") {
    setBusy(true);
    setFailure(undefined);
    setNotice(false);
    try {
      const params = { path: { id }, header: mutation(session?.csrf_token) };
      const r =
        decision === "approve"
          ? await api.POST("/api/admin/users/{id}/approve", { params })
          : await api.POST("/api/admin/users/{id}/refuse", { params });
      if (r.error) setFailure(errorCode(r.error) ?? "unknown");
      else {
        setNotice(true);
        reload();
      }
    } catch {
      setFailure("unavailable");
    } finally {
      setBusy(false);
    }
  }
  return (
    <AdminPage
      title={t("admin.screens.signups")}
      lead={t("members.signupsLead")}
    >
      <Loaded state={state} onRetry={reload}>
        {({ users, settings }) => (
          <>
            {settings.unreadable_secrets.length > 0 && (
              <DiagnosticNotice tone="bad">
                <p>
                  {t("members.unreadable", {
                    names: settings.unreadable_secrets.join(", "),
                  })}
                </p>
              </DiagnosticNotice>
            )}
            <AdminSection title={t("members.pending")}>
              {failure && <ErrorAlert>{error(failure)}</ErrorAlert>}
              {notice && <StatusNotice>{t("members.saved")}</StatusNotice>}
              {users.length === 0 ? (
                <EmptyState>{t("members.noPending")}</EmptyState>
              ) : (
                <ItemList label={t("members.pending")}>
                  {users.map((u) => (
                    <ItemRow
                      key={u.id}
                      name={u.username}
                      action={
                        <div className="flex flex-wrap gap-2">
                          <button
                            disabled={busy}
                            type="button"
                            className={buttonClass()}
                            aria-label={t("members.approve", {
                              name: u.username,
                            })}
                            onClick={() => void decide(u.id, "approve")}
                          >
                            {t("personLinks.approve")}
                          </button>
                          {u.role === "user" && (
                            <button
                              disabled={busy}
                              type="button"
                              className={buttonClass()}
                              aria-label={t("members.refuse", {
                                name: u.username,
                              })}
                              onClick={() =>
                                setRefusing({ id: u.id, name: u.username })
                              }
                            >
                              {t("personLinks.refuse")}
                            </button>
                          )}
                        </div>
                      }
                    />
                  ))}
                </ItemList>
              )}
            </AdminSection>
            <FolderRequests />
            <AdminSection title={t("members.settings")}>
              <AccessSettings settings={settings} onSaved={reload} />
              <DiscordBotCard />
            </AdminSection>
          </>
        )}
      </Loaded>
      <ConfirmDialog
        open={!!refusing}
        onOpenChange={(open) => !open && setRefusing(undefined)}
        title={t("members.refuseTitle", { name: refusing?.name ?? "" })}
        cancelLabel={t("members.refuseCancel")}
        confirmLabel={t("personLinks.refuse")}
        danger
        busy={busy}
        onConfirm={() => {
          const id = refusing?.id;
          setRefusing(undefined);
          if (id !== undefined) void decide(id, "refuse");
        }}
      >
        <p>{t("members.refuseBody")}</p>
      </ConfirmDialog>
    </AdminPage>
  );
}

/** Whether a sign-up is approved by hand, and the Discord application members sign in with. */
function AccessSettings({
  settings,
  onSaved,
}: {
  settings: components["schemas"]["Settings"];
  onSaved: () => void;
}) {
  const { t, error } = useI18n();
  const { user, session } = useSession();
  const owner = !!user && isSuperAdministrator(user);
  const [id, setId] = useState<string>();
  const [secret, setSecret] = useState("");
  const [approval, setApproval] = useState<boolean>();
  const [failure, setFailure] = useState<string>();
  const [notice, setNotice] = useState(false);
  const [busy, setBusy] = useState(false);
  async function save(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setFailure(undefined);
    setNotice(false);
    try {
      const r = await api.PUT("/api/admin/settings", {
        params: { header: mutation(session?.csrf_token) },
        body: {
          client_id: id ?? settings.client_id,
          registration_approval: approval ?? settings.registration_approval,
          ...(secret ? { client_secret: secret } : {}),
        },
      });
      if (r.error) setFailure(errorCode(r.error) ?? "unknown");
      else {
        setId(undefined);
        setSecret("");
        setApproval(undefined);
        setNotice(true);
        onSaved();
      }
    } catch {
      setFailure("unavailable");
    } finally {
      setBusy(false);
    }
  }
  return (
    <AdvancedSettings label={t("members.accessSettings")}>
      <form onSubmit={save} className="flex flex-col gap-3">
        {!owner && <p className="text-mute">{t("members.ownerOnly")}</p>}
        <div>
          <ToggleRow
            label={t("members.requireApproval")}
            disabled={!owner}
            checked={approval ?? settings.registration_approval}
            onChange={setApproval}
          />
          <SettingRow label={t("members.discordId")}>
            {(field) => (
              <input
                {...field}
                disabled={!owner}
                value={id ?? settings.client_id}
                onChange={(e) => setId(e.target.value)}
                maxLength={128}
                className={controlClass}
              />
            )}
          </SettingRow>
          <SettingRow
            label={t("members.discordSecret")}
            help={
              settings.secret_configured ? t("members.secretKept") : undefined
            }
          >
            {(field) => (
              <input
                {...field}
                disabled={!owner}
                type="password"
                value={secret}
                onChange={(e) => setSecret(e.target.value)}
                autoComplete="off"
                maxLength={2048}
                className={controlClass}
              />
            )}
          </SettingRow>
          <SettingRow label={t("members.callback")}>
            {(field) => (
              <input
                {...field}
                value={settings.callback_url}
                readOnly
                className={controlClass}
              />
            )}
          </SettingRow>
        </div>
        {failure && <ErrorAlert>{error(failure)}</ErrorAlert>}
        {notice && <StatusNotice>{t("members.saved")}</StatusNotice>}
        {owner && (
          <div>
            <button disabled={busy} className={buttonClass("primary")}>
              {t("members.saveSettings")}
            </button>
          </div>
        )}
      </form>
    </AdvancedSettings>
  );
}
