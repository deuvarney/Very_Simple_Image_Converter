"use client";

import {
  DownloadOutlined,
  InboxOutlined,
  LockOutlined,
} from "@ant-design/icons";
import { App, Button, Upload } from "antd";
import { downloadZip } from "@/lib/download";
import { FORMATS, INPUT_TYPES, type Format } from "@/lib/formats";
import ResultCard from "./ResultCard";
import SettingsPanel from "./SettingsPanel";
import { useConversions } from "./useConversions";
import styles from "./converter.module.css";

function Converter() {
  const { message } = App.useApp();
  const { conversions, settings, add, remove, changeSettings } = useConversions(
    (filename) => message.error(`Could not convert ${filename}`),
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
      <header className={styles.header}>
        <h1>Very Simple Image Converter</h1>
        <p>
          <LockOutlined /> Your images never leave your device. Everything is
          converted in your browser.
        </p>
      </header>

      <SettingsPanel settings={settings} onChange={changeSettings} />

      <Upload.Dragger
        accept={INPUT_TYPES.join(",")}
        multiple
        showUploadList={false}
        beforeUpload={(file) => {
          if (INPUT_TYPES.includes(file.type)) add(file.uid, file);
          else message.error(`Unsupported file type: ${file.name}`);
          return false; // Never send the file anywhere
        }}
      >
        <p className="ant-upload-drag-icon">
          <InboxOutlined />
        </p>
        <p className="ant-upload-text">Drop images here, or click to choose</p>
        <p className="ant-upload-hint">WEBP, PNG or JPEG</p>
      </Upload.Dragger>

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
