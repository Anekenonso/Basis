import { RadarClient } from "@/components/RadarClient";
import { loadSnapshot } from "@/lib/snapshot";

export const revalidate = 60;
export const dynamic = "force-static";

export default async function RadarPage() {
  const { snapshot, source, fallbackNotice } = await loadSnapshot();
  return <RadarClient snapshot={snapshot} source={source} fallbackNotice={fallbackNotice} />;
}
