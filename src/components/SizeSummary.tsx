import { useTranslations } from "use-intl";
import type { Conversion } from "@/lib/conversionStore";
import { ALL_FORMATS, FORMATS } from "@/lib/formats";
import { useSizeChange } from "./useSizeChange";
import styles from "./converter.module.css";

/** For a batch, what each format does to the total size. */
export default function SizeSummary({
  conversions,
}: {
  conversions: Conversion[];
}) {
  const t = useTranslations("size");
  const change = useSizeChange();

  const totals = ALL_FORMATS.flatMap((format) => {
    // Only images that have this format, so the totals compare like with like
    const converted = conversions.filter((item) => item.outputs?.[format]);
    if (converted.length < 2) return [];
    const before = converted.reduce((sum, item) => sum + item.file.size, 0);
    const after = converted.reduce(
      (sum, item) => sum + item.outputs![format]!.blob.size,
      0,
    );
    return [`${FORMATS[format].label} ${change(before, after)}`];
  });

  if (!totals.length) return null;
  return (
    <p className={styles.hint}>
      {t("totals")} {totals.join(" · ")}
    </p>
  );
}
