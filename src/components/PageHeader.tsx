import { useTranslations } from "use-intl";
import { LockOutlined } from "@ant-design/icons";
import Image from "next/image";
import styles from "./converter.module.css";

export default function PageHeader() {
  const t = useTranslations("header");

  return (
    <header className={styles.header}>
      <Image
        src={`${process.env.NEXT_PUBLIC_BASE_PATH}/icons/icon-192.png`}
        alt=""
        width={72}
        height={72}
        unoptimized
      />
      <h1>{t("title")}</h1>
      <p>{t("tagline")}</p>
      <span className={styles.badge}>
        <LockOutlined /> {t("privacy")}
      </span>
    </header>
  );
}
