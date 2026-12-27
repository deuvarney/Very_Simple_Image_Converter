import { useTranslations } from "use-intl";
import { Modal, Segmented } from "antd";
import { useEffect, useRef, useState } from "react";
import type { Conversion } from "@/lib/conversionStore";
import { ALL_FORMATS, FORMATS, type Format } from "@/lib/formats";
import { isSvg, rasterizeSvg } from "@/lib/svg";
import { useBytes } from "./useBytes";
import styles from "./converter.module.css";

/** The original, drawn turned and sized like the results so the two line up. */
function Original({
  conversion,
  onUnreadable,
}: {
  conversion: Conversion;
  onUnreadable: () => void;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const { file, width = 1, height = 1, applied } = conversion;

  useEffect(() => {
    let stale = false;
    async function draw() {
      const source = isSvg(file)
        ? await rasterizeSvg(file, Math.max(width, height))
        : file;
      // Browsers without HEIC support fail here
      const bitmap = await createImageBitmap(source);
      const context = canvas.current?.getContext("2d");
      if (!stale && context) {
        const { rotate = 0, flip = false } = applied ?? {};
        const [w, h] = rotate % 180 ? [height, width] : [width, height];
        context.setTransform(1, 0, 0, 1, width / 2, height / 2);
        context.rotate((rotate * Math.PI) / 180);
        if (flip) context.scale(-1, 1);
        context.clearRect(-w / 2, -h / 2, w, h);
        context.drawImage(bitmap, -w / 2, -h / 2, w, h);
      }
      bitmap.close();
    }
    draw().catch(() => {
      if (!stale) onUnreadable();
    });
    return () => {
      stale = true;
    };
  }, [file, width, height, applied, onUnreadable]);

  return <canvas ref={canvas} width={width} height={height} />;
}

export default function Comparison({
  conversion,
  onClose,
}: {
  conversion: Conversion;
  onClose: () => void;
}) {
  const t = useTranslations("compare");
  const formatBytes = useBytes();
  // Browsers do not show icons at their full size, so ICO is left out
  const formats = ALL_FORMATS.filter(
    (format) => format !== "ico" && conversion.outputs?.[format],
  );
  const [chosen, setChosen] = useState<Format>(formats[0]);
  const format = formats.includes(chosen) ? chosen : formats[0];
  const [position, setPosition] = useState(50);
  const [unreadable, setUnreadable] = useState(false);
  const [markUnreadable] = useState(() => () => setUnreadable(true));
  const output = conversion.outputs?.[format];
  const { name, width = 1, height = 1, file } = conversion;

  return (
    <Modal
      open
      onCancel={onClose}
      footer={null}
      width={900}
      title={t("title", { name })}
    >
      <Segmented<Format>
        aria-label={t("format")}
        value={format}
        onChange={setChosen}
        options={formats.map((value) => ({
          value,
          label: FORMATS[value].label,
        }))}
      />
      {unreadable && <p role="status">{t("noOriginal")}</p>}
      {/* Left and right match the slider, in every language */}
      <div dir="ltr">
        <div
          className={styles.compare}
          style={{
            aspectRatio: `${width} / ${height}`,
            // Keeps a tall image within the window
            maxWidth: `calc(60vh * ${width / height})`,
          }}
        >
          {!unreadable && (
            <div style={{ clipPath: `inset(0 ${100 - position}% 0 0)` }}>
              <Original conversion={conversion} onUnreadable={markUnreadable} />
            </div>
          )}
          {output && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={output.url}
              alt={t("converted")}
              style={{
                clipPath: unreadable ? undefined : `inset(0 0 0 ${position}%)`,
              }}
            />
          )}
          {!unreadable && (
            <span
              className={styles.divider}
              style={{ left: `${position}%` }}
              aria-hidden
            />
          )}
        </div>
        {!unreadable && (
          <input
            type="range"
            className={styles.compareRange}
            aria-label={t("slider")}
            min={0}
            max={100}
            value={position}
            onChange={(event) => setPosition(Number(event.target.value))}
          />
        )}
        <p className={styles.compareLabels}>
          <span>
            {t("original")} · {formatBytes(file.size)}
          </span>
          {output && (
            <span>
              {t("converted")} · {formatBytes(output.blob.size)}
            </span>
          )}
        </p>
      </div>
    </Modal>
  );
}
