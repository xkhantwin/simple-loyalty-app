import { isWallet } from "./portal";
import { initializeApp, deleteApp } from "firebase/app";
import {
  initializeAuth,
  browserSessionPersistence,
  inMemoryPersistence,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  deleteUser,
} from "firebase/auth";
import {
  getFirestore,
  doc,
  collection,
  query,
  where,
  getDocFromServer as read,
  getDocsFromServer as list,
  runTransaction,
  serverTimestamp,
  writeBatch,
  onSnapshot,
  setDoc,
  updateDoc,
  type DocumentSnapshot,
} from "firebase/firestore";
import {
  calculate,
  positive,
  type User,
  type API,
  type Receipt,
  type Sale,
} from "./models";

const config =
  import.meta.env.MODE === "mock"
    ? { apiKey: "mock", projectId: "demo-loyalty" }
    : JSON.parse(import.meta.env.VITE_FIREBASE_CONFIG);
const app = initializeApp(config);
const auth = initializeAuth(app, { persistence: browserSessionPersistence });
const db = getFirestore(app);
const rateRef = doc(db, "settings/earning");
const team = (id: string) => doc(db, "staff", id);
const customer = (id: string) => doc(db, "customers", id);
function wallet(id: string) {
  if (!/^[a-f0-9-]{36}$/.test(id)) throw Error("Unknown wallet");
  return doc(db, "members", id);
}
function data(s: DocumentSnapshot) {
  if (!s.exists()) throw Error("Record not found");
  return s.data();
}
function account(s: DocumentSnapshot): User {
  const { name, role, email } = data(s);
  return { id: s.id, name, role, email };
}
function member(s: DocumentSnapshot) {
  const { name, balance, last } = data(s);
  return { name, balance, last, member: s.id };
}
function receipt(s: DocumentSnapshot): Receipt {
  const r = data(s);
  return { ...r, time: r.time.toDate().toISOString() } as Receipt;
}
function current() {
  if (!auth.currentUser) throw Error("Please log in again.");
  return auth.currentUser;
}
let memberId = "";
async function me(): Promise<User> {
  await auth.authStateReady();
  const { uid: id, email } = current();
  if (isWallet) {
    const mapping = await read(customer(id));
    if (!mapping.exists()) throw Error("No wallet found for this login.");
    memberId = data(mapping).member;
    const { name } = data(await read(wallet(memberId)));
    return { name, email: email!, id, role: "customer" };
  }
  const profile = await read(team(id));
  if (!profile.exists()) throw Error("A team account is required.");
  return account(profile);
}
export function observeRole(user: User, leave: () => void) {
  if (user.role === "customer") return;
  return onSnapshot(
    team(user.id),
    (s) => {
      if (!s.exists() || s.data().role !== user.role) leave();
    },
    leave,
  );
}
export function observe(
  memberCode: string | undefined,
  update: (v: any) => void,
  offline: () => void,
) {
  let value: ReturnType<typeof member> | undefined, rate: number | undefined;
  function emit() {
    if (value && (!memberCode || rate))
      update(memberCode ? { ...value, rate } : value);
  }
  const stop = onSnapshot(
    wallet(memberCode || memberId),
    { includeMetadataChanges: true },
    (s) => {
      if (!s.exists() || s.metadata.fromCache) {
        value = undefined;
        offline();
        return;
      }
      value = member(s);
      emit();
    },
    offline,
  );
  const stopRate = memberCode
    ? onSnapshot(
        rateRef,
        { includeMetadataChanges: true },
        (s) => {
          if (!s.exists() || s.metadata.fromCache) {
            rate = undefined;
            offline();
            return;
          }
          rate = s.data().rate;
          emit();
        },
        offline,
      )
    : undefined;
  return () => {
    stop();
    stopRate?.();
  };
}
async function existing(s: Sale, snap: DocumentSnapshot) {
  if (!snap.exists()) return null;
  const old = receipt(snap);
  if (
    old.staff !== current().uid ||
    (Object.keys(s) as (keyof Sale)[]).some((k) => old[k] !== s[k])
  )
    throw Error("Receipt mismatch. Stop for review.");
  return old;
}
export const firebaseApi: API = {
  async login({ email, password }) {
    try {
      await signInWithEmailAndPassword(auth, email.trim(), password);
    } catch {
      throw Error("Login failed. Check your email, password and connection.");
    }
    try {
      return { user: await me(), token: "firebase" };
    } catch (e) {
      await signOut(auth);
      throw e;
    }
  },
  async signup({ email, password, name }) {
    const { user } = await createUserWithEmailAndPassword(
      auth,
      email.trim(),
      password,
    );
    const id = crypto.randomUUID(),
      batch = writeBatch(db);
    batch.set(customer(user.uid), { member: id });
    batch.set(wallet(id), {
      name: name.trim(),
      balance: 0,
      last: "",
      uid: user.uid,
    });
    try {
      await batch.commit();
    } catch (e) {
      await deleteUser(user);
      throw e;
    }
    return { user: await me(), token: "firebase" };
  },
  me,
  async logout() {
    await signOut(auth);
    return true;
  },
  async users() {
    return (await list(collection(db, "staff"))).docs
      .map(account)
      .filter((u) => u.role !== "owner");
  },
  async create({ email, password, name, role }) {
    const second = initializeApp(config, crypto.randomUUID());
    try {
      const isolated = initializeAuth(second, {
        persistence: inMemoryPersistence,
      });
      const { user } = await createUserWithEmailAndPassword(
        isolated,
        email.trim(),
        password,
      );
      const profile = { name: name.trim(), role, email: user.email! };
      try {
        await setDoc(team(user.uid), {
          ...profile,
          changed: serverTimestamp(),
        });
      } catch (e) {
        await deleteUser(user);
        throw e;
      }
      return { ...profile, id: user.uid };
    } finally {
      await deleteApp(second);
    }
  },
  async role(id, role) {
    await updateDoc(team(id), { role, changed: serverTimestamp() });
    return account(await read(team(id)));
  },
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
    const [w, rate] = await Promise.all([read(wallet(id)), firebaseApi.rate()]);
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
  async history(id) {
    return (
      await list(query(collection(db, "receipts"), where("member", "==", id)))
    ).docs
      .map(receipt)
      .sort((a, b) => a.time.localeCompare(b.time));
  },
  async lookup(s) {
    return existing(s, await read(doc(db, "receipts", s.id)));
  },
  async save(s) {
    const ref = doc(db, "receipts", s.id),
      w = wallet(s.member);
    await runTransaction(db, async (tx) => {
      if (await existing(s, await tx.get(ref))) return;
      const snapshot = member(await tx.get(w)),
        rate = data(await tx.get(rateRef)).rate;
      if (
        snapshot.balance !== s.balance ||
        snapshot.last !== s.last ||
        rate !== s.rate
      )
        throw Error("Wallet or rate changed. Stop for review.");
      const totals = calculate(s);
      if (!totals) throw Error("Invalid amounts");
      tx.set(ref, {
        ...s,
        ...totals,
        staff: current().uid,
        time: serverTimestamp(),
      });
      tx.update(w, { balance: totals.closing, last: s.id });
    });
    return receipt(await read(ref));
  },
  async reset() {
    throw Error("Reset is disabled for Firebase.");
  },
};
