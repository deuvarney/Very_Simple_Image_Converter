import { LockOutlined } from "@ant-design/icons";
import Image from "next/image";
import styles from "./converter.module.css";

export default function PageHeader() {
  return (
    <header className={styles.header}>
      <Image
        src={`${process.env.NEXT_PUBLIC_BASE_PATH}/icons/icon-192.png`}
        alt=""
        width={72}
        height={72}
        unoptimized
      />
      <h1>Very Simple Image Converter</h1>
      <p>Convert to WebP, PNG, JPEG, AVIF or ICO, right in your browser.</p>
      <span className={styles.badge}>
        <LockOutlined /> Your images never leave your device
      </span>
    </header>
  );
}
