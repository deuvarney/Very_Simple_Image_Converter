import { useFormatter } from "use-intl";

/** File sizes in the reader's number format and units. */
export function useBytes() {
  const format = useFormatter();
  return (bytes: number) => {
    const [value, unit] =
      bytes < 1024
        ? [bytes, "byte"]
        : bytes < 1024 * 1024
          ? [bytes / 1024, "kilobyte"]
          : [bytes / 1024 / 1024, "megabyte"];
    return format.number(value, {
      style: "unit",
      unit,
      // The long form pluralizes: "489 bytes" rather than "489 byte"
      unitDisplay: unit === "byte" ? "long" : "short",
      maximumFractionDigits: unit === "megabyte" ? 1 : 0,
    });
  };
}
