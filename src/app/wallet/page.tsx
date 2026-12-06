import { WalletPanel } from "@/components/WalletPanel";
import { CONFIG } from "@/lib/config";

export default function WalletPage() {
  return <WalletPanel demoWallet={CONFIG.demoWallet} />;
}
