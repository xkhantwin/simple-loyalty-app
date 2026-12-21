import type { Sale } from "./transaction";

export const positive = (n: number) => Number.isSafeInteger(n) && n > 0;

export function calculate({
  bill,
  spent,
  balance,
  rate,
}: Pick<Sale, "bill" | "balance" | "spent" | "rate">) {
  if (
    !positive(bill) ||
    !positive(rate) ||
    !Number.isSafeInteger(spent) ||
    spent < 0 ||
    spent > Math.min(balance, bill)
  )
    return null;
  const paid = bill - spent,
    earned = Math.floor(paid / rate),
    closing = balance - spent + earned;
  return Number.isSafeInteger(closing) ? { paid, earned, closing } : null;
}
