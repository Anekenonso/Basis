"use client";
import { useState } from "react";

export function FaqAccordion({ items }: { items: { q: string; a: string }[] }) {
  const [open, setOpen] = useState<number | null>(null);
  return (
    <div className="space-y-4">
      {items.map((f, i) => (
        <div key={f.q} className="rounded-2xl border border-border bg-card overflow-hidden">
          <button
            type="button"
            onClick={() => setOpen(open === i ? null : i)}
            className="w-full flex items-center justify-between gap-4 p-6 text-left font-semibold"
            aria-expanded={open === i}
          >
            <span>{f.q}</span>
            <span className={`text-muted-foreground transition-transform duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] ${open === i ? "rotate-45" : ""}`}>+</span>
          </button>
          <div className={`grid transition-all duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] ${open === i ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"}`}>
            <div className="overflow-hidden">
              <p className="px-6 pb-6 text-sm text-muted-foreground">{f.a}</p>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
