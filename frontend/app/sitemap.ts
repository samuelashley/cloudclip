import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/seo";

export const dynamic = "force-static";

export default function sitemap(): MetadataRoute.Sitemap {
  return SITE_URL ? ["/", "/how-it-works/", "/open/"].map((path) => ({ url: `${SITE_URL}${path}` })) : [];
}
