import { Delete } from "lucide-react";
import { demo } from "../../portal";
import { fmt } from "../../utils/format";
import { useCheckout } from "../../controllers/useCheckout";
import { useEntry } from "../../controllers/useEntry";

export function SaleEntry({
  checkout,
}: {
  checkout: ReturnType<typeof useCheckout>;
}) {
  const sale = checkout.sale!,
    entry = useEntry(sale, checkout.set),
    totals = entry.totals;
  return (
    <>
      <h1>
        {sale.name} · {fmt(sale.balance)} points
      </h1>
      <div className="grid">
        <div>
          <div className="pair">
            {(["bill", "spent"] as const).map((key) => (
              <button
                key={key}
                aria-pressed={entry.field === key}
                onClick={() => entry.activate(key)}
              >
                {key === "bill" ? "Bill (MMK)" : "Points to use"}
                <b>{fmt(sale[key])}</b>
              </button>
            ))}
          </div>
          <div className="pad">
            {"123456789C0<".split("").map((key) => (
              <button
                key={key}
                aria-label={
                  key === "<" ? "Backspace" : key === "C" ? "Clear" : key
                }
                onClick={() => entry.input(key === "<" ? "Backspace" : key)}
              >
                {key === "<" ? <Delete /> : key}
              </button>
            ))}
          </div>
        </div>
        <div>
          {entry.offline || entry.stale ? (
            <p role="alert">
              {entry.offline
                ? "Offline. Wait for connection."
                : "Wallet or rate changed. Recheck before payment."}
            </p>
          ) : sale.spent > Math.min(sale.balance, sale.bill) ? (
            <p role="alert">
              Use at most {fmt(Math.min(sale.balance, sale.bill))} points.
            </p>
          ) : (
            <p>
              {fmt(sale.spent)} points = {fmt(sale.spent)} MMK{" "}
              <b>Earn {totals ? fmt(totals.earned) : "—"}</b>
            </p>
          )}
          <div>
            Amount due<strong>{totals ? fmt(totals.paid) : "—"} MMK</strong>
          </div>
          <button
            className="main"
            disabled={!entry.valid || checkout.busy}
            onClick={() => checkout.record(sale)}
          >
            Record paid sale
          </button>
          <div className="pair">
            <button onClick={() => checkout.set({ ...sale, spent: 0 })}>
              Use zero points
            </button>
            <button onClick={checkout.next}>Cancel unpaid sale</button>
          </div>
          {demo && (
            <button onClick={() => checkout.scan(sale.member)}>
              Rescan {sale.name}
            </button>
          )}
        </div>
      </div>
    </>
  );
}
