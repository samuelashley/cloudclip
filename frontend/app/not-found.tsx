import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Page not found | CloudClip", description: "This page doesn't exist." };

export default function NotFound() {
  return (
    <div className="mx-auto w-full max-w-4xl px-4 py-10 sm:px-8 sm:py-16">
      <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">Page not found</h1>
      <p className="mt-4 max-w-prose text-muted">
        This address doesn&apos;t lead anywhere. If someone sent you a clip, open it with its PIN and key.
      </p>
      <div className="mt-6 flex flex-wrap gap-2">
        <Link href="/open" className="inline-flex min-h-12 items-center rounded-lg bg-accent px-6 font-semibold text-on hover:brightness-110">
          Open a clip
        </Link>
        <Link href="/" className="inline-flex min-h-12 items-center rounded-lg bg-tint px-6 font-semibold text-tintink hover:brightness-95">
          Send a clip
        </Link>
      </div>
    </div>
  );
}
