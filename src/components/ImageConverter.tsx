"use client";

import { useEffect, useEffectEvent } from "react";
import { useTranslations } from "use-intl";
import { DownloadOutlined, InboxOutlined } from "@ant-design/icons";
import { Alert, App, Button, Popconfirm, Upload } from "antd";
import type { Conversion } from "@/lib/conversionStore";
import { downloadZip } from "@/lib/download";
import { ACCEPT, FORMATS, isSupported, type Format } from "@/lib/formats";
import type { Bundle } from "@/i18n/bundle";
import { LANGUAGES } from "@/lib/languages";
import { isLargeBatch } from "@/lib/limits";
import { fileName, uniqueName } from "@/lib/names";
import BatchStatus from "./BatchStatus";
import ErrorBoundary from "./ErrorBoundary";
import Features from "./Features";
import LanguageSwitch from "./LanguageSwitch";
import PageHeader from "./PageHeader";
import Providers from "./Providers";
import ResultCard from "./ResultCard";
import SettingsPanel from "./SettingsPanel";
import SizeSummary from "./SizeSummary";
import ThemeSwitch from "./ThemeSwitch";
import { useBundle } from "./useBundle";
import { useConversions } from "./useConversions";
import { useHydrated } from "./useHydrated";
import { useLanguage } from "./useLanguage";
import { usePaste } from "./usePaste";
import { usePattern } from "./usePattern";
import { useLaunchFiles, useServiceWorker } from "./usePwa";
import { useTheme } from "./useTheme";
import styles from "./converter.module.css";

function Converter({ switches }: { switches: React.ReactNode }) {
  const t = useTranslations();
  const { message, notification } = App.useApp();
  const { conversions, settings, deferred, proposed, store } = useConversions(
    (name) => message.error(t("errors.failed", { name })),
  );

  const [pattern, setPattern] = usePattern();
  const downloadNames = (() => {
    const taken = new Set<string>();
    return conversions.map(({ name, width, height }, index) => {
      const wanted = fileName(pattern, { name, width, height, n: index + 1 });
      // A pattern without {name} or {n} could repeat within a ZIP
      return uniqueName(`${wanted}.x`, taken);
    });
  })();

  function addFile(id: string, file: File) {
    if (isSupported(file)) store.add(id, file);
    else message.error(t("errors.unsupported", { name: file.name }));
  }

  useLaunchFiles((file) => addFile(crypto.randomUUID(), file));
  usePaste((file) => addFile(crypto.randomUUID(), file));
  useServiceWorker((apply) =>
    notification.info({
      key: "update",
      title: t("update.title"),
      description: t("update.description"),
      actions: (
        <Button type="primary" onClick={apply}>
          {t("update.reload")}
        </Button>
      ),
      duration: false,
    }),
  );

  // Finish downloads that failed offline once the connection is back
  const reconnected = useEffectEvent(() => store.retryDownloads());
  useEffect(() => {
    window.addEventListener("online", reconnected);
    return () => window.removeEventListener("online", reconnected);
  }, []);

  const count = (status: Conversion["status"]) =>
    conversions.filter((item) => item.status === status).length;
  const pending = count("queued") + count("converting");
  const done = count("done");
  const ready = pending === 0 && done > 0;

  let status = "";
  if (pending) {
    status = t("status.converting", { pending, total: conversions.length });
  } else if (done) {
    status = t("status.ready", { count: done });
  }

  // Removing a card must not drop keyboard focus back to the top of the page
  function removeAndKeepFocus(conversion: Conversion, index: number) {
    store.remove(conversion.id);
    requestAnimationFrame(() => {
      const buttons = document.querySelectorAll<HTMLElement>("[data-remove]");
      const next =
        buttons[Math.min(index, buttons.length - 1)] ??
        document.querySelector<HTMLElement>("[data-drop-area] [role=button]");
      next?.focus();
    });
  }

  const downloadEverything = () =>
    downloadZip(
      conversions.flatMap(({ outputs }, index) =>
        Object.entries(outputs ?? {}).map(([format, { blob }]) => ({
          name: `${downloadNames[index]}.${FORMATS[format as Format].extension}`,
          blob,
        })),
      ),
      "images.zip",
    );

  return (
    <main className={styles.page}>
      <div className={styles.switches}>{switches}</div>
      <PageHeader />

      {/* Read out by screen readers when it changes */}
      <p role="status" className="visually-hidden">
        {status}
      </p>

      <div
        data-drop-area
        className={`${styles.dropArea} ${conversions.length ? styles.compact : ""}`}
      >
        <Upload.Dragger
          accept={ACCEPT}
          multiple
          showUploadList={false}
          beforeUpload={(file) => {
            addFile(file.uid, file);
            return false; // Never send the file anywhere
          }}
        >
          <p className="ant-upload-drag-icon">
            <InboxOutlined />
          </p>
          <p className="ant-upload-text">{t("drop.title")}</p>
          {/* Styled as a button; the whole area is already the control */}
          <span className={styles.choose}>{t("drop.choose")}</span>
          <p className="ant-upload-hint">{t("drop.formats")}</p>
        </Upload.Dragger>
      </div>

      <SettingsPanel
        // Show what was last chosen, even before it takes effect
        settings={proposed ?? deferred ?? settings}
        onChange={store.changeSettings}
        pattern={pattern}
        onPatternChange={setPattern}
      />

      <p className={styles.hint}>{t("notes.metadata")}</p>

      {isLargeBatch(conversions.map((item) => item.file)) && (
        <Alert
          className={styles.notice}
          type="warning"
          showIcon
          title={t("notes.largeBatch")}
        />
      )}

      <BatchStatus
        conversions={conversions}
        deferred={deferred}
        proposed={proposed}
        onCancel={store.cancel}
        onResolve={store.resolve}
        onDropDeferred={store.dropDeferred}
      />

      {conversions.length > 1 && (
        <div className={styles.toolbar}>
          <Popconfirm title={t("actions.confirmClear")} onConfirm={store.clear}>
            <Button>{t("actions.clearAll")}</Button>
          </Popconfirm>
          <Button
            type="primary"
            icon={<DownloadOutlined />}
            disabled={!ready}
            onClick={downloadEverything}
          >
            {t("actions.downloadAllImages")}
          </Button>
        </div>
      )}

      {ready && <SizeSummary conversions={conversions} />}

      <ul className={styles.results} aria-label={t("card.results")}>
        {conversions.map((conversion, index) => (
          <ResultCard
            key={conversion.id}
            conversion={conversion}
            downloadName={downloadNames[index]}
            onRemove={() => removeAndKeepFocus(conversion, index)}
            onRetry={() => store.retry(conversion.id)}
          />
        ))}
      </ul>

      {conversions.length === 0 && <Features />}

      <footer className={styles.footer}>
        {t("footer.license")} ·{" "}
        <a href="https://github.com/deuvarney/Very_Simple_Image_Converter">
          {t("footer.source")}
        </a>{" "}
        · {/* A new tab, so converted images are not lost */}
        <a
          href={`${process.env.NEXT_PUBLIC_BASE_PATH}/storybook/`}
          target="_blank"
          rel="noopener"
        >
          {t("footer.components")}
        </a>
      </footer>
    </main>
  );
}

function Guarded({ children }: { children: React.ReactNode }) {
  const t = useTranslations("crash");
  return (
    <ErrorBoundary
      title={t("title")}
      description={t("description")}
      action={t("reload")}
    >
      {children}
    </ErrorBoundary>
  );
}

/** Keeps the tab title and description in the chosen language. */
function PageText() {
  const t = useTranslations();
  const title = t("header.title");
  const description = t("meta.description");

  useEffect(() => {
    document.title = title;
    document
      .querySelector('meta[name="description"]')
      ?.setAttribute("content", description);
  }, [title, description]);

  return null;
}

export default function ImageConverter({
  initial,
}: {
  /** The language this page was exported in */
  initial: Bundle;
}) {
  const { preference, isDark, setPreference } = useTheme();
  const { language, setLanguage } = useLanguage(initial.language);
  const { bundle, ready: translated } = useBundle(language, initial);
  const { locale, dir } = LANGUAGES[bundle.language];
  const hydrated = useHydrated();

  useEffect(() => {
    // Until then these still hold the defaults used by the exported HTML
    if (!hydrated) return;
    const root = document.documentElement;
    root.dataset.theme = isDark ? "dark" : "light";
    root.lang = locale;
    root.dir = dir;
    // Stay hidden rather than show the wrong language for a moment
    if (translated) delete root.dataset.pending;
  }, [hydrated, translated, isDark, locale, dir]);

  return (
    <Providers bundle={bundle} isDark={isDark}>
      <PageText />
      <Guarded>
        <Converter
          switches={
            <>
              <LanguageSwitch value={language} onChange={setLanguage} />
              <ThemeSwitch value={preference} onChange={setPreference} />
            </>
          }
        />
      </Guarded>
    </Providers>
  );
}
