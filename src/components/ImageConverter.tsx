"use client";

import {
  DownloadOutlined,
  InboxOutlined,
} from "@ant-design/icons";
import { App, Button, ConfigProvider, Upload, theme } from "antd";
import { downloadZip } from "@/lib/download";
import { ACCEPT, FORMATS, isSupported, type Format } from "@/lib/formats";
import Features from "./Features";
import PageHeader from "./PageHeader";
import ResultCard from "./ResultCard";
import SettingsPanel from "./SettingsPanel";
import ThemeSwitch from "./ThemeSwitch";
import { useConversions, type Conversion } from "./useConversions";
import { useLaunchFiles, useServiceWorker } from "./usePwa";
import { useTheme } from "./useTheme";
import styles from "./converter.module.css";

function Converter({
  themeSwitch,
}: {
  themeSwitch: React.ReactNode;
}) {
  const { message, notification } = App.useApp();
  const { conversions, settings, add, remove, changeSettings } = useConversions(
    (filename) => message.error(`Could not convert ${filename}`),
  );

  function addFile(id: string, file: File) {
    if (isSupported(file)) add(id, file);
    else message.error(`Unsupported file type: ${file.name}`);
  }

  useLaunchFiles((file) => addFile(crypto.randomUUID(), file));
  useServiceWorker((apply) =>
    notification.info({
      key: "update",
      title: "A new version is available",
      description: "Reloading clears the images you have added.",
      actions: (
        <Button type="primary" onClick={apply}>
          Reload
        </Button>
      ),
      duration: false,
    }),
  );

  const pending = conversions.filter((conversion) => !conversion.outputs).length;
  const ready = pending === 0;

  let status = "";
  if (pending) status = `Converting ${pending} of ${conversions.length} images`;
  else if (conversions.length)
    status = `${conversions.length} ${conversions.length === 1 ? "image" : "images"} ready to download`;

  // Removing a card must not drop keyboard focus back to the top of the page
  function removeAndKeepFocus(conversion: Conversion, index: number) {
    remove(conversion);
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
      {themeSwitch}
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
          <p className="ant-upload-text">Drop images here</p>
          {/* Styled as a button; the whole area is already the control */}
          <span className={styles.choose}>Choose images</span>
          <p className="ant-upload-hint">WEBP, PNG, JPEG, AVIF or HEIC</p>
        </Upload.Dragger>
      </div>

      <SettingsPanel settings={settings} onChange={changeSettings} />

      {conversions.length > 1 && (
        <div className={styles.toolbar}>
          <Button
            type="primary"
            icon={<DownloadOutlined />}
            disabled={!ready}
            onClick={downloadEverything}
          >
            Download all images
          </Button>
        </div>
      )}

      <ul className={styles.results} aria-label="Converted images">
        {conversions.map((conversion, index) => (
          <ResultCard
            key={conversion.id}
            conversion={conversion}
            onRemove={() => removeAndKeepFocus(conversion, index)}
          />
        ))}
      </ul>

      {conversions.length === 0 && <Features />}

      <footer className={styles.footer}>
        Free and open source (MIT) ·{" "}
        <a href="https://github.com/deuvarney/Very_Simple_Image_Converter">
          View on GitHub
        </a>
      </footer>
    </main>
  );
}

export default function ImageConverter() {
  const { preference, isDark, setPreference } = useTheme();

  return (
    <ConfigProvider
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
        <Converter
          themeSwitch={
            <ThemeSwitch value={preference} onChange={setPreference} />
          }
        />
      </App>
    </ConfigProvider>
  );
}
