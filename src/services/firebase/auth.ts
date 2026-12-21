import type { API } from "../api";
import {
  auth,
  db,
  team,
  account,
  data,
  customer,
  current,
  wallet,
} from "./client";
import { isWallet } from "../../portal";
import type { User } from "../../models/user";
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  deleteUser,
} from "firebase/auth";
import { getDocFromServer as read, writeBatch } from "firebase/firestore";
export let memberId = "";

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

export const authApi: Pick<API, "login" | "signup" | "me" | "logout"> = {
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
};
