"use client";

import {
  DownloadOutlined,
  InboxOutlined,
} from "@ant-design/icons";
import { App, Button, Upload } from "antd";
import { downloadZip } from "@/lib/download";
import { ACCEPT, FORMATS, isSupported, type Format } from "@/lib/formats";
import Features from "./Features";
import PageHeader from "./PageHeader";
import ResultCard from "./ResultCard";
import SettingsPanel from "./SettingsPanel";
import { useConversions } from "./useConversions";
import { useLaunchFiles, useServiceWorker } from "./usePwa";
import styles from "./converter.module.css";

function Converter() {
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

  const ready = conversions.every((conversion) => conversion.outputs);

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
      <PageHeader />

      <div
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
        {conversions.map((conversion) => (
          <ResultCard
            key={conversion.id}
            conversion={conversion}
            onRemove={() => remove(conversion)}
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
  return (
    <App>
      <Converter />
    </App>
  );
}
