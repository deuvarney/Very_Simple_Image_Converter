"use client";

import { InboxOutlined, LockOutlined } from "@ant-design/icons";
import { App, Upload } from "antd";
import { INPUT_TYPES } from "@/lib/formats";
import ResultCard from "./ResultCard";
import { useConversions } from "./useConversions";
import styles from "./converter.module.css";

function Converter() {
  const { message } = App.useApp();
  const { conversions, add, remove } = useConversions((filename) =>
    message.error(`Could not convert ${filename}`),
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
