import { useState, useEffect } from "react";
import { type Wallet, type Snapshot } from "../models/wallet";
import { api, observe } from "../services";
import { demo } from "../portal";

export function useLive(code?: string) {
  const [data, set] = useState<Wallet | Snapshot>();
  const [offline, warn] = useState(false);
  useEffect(() => {
    function update(value: Wallet | Snapshot) {
      set(value);
      warn(false);
    }
    if (!demo) return observe(code, update, () => warn(true));
    let stopped = false;
    let timer: ReturnType<typeof setTimeout>;
    async function poll() {
      try {
        const value = await (code ? api.scan(code) : api.wallet());
        if (!stopped) update(value);
      } catch {
        if (!stopped) warn(true);
      }
      if (!stopped) timer = setTimeout(poll, 900);
    }
    void poll();
    return () => {
      stopped = true;
      clearTimeout(timer);
    };
  }, [code]);
  return { data, offline };
}
