import { useTranslations } from "use-intl";
import { DesktopOutlined, MoonOutlined, SunOutlined } from "@ant-design/icons";
import { Segmented } from "antd";
import type { ThemePreference } from "@/lib/theme";

const OPTIONS = [
  { value: "system", icon: <DesktopOutlined /> },
  { value: "light", icon: <SunOutlined /> },
  { value: "dark", icon: <MoonOutlined /> },
] as const;

export default function ThemeSwitch({
  value,
  onChange,
}: {
  value: ThemePreference;
  onChange: (value: ThemePreference) => void;
}) {
  const t = useTranslations("theme");

  return (
    <Segmented<ThemePreference>
      aria-label={t("label")}
      value={value}
      onChange={onChange}
      options={OPTIONS.map(({ value, icon }) => ({
        value,
        // Icon only, with the name for screen readers and as a tooltip
        label: (
          <span role="img" aria-label={t(value)} title={t(value)}>
            {icon}
          </span>
        ),
      }))}
    />
  );
}
