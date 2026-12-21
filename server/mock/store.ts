import {
  readFileSync,
  writeFileSync,
  renameSync,
  existsSync,
  mkdirSync,
} from "node:fs";
import { randomUUID, randomBytes, scryptSync } from "node:crypto";
import type { User, Role } from "../../src/models/user";
import type { Wallet } from "../../src/models/wallet";
import type { Receipt } from "../../src/models/transaction";
const file = (process.env.LOYALTY_TEST_DIR || ".local") + "/db.json";
export type Account = User & { salt: string; digest: string; wallet?: Wallet };
type State = { accounts: Account[]; rate: number; receipts: Receipt[] };

export const identity = ({ id, name, email, role }: Account): User => ({
  id,
  name,
  email,
  role,
});
export function account(
  name: string,
  email: string,
  password: string,
  role: Role,
): Account {
  const salt = randomBytes(16).toString("hex");
  return {
    id: randomUUID(),
    name,
    email,
    role,
    salt,
    digest: scryptSync(password, salt, 32).toString("hex"),
    wallet:
      role === "customer"
        ? {
            member: randomBytes(16).toString("hex"),
            balance: 0,
            last: "",
            name,
          }
        : undefined,
  };
}
export function seed(): State {
  const accounts = (["customer", "staff", "admin", "owner"] as Role[]).map(
    (role) => {
      const name =
        role === "customer" ? "May" : role[0].toUpperCase() + role.slice(1);
      return account(
        name,
        name.toLowerCase() + "@example.test",
        "Demo1234",
        role,
      );
    },
  );
  return { accounts, rate: 500, receipts: [] };
}
export function commit(db: State) {
  mkdirSync(".local", { recursive: true });
  writeFileSync(file + ".tmp", JSON.stringify(db), { mode: 0o600 });
  renameSync(file + ".tmp", file);
}
export function read(): State {
  const old = existsSync(file) ? JSON.parse(readFileSync(file, "utf8")) : null;
  if (old?.accounts) return old;
  const db = seed();
  if (old) {
    if (typeof old.member !== "string" || !Array.isArray(old.receipts))
      throw Error("Unknown demo format");
    const { member, balance, last, rate } = old;
    db.accounts[0].wallet = { member, balance, last, name: "May" };
    db.receipts = old.receipts.map((r: Receipt) => ({ ...r, name: "May" }));
    db.rate = rate;
  }
  commit(db);
  return db;
}
