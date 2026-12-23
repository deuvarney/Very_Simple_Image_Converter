"use client";

import { useEffect, useEffectEvent } from "react";
import { IntlProvider, useTranslations } from "use-intl";
import {
  DownloadOutlined,
  InboxOutlined,
} from "@ant-design/icons";
import {
  Alert,
  App,
  Button,
  ConfigProvider,
  Popconfirm,
  Upload,
  theme,
} from "antd";
import { ANTD_LOCALES } from "@/i18n";
import { MESSAGES } from "@/i18n/messages";
import type { Conversion } from "@/lib/conversionStore";
import { downloadZip } from "@/lib/download";
import { ACCEPT, FORMATS, isSupported, type Format } from "@/lib/formats";
import { LANGUAGES, type Language } from "@/lib/languages";
import { isLargeBatch } from "@/lib/limits";
import BatchStatus from "./BatchStatus";
import ErrorBoundary from "./ErrorBoundary";
import Features from "./Features";
import LanguageSwitch from "./LanguageSwitch";
import PageHeader from "./PageHeader";
import ResultCard from "./ResultCard";
import SettingsPanel from "./SettingsPanel";
import ThemeSwitch from "./ThemeSwitch";
import { useConversions } from "./useConversions";
import { useHydrated } from "./useHydrated";
import { useLanguage } from "./useLanguage";
import { usePaste } from "./usePaste";
import { useLaunchFiles, useServiceWorker } from "./usePwa";
import { useTheme } from "./useTheme";
import styles from "./converter.module.css";

function Converter({ switches }: { switches: React.ReactNode }) {
  const t = useTranslations();
  const { message, notification } = App.useApp();
  const { conversions, settings, deferred, proposed, store } = useConversions(
    (name) => message.error(t("errors.failed", { name })),
  );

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
      conversions.flatMap(({ name, outputs }) =>
        Object.entries(outputs ?? {}).map(([format, { blob }]) => ({
          name: `${name}.${FORMATS[format as Format].extension}`,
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

      <ul className={styles.results} aria-label={t("card.results")}>
        {conversions.map((conversion, index) => (
          <ResultCard
            key={conversion.id}
            conversion={conversion}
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
  initialLanguage,
}: {
  initialLanguage: Language;
}) {
  const { preference, isDark, setPreference } = useTheme();
  const { language, setLanguage } = useLanguage(initialLanguage);
  const { locale, dir } = LANGUAGES[language];
  const hydrated = useHydrated();

  useEffect(() => {
    // Until then these still hold the defaults used by the exported HTML
    if (!hydrated) return;
    const root = document.documentElement;
    root.dataset.theme = isDark ? "dark" : "light";
    root.lang = locale;
    root.dir = dir;
    delete root.dataset.pending;
  }, [hydrated, isDark, locale, dir]);

  return (
    <IntlProvider
      locale={locale}
      messages={MESSAGES[language]}
      timeZone="UTC"
    >
      <ConfigProvider
        locale={ANTD_LOCALES[language]}
        direction={dir}
        theme={{
          algorithm: isDark ? theme.darkAlgorithm : theme.defaultAlgorithm,
          // The default blue is too light for white button text (4.1:1)
          // Likewise for the red text on the Remove buttons
          token: {
            colorPrimary: "#0958d9",
            colorError: isDark ? "#ff7875" : "#cf1322",
          },
          // The dark algorithm leaves the slider barely visible
          components: isDark
            ? {
                Slider: {
                  trackBg: "#4096ff",
                  trackHoverBg: "#69b1ff",
                  handleColor: "#4096ff",
                },
              }
            : undefined,
        }}
      >
        <App>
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
        </App>
      </ConfigProvider>
    </IntlProvider>
  );
}
