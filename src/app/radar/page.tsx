export const instant = false;
import { RadarClient } from "@/components/RadarClient";
import { loadSnapshot } from "@/lib/snapshot";


export default async function RadarPage() {
  const { snapshot, source, fallbackNotice } = await loadSnapshot();
  return (
    <RadarClient
      snapshot={snapshot}
      source={source}
      fallbackNotice={fallbackNotice}
    />
  );
}
