"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

export function NavLink({ href, children, className, onClick }: { href: string; children: React.ReactNode; className?: string; onClick?: () => void }) {
  const pathname = usePathname();
  const active = pathname === href || pathname.startsWith(href + "/");
  return (
    <Link
      href={href}
      onClick={onClick}
      aria-current={active ? "page" : undefined}
      className={`${active ? "text-foreground" : "text-muted-foreground hover:text-foreground transition-colors duration-200 ease-[cubic-bezier(0.32,0.72,0,1)]"} ${className ?? ""}`}
    >
      {children}
    </Link>
  );
}
