import { useFormatter, useTranslations } from "use-intl";
import { sizeChange } from "@/lib/sizes";

/** "62% smaller", in the reader's language. */
export function useSizeChange() {
  const t = useTranslations("size");
  const format = useFormatter();
  return (original: number, converted: number) => {
    const { kind, ratio } = sizeChange(original, converted);
    if (kind === "same") return t("same");
    const percent = format.number(ratio, {
      style: "percent",
      maximumFractionDigits: 0,
    });
    return t(kind, { percent });
  };
}
