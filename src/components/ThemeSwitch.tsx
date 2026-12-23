import { DesktopOutlined, MoonOutlined, SunOutlined } from "@ant-design/icons";
import { Segmented } from "antd";
import type { ThemePreference } from "@/lib/theme";
import styles from "./converter.module.css";

const OPTIONS = [
  { value: "system", label: "System theme", icon: <DesktopOutlined /> },
  { value: "light", label: "Light theme", icon: <SunOutlined /> },
  { value: "dark", label: "Dark theme", icon: <MoonOutlined /> },
] as const;

export default function ThemeSwitch({
  value,
  onChange,
}: {
  value: ThemePreference;
  onChange: (value: ThemePreference) => void;
}) {
  return (
    <Segmented<ThemePreference>
      className={styles.themeSwitch}
      aria-label="Color theme"
      value={value}
      onChange={onChange}
      options={OPTIONS.map(({ value, label, icon }) => ({
        value,
        // Icon only, with the name for screen readers and as a tooltip
        label: (
          <span role="img" aria-label={label} title={label}>
            {icon}
          </span>
        ),
      }))}
    />
  );
}
