import { useState, useEffect } from "react";
import { type User, type TeamRole, type Registration } from "../models/user";
import { api } from "../services";
import { userMessage } from "../utils/userMessage";

export function useUsers() {
  const [users, set] = useState<User[]>([]),
    [error, warn] = useState(""),
    [status, tell] = useState(""),
    [busy, lock] = useState(false);
  useEffect(() => {
    api
      .users()
      .then(set)
      .catch((e) => warn(userMessage(e)));
  }, []);
  async function save(
    input: (Registration & { role: TeamRole }) | { id: string; role: TeamRole },
  ) {
    lock(true);
    warn("");
    tell("");
    try {
      const changed = "id" in input;
      const account = changed
        ? await api.role(input.id, input.role)
        : await api.create(input);
      set((old) =>
        changed
          ? old.map((user) => (user.id === account.id ? account : user))
          : [...old, account],
      );
      tell(
        account.name +
          " is now " +
          account.role +
          ". " +
          (changed ? "They must log in again." : "They can log in now."),
      );
      return true;
    } catch (e) {
      warn(userMessage(e));
      return false;
    } finally {
      lock(false);
    }
  }
  return { users, save, error, status, busy };
}
