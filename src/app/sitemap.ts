import type { MetadataRoute } from "next";
import { LANGUAGE_CODES } from "@/lib/languages";
import { alternateURLs, pageURL } from "@/lib/metadata";

export const dynamic = "force-static";

export default function sitemap(): MetadataRoute.Sitemap {
  return LANGUAGE_CODES.map((code) => ({
    url: pageURL(code),
    alternates: { languages: alternateURLs() },
  }));
}
