import React from "react";
import { createRoot } from "react-dom/client";
import {
  ScanLine,
  Users,
  Wallet,
  Settings,
  History,
  Check,
  Delete,
} from "lucide-react";
import { fmt, type Receipt, type TeamRole, type Registration } from "./models";
import {
  demo,
  useAccess,
  useTeam,
  useMembers,
  isWallet,
  useWallet,
  useCamera,
  useCheckout,
  useEntry,
  useRate,
  useHistory,
} from "./controllers";
import logo from "./logo.svg";
import "@fontsource-variable/google-sans/index.css";
import "@fontsource/noto-sans-myanmar/myanmar-400.css";
import "@fontsource/noto-sans-myanmar/myanmar-500.css";
import "@fontsource/noto-sans-myanmar/myanmar-700.css";
import "./style.css";
function Member() {
  const { data, offline, qr } = useWallet();
  return (
    <section>
      <h1>
        <Wallet /> {data?.name}’s wallet
      </h1>
      {offline && <p role="alert">Offline. Points may be out of date.</p>}
      <div aria-live="polite">
        {data && (
          <>
            <strong>{fmt(data.balance)}</strong> available points
            <div>{fmt(data.balance)} MMK</div>
          </>
        )}
      </div>
      {qr && <img className="qr" src={qr} alt="Member QR code" />}
    </section>
  );
}
function DemoScan({ scan }: { scan: (id: string) => void }) {
  const { members, error } = useMembers();
  return (
    <details className="demo">
      <summary>Try a demo wallet</summary>
      {error}
      {members.map((m) => (
        <button key={m.member} onClick={() => scan(m.member)}>
          Scan {m.name} · {m.member.slice(-6)}
        </button>
      ))}
    </details>
  );
}
function Camera({
  scan,
  close,
}: {
  scan: (m: string) => void;
  close: () => void;
}) {
  React.useEffect(() => {
    const hide = () => {
      if (document.hidden) close();
    };
    document.addEventListener("visibilitychange", hide);
    return () => document.removeEventListener("visibilitychange", hide);
  }, [close]);
  const { video, blocked, retry } = useCamera(scan);
  return (
    <section>
      <h1>
        <ScanLine /> Scan wallet
      </h1>
      <div className="guide">
        <video ref={video} muted playsInline />
      </div>
      {blocked && (
        <>
          <p role="alert">Camera unavailable. Allow camera access and retry.</p>
          <button className="main" onClick={retry}>
            Retry
          </button>
        </>
      )}
      <button onClick={close}>Close scanner</button>
      {demo && <DemoScan scan={scan} />}
    </section>
  );
}
function Detail({ r }: { r: Receipt }) {
  return (
    <article>
      <h2>
        {r.name} · {new Date(r.time).toLocaleString()}
      </h2>
      {Object.entries({
        Bill: fmt(r.bill) + " MMK",
        Paid: fmt(r.paid) + " MMK",
        "MMK per point": fmt(r.rate),
        "Starting points": fmt(r.balance),
        "Points spent": "− " + fmt(r.spent),
        "Points earned": "+ " + fmt(r.earned),
      }).map(([k, v]) => (
        <p key={k}>
          {k}
          <b>{v}</b>
        </p>
      ))}
      <p>
        Closing balance<strong>{fmt(r.closing)} points</strong>
      </p>
      <small>{r.id}</small>
    </article>
  );
}
function Entry({ c }: { c: ReturnType<typeof useCheckout> }) {
  const s = c.sale!,
    u = useEntry(s, c.set),
    t = u.totals;
  return (
    <>
      <h1>
        {s.name} · {fmt(s.balance)} points
      </h1>
      <div className="grid">
        <div>
          <div className="pair">
            {(["bill", "spent"] as const).map((k) => (
              <button
                key={k}
                aria-pressed={u.field === k}
                onClick={() => u.activate(k)}
              >
                {k === "bill" ? "Bill (MMK)" : "Points to use"}
                <b>{fmt(s[k])}</b>
              </button>
            ))}
          </div>
          <div className="pad">
            {"123456789C0<".split("").map((k) => (
              <button
                key={k}
                aria-label={k === "<" ? "Backspace" : k === "C" ? "Clear" : k}
                onClick={() => u.input(k === "<" ? "Backspace" : k)}
              >
                {k === "<" ? <Delete /> : k}
              </button>
            ))}
          </div>
        </div>
        <div>
          {u.offline || u.stale ? (
            <p role="alert">
              {u.offline
                ? "Offline. Wait for connection."
                : "Wallet or rate changed. Recheck before payment."}
            </p>
          ) : s.spent > Math.min(s.balance, s.bill) ? (
            <p role="alert">
              Use at most {fmt(Math.min(s.balance, s.bill))} points.
            </p>
          ) : (
            <p>
              {fmt(s.spent)} points = {fmt(s.spent)} MMK{" "}
              <b>Earn {t ? fmt(t.earned) : "—"}</b>
            </p>
          )}
          <div>
            Amount due<strong>{t ? fmt(t.paid) : "—"} MMK</strong>
          </div>
          <button
            className="main"
            disabled={!u.valid || c.busy}
            onClick={() => c.record(s)}
          >
            Record paid sale
          </button>
          <div className="pair">
            <button onClick={() => c.set({ ...s, spent: 0 })}>
              Use zero points
            </button>
            <button onClick={c.next}>Cancel unpaid sale</button>
          </div>
          {demo && (
            <button onClick={() => c.scan(s.member)}>
              Local demo · Rescan {s.name}
            </button>
          )}
        </div>
      </div>
    </>
  );
}
function Checkout() {
  const c = useCheckout();
  const [camera, open] = React.useState(false);
  const close = React.useCallback(() => open(false), []);
  function scan(id: string) {
    close();
    void c.scan(id);
  }
  return (
    <>
      {c.error && <p role="alert">{c.error}</p>}
      {c.waiting ? (
        <section>
          <h1>{c.busy ? "Saving…" : "Check paid sale"}</h1>Do not take payment
          again.<p>{c.waiting.id}</p>
          <button disabled={c.busy} onClick={() => c.record(c.waiting!, true)}>
            Check receipt and retry if missing
          </button>
        </section>
      ) : c.receipt ? (
        <section>
          <h1>
            <Check /> Sale saved
          </h1>
          <Detail r={c.receipt} />
          <button
            className="main"
            onClick={() => {
              c.next();
              open(true);
            }}
          >
            Scan next
          </button>
        </section>
      ) : c.sale ? (
        <Entry c={c} />
      ) : camera ? (
        <Camera scan={scan} close={close} />
      ) : (
        <section className="start">
          <h1>Checkout</h1>
          <p>Scan the customer’s QR code to earn or use points.</p>
          <button className="main" onClick={() => open(true)}>
            <ScanLine /> Scan wallet
          </button>
          {demo && <DemoScan scan={scan} />}
        </section>
      )}
    </>
  );
}
function Rate() {
  const r = useRate();
  return (
    <section>
      <h1>
        <Settings /> Earning rate
      </h1>
      <div role="status">
        {r.saved ? "Saved. " : ""}Earn 1 point per {r.rate && fmt(r.rate)} MMK
        paid.
      </div>
      <p>Each point spent always covers 1 MMK.</p>
      <label>
        MMK per point
        <input
          value={r.value}
          inputMode="numeric"
          onFocus={(e) => e.target.select()}
          onChange={(e) => r.edit(e.target.value)}
        />
      </label>
      {r.error && <p role="alert">{r.error}</p>}
      <button className="main" onClick={r.save}>
        Save rate
      </button>
      <button onClick={r.discard}>Discard changes</button>
    </section>
  );
}
function HistoryView() {
  const { members, error } = useMembers();
  const h = useHistory();
  return (
    <>
      <h1>
        <History /> History
      </h1>
      {h.error}
      {!h.list ? (
        <section>
          {error}
          {members.map((m) => (
            <button key={m.member} onClick={() => h.choose(m.member)}>
              {m.name} · {m.member.slice(-6)}
            </button>
          ))}
        </section>
      ) : (
        <div className={"grid " + (h.receipt ? "detail" : "")}>
          <div>
            {!h.list.length && "No purchases yet"}
            {h.list.map((r, i) => (
              <button key={r.id} onClick={() => h.open(r)}>
                Receipt {i + 1} · {fmt(r.bill)} MMK
              </button>
            ))}
            <button onClick={h.back}>Back to customers</button>
          </div>
          {h.receipt && (
            <div>
              <Detail r={h.receipt} />
              <button onClick={() => h.open(undefined)}>
                Back to receipts
              </button>
            </div>
          )}
        </div>
      )}
    </>
  );
}
function fields(form: HTMLFormElement): Registration {
  const data = new FormData(form);
  return {
    name: String(data.get("name") ?? ""),
    email: String(data.get("email")),
    password: String(data.get("password")),
  };
}
function Fields({ register }: { register: boolean }) {
  return (
    <>
      {register && (
        <label>
          Name
          <input name="name" required maxLength={60} autoComplete="name" />
        </label>
      )}
      <label>
        Email
        <input type="email" required name="email" autoComplete="username" />
      </label>
      <label>
        Password
        <input
          name="password"
          type="password"
          required
          minLength={8}
          maxLength={128}
          autoComplete={register ? "new-password" : "current-password"}
        />
      </label>
      {register && (
        <small>Use 8 or more characters. Use a unique password.</small>
      )}
    </>
  );
}
function Login({ a }: { a: ReturnType<typeof useAccess> }) {
  const [signup, switchMode] = React.useState(false);
  return (
    <main>
      <section className="auth">
        <div className="kicker">
          {isWallet ? "Customer wallet" : "Admin panel"}
        </div>
        <h1>{signup ? "Create your wallet" : "Log in"}</h1>
        <form
          key={String(signup)}
          onSubmit={(e) => {
            e.preventDefault();
            a.submit(fields(e.currentTarget), signup);
          }}
        >
          <Fields register={signup} />
          {a.error && <p role="alert">{a.error}</p>}
          <button disabled={a.busy} className="main">
            {signup ? "Create account" : "Log in"}
          </button>
        </form>
        {isWallet && (
          <button
            disabled={a.busy}
            onClick={() => {
              a.warn("");
              switchMode(!signup);
            }}
          >
            {signup ? "Back to login" : "Sign up"}
          </button>
        )}
        {demo && !signup && (
          <details className="demo">
            <summary>Demo accounts</summary>
            <p>
              Only use test data. Password for the original accounts: Demo1234
            </p>
            {(isWallet ? ["may"] : ["owner", "admin", "staff"]).map((id) => (
              <button
                key={id}
                disabled={a.busy}
                onClick={() =>
                  a.submit(
                    {
                      name: "",
                      email: id + "@example.test",
                      password: "Demo1234",
                    },
                    false,
                  )
                }
              >
                Log in as {id}@example.test
              </button>
            ))}
          </details>
        )}
        <a
          href={isWallet ? "/admin" : "/member"}
          target="_blank"
          rel="noreferrer"
        >
          {isWallet ? "Open admin panel" : "Open customer wallet"} ↗
        </a>
      </section>
    </main>
  );
}
function Team() {
  const t = useTeam();
  const [adding, add] = React.useState(false);
  return (
    <section>
      <h1>
        <Users />
        Users
      </h1>
      <p>
        Staff handle checkout. Admins can also change settings and read history.
      </p>
      {t.error && <p role="alert">{t.error}</p>}
      <div role="status">{t.status}</div>
      {adding ? (
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            const f = e.currentTarget;
            if (
              await t.save({
                ...fields(f),
                role: new FormData(f).get("role") as TeamRole,
              })
            )
              add(false);
          }}
        >
          <Fields register />
          <label>
            Role
            <select name="role">
              <option value="staff">Staff</option>
              <option value="admin">Admin</option>
            </select>
          </label>
          <button className="main" disabled={t.busy}>
            Create user
          </button>
          <button type="button" onClick={() => add(false)}>
            Cancel
          </button>
        </form>
      ) : (
        <>
          <button className="main" onClick={() => add(true)}>
            Add user
          </button>
          {t.users.map((u) => (
            <div className="user" key={u.id}>
              <div>
                <b>{u.name}</b>
                <small>{u.email}</small>
              </div>
              <select
                aria-label={"Role for " + u.email}
                disabled={t.busy}
                value={u.role}
                onChange={(e) =>
                  t.save({ id: u.id, role: e.target.value as TeamRole })
                }
              >
                <option value="staff">Staff</option>
                <option value="admin">Admin</option>
              </select>
            </div>
          ))}
        </>
      )}
    </section>
  );
}
function App() {
  const a = useAccess();
  const [tab, select] = React.useState("Checkout");
  if (a.checking) return <main>Checking login…</main>;
  const user = a.user;
  const managed = user?.role === "admin" || user?.role === "owner";
  const tools = [
    ["Checkout", ScanLine],
    ["Settings", Settings],
    ["History", History],
    ["Users", Users],
  ] as const;
  return (
    <>
      <header>
        <img src={logo} width="32" alt="" />
        Simple Loyalty App
        {user && (
          <button
            className="logout"
            onClick={() => {
              select("Checkout");
              a.leave();
            }}
          >
            Log out
          </button>
        )}
      </header>
      {!user ? (
        <Login a={a} />
      ) : (
        <div className={managed ? "workspace" : undefined}>
          {managed && (
            <nav aria-label="Admin panel">
              {tools
                .slice(
                  0,
                  user.role === "owner" ? 4 : user.role === "admin" ? 3 : 1,
                )
                .map(([label, Icon]) => (
                  <button
                    key={label}
                    aria-current={label === tab ? "page" : undefined}
                    onClick={() => {
                      select(label);
                      window.scrollTo(0, 0);
                    }}
                  >
                    <Icon size={21} />
                    {label}
                  </button>
                ))}
            </nav>
          )}
          <main>
            {a.error && <p role="alert">{a.error}</p>}
            {isWallet ? (
              <Member />
            ) : tab === "Settings" ? (
              <Rate />
            ) : tab === "History" ? (
              <HistoryView />
            ) : tab === "Users" ? (
              <Team />
            ) : (
              <Checkout />
            )}
          </main>
          <footer>
            {demo ? "Local demo" : "Firebase"} · {user.name} · {user.role}
            {demo && user.role === "owner" && tab === "Settings" && (
              <button
                onClick={() => {
                  if (
                    confirm(
                      "Delete all demo accounts and purchases and restore the original demo?",
                    )
                  ) {
                    select("Checkout");
                    a.leave(true);
                  }
                }}
              >
                Reset demo
              </button>
            )}
          </footer>
        </div>
      )}
    </>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
