import { GlobalOutlined } from "@ant-design/icons";
import { Select } from "antd";
import { useTranslations } from "use-intl";
import { LANGUAGE_CODES, LANGUAGES, type Language } from "@/lib/languages";
import styles from "./converter.module.css";

export default function LanguageSwitch({
  value,
  onChange,
}: {
  value: Language;
  onChange: (value: Language) => void;
}) {
  const t = useTranslations("language");

  return (
    <Select<Language>
      aria-label={t("label")}
      className={styles.languageSwitch}
      prefix={<GlobalOutlined />}
      value={value}
      onChange={onChange}
      popupMatchSelectWidth={false}
      listHeight={360}
      // Each name is written in its own language, so people can find theirs
      options={LANGUAGE_CODES.map((code) => ({
        value: code,
        label: <span lang={code}>{LANGUAGES[code].name}</span>,
        title: LANGUAGES[code].name,
      }))}
    />
  );
}
