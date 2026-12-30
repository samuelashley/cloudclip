import { HomeScreen } from "@/components/home-screen";
import { PageTransition } from "@/components/page-transition";
import { SITE_URL, pageMetadata } from "@/lib/seo";
import { OWNER } from "@/lib/site";

const description =
  "Send a password, token or code snippet once. It's encrypted in your browser, opened with a PIN and key, and deleted after one read or on a timer. No account.";

export const metadata = pageMetadata({
  title: "One-Time Secret Sharing for Passwords and Code | CloudClip",
  description,
  path: "/",
});

/** Describes the app to search engines. Every claim here is also on the page. */
const app = {
  "@context": "https://schema.org",
  "@type": "WebApplication",
  name: "CloudClip",
  description,
  ...(SITE_URL && { url: `${SITE_URL}/`, image: `${SITE_URL}/og.png` }),
  applicationCategory: "SecurityApplication",
  operatingSystem: "Any",
  browserRequirements: "Requires JavaScript",
  featureList: [
    "Encryption in the browser before sending",
    "Deletion after one read",
    "Expiry from 10 minutes to 24 hours",
    "No account needed",
  ],
  author: { "@type": "Person", name: OWNER.name, jobTitle: OWNER.about, sameAs: [OWNER.github, OWNER.linkedin] },
};

export default function Page() {
  return (
    <PageTransition>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(app).replace(/</g, "\\u003c") }}
      />
      <HomeScreen />
    </PageTransition>
  );
}
