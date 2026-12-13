"use client";

import { useState } from "react";

type Props = {
  /** Card title, e.g. "NVDAx · $10,000 — Basis" */
  title: string;
  /** Short share text describing the finding. */
  text: string;
  /** Path of this share card, e.g. /share/NVDAx/10000 */
  path: string;
  /** Download filename for the card image. */
  imageName: string;
};

const SITE = "https://basis-beryl.vercel.app";

/**
 * Binance-style share actions for a Basis share card: native share sheet
 * (Web Share API) where available, copy-link fallback, and download of the
 * branded card image. Every shared artefact carries the Basis name and the
 * basis-beryl.vercel.app link so a card travelling on social media points
 * back to the live radar.
 */
export default function ShareCardActions({ title, text, path, imageName }: Props) {
  const [status, setStatus] = useState<string | null>(null);
  const url = `${SITE}${path}`;

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(url);
      setStatus("Link copied");
    } catch {
      setStatus(url);
    }
  }

  async function share() {
    if (typeof navigator !== "undefined" && "share" in navigator) {
      try {
        await navigator.share({ title, text, url });
        setStatus("Shared");
        return;
      } catch (err) {
        // User dismissed the sheet — not an error worth surfacing.
        if (err instanceof DOMException && err.name === "AbortError") return;
      }
    }
    await copyLink();
  }

  async function downloadImage() {
    try {
      const res = await fetch(`${path}/opengraph-image`);
      if (!res.ok) throw new Error(`image ${res.status}`);
      const blob = await res.blob();
      const objectUrl = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = objectUrl;
      a.download = imageName;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(objectUrl);
      setStatus("Image downloaded");
    } catch {
      // Fall back to opening the image so it can be saved manually.
      window.open(`${path}/opengraph-image`, "_blank", "noopener");
      setStatus("Image opened — save it from there");
    }
  }

  const btn =
    "inline-flex min-h-11 items-center justify-center rounded-xl border border-border bg-card px-4 py-2 text-sm font-medium text-foreground transition hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";

  return (
    <div className="space-y-2">
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
        <button type="button" onClick={share} className={btn}>
          Share card
        </button>
        <button type="button" onClick={downloadImage} className={btn}>
          Download image
        </button>
        <button type="button" onClick={copyLink} className={btn}>
          Copy link
        </button>
      </div>
      {status ? (
        <p role="status" className="break-all text-center text-xs text-muted-foreground">
          {status}
        </p>
      ) : null}
    </div>
  );
}
