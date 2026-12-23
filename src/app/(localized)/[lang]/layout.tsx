import type { Metadata, Viewport } from "next";
import RootDocument from "@/components/RootDocument";
import { LANGUAGE_CODES, type Language } from "@/lib/languages";
import { pageMetadata } from "@/lib/metadata";

type Props = { params: Promise<{ lang: string }> };

export const dynamicParams = false;
export const viewport: Viewport = { themeColor: "#1677ff" };

// English lives at the root
export const generateStaticParams = () =>
  LANGUAGE_CODES.filter((code) => code !== "en").map((lang) => ({ lang }));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return pageMetadata((await params).lang as Language);
}

export default async function Layout({
  children,
  params,
}: Props & { children: React.ReactNode }) {
  const language = (await params).lang as Language;
  return <RootDocument language={language}>{children}</RootDocument>;
}
