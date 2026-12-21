import type { API } from "../api";
import { member, wallet, rateRef, db, data } from "./client";
import { memberId } from "./auth";
import { positive } from "../../models/loyalty";
import {
  collection,
  getDocsFromServer as list,
  getDocFromServer as read,
  setDoc,
} from "firebase/firestore";

export const walletApi: Pick<
  API,
  "members" | "wallet" | "scan" | "rate" | "set"
> = {
  async members() {
    return (await list(collection(db, "members"))).docs.map((s) => ({
      member: s.id,
      name: s.data().name,
    }));
  },
  async wallet() {
    return member(await read(wallet(memberId)));
  },
  async scan(id) {
    const [w, rate] = await Promise.all([read(wallet(id)), walletApi.rate()]);
    return { ...member(w), rate };
  },
  async rate() {
    return data(await read(rateRef)).rate;
  },
  async set(rate) {
    if (!positive(rate)) throw Error("Enter whole MMK above zero");
    await setDoc(rateRef, { rate });
    return rate;
  },
};
