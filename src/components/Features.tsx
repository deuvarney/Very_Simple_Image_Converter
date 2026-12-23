import {
  FileZipOutlined,
  SafetyCertificateOutlined,
  ThunderboltOutlined,
} from "@ant-design/icons";
import styles from "./converter.module.css";

const FEATURES = [
  {
    icon: <SafetyCertificateOutlined />,
    title: "Private",
    text: "Nothing is uploaded. All the work happens on your own device.",
  },
  {
    icon: <ThunderboltOutlined />,
    title: "Works offline",
    text: "After your first visit, no connection is needed. You can install it as an app.",
  },
  {
    icon: <FileZipOutlined />,
    title: "Whole batches",
    text: "Convert and resize many images at once, then download them as one ZIP.",
  },
];

export default function Features() {
  return (
    <ul className={styles.features} aria-label="Features">
      {FEATURES.map(({ icon, title, text }) => (
        <li key={title}>
          <span className={styles.featureIcon}>{icon}</span>
          <h2>{title}</h2>
          <p>{text}</p>
        </li>
      ))}
    </ul>
  );
}
