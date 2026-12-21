import { useState, useRef } from "react";
import { type Sale, type Receipt } from "../models/transaction";
import { api } from "../services";
import { userMessage } from "../utils/userMessage";
const pendingKey = () => "pending." + sessionStorage.getItem("operatorId");
const pending = () =>
  JSON.parse(sessionStorage[pendingKey()] || "null") as Sale | null;

export function useCheckout() {
  const [sale, set] = useState<Sale | null>(null),
    [receipt, show] = useState<Receipt>(),
    [waiting, hold] = useState(pending),
    [error, warn] = useState(""),
    [busy, lock] = useState(false);
  const scanning = useRef(false);
  async function scan(memberId: string) {
    if (sale) {
      await api.scan(memberId).catch((e) => warn(userMessage(e)));
      return;
    }
    if (scanning.current || waiting) return;
    scanning.current = true;
    warn("");
    try {
      const data = await api.scan(memberId);
      set(
        (prev) =>
          prev || { ...data, bill: 0, spent: 0, id: crypto.randomUUID() },
      );
    } catch (e) {
      warn(userMessage(e));
      scanning.current = false;
    }
  }
  async function record(purchase: Sale, retry = false) {
    if (busy) return;
    lock(true);
    warn("");
    try {
      sessionStorage[pendingKey()] = JSON.stringify(purchase);
      hold(purchase);
      const old = retry ? await api.lookup(purchase) : null;
      show(old || (await api.save(purchase)));
      sessionStorage.removeItem(pendingKey());
      hold(null);
      set(null);
    } catch (e) {
      warn(userMessage(e));
    } finally {
      lock(false);
    }
  }
  return {
    sale,
    set,
    receipt,
    waiting,
    error,
    busy,
    scan,
    record,
    next: () => {
      scanning.current = false;
      set(null);
      show(undefined);
      warn("");
    },
  };
}
