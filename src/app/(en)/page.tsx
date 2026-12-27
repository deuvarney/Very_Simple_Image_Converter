import ImageConverter from "@/components/ImageConverter";
import { bundleFor } from "@/i18n/all";

export default function Home() {
  return <ImageConverter initial={bundleFor("en")} />;
}
