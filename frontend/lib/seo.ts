import type { Metadata } from "next";

/** Public address with no trailing slash, such as https://cloudclip.example. Set it when building for production. */
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL ?? "").replace(/\/+$/, "");

if (!SITE_URL && process.env.NODE_ENV === "production") {
  console.warn("NEXT_PUBLIC_SITE_URL is not set, so this build has no canonical links, sitemap entries or preview image.");
}

type Page = { title: string; description: string; path: `/${string}` };

/** Everything a page tells search engines and link previews. Addresses are left out until the site has one. */
export function pageMetadata({ title, description, path }: Page): Metadata {
  const image = {
    url: `${SITE_URL}/og.png`,
    width: 1200,
    height: 630,
    alt: "CloudClip: share a secret, then let it disappear",
  };
  return {
    title,
    description,
    ...(SITE_URL && { alternates: { canonical: `${SITE_URL}${path}` } }),
    openGraph: {
      type: "website",
      siteName: "CloudClip",
      locale: "en",
      title,
      description,
      ...(SITE_URL && { url: `${SITE_URL}${path}`, images: [image] }),
    },
    twitter: { card: "summary_large_image", title, description, ...(SITE_URL && { images: [image] }) },
  };
}
