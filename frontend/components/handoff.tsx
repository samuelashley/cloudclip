import { ArrowDown, ArrowRight, LaptopMinimal, Server, Smartphone } from "lucide-react";
import { Fragment } from "react";

const STEPS = [
  {
    icon: LaptopMinimal,
    title: "Your browser",
    text: (
      <>
        <b>Encrypts</b> the text and makes the key.
      </>
    ),
  },
  {
    icon: Server,
    title: "CloudClip server",
    text: (
      <>
        Stores the encrypted text under a PIN. <b>Never gets the key.</b>
      </>
    ),
  },
  {
    icon: Smartphone,
    title: "Their browser",
    text: (
      <>
        Fetches it with the PIN and <b>unlocks it with the key</b>.
      </>
    ),
  },
];

export function Handoff() {
  return (
    <ol className="grid justify-items-center gap-4 md:grid-cols-[1fr_auto_1fr_auto_1fr] md:items-stretch">
      {STEPS.map(({ icon: Icon, title, text }, i) => (
        <Fragment key={title}>
          {i > 0 && (
            <li aria-hidden className="grid place-items-center text-muted">
              <ArrowRight className="size-6 max-md:hidden" />
              <ArrowDown className="size-6 md:hidden" />
            </li>
          )}
          <li className="flex w-full flex-col items-center rounded-2xl border border-line bg-surface px-6 py-8 text-center max-md:aspect-square max-md:max-w-80 max-md:justify-center">
            <span className="grid size-20 place-items-center rounded-2xl bg-tint text-tintink">
              <Icon className="size-9" strokeWidth={1.75} aria-hidden />
            </span>
            <h2 className="mt-6 text-lg font-bold">{title}</h2>
            <p className="mt-2 max-w-[28ch] text-balance text-muted">{text}</p>
          </li>
        </Fragment>
      ))}
    </ol>
  );
}
