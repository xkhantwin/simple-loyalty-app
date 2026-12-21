import React from "react";
import { demo, isWallet } from "../../portal";
import { useAuth } from "../../controllers/useAuth";
import { AccountFields, readAccountFields } from "../shared/AccountFields";

export function Login({ auth }: { auth: ReturnType<typeof useAuth> }) {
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
            auth.submit(readAccountFields(e.currentTarget), signup);
          }}
        >
          <AccountFields register={signup} />
          {auth.error && <p role="alert">{auth.error}</p>}
          <button disabled={auth.busy} className="main">
            {signup ? "Create account" : "Log in"}
          </button>
        </form>
        {isWallet && (
          <button
            disabled={auth.busy}
            onClick={() => {
              auth.warn("");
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
                disabled={auth.busy}
                onClick={() =>
                  auth.submit(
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
        {!isWallet && (
          <a href="/" target="_blank" rel="noreferrer">
            Open customer wallet ↗
          </a>
        )}
      </section>
    </main>
  );
}
