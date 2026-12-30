"use client";

import { Check, ChevronDown } from "lucide-react";
import { type KeyboardEvent, useEffect, useId, useRef, useState } from "react";

type Option<T> = { value: T; label: string };
type Props<T> = { label: string; value: T; options: Option<T>[]; onChange: (v: T) => void };

/** A listbox drawn by the page, not the browser. Focus stays on the button, as in a native select. */
export function Select<T extends string | number>({ label, value, options, onChange }: Props<T>) {
  const id = useId();
  const root = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const typed = useRef({ text: "", at: 0 });
  const [open, setOpen] = useState(false);
  const [up, setUp] = useState(false);
  const [active, setActive] = useState(0);
  const selected = Math.max(0, options.findIndex((o) => o.value === value));

  useEffect(() => {
    if (!open) return;
    const outside = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    };
    addEventListener("pointerdown", outside);
    return () => removeEventListener("pointerdown", outside);
  }, [open]);

  useEffect(() => {
    const box = list.current;
    const item = box?.children[active] as HTMLElement | undefined;
    if (!open || !box || !item) return;
    // Scroll the list only. scrollIntoView could move the page too.
    if (item.offsetTop < box.scrollTop) box.scrollTop = item.offsetTop - 4;
    else if (item.offsetTop + item.offsetHeight > box.scrollTop + box.clientHeight)
      box.scrollTop = item.offsetTop + item.offsetHeight - box.clientHeight + 4;
  }, [open, active]);

  function show() {
    const at = button.current!.getBoundingClientRect();
    const below = innerHeight - at.bottom;
    setUp(below < Math.min(options.length * 44 + 24, 304) && at.top > below);
    setActive(selected);
    setOpen(true);
    button.current!.focus(); // Safari doesn't focus a clicked button.
  }
  function choose(i: number) {
    onChange(options[i].value);
    setOpen(false);
  }
  function onKeyDown(e: KeyboardEvent) {
    const last = options.length - 1;
    const now = Date.now();
    const typing = now - typed.current.at < 600 && typed.current.text !== "";
    if (e.key === "Escape" && open) setOpen(false);
    else if (e.key === "Tab") return setOpen(false);
    else if (e.key === "Enter" || (e.key === " " && !typing)) {
      if (open) choose(active);
      else show();
    } else if (["ArrowDown", "ArrowUp", "Home", "End"].includes(e.key)) {
      if (!open) show();
      else if (e.key === "ArrowDown") setActive(Math.min(last, active + 1));
      else if (e.key === "ArrowUp") setActive(Math.max(0, active - 1));
      else setActive(e.key === "Home" ? 0 : last);
    } else if (e.key.length === 1 && !e.metaKey && !e.ctrlKey && !e.altKey) {
      const text = (typing ? typed.current.text : "") + e.key.toLowerCase();
      typed.current = { text, at: now };
      const hit = options.findIndex((o) => o.label.toLowerCase().startsWith(text));
      if (!open) show();
      if (hit >= 0) setActive(hit);
    } else return;
    e.preventDefault();
  }

  return (
    <div ref={root} className="relative">
      <button
        ref={button}
        type="button"
        role="combobox"
        aria-label={label}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={id}
        aria-activedescendant={open ? `${id}-${active}` : undefined}
        onClick={() => (open ? setOpen(false) : show())}
        onKeyDown={onKeyDown}
        onBlur={() => setOpen(false)}
        className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-sunken py-2 pr-3 pl-3 text-sm font-medium transition-colors duration-150 hover:bg-tint hover:text-tintink aria-expanded:bg-tint aria-expanded:text-tintink"
      >
        {options[selected].label}
        <ChevronDown
          className={`size-4 opacity-70 transition-transform duration-200 ${open ? "rotate-180" : ""}`}
          aria-hidden
        />
      </button>
      <ul
        ref={list}
        id={id}
        role="listbox"
        aria-label={label}
        // Keeps focus on the button while the list is clicked or scrolled.
        onMouseDown={(e) => e.preventDefault()}
        className={`absolute left-0 z-20 max-h-72 min-w-full overflow-y-auto overscroll-contain rounded-xl border border-line bg-surface p-1 shadow-[0_12px_28px_-8px_rgb(34_22_31/0.28)] transition-[opacity,scale,translate,visibility] duration-150 ease-out ${
          up ? "bottom-full mb-2 origin-bottom-left" : "top-full mt-2 origin-top-left"
        } ${open ? "visible" : `invisible scale-95 opacity-0 ${up ? "translate-y-1" : "-translate-y-1"}`}`}
      >
        {options.map((o, i) => (
          <li
            key={o.value}
            id={`${id}-${i}`}
            role="option"
            aria-selected={i === selected}
            onPointerMove={() => i !== active && setActive(i)}
            onClick={() => choose(i)}
            className={`flex min-h-11 cursor-pointer items-center justify-between gap-6 rounded-lg px-3 text-sm whitespace-nowrap ${
              i === active ? "bg-tint text-tintink" : ""
            } ${i === selected ? "font-semibold" : ""}`}
          >
            {o.label}
            <Check className={`size-4 ${i === selected ? "" : "invisible"}`} aria-hidden />
          </li>
        ))}
      </ul>
    </div>
  );
}
