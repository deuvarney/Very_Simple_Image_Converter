import type { Viewport } from "next";
import RootDocument from "@/components/RootDocument";
import { pageMetadata } from "@/lib/metadata";

export const metadata = pageMetadata("en");
export const viewport: Viewport = { themeColor: "#1677ff" };

export default function Layout({ children }: { children: React.ReactNode }) {
  return <RootDocument language="en">{children}</RootDocument>;
}
