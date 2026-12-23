import { useTranslations } from "use-intl";
import {
  FileZipOutlined,
  SafetyCertificateOutlined,
  ThunderboltOutlined,
} from "@ant-design/icons";
import styles from "./converter.module.css";

const FEATURES = [
  { key: "private", icon: <SafetyCertificateOutlined /> },
  { key: "offline", icon: <ThunderboltOutlined /> },
  { key: "batch", icon: <FileZipOutlined /> },
] as const;

export default function Features() {
  const t = useTranslations("features");

  return (
    <ul className={styles.features} aria-label={t("label")}>
      {FEATURES.map(({ key, icon }) => (
        <li key={key}>
          <span className={styles.featureIcon}>{icon}</span>
          <h2>{t(`${key}Title`)}</h2>
          <p>{t(`${key}Text`)}</p>
        </li>
      ))}
    </ul>
  );
}
