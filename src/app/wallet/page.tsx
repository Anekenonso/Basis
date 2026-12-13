// Wallet-adapter global CSS must be imported from inside the app directory
// (a layout/page), not from src/components — importing it in WalletPanel left
// the connect button unstyled. Theme overrides live in globals.css.
import "@solana/wallet-adapter-react-ui/styles.css";
import { WalletPanel } from "@/components/WalletPanel";

export default function WalletPage() {
  return <WalletPanel />;
}
