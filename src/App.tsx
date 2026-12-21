import React from "react";
import logo from "./assets/logo.svg";
import { ScanLine, Users, Settings, History } from "lucide-react";
import { demo, isWallet } from "./portal";
import { useAuth } from "./controllers/useAuth";
import { WalletView } from "./views/customer/WalletView";
import { Checkout } from "./views/admin/Checkout";
import { SettingsView } from "./views/admin/SettingsView";
import { HistoryView } from "./views/admin/HistoryView";
import { Login } from "./views/auth/Login";
import { UsersView } from "./views/admin/UsersView";

export function App() {
  const auth = useAuth();
  const [tab, select] = React.useState("Checkout");
  if (auth.checking) return <main>Checking login…</main>;
  const user = auth.user;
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
              auth.leave();
            }}
          >
            Log out
          </button>
        )}
      </header>
      {!user ? (
        <Login auth={auth} />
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
            {auth.error && <p role="alert">{auth.error}</p>}
            {isWallet ? (
              <WalletView />
            ) : tab === "Settings" ? (
              <SettingsView />
            ) : tab === "History" ? (
              <HistoryView />
            ) : tab === "Users" ? (
              <UsersView />
            ) : (
              <Checkout />
            )}
          </main>
          {!isWallet && (
            <footer>
              {user.name} · {user.role}
              {demo && user.role === "owner" && tab === "Settings" && (
                <button
                  onClick={() => {
                    if (
                      confirm(
                        "Delete all demo accounts and purchases and restore the original demo?",
                      )
                    ) {
                      select("Checkout");
                      auth.leave(true);
                    }
                  }}
                >
                  Reset demo
                </button>
              )}
            </footer>
          )}
        </div>
      )}
    </>
  );
}
