import { useState, useEffect } from "react";
import { api } from "../services";
import { userMessage } from "../utils/userMessage";

export function useSettings() {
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
