"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

export function NavLink({ href, children }: { href: string; children: React.ReactNode }) {
  const pathname = usePathname();
  const active = pathname === href || pathname.startsWith(href + "/");
  return (
    <Link
      href={href}
      className={
        active
          ? "text-foreground"
          : "text-muted-foreground hover:text-foreground transition-colors duration-200 ease-[cubic-bezier(0.32,0.72,0,1)]"
      }
    >
      {children}
    </Link>
  );
}
