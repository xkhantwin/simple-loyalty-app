import { initializeApp } from "firebase/app";
import { initializeAuth, browserSessionPersistence } from "firebase/auth";
import { getFirestore, doc, type DocumentSnapshot } from "firebase/firestore";
import type { User } from "../../models/user";
import type { Receipt } from "../../models/transaction";
import { demo } from "../../portal";

export const config = demo
  ? { apiKey: "mock", projectId: "demo-loyalty" }
  : JSON.parse(import.meta.env.VITE_FIREBASE_CONFIG);
const app = initializeApp(config);

export const auth = initializeAuth(app, {
  persistence: browserSessionPersistence,
});

export const db = getFirestore(app);

export const rateRef = doc(db, "settings/earning");

export const team = (id: string) => doc(db, "staff", id);

export const customer = (id: string) => doc(db, "customers", id);

export function wallet(id: string) {
  if (!/^[a-f0-9-]{36}$/.test(id)) throw Error("Unknown wallet");
  return doc(db, "members", id);
}
export function data(s: DocumentSnapshot) {
  if (!s.exists()) throw Error("Record not found");
  return s.data();
}
export function account(s: DocumentSnapshot): User {
  const { name, role, email } = data(s);
  return { id: s.id, name, role, email };
}
export function member(s: DocumentSnapshot) {
  const { name, balance, last } = data(s);
  return { name, balance, last, member: s.id };
}
export function receipt(s: DocumentSnapshot): Receipt {
  const r = data(s);
  return { ...r, time: r.time.toDate().toISOString() } as Receipt;
}
export function current() {
  if (!auth.currentUser) throw Error("Please log in again.");
  return auth.currentUser;
}
