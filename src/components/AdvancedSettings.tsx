import { useTranslations } from "use-intl";
import { Checkbox, Input, InputNumber, Select } from "antd";
import { useState } from "react";
import { ROTATIONS, type Settings } from "@/lib/formats";
import styles from "./converter.module.css";

/** Keeps what is being typed, and hands it on only when finished. */
function useDraft<T>(value: T, commit: (value: T) => void) {
  const [draft, setDraft] = useState(value);
  const [seen, setSeen] = useState(value);
  if (seen !== value) {
    setSeen(value);
    setDraft(value);
  }
  const done = () => {
    if (draft !== value) commit(draft);
  };
  return [draft, setDraft, done] as const;
}

export default function AdvancedSettings({
  settings,
  onChange,
  pattern,
  onPatternChange,
}: {
  settings: Settings;
  onChange: (changes: Partial<Settings>) => void;
  pattern: string;
  onPatternChange: (pattern: string) => void;
}) {
  const t = useTranslations("advanced");
  const [background, setBackground, saveBackground] = useDraft(
    settings.background,
    (background) => onChange({ background }),
  );
  const [target, setTarget, saveTarget] = useDraft(
    settings.targetKB,
    (targetKB) => onChange({ targetKB }),
  );
  const [name, setName, saveName] = useDraft(pattern, onPatternChange);

  return (
    <details className={styles.advanced}>
      <summary>{t("title")}</summary>
      <div className={styles.advancedFields}>
        <div>
          <label htmlFor="rotate">{t("rotate")}</label>
          <Select
            id="rotate"
            className={styles.select}
            value={settings.rotate}
            options={ROTATIONS.map((degrees) => ({
              value: degrees,
              label: degrees ? `${degrees}°` : t("none"),
            }))}
            onChange={(rotate) => onChange({ rotate })}
          />
          <Checkbox
            checked={settings.flip}
            onChange={(event) => onChange({ flip: event.target.checked })}
          >
            {t("flip")}
          </Checkbox>
        </div>
        <div>
          <label htmlFor="target">{t("targetSize")}</label>
          <InputNumber
            id="target"
            className={styles.select}
            min={0}
            max={100000}
            precision={0}
            suffix="kB"
            // Empty means no limit
            value={target || null}
            onChange={(value) => setTarget(value ?? 0)}
            onBlur={saveTarget}
            onPressEnter={saveTarget}
          />
          <small>{t("targetHelp")}</small>
        </div>
        <div>
          <label htmlFor="background">{t("background")}</label>
          <input
            id="background"
            type="color"
            className={styles.color}
            value={background}
            onChange={(event) => setBackground(event.target.value)}
            onBlur={saveBackground}
          />
          <Checkbox
            checked={settings.lossless}
            onChange={(event) => onChange({ lossless: event.target.checked })}
          >
            {t("lossless")}
          </Checkbox>
        </div>
        <div>
          <label htmlFor="pattern">{t("fileName")}</label>
          <Input
            id="pattern"
            dir="ltr"
            maxLength={100}
            value={name}
            onChange={(event) => setName(event.target.value)}
            onBlur={saveName}
            onPressEnter={saveName}
          />
          <small>
            {t("fileNameHelp", { tokens: "{name} {width} {height} {n}" })}
          </small>
        </div>
      </div>
    </details>
  );
}
