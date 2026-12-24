import { useEffect, useId, useRef } from "react";
import { buttonClass } from "../components/buttons";
import { Brand } from "../components/Logo";
import { useDocumentTitle } from "../components/useDocumentTitle";
import { useI18n } from "../i18n";

const RETRY_MS = 10_000;

/**
 * Over the screens, that stay as they are, when the server stops answering. It tries again by
 * itself: at an interval, and as soon as the browser says that the network is back.
 */
export function ConnectionNotice({
  onRetry,
}: {
  onRetry: () => Promise<void>;
}) {
  const { t } = useI18n();
  const title = useId();
  const trying = useRef(0);
  useEffect(() => {
    const retry = async () => {
      trying.current++;
      await onRetry();
      trying.current--;
    };
    // An attempt can hang for minutes on a dead network: the interval does not pile up others.
    const timer = setInterval(() => {
      if (trying.current === 0) void retry();
    }, RETRY_MS);
    const online = () => void retry();
    window.addEventListener("online", online);
    return () => {
      clearInterval(timer);
      window.removeEventListener("online", online);
    };
  }, [onRetry]);
  return (
    <section
      aria-labelledby={title}
      className="fixed inset-x-3 bottom-3 z-50 mx-auto flex max-w-xl flex-wrap items-center gap-x-4 gap-y-2 rounded-xl border border-line-strong bg-surface p-3 text-ink shadow-pop max-md:bottom-[calc(4.25rem+env(safe-area-inset-bottom))]"
    >
      <div role="alert" className="min-w-0 flex-1 basis-56">
        <p id={title} className="m-0 font-medium">
          {t("connection.title")}
        </p>
        <p className="m-0 text-sm text-mute">{t("connection.notice")}</p>
      </div>
      <button
        type="button"
        className={buttonClass("primary")}
        onClick={() => void onRetry()}
      >
        {t("connection.retry")}
      </button>
    </section>
  );
}

/** Shown instead of a blank page when the first load gets no answer. */
export function ConnectionLost({ onRetry }: { onRetry: () => void }) {
  const { t } = useI18n();
  useDocumentTitle(t("connection.title"));
  return (
    <main className="flex min-h-dvh items-center justify-center p-6 pt-[max(1.5rem,env(safe-area-inset-top))] pb-[max(1.5rem,env(safe-area-inset-bottom))]">
      <div role="alert" className="flex w-full max-w-md flex-col gap-5">
        <Brand />
        <div>
          <h1 className="text-[22px] font-semibold">{t("connection.title")}</h1>
          <p className="mt-1.5 text-mute">{t("connection.body")}</p>
        </div>
        <div>
          <button
            type="button"
            className={buttonClass("primary")}
            onClick={onRetry}
          >
            {t("connection.retry")}
          </button>
        </div>
      </div>
    </main>
  );
}

export function Splash() {
  const { t } = useI18n();
  return (
    <main className="flex min-h-dvh items-center justify-center">
      <p role="status" className="text-mute">
        {t("app.loading")}
      </p>
    </main>
  );
}
