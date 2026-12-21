import type { Plugin } from "vite";
import { randomUUID, scryptSync, timingSafeEqual } from "node:crypto";
import { account, identity, seed, read, commit, type Account } from "./store";
import { calculate, positive } from "../../src/models/loyalty";
import type { Sale } from "../../src/models/transaction";
const sessions = new Map<string, string>();
export const mockPlugin: Plugin = {
  name: "demo",
  configureServer(server) {
    server.middlewares.use("/api", async (req, res) => {
      res.setHeader("Content-Type", "application/json");
      res.setHeader("Cache-Control", "no-store");
      function reply(body: unknown, status = 200) {
        res.statusCode = status;
        res.end(JSON.stringify(body));
      }
      try {
        if (
          req.method !== "POST" ||
          req.headers["content-type"] !== "application/json" ||
          (req.headers.origin &&
            req.headers.origin !== "http://" + req.headers.host)
        )
          return reply("Forbidden", 403);
        let raw = "";
        for await (const chunk of req) {
          raw += chunk;
          if (raw.length > 8192) return reply("Invalid input", 400);
        }
        const arg = JSON.parse(raw),
          op = req.url?.slice(1),
          token = req.headers.authorization || "";
        // Keep the whole read/check/write synchronous on this single local process.
        const db = read();
        const user = db.accounts.find((u) => u.id === sessions.get(token));
        function signIn(u: Account) {
          const key = randomUUID();
          sessions.set(key, u.id);
          return reply({ token: key, user: identity(u) });
        }
        const email =
          typeof arg?.email === "string" ? arg.email.trim().toLowerCase() : "";
        const password = typeof arg?.password === "string" ? arg.password : "";
        const existing = db.accounts.find((u) => u.email === email);
        if (op === "login") {
          if (
            !existing ||
            !timingSafeEqual(
              scryptSync(password, existing.salt, 32),
              Buffer.from(existing.digest, "hex"),
            )
          )
            return reply("Email or password is incorrect.", 400);
          if ((existing.role === "customer") !== (arg.portal === "member"))
            return reply("Use the other app to log in with this account.", 403);
          return signIn(existing);
        }
        if (op === "signup" || op === "create") {
          const isCustomer = op === "signup";
          if (!isCustomer && user?.role !== "owner")
            return reply("Owner access required.", 403);
          if (
            isCustomer
              ? arg?.role !== undefined
              : !["staff", "admin"].includes(arg?.role)
          )
            return reply("Invalid role.", 400);
          const name = typeof arg?.name === "string" ? arg.name.trim() : "";
          if (
            !name ||
            name.length > 60 ||
            email.length > 254 ||
            !/^\S+@[^@\s]+\.[^@\s]+$/.test(email) ||
            password.length < 8 ||
            password.length > 128
          )
            return reply(
              "Enter a name, valid email and password of 8–128 characters.",
              400,
            );
          if (existing) return reply("That email is already registered.", 409);
          const u = account(
            name,
            email,
            password,
            isCustomer ? "customer" : arg.role,
          );
          db.accounts.push(u);
          commit(db);
          return isCustomer ? signIn(u) : reply(identity(u));
        }
        if (!user) return reply("Log in again to continue.", 401);
        const { role } = user;
        if (op === "me") return reply(identity(user));
        if (op === "logout") {
          sessions.delete(token);
          return reply(true);
        }
        if (role === "owner") {
          if (op === "reset") {
            commit(seed());
            sessions.clear();
            return reply(true);
          }
          if (op === "users")
            return reply(
              db.accounts
                .filter((u) => u.role === "admin" || u.role === "staff")
                .map(identity),
            );
          if (op === "role") {
            const target = db.accounts.find((u) => u.id === arg?.id);
            if (
              !target ||
              !["admin", "staff"].includes(target.role) ||
              !["admin", "staff"].includes(arg.role)
            )
              return reply("Only staff and admin roles can change.", 400);
            if (target.role !== arg.role) {
              target.role = arg.role;
              commit(db);
              for (const [key, id] of sessions)
                if (id === target.id) sessions.delete(key);
            }
            return reply(identity(target));
          }
        }
        if (role === "customer")
          return op === "wallet" ? reply(user.wallet) : reply("Forbidden", 403);
        const { rate, receipts } = db;
        const wallets = db.accounts.flatMap((u) =>
          u.wallet ? [u.wallet] : [],
        );
        if (op === "members")
          return reply(wallets.map(({ name, member }) => ({ name, member })));
        if (role === "admin" || role === "owner") {
          if (op === "history")
            return reply(receipts.filter((r) => r.member === arg));
          if (op === "rate") return reply(rate);
          if (op === "set" && positive(arg)) {
            commit({ ...db, rate: arg });
            return reply(arg);
          }
          if (op === "set") return reply("Enter whole MMK above zero", 400);
        }
        const wallet = wallets.find(
          (w) => w.member === (op === "scan" ? arg : arg?.member),
        );
        if (op === "scan")
          return wallet
            ? reply({ ...wallet, rate })
            : reply("Unknown wallet", 404);
        if (op !== "save" && op !== "lookup") return reply("Forbidden", 403);
        const sale: Sale = arg;
        if (
          !sale ||
          !wallet ||
          sale.name !== wallet.name ||
          typeof sale.id !== "string" ||
          !/^[-a-f0-9]{36}$/.test(sale.id) ||
          Object.keys(sale).sort().join() !==
            "balance,bill,id,last,member,name,rate,spent"
        )
          return reply("Invalid sale", 400);
        const old = receipts.find((r) => r.id === sale.id);
        if (old)
          return old.staff === user.id &&
            (Object.keys(sale) as (keyof Sale)[]).every(
              (k) => sale[k] === old[k],
            )
            ? reply(old)
            : reply("Receipt mismatch. Stop for review.", 409);
        if (op === "lookup") return reply(null);
        if (
          wallet.balance !== sale.balance ||
          wallet.last !== sale.last ||
          rate !== sale.rate
        )
          return reply("Wallet or rate changed. Stop for review.", 409);
        const totals = calculate(sale);
        if (!totals) return reply("Invalid amounts", 400);
        const receipt = {
          ...sale,
          ...totals,
          time: new Date().toISOString(),
          staff: user.id,
        };
        wallet.balance = receipt.closing;
        wallet.last = sale.id;
        receipts.push(receipt);
        commit(db);
        reply(receipt);
      } catch {
        reply("Unable to process request", 500);
      }
    });
  },
};
