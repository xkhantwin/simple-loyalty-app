import React from "react";
import { ScanLine, Check } from "lucide-react";
import { demo } from "../../portal";
import { useCheckout } from "../../controllers/useCheckout";
import { Scanner, DemoScan } from "./Scanner";
import { ReceiptDetails } from "../shared/ReceiptDetails";
import { SaleEntry } from "./SaleEntry";

export function Checkout() {
  const checkout = useCheckout();
  const [camera, open] = React.useState(false);
  const close = React.useCallback(() => open(false), []);
  function scan(id: string) {
    close();
    void checkout.scan(id);
  }
  return (
    <>
      {checkout.error && <p role="alert">{checkout.error}</p>}
      {checkout.waiting ? (
        <section>
          <h1>{checkout.busy ? "Saving…" : "Check paid sale"}</h1>Do not take
          payment again.<p>{checkout.waiting.id}</p>
          <button
            disabled={checkout.busy}
            onClick={() => checkout.record(checkout.waiting!, true)}
          >
            Check receipt and retry if missing
          </button>
        </section>
      ) : checkout.receipt ? (
        <section>
          <h1>
            <Check /> Sale saved
          </h1>
          <ReceiptDetails receipt={checkout.receipt} />
          <button
            className="main"
            onClick={() => {
              checkout.next();
              open(true);
            }}
          >
            Scan next
          </button>
        </section>
      ) : checkout.sale ? (
        <SaleEntry checkout={checkout} />
      ) : camera ? (
        <Scanner scan={scan} close={close} />
      ) : (
        <section className="start">
          <h1>Checkout</h1>
          <p>Scan the customer’s QR code to earn or use points.</p>
          <button className="main" onClick={() => open(true)}>
            <ScanLine /> Scan wallet
          </button>
          {demo && <DemoScan scan={scan} />}
        </section>
      )}
    </>
  );
}
