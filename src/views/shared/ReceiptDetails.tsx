import { fmt } from "../../utils/format";
import { type Receipt } from "../../models/transaction";

export function ReceiptDetails({ receipt }: { receipt: Receipt }) {
  return (
    <article>
      <h2>
        {receipt.name} · {new Date(receipt.time).toLocaleString()}
      </h2>
      {Object.entries({
        Bill: fmt(receipt.bill) + " MMK",
        Paid: fmt(receipt.paid) + " MMK",
        "MMK per point": fmt(receipt.rate),
        "Starting points": fmt(receipt.balance),
        "Points spent": "− " + fmt(receipt.spent),
        "Points earned": "+ " + fmt(receipt.earned),
      }).map(([label, value]) => (
        <p key={label}>
          {label}
          <b>{value}</b>
        </p>
      ))}
      <p>
        Closing balance<strong>{fmt(receipt.closing)} points</strong>
      </p>
      <small>{receipt.id}</small>
    </article>
  );
}
