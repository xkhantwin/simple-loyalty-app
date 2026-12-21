import type { API } from "../api";
import { isWallet, sessionKey } from "../../portal";

async function request(name: string, arg: unknown = null) {
  const token = sessionStorage.getItem(sessionKey) || "";
  const r = await fetch("/api/" + name, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: token,
    },
    body: JSON.stringify(arg),
    signal: AbortSignal.timeout(4000),
  });
  if (
    r.status === 401 &&
    token &&
    sessionStorage.getItem(sessionKey) === token
  ) {
    sessionStorage.removeItem(sessionKey);
    location.reload();
  }
  const data = await r.json();
  if (!r.ok) throw Error(data);
  return data;
}
export const mockApi: API = {
  login: (r) =>
    request("login", { ...r, portal: isWallet ? "member" : "admin" }),
  signup: (r) => request("signup", r),
  me: () => request("me"),
  logout: () => request("logout"),
  members: () => request("members"),
  users: () => request("users"),
  create: (r) => request("create", r),
  role: (id, role) => request("role", { id, role }),
  wallet: () => request("wallet"),
  scan: (m) => request("scan", m),
  rate: () => request("rate"),
  set: (r) => request("set", r),
  save: (s) => request("save", s),
  lookup: (s) => request("lookup", s),
  history: (member) => request("history", member),
  reset: () => request("reset"),
};
