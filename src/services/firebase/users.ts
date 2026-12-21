import type { API } from "../api";
import { team, config, account, db } from "./client";
import { initializeApp, deleteApp } from "firebase/app";
import {
  initializeAuth,
  inMemoryPersistence,
  createUserWithEmailAndPassword,
  deleteUser,
} from "firebase/auth";
import {
  collection,
  getDocsFromServer as list,
  serverTimestamp,
  setDoc,
  updateDoc,
  getDocFromServer as read,
} from "firebase/firestore";

export const usersApi: Pick<API, "users" | "create" | "role"> = {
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
};
