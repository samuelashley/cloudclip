import type { ReactNode } from "react";
import { Handoff } from "@/components/handoff";
import { PageTransition } from "@/components/page-transition";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  title: "How CloudClip Works: Encryption, Keys and Deletion",
  description:
    "CloudClip encrypts text with AES-256-GCM in your browser and never sends the key. See what is stored, when a clip is deleted and what it can't protect.",
  path: "/how-it-works/",
});

const POINTS: [string, ReactNode][] = [
  [
    "What the server stores",
    <>
      The <b>encrypted text</b>, its PIN, its size and when it expires. It <b>can&apos;t read the text</b> because it
      never gets the key.
    </>,
  ],
  [
    "Where the key goes",
    <>
      In the part of the link <b>after the # sign</b>, which browsers <b>don&apos;t send to servers</b>. You can also
      read the 8 characters out loud or send them separately.
    </>,
  ],
  [
    "When a clip is deleted",
    <>
      After its <b>timer runs out</b>, or at the <b>first read</b> if you chose that. A clip that&apos;s gone{" "}
      <b>can&apos;t be recovered</b>.
    </>,
  ],
  [
    "What this can't protect",
    <>
      Anyone with <b>both the PIN and the key</b> can open the clip. The person who opens it can still{" "}
      <b>copy or screenshot</b> it.
    </>,
  ],
  [
    "How it's encrypted",
    <>
      <b>AES-256-GCM</b>, with the encryption key derived from the 8-character key using <b>PBKDF2</b>. It all runs{" "}
      <b>in your browser</b>.
    </>,
  ],
];

export default function Page() {
  return (
    <PageTransition>
      <div className="mx-auto w-full max-w-4xl px-4 py-10 sm:px-8 sm:py-16">
        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">How CloudClip works</h1>
        <div className="mt-10">
          <Handoff />
        </div>
        <dl className="mt-10 divide-y divide-line rounded-2xl border border-line bg-surface px-5 sm:px-6">
          {POINTS.map(([q, a]) => (
            <div key={q} className="grid gap-2 py-6 md:grid-cols-[16rem_1fr] md:gap-8">
              <dt className="font-bold">{q}</dt>
              <dd className="max-w-prose text-muted">{a}</dd>
            </div>
          ))}
        </dl>
      </div>
    </PageTransition>
  );
}
