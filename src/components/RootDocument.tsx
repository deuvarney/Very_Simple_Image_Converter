import { Inter } from "next/font/google";
import { LANGUAGES, type Language } from "@/lib/languages";
import { BOOT_SCRIPT } from "@/lib/theme";
import StyleRegistry from "./StyleRegistry";
import "@/app/globals.css";

// "subsets" only picks what to preload; the others still download when a page
// uses their characters
const inter = Inter({ subsets: ["latin"] });

/** The <html> shell shared by the root layouts, one per language. */
export default function RootDocument({
  language,
  children,
}: {
  language: Language;
  children: React.ReactNode;
}) {
  const { locale, dir } = LANGUAGES[language];

  return (
    // The boot script changes <html> before React takes over
    <html lang={locale} dir={dir} suppressHydrationWarning>
      <body className={inter.className}>
        <script dangerouslySetInnerHTML={{ __html: BOOT_SCRIPT }} />
        {/* Puts component styles in the exported HTML */}
        <StyleRegistry>{children}</StyleRegistry>
      </body>
    </html>
  );
}
