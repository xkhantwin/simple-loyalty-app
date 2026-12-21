import { useState, useEffect } from "react";
import { type User, type Registration } from "../models/user";
import { api, observeRole } from "../services";
import { sessionKey, demo, isWallet } from "../portal";
import { userMessage } from "../utils/userMessage";

export function useAuth() {
  const [user, set] = useState<User>(),
    [checking, check] = useState(!!sessionStorage.getItem(sessionKey)),
    [error, warn] = useState(""),
    [busy, lock] = useState(false);
  useEffect(() => {
    if (!sessionStorage.getItem(sessionKey)) return;
    api
      .me()
      .then(set)
      .catch(() => warn("Please log in again."))
      .finally(() => check(false));
  }, []);
  useEffect(() => {
    if (!user) return;
    if (!demo) return observeRole(user, () => void leave());
    const timer = setInterval(() => api.me().catch(() => {}), 3000);
    return () => clearInterval(timer);
  }, [user]);
  async function submit(input: Registration, signup: boolean) {
    lock(true);
    warn("");
    try {
      const result = signup
        ? await api.signup(input)
        : await api.login({ email: input.email, password: input.password });
      sessionStorage.setItem(sessionKey, result.token);
      if (!isWallet) sessionStorage.setItem("operatorId", result.user.id);
      set(result.user);
    } catch (e) {
      warn(userMessage(e));
    } finally {
      lock(false);
    }
  }
  async function leave(reset = false) {
    try {
      await (reset ? api.reset() : api.logout());
    } catch {
      warn("Reconnect and try again.");
      return;
    }
    sessionStorage.removeItem(sessionKey);
    set(undefined);
    warn("");
  }
  return { submit, user, error, busy, checking, leave, warn };
}
