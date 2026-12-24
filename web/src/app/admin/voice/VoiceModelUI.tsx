import {
  AudioLines,
  Fingerprint,
  FlaskConical,
  PackageCheck,
  Waves,
} from "lucide-react";
import type { components } from "../../../api.gen";
import { StatusPill } from "../../components/StatusPill";
import { useI18n } from "../../i18n";
import type { Kind } from "./ModelsByWorker";
export const modelKinds: Kind[] = ["diarization", "fingerprint", "separation"];
export const installKinds: Kind[] = ["diarization", "fingerprint"];
export type Catalogue = components["schemas"]["VoiceModels"];
export type Model = components["schemas"]["VoiceModel"];
/** A secondary action of a row that already has a button: as tall, but without a frame. */
export const quietButton =
  "inline-flex min-h-11 items-center gap-1.5 px-2 text-sm font-medium text-accent-ink hover:underline disabled:opacity-60 md:min-h-9";
/** A thin bar in the accent colour: browsers ignore `accent-color` once a height is set. */
export const progressBar =
  "h-1.5 w-full max-w-60 appearance-none overflow-hidden rounded-full bg-line-strong [&::-moz-progress-bar]:bg-accent-solid [&::-webkit-progress-bar]:bg-line-strong [&::-webkit-progress-value]:bg-accent-solid";
/** A choice that stays pressed: a filter, a type, a version. */
export const choiceButton =
  "inline-flex min-h-11 items-center gap-1.5 rounded-full border border-line-strong px-3 text-sm aria-pressed:border-accent aria-pressed:bg-accent-soft aria-pressed:font-medium aria-pressed:text-accent-ink md:min-h-9";
export function KindIcon({ kind }: { kind: Kind }) {
  const Icon =
    kind === "diarization"
      ? AudioLines
      : kind === "fingerprint"
        ? Fingerprint
        : Waves;
  return <Icon size={18} aria-hidden className="shrink-0" />;
}
export function ModelBadges({ model }: { model: Model }) {
  const { t } = useI18n();
  return (
    <div className="flex flex-wrap gap-1.5">
      {model.active && (
        <StatusPill tone="ok">{t("voiceModels.active")}</StatusPill>
      )}
      {model.candidate && (
        <StatusPill tone="busy" icon={FlaskConical}>
          {t("voiceModels.candidate")}
        </StatusPill>
      )}
      {!model.supported && (
        <StatusPill tone="warn">{t("voiceWorkspace.unsupported")}</StatusPill>
      )}
      {!model.enabled && (
        <StatusPill tone="idle">{t("voiceWorkspace.disabled")}</StatusPill>
      )}
      {model.supported &&
        model.enabled &&
        !model.active &&
        !model.candidate && (
          <StatusPill tone="idle" icon={PackageCheck}>
            {t("voiceWorkspace.supported")}
          </StatusPill>
        )}
    </div>
  );
}
