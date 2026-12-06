import type { Metadata } from "next";
import { AppShell } from "@/components/AppShell";
import "./globals.css";

export const metadata: Metadata = {
  title: "Basis — Executable Basis Radar for Solana Tokenized Stocks",
  description:
    "Real size-ladder executable quotes on Solana vs US share reference state, unit quarantine, and wallet exit checks.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full antialiased dark">
      <body className="min-h-full flex flex-col bg-[#0b0f14] text-[#e6edf3]">
        <AppShell>{children}</AppShell>
      </body>
    </html>
  );
}
