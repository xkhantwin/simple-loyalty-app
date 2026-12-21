import { Wallet } from "lucide-react";
import { fmt } from "../../utils/format";
import { useWallet } from "../../controllers/useWallet";

export function WalletView() {
  const { data, offline, qr } = useWallet();
  return (
    <section>
      <h1>
        <Wallet /> {data?.name}’s wallet
      </h1>
      {offline && <p role="alert">Offline. Points may be out of date.</p>}
      <div aria-live="polite">
        {data && (
          <>
            <strong>{fmt(data.balance)}</strong> available points
            <div>{fmt(data.balance)} MMK</div>
          </>
        )}
      </div>
      {qr && <img className="qr" src={qr} alt="Member QR code" />}
    </section>
  );
}
