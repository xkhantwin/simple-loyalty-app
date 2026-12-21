import type { API } from "../api";
import { current, wallet, rateRef, db, member, data, receipt } from "./client";
import type { Sale } from "../../models/transaction";
import { calculate } from "../../models/loyalty";
import {
  doc,
  collection,
  getDocsFromServer as list,
  getDocFromServer as read,
  query,
  where,
  runTransaction,
  serverTimestamp,
  type DocumentSnapshot,
} from "firebase/firestore";

async function existingReceipt(sale: Sale, snap: DocumentSnapshot) {
  if (!snap.exists()) return null;
  const old = receipt(snap);
  if (
    old.staff !== current().uid ||
    (Object.keys(sale) as (keyof Sale)[]).some((k) => old[k] !== sale[k])
  )
    throw Error("Receipt mismatch. Stop for review.");
  return old;
}

export const transactionsApi: Pick<API, "history" | "lookup" | "save"> = {
  async history(id) {
    return (
      await list(query(collection(db, "receipts"), where("member", "==", id)))
    ).docs
      .map(receipt)
      .sort((a, b) => a.time.localeCompare(b.time));
  },
  async lookup(sale) {
    return existingReceipt(sale, await read(doc(db, "receipts", sale.id)));
  },
  async save(sale) {
    const ref = doc(db, "receipts", sale.id),
      walletRef = wallet(sale.member);
    await runTransaction(db, async (tx) => {
      if (await existingReceipt(sale, await tx.get(ref))) return;
      const snapshot = member(await tx.get(walletRef)),
        rate = data(await tx.get(rateRef)).rate;
      if (
        snapshot.balance !== sale.balance ||
        snapshot.last !== sale.last ||
        rate !== sale.rate
      )
        throw Error("Wallet or rate changed. Stop for review.");
      const totals = calculate(sale);
      if (!totals) throw Error("Invalid amounts");
      tx.set(ref, {
        ...sale,
        ...totals,
        staff: current().uid,
        time: serverTimestamp(),
      });
      tx.update(walletRef, { balance: totals.closing, last: sale.id });
    });
    return receipt(await read(ref));
  },
};
