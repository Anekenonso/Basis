"use client";
import { useEffect, useRef, useState } from "react";

export function TaglineReveal({ lines }: { lines: string[] }) {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const obs = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          setVisible(true);
          obs.disconnect();
        }
      },
      { threshold: 0.3 }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  return (
    <div ref={ref} className="space-y-2 max-w-[680px]">
      {lines.map((line, li) => {
        const words = line.split(" ");
        return (
          <p key={li} className="text-4xl sm:text-5xl font-semibold" style={{ textWrap: "balance" }}>
            {words.map((w, i) => (
              <span
                key={i}
                className="transition-opacity duration-700 ease-[cubic-bezier(0.32,0.72,0,1)]"
                style={{ opacity: visible ? 1 : 0.3, transitionDelay: `${i * 60}ms` }}
              >
                {w}
                {i < words.length - 1 ? " " : ""}
              </span>
            ))}
          </p>
        );
      })}
    </div>
  );
}