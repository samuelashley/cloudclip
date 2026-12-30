import { type ReactNode, ViewTransition } from "react";

/** Fades one page into the next when a link is followed. */
export function PageTransition({ children }: { children: ReactNode }) {
  return (
    <ViewTransition enter="page" exit="page" default="none">
      {children}
    </ViewTransition>
  );
}
