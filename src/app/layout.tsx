import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import StyleRegistry from "@/components/StyleRegistry";
import { BOOT_SCRIPT } from "@/lib/theme";
import "./globals.css";

const inter = Inter({ subsets: ["latin", "latin-ext", "cyrillic"] });

const basePath = process.env.NEXT_PUBLIC_BASE_PATH;

export const metadata: Metadata = {
  title: "Very Simple Image Converter",
  description: "Convert images to WebP, PNG, JPEG, AVIF and ICO in your browser. Files are never uploaded.",
  manifest: `${basePath}/manifest.webmanifest`,
  icons: {
    icon: `${basePath}/icons/icon-192.png`,
    apple: `${basePath}/icons/apple-touch-icon.png`,
  },
};

export const viewport: Viewport = {
  themeColor: "#1677ff",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    // The boot script changes <html> before React takes over
    <html lang="en" suppressHydrationWarning>
      <body className={inter.className}>
        <script dangerouslySetInnerHTML={{ __html: BOOT_SCRIPT }} />
        {/* Puts component styles in the exported HTML */}
        <StyleRegistry>{children}</StyleRegistry>
      </body>
    </html>
  );
}
