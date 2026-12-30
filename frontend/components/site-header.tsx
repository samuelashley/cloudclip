"use client";

import { ClipboardCheck, Moon, Sun } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

const LINKS = [
  { href: "/", label: "Send" },
  { href: "/open", label: "Open" },
  { href: "/how-it-works", label: "How it works" },
];

function toggleTheme() {
  const root = document.documentElement;
  const theme = root.dataset.theme === "dark" ? "light" : "dark";
  const apply = () => {
    root.dataset.theme = theme;
  };
  if (document.startViewTransition) document.startViewTransition(apply).ready.catch(() => {});
  else apply();
  try {
    localStorage.setItem("cc-theme", theme);
  } catch {
    // Private mode: the choice lasts for this page only.
  }
}

export function SiteHeader() {
  const path = usePathname().replace(/\/$/, "") || "/";
  return (
    <header className="border-b border-line bg-surface">
      <div className="flex min-h-16 items-center gap-2 px-4 sm:gap-6 sm:px-8">
        <Link href="/" aria-label="CloudClip home" className="flex min-h-11 items-center gap-2 text-lg font-bold tracking-tight">
          <ClipboardCheck className="size-6 text-accent" aria-hidden />
          <span className="max-sm:sr-only">CloudClip</span>
        </Link>
        <nav aria-label="Main" className="flex flex-1 sm:gap-1">
          {LINKS.map((l) => (
            <Link
              key={l.label}
              href={l.href}
              aria-current={path === l.href ? "page" : undefined}
              className="inline-flex min-h-11 items-center rounded-lg px-3 text-sm font-semibold text-muted transition-colors duration-150 hover:text-ink aria-[current=page]:bg-tint aria-[current=page]:text-tintink"
            >
              {l.label}
            </Link>
          ))}
        </nav>
        <button
          type="button"
          aria-label="Switch between light and dark theme"
          onClick={toggleTheme}
          className="grid size-11 place-items-center rounded-lg text-muted transition-colors duration-150 hover:bg-sunken hover:text-ink"
        >
          <Moon className="only-light size-5" aria-hidden />
          <Sun className="only-dark size-5" aria-hidden />
        </button>
      </div>
    </header>
  );
}
