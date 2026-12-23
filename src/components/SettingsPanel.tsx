import { Card, Checkbox, Select, Slider } from "antd";
import { useState } from "react";
import { ALL_FORMATS, FORMATS, type Settings } from "@/lib/formats";
import styles from "./converter.module.css";

const SIZES = [
  { value: 0, label: "Original size" },
  ...[3840, 1920, 1280, 640].map((size) => ({
    value: size,
    label: `${size} px`,
  })),
];

export default function SettingsPanel({
  settings,
  onChange,
}: {
  settings: Settings;
  onChange: (changes: Partial<Settings>) => void;
}) {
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
        <legend>Formats</legend>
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
        <span id="quality-label">Quality: {quality}</span>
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
        <small>
          PNG and ICO ignore this. AVIF is slower to create. ICO is for
          favicons, up to 256 px.
        </small>
      </div>
      <div>
        <label htmlFor="max-side">Longest side</label>
        <Select
          id="max-side"
          className={styles.select}
          value={settings.maxSide}
          options={SIZES}
          onChange={(maxSide) => onChange({ maxSide })}
        />
      </div>
    </Card>
  );
}
