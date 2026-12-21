import { useState, useEffect, useRef } from "react";
import { type Sale } from "../models/transaction";
import { calculate } from "../models/loyalty";
import { useLive } from "./useLive";

export function useEntry(sale: Sale, set: (sale: Sale) => void) {
  const [field, select] = useState<"bill" | "spent">("bill");
  const replace = useRef(true);
  const { data, offline } = useLive(sale.member);
  const stale =
    data &&
    (data.last !== sale.last ||
      !("rate" in data) ||
      data.rate !== sale.rate ||
      data.balance !== sale.balance);
  const totals = calculate(sale);
  function input(key: string) {
    const digits = String(sale[field]);
    const amount =
      key === "C"
        ? 0
        : key === "Backspace"
          ? Number(digits.slice(0, -1))
          : Number((replace.current ? "" : digits) + key);
    if (Number.isSafeInteger(amount)) {
      set({ ...sale, [field]: amount });
      replace.current = false;
    }
  }
  useEffect(() => {
    function key(e: KeyboardEvent) {
      if (!e.ctrlKey && !e.metaKey && /^(\d|Backspace|C)$/.test(e.key)) {
        e.preventDefault();
        input(e.key);
      }
    }
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  });
  return {
    input,
    field,
    activate: (key: typeof field) => {
      replace.current = true;
      select(key);
    },
    totals,
    stale,
    offline,
    valid: !!totals && !!data && !offline && !stale,
  };
}
