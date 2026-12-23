import ImageConverter from "@/components/ImageConverter";
import type { Language } from "@/lib/languages";

export default async function LocalizedHome({
  params,
}: {
  params: Promise<{ lang: string }>;
}) {
  const language = (await params).lang as Language;
  return <ImageConverter initialLanguage={language} />;
}
