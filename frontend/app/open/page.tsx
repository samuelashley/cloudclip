import type { Metadata } from "next";
import { OpenScreen } from "@/components/open-screen";
import { PageTransition } from "@/components/page-transition";

export const metadata: Metadata = { title: "Open a clip" };

export default function Page() {
  return (
    <PageTransition>
      <OpenScreen />
    </PageTransition>
  );
}
