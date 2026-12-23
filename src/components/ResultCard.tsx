import { DeleteOutlined, DownloadOutlined } from "@ant-design/icons";
import { Button, Card, Image, Spin } from "antd";
import { download, downloadZip } from "@/lib/download";
import { ALL_FORMATS, FORMATS, type Format } from "@/lib/formats";
import { formatBytes } from "@/lib/names";
import type { Conversion } from "@/lib/conversionStore";
import styles from "./converter.module.css";

export default function ResultCard({
  conversion,
  onRemove,
  onRetry,
}: {
  conversion: Conversion;
  onRemove: () => void;
  onRetry: () => void;
}) {
  const { name, outputs, width, height, file, status } = conversion;
  const available = ALL_FORMATS.filter((format) => outputs?.[format]);
  const preview = available.length ? outputs![available[0]]!.url : undefined;
  const filename = (format: Format) => `${name}.${FORMATS[format].extension}`;

  return (
    <li>
      <Card size="small" className={styles.card}>
        <div className={styles.preview}>
          {preview ? (
            <Image src={preview} alt={name} className={styles.thumbnail} />
          ) : status === "cancelled" ? (
            <Button onClick={onRetry} aria-label={`Convert ${name}`}>
              Convert
            </Button>
          ) : (
            <Spin
              description={status === "queued" ? "Waiting" : "Converting"}
            />
          )}
        </div>
        <h2 className={styles.name} title={name}>
          {name}
        </h2>
        <p className={styles.meta}>
          {width ? `${width} × ${height} · ` : ""}
          original {formatBytes(file.size)}
        </p>
        <div className={styles.formats}>
          {available.map((format) => (
            <Button
              key={format}
              block
              icon={<DownloadOutlined />}
              // The name has to contain the visible text, for voice control
              aria-label={`Download ${name} as ${FORMATS[format].label} · ${formatBytes(outputs![format]!.blob.size)}`}
              onClick={() => download(outputs![format]!.blob, filename(format))}
            >
              {FORMATS[format].label} · {formatBytes(outputs![format]!.blob.size)}
            </Button>
          ))}
        </div>
        <div className={styles.actions}>
          <Button
            type="primary"
            disabled={!available.length}
            aria-label={`Download all formats of ${name}`}
            onClick={() =>
              downloadZip(
                available.map((format) => ({
                  name: filename(format),
                  blob: outputs![format]!.blob,
                })),
                `${name}.zip`,
              )
            }
          >
            Download all
          </Button>
          <Button
            danger
            icon={<DeleteOutlined />}
            aria-label={`Remove ${name}`}
            data-remove
            onClick={onRemove}
          >
            Remove
          </Button>
        </div>
      </Card>
    </li>
  );
}
