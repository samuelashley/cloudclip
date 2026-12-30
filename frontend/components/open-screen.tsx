"use client";

import { ViewTransition } from "react";
import { OpenForm } from "./open-form";
import { useOpen } from "./use-open";

export function OpenScreen() {
  const o = useOpen();
  return (
    <div className="mx-auto w-full max-w-4xl px-4 py-10 sm:px-8 sm:py-16">
      <h1 className="mb-6 text-3xl font-bold tracking-tight">Open a clip</h1>
      <ViewTransition default="card">
        <div>
          <OpenForm o={o} />
        </div>
      </ViewTransition>
    </div>
  );
}
