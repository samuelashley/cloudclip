import { OpenScreen } from "@/components/open-screen";
import { PageTransition } from "@/components/page-transition";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  title: "Open a Clip With Its PIN and Key | CloudClip",
  description:
    "Received a CloudClip PIN and key, or a link? Enter them here to unlock the text in your browser, then copy it or save it as a file. No account needed.",
  path: "/open/",
});

export default function Page() {
  return (
    <PageTransition>
      <OpenScreen />
    </PageTransition>
  );
}
