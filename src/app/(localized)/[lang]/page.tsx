import ImageConverter from "@/components/ImageConverter";
import { bundleFor } from "@/i18n/all";
import type { Language } from "@/lib/languages";

export default async function LocalizedHome({
  params,
}: {
  params: Promise<{ lang: string }>;
}) {
  const language = (await params).lang as Language;
  return <ImageConverter initial={bundleFor(language)} />;
}
