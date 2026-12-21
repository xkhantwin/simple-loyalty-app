import type { API } from "../api";
import { authApi } from "./auth";
import { usersApi } from "./users";
import { walletApi } from "./wallet";
import { transactionsApi } from "./transactions";

export const firebaseApi: API = {
  ...authApi,
  ...usersApi,
  ...walletApi,
  ...transactionsApi,
  async reset() {
    throw Error("Reset is unavailable.");
  },
};
