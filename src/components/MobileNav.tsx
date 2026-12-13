"use client";
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { NavLink } from "@/components/NavLink";

const links = [
  { href: "/radar", label: "Radar" },
  { href: "/wallet", label: "Wallet Exit" },
  { href: "/coverage", label: "Coverage" },
  { href: "/methodology", label: "Methodology" },
];

export function MobileNav() {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const [lastPathname, setLastPathname] = useState(pathname);
  if (pathname !== lastPathname) {
    setLastPathname(pathname);
    setOpen(false);
  }

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <div className="md:hidden">
      <button
        type="button"
        aria-expanded={open}
        aria-controls="mobile-nav-panel"
        aria-label={open ? "Close navigation menu" : "Open navigation menu"}
        onClick={() => setOpen((v) => !v)}
        className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-border text-foreground hover:bg-muted"
      >
        <span className="relative block h-4 w-5" aria-hidden="true">
          <span
            className={`absolute left-0 top-0 h-0.5 w-5 rounded bg-current transition-all duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] ${open ? "translate-y-[7px] rotate-45" : ""}`}
          />
          <span
            className={`absolute left-0 top-[7px] h-0.5 w-5 rounded bg-current transition-all duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] ${open ? "opacity-0" : ""}`}
          />
          <span
            className={`absolute left-0 top-[14px] h-0.5 w-5 rounded bg-current transition-all duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] ${open ? "-translate-y-[7px] -rotate-45" : ""}`}
          />
        </span>
      </button>
      <div
        id="mobile-nav-panel"
        className={`absolute inset-x-0 top-full grid transition-[grid-template-rows,opacity] duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] ${open ? "grid-rows-[1fr] opacity-100" : "pointer-events-none grid-rows-[0fr] opacity-0"}`}
      >
        <nav
          aria-label="Mobile"
          className="overflow-hidden border-b border-border bg-background shadow-lg"
        >
          <ul className="space-y-1 px-4 py-3 text-base">
            {links.map((l) => (
              <li key={l.href}>
                <NavLink
                  href={l.href}
                  onClick={() => setOpen(false)}
                  className="block rounded-lg px-3 py-2.5 hover:bg-muted"
                >
                  {l.label}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </div>
  );
}
