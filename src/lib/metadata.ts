import type { Metadata } from "next";
import { MESSAGES } from "@/i18n/messages";
import {
  LANGUAGE_CODES,
  LANGUAGES,
  languagePath,
  type Language,
} from "./languages";

const basePath = process.env.NEXT_PUBLIC_BASE_PATH;
/** Where the site is published, without a trailing slash. */
export const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL;

export const pageURL = (language: Language) =>
  `${SITE_URL}${languagePath(language)}`;

/** Every language version of the page, for search engines. */
export const alternateURLs = () => ({
  ...Object.fromEntries(
    LANGUAGE_CODES.map((code) => [LANGUAGES[code].locale, pageURL(code)]),
  ),
  "x-default": pageURL("en"),
});

export function pageMetadata(language: Language): Metadata {
  const { header, meta } = MESSAGES[language];
  const image = {
    url: `${SITE_URL}/og.png`,
    width: 1200,
    height: 630,
    alt: header.title,
  };

  return {
    title: header.title,
    description: meta.description,
    manifest: `${basePath}/manifest.webmanifest`,
    icons: {
      // Browsers look for /favicon.ico at the domain's root, which belongs to
      // another site on GitHub Pages, so it has to be declared
      icon: [
        { url: `${basePath}/favicon.ico`, sizes: "16x16 32x32 48x48" },
        {
          url: `${basePath}/icons/icon-192.png`,
          sizes: "192x192",
          type: "image/png",
        },
      ],
      apple: `${basePath}/icons/apple-touch-icon.png`,
    },
    alternates: { canonical: pageURL(language), languages: alternateURLs() },
    openGraph: {
      type: "website",
      siteName: header.title,
      title: header.title,
      description: meta.description,
      url: pageURL(language),
      locale: LANGUAGES[language].locale.replace("-", "_"),
      images: [image],
    },
    twitter: {
      card: "summary_large_image",
      title: header.title,
      description: meta.description,
      images: [image],
    },
  };
}
