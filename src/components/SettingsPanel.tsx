import { useTranslations } from "use-intl";
import { Button, Card, Checkbox, Select, Slider } from "antd";
import { useState } from "react";
import {
  ALL_FORMATS,
  DEFAULT_SETTINGS,
  FORMATS,
  MAX_SIDES,
  type Settings,
} from "@/lib/formats";
import { isDefault } from "@/lib/settings";
import { DEFAULT_PATTERN } from "@/lib/names";
import AdvancedSettings from "./AdvancedSettings";
import styles from "./converter.module.css";

export default function SettingsPanel({
  settings,
  onChange,
  pattern = DEFAULT_PATTERN,
  onPatternChange = () => {},
}: {
  settings: Settings;
  onChange: (changes: Partial<Settings>) => void;
  pattern?: string;
  onPatternChange?: (pattern: string) => void;
}) {
  const t = useTranslations("settings");
  // Follow the slider while dragging, but only convert once it is released
  const [quality, setQuality] = useState(settings.quality);
  const [seen, setSeen] = useState(settings.quality);
  if (seen !== settings.quality) {
    setSeen(settings.quality);
    setQuality(settings.quality);
  }

  return (
    <Card size="small" className={styles.settings}>
      <fieldset>
        <legend>{t("formats")}</legend>
        <Checkbox.Group
          value={settings.formats}
          options={ALL_FORMATS.map((format) => ({
            value: format,
            label: FORMATS[format].label,
            // At least one format has to stay selected
            disabled:
              settings.formats.length === 1 && settings.formats[0] === format,
          }))}
          onChange={(formats) => onChange({ formats })}
        />
      </fieldset>
      <div>
        <span id="quality-label">{t("quality", { value: quality })}</span>
        <Slider
          ariaLabelledByForHandle="quality-label"
          min={10}
          max={100}
          value={quality}
          onChange={setQuality}
          onChangeComplete={(value) => {
            if (value !== settings.quality) onChange({ quality: value });
          }}
        />
        <small>{t("note")}</small>
      </div>
      <div>
        <label htmlFor="max-side">{t("longestSide")}</label>
        <Select
          id="max-side"
          className={styles.select}
          value={settings.maxSide}
          options={[
            { value: 0, label: t("original") },
            ...MAX_SIDES.slice(1).map((size) => ({
              value: size,
              label: t("pixels", { size: String(size) }),
            })),
          ]}
          onChange={(maxSide) => onChange({ maxSide })}
        />
        {/* Always there, so nothing moves when saved settings load */}
        <Button
          type="link"
          className={styles.reset}
          disabled={isDefault(settings) && pattern === DEFAULT_PATTERN}
          onClick={() => {
            onPatternChange(DEFAULT_PATTERN);
            if (!isDefault(settings)) onChange(DEFAULT_SETTINGS);
          }}
        >
          {t("reset")}
        </Button>
      </div>
      <AdvancedSettings
        settings={settings}
        onChange={onChange}
        pattern={pattern}
        onPatternChange={onPatternChange}
      />
    </Card>
  );
}
