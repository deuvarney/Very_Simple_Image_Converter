import { useState } from "react";
import { useTranslations } from "use-intl";
import {
  DeleteOutlined,
  DownloadOutlined,
  FileImageOutlined,
  SwapOutlined,
} from "@ant-design/icons";
import { Alert, Button, Card, Image, Spin } from "antd";
import { download, downloadZip } from "@/lib/download";
import { ALL_FORMATS, FORMATS, type Format } from "@/lib/formats";
import type { Conversion } from "@/lib/conversionStore";
import Comparison from "./Comparison";
import { useBytes } from "./useBytes";
import { useSizeChange } from "./useSizeChange";
import styles from "./converter.module.css";

const ANIMATION = {
  kept: "animationKept",
  available: "animationAvailable",
  unsupported: "animationUnsupported",
} as const;

export default function ResultCard({
  conversion,
  downloadName = conversion.name,
  onRemove,
  onRetry,
}: {
  conversion: Conversion;
  /** Without extension */
  downloadName?: string;
  onRemove: () => void;
  onRetry: () => void;
}) {
  const t = useTranslations("card");
  const formatBytes = useBytes();
  const change = useSizeChange();
  const [comparing, setComparing] = useState(false);
  const { name, outputs, width, height, file, status, codec, missing } =
    conversion;
  const failed = status === "failed";
  // Which codecs need a connection before this image is complete
  const needs = codec
    ? [codec.toUpperCase()]
    : (missing ?? []).map((format) => FORMATS[format].label);
  const available = ALL_FORMATS.filter((format) => outputs?.[format]);
  const preview = available.length ? outputs![available[0]]!.url : undefined;
  const filename = (format: Format) =>
    `${downloadName}.${FORMATS[format].extension}`;

  return (
    <li>
      <Card size="small" className={styles.card}>
        <div className={styles.preview}>
          {preview ? (
            <Image src={preview} alt={name} className={styles.thumbnail} />
          ) : status === "cancelled" ? (
            <Button onClick={onRetry} aria-label={t("convertName", { name })}>
              {t("convert")}
            </Button>
          ) : failed || status === "done" ? (
            <FileImageOutlined className={styles.noPreview} />
          ) : (
            <Spin
              description={t(status === "queued" ? "waiting" : "converting")}
            />
          )}
        </div>
        <h2 className={styles.name} title={name}>
          {/* Isolated, so a name in another script keeps its own order */}
          <bdi>{name}</bdi>
        </h2>
        <p className={styles.meta}>
          {width ? (
            <>
              {/* Width comes first even in right-to-left text */}
              <bdi dir="ltr">
                {width} × {height}
              </bdi>{" "}
              ·{" "}
            </>
          ) : null}
          {t("original", { size: formatBytes(file.size) })}
        </p>
        {conversion.animation && (
          <p className={styles.meta}>{t(ANIMATION[conversion.animation])}</p>
        )}
        {!!conversion.overTarget?.length && (
          <p className={styles.meta}>
            {t("overTarget", {
              formats: conversion.overTarget
                .map((format) => FORMATS[format].label)
                .join(", "),
            })}
          </p>
        )}
        {(failed || needs.length > 0) && (
          <Alert
            className={styles.problem}
            type="warning"
            title={
              needs.length
                ? t("needsDownload", { codec: needs.join(", ") })
                : t("failed")
            }
            action={
              <Button
                size="small"
                onClick={onRetry}
                aria-label={t("retryName", { name })}
              >
                {t("retry")}
              </Button>
            }
          />
        )}
        {available.some((format) => format !== "ico") && (
          <Button
            type="text"
            block
            icon={<SwapOutlined />}
            aria-label={t("compareName", { name })}
            onClick={() => setComparing(true)}
          >
            {t("compare")}
          </Button>
        )}
        {comparing && (
          <Comparison
            conversion={conversion}
            onClose={() => setComparing(false)}
          />
        )}
        <div className={styles.formats}>
          {available.map((format) => {
            const { blob } = outputs![format]!;
            const size = formatBytes(blob.size);
            const compared = change(file.size, blob.size);
            return (
              <Button
                key={format}
                block
                icon={<DownloadOutlined />}
                // The name has to contain the visible text, for voice control
                aria-label={`${t("downloadAs", {
                  name,
                  format: FORMATS[format].label,
                  size,
                })} · ${compared}`}
                onClick={() => download(blob, filename(format))}
              >
                {FORMATS[format].label} · {size} · {compared}
              </Button>
            );
          })}
        </div>
        <div className={styles.actions}>
          <Button
            type="primary"
            disabled={!available.length}
            aria-label={t("downloadAllName", { name })}
            onClick={() =>
              downloadZip(
                available.map((format) => ({
                  name: filename(format),
                  blob: outputs![format]!.blob,
                })),
                `${downloadName}.zip`,
              )
            }
          >
            {t("downloadAll")}
          </Button>
          <Button
            danger
            icon={<DeleteOutlined />}
            aria-label={t("removeName", { name })}
            data-remove
            onClick={onRemove}
          >
            {t("remove")}
          </Button>
        </div>
      </Card>
    </li>
  );
}
