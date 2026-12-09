import { Hero } from "@/components/Hero";
import { RadarClient } from "@/components/RadarClient";
import { loadSnapshot } from "@/lib/snapshot";

export const instant = false;

export default async function HomePage() {
  const { snapshot, source, fallbackNotice } = await loadSnapshot();
  return (
    <>
      <Hero />
      <RadarClient snapshot={snapshot} source={source} fallbackNotice={fallbackNotice} />
    </>
  );
}
