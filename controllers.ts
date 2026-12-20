import { FirebaseError } from "firebase/app";
import { useState, useEffect, useRef } from "react";
import Scanner from "qr-scanner";
import QR from "qrcode";
import {
  calculate,
  type API,
  type User,
  type Registration,
  type Member,
  type TeamRole,
  type Wallet,
  type Sale,
  type Receipt,
} from "./models";
import { firebaseApi, observe, observeRole } from "./firebase-client";
export const demo = import.meta.env.MODE === "mock";
import { isWallet } from "./portal";
export { isWallet };
function userMessage(error: unknown): string {
  if (error instanceof FirebaseError) {
    switch (error.code) {
      case "auth/email-already-in-use":
        return "That email is already registered.";
      case "auth/invalid-email":
        return "Enter a valid email address.";
      case "auth/weak-password":
        return "Choose a stronger password.";
      case "auth/too-many-requests":
        return "Too many attempts. Please wait a few minutes and try again.";
      case "permission-denied":
        return "You don’t have permission to do that.";
      case "auth/network-request-failed":
      case "unavailable":
        return "Check your connection and try again.";
      default:
        return "Couldn’t complete that request. Please try again.";
    }
  }
  return error instanceof Error ? error.message : "Please try again.";
}

const key =
  (demo ? "mock." : "firebase.") +
  (isWallet ? "member.session" : "business.session");
const pendingKey = () => "pending." + sessionStorage.getItem("operatorId");
async function request(name: string, arg: unknown = null) {
  const token = sessionStorage.getItem(key) || "";
  const r = await fetch("/api/" + name, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: token,
    },
    body: JSON.stringify(arg),
    signal: AbortSignal.timeout(4000),
  });
  if (r.status === 401 && token && sessionStorage.getItem(key) === token) {
    sessionStorage.removeItem(key);
    location.reload();
  }
  const data = await r.json();
  if (!r.ok) throw Error(data);
  return data;
}
export const api: API = demo
  ? {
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
    }
  : firebaseApi;

export function useAccess() {
  const [user, set] = useState<User>(),
    [checking, check] = useState(!!sessionStorage.getItem(key)),
    [error, warn] = useState(""),
    [busy, lock] = useState(false);
  useEffect(() => {
    if (!sessionStorage.getItem(key)) return;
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
      sessionStorage.setItem(key, result.token);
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
    sessionStorage.removeItem(key);
    set(undefined);
    warn("");
  }
  return { submit, user, error, busy, checking, leave, warn };
}
export function useTeam() {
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
      const u = changed
        ? await api.role(input.id, input.role)
        : await api.create(input);
      set((old) =>
        changed ? old.map((v) => (v.id === u.id ? u : v)) : [...old, u],
      );
      tell(
        u.name +
          " is now " +
          u.role +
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
export function useMembers() {
  const [members, set] = useState<Member[]>([]),
    [error, warn] = useState("");
  useEffect(() => {
    api
      .members()
      .then(set)
      .catch((e) => warn(userMessage(e)));
  }, []);
  return { members, error };
}
function useLive<T>(load: () => Promise<T>, code?: string) {
  const [data, set] = useState<T>(),
    [offline, warn] = useState(false);
  useEffect(() => {
    if (!demo)
      return observe(
        code,
        (v) => {
          set(v);
          warn(false);
        },
        () => warn(true),
      );
    let stop = false;
    async function poll() {
      try {
        const value = await load();
        if (!stop) {
          set(value);
          warn(false);
        }
      } catch {
        if (!stop) warn(true);
      }
      if (!stop)
        setTimeout(() => {
          if (!stop) poll();
        }, 900);
    }
    poll();
    return () => {
      stop = true;
    };
  }, []);
  return { data, offline };
}
export function useWallet() {
  const { data, offline } = useLive<Wallet>(api.wallet);
  const [qr, set] = useState("");
  useEffect(() => {
    if (data) QR.toDataURL(data.member, { margin: 4, width: 640 }).then(set);
  }, [data?.member]);
  return { data, offline, qr };
}
export function useCamera(scan: (m: string) => void) {
  const video = useRef<HTMLVideoElement>(null),
    [blocked, set] = useState(false),
    [counter, retry] = useState(0);
  useEffect(() => {
    let active = true;
    const camera = new Scanner(
      video.current!,
      (r) => {
        if (active && r.data !== "demo") {
          active = false;
          camera.stop();
          scan(r.data);
        }
      },
      { preferredCamera: "environment", returnDetailedScanResult: true },
    );
    camera.start().catch(() => {
      if (active) set(true);
    });
    return () => {
      active = false;
      camera.destroy();
    };
  }, [counter]);
  return {
    video,
    blocked,
    retry: () => {
      set(false);
      retry(counter + 1);
    },
  };
}
const pending = () =>
  JSON.parse(sessionStorage[pendingKey()] || "null") as Sale | null;
export function useCheckout() {
  const [sale, set] = useState<Sale | null>(null),
    [receipt, show] = useState<Receipt>(),
    [waiting, hold] = useState(pending),
    [error, warn] = useState(""),
    [busy, lock] = useState(false);
  const scanning = useRef(false);
  async function scan(m: string) {
    if (sale) {
      await api.scan(m).catch((e) => warn(userMessage(e)));
      return;
    }
    if (scanning.current || waiting) return;
    scanning.current = true;
    warn("");
    try {
      const data = await api.scan(m);
      set(
        (prev) =>
          prev || { ...data, bill: 0, spent: 0, id: crypto.randomUUID() },
      );
    } catch (e) {
      warn(userMessage(e));
      scanning.current = false;
    }
  }
  async function record(s: Sale, retry = false) {
    if (busy) return;
    lock(true);
    warn("");
    try {
      sessionStorage[pendingKey()] = JSON.stringify(s);
      hold(s);
      const old = retry ? await api.lookup(s) : null;
      show(old || (await api.save(s)));
      sessionStorage.removeItem(pendingKey());
      hold(null);
      set(null);
    } catch (e) {
      warn(userMessage(e));
    } finally {
      lock(false);
    }
  }
  return {
    sale,
    set,
    receipt,
    waiting,
    error,
    busy,
    scan,
    record,
    next: () => {
      scanning.current = false;
      set(null);
      show(undefined);
      warn("");
    },
  };
}
export function useEntry(s: Sale, set: (s: Sale) => void) {
  const [field, select] = useState<"bill" | "spent">("bill");
  const replace = useRef(true);
  const { data, offline } = useLive(() => api.scan(s.member), s.member);
  const stale =
    data &&
    (data.last !== s.last ||
      data.rate !== s.rate ||
      data.balance !== s.balance);
  const totals = calculate(s);
  function input(k: string) {
    const v = String(s[field]);
    const n =
      k === "C"
        ? 0
        : k === "Backspace"
          ? Number(v.slice(0, -1))
          : Number((replace.current ? "" : v) + k);
    if (Number.isSafeInteger(n)) {
      set({ ...s, [field]: n });
      replace.current = false;
    }
  }
  useEffect(() => {
    function key(e: KeyboardEvent) {
      if (!e.ctrlKey && !e.metaKey && /^(\d|Backspace|C)$/.test(e.key)) {
        e.preventDefault();
        input(e.key);
      }
    }
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  });
  return {
    input,
    field,
    activate: (k: typeof field) => {
      replace.current = true;
      select(k);
    },
    totals,
    stale,
    offline,
    valid: !!totals && !!data && !offline && !stale,
  };
}
export function useRate() {
  const [rate, set] = useState<number>(),
    [value, edit] = useState(""),
    [error, warn] = useState(""),
    [saved, ok] = useState(false);
  function load(n: number) {
    set(n);
    edit(String(n));
    warn("");
  }
  useEffect(() => {
    api
      .rate()
      .then(load)
      .catch(() => warn("Reload to check the rate"));
  }, []);
  async function save() {
    try {
      load(await api.set(/^\d+$/.test(value) ? Number(value) : 0));
      ok(true);
    } catch (e) {
      warn(userMessage(e));
    }
  }
  return {
    rate,
    value,
    error,
    saved,
    save,
    discard: () => load(rate!),
    edit: (v: string) => {
      edit(v);
      ok(false);
      warn("");
    },
  };
}
export function useHistory() {
  const [list, set] = useState<Receipt[]>(),
    [receipt, open] = useState<Receipt>(),
    [error, warn] = useState("");
  return {
    list,
    receipt,
    error,
    open,
    choose: (member: string) =>
      api
        .history(member)
        .then(set)
        .catch(() => warn("Could not load receipts")),
    back: () => {
      open(undefined);
      set(undefined);
    },
  };
}
