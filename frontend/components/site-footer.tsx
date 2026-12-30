import { ClipboardCheck, Flame, LockKeyhole, Mail, Timer, UserRoundX } from "lucide-react";
import type { ReactNode } from "react";
import { OWNER } from "@/lib/site";

const HIGHLIGHTS = [
  { icon: LockKeyhole, text: <><b>Encrypted in your browser</b> before it&apos;s sent</> },
  { icon: Flame, text: <><b>Deleted after one read</b>, if you choose</> },
  { icon: Timer, text: <><b>Expires on a timer</b>, from 10 minutes to 24 hours</> },
  { icon: UserRoundX, text: <><b>No account</b> to send or open a clip</> },
];

// Lucide no longer ships brand marks, so these two are drawn to match its stroke.
function Mark({ children }: { children: ReactNode }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="size-5" aria-hidden>
      {children}
    </svg>
  );
}

const LINKS = [
  { label: `Email ${OWNER.name}`, tip: OWNER.email, href: `mailto:${OWNER.email}`, icon: <Mail className="size-5" aria-hidden /> },
  {
    label: `${OWNER.name} on GitHub`,
    tip: "GitHub",
    href: OWNER.github,
    icon: (
      <Mark>
        <path d="M15 22v-4a4.8 4.8 0 0 0-1-3.5c3 0 6-2 6-5.5.08-1.25-.27-2.48-1-3.5.28-1.15.28-2.35 0-3.5 0 0-1 0-3 1.5-2.64-.5-5.36-.5-8 0C6 2 5 2 5 2c-.3 1.15-.3 2.35 0 3.5A5.4 5.4 0 0 0 4 9c0 3.5 3 5.5 6 5.5-.39.49-.68 1.05-.85 1.65-.17.6-.22 1.23-.15 1.85v4" />
        <path d="M9 18c-4.51 2-5-2-7-2" />
      </Mark>
    ),
  },
  {
    label: `${OWNER.name} on LinkedIn`,
    tip: "LinkedIn",
    href: OWNER.linkedin,
    icon: (
      <Mark>
        <path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-4 0v7h-4v-7a6 6 0 0 1 6-6z" />
        <rect width="4" height="12" x="2" y="9" />
        <circle cx="4" cy="4" r="2" />
      </Mark>
    ),
  },
];

export function SiteFooter() {
  return (
    <footer className="border-t border-line bg-surface">
      <div className="mx-auto grid max-w-4xl gap-x-10 gap-y-9 px-4 py-10 sm:px-8 md:grid-cols-[1fr_1.25fr_auto]">
        <div>
          <p className="flex items-center gap-2 text-lg font-bold tracking-tight">
            <ClipboardCheck className="size-6 text-accent" aria-hidden /> CloudClip
          </p>
          <p className="mt-3 max-w-[36ch] text-sm leading-relaxed text-pretty text-muted">
            A quick way to share passwords, tokens and code between people or devices, without leaving a copy behind in chat
            or email.
          </p>
        </div>
        <ul aria-label="Highlights" className="grid content-start gap-3 text-sm text-muted md:pt-1">
          {HIGHLIGHTS.map(({ icon: Icon, text }, i) => (
            <li key={i} className="flex gap-3">
              <Icon className="mt-0.5 size-4 shrink-0 text-accent" aria-hidden />
              <span>{text}</span>
            </li>
          ))}
        </ul>
        <div className="md:pt-0.5">
          <p className="text-sm text-muted">
            Made by <b className="block text-base">{OWNER.name}</b>
            {OWNER.about}
          </p>
          <address className="mt-3 -ml-3 flex not-italic">
            {LINKS.map((l) => (
              <a
                key={l.href}
                href={l.href}
                aria-label={l.label}
                title={l.tip}
                {...(l.href.startsWith("http") && { target: "_blank", rel: "noreferrer" })}
                className="grid size-11 place-items-center rounded-lg text-muted transition-colors duration-150 hover:bg-tint hover:text-tintink"
              >
                {l.icon}
              </a>
            ))}
          </address>
        </div>
      </div>
    </footer>
  );
}
