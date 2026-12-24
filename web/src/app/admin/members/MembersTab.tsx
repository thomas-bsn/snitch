import { useState } from "react";
import { Pencil } from "lucide-react";
import type { components } from "../../../api.gen";
import { api, errorCode } from "../../api/client";
import { useLoaded } from "../../api/loaded";
import { buttonClass } from "../../components/buttons";
import { useI18n } from "../../i18n";
import { roleLabelKey } from "../../roles";
import { AdminPage, ItemList, ItemRow, Loaded } from "../AdminPage";
import { useFormatDate } from "../format";
import { MemberEditor } from "./MemberEditor";

type Member = components["schemas"]["Member"];

function MemberAvatar({ member }: { member: Member }) {
  const [failed, setFailed] = useState(false);
  return (
    <span
      aria-hidden="true"
      className="grid size-9 shrink-0 place-items-center rounded-full bg-avatar-bg font-semibold uppercase"
    >
      {failed ? (
        member.display_name.slice(0, 1)
      ) : (
        <img
          src={`/api/admin/members/${member.id}/avatar`}
          alt=""
          className="size-full rounded-full object-cover"
          onError={() => setFailed(true)}
        />
      )}
    </span>
  );
}

async function load() {
  try {
    const r = await api.GET("/api/admin/members");
    return r.data
      ? { ok: true as const, value: r.data }
      : { ok: false as const, code: errorCode(r.error) ?? "unknown" };
  } catch {
    return { ok: false as const, code: "unavailable" };
  }
}

/** The Members screen: who has an account, and the panel that edits one. */
export function MembersTab() {
  const { t } = useI18n();
  const format = useFormatDate();
  const { state, reload } = useLoaded(load);
  const [editing, setEditing] = useState<number>();
  return (
    <AdminPage title={t("admin.screens.members")} lead={t("members.lead")}>
      <Loaded state={state} onRetry={reload}>
        {({ items }) => (
          <ItemList label={t("admin.screens.members")}>
            {items.map((m: Member) => (
              <ItemRow
                key={m.id}
                name={
                  <span className="flex items-center gap-3">
                    <MemberAvatar member={m} />
                    <span className="min-w-0">
                      <span className="block">{m.display_name}</span>
                      <span className="block font-normal text-mute">
                        {[
                          ...(m.username === m.display_name
                            ? []
                            : [m.username]),
                          t(roleLabelKey(m)),
                          t("members.edit.joined", {
                            date: format(m.created_at),
                          }),
                          t("members.edit.subtitle", { count: m.clip_count }),
                        ].join(" · ")}
                      </span>
                    </span>
                  </span>
                }
                action={
                  <button
                    type="button"
                    className={buttonClass()}
                    aria-label={`${t("members.edit.action")} ${m.username}`}
                    onClick={() => setEditing(m.id)}
                  >
                    <Pencil className="size-4" aria-hidden="true" />
                    {t("members.edit.action")}
                  </button>
                }
              />
            ))}
          </ItemList>
        )}
      </Loaded>
      <MemberEditor
        id={editing}
        name={
          (state.status === "ready" &&
            state.value.items.find((m) => m.id === editing)?.display_name) ||
          ""
        }
        onClose={() => setEditing(undefined)}
        onChanged={reload}
      />
    </AdminPage>
  );
}
