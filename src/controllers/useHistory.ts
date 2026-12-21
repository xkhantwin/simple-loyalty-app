import { useState } from "react";
import { type Receipt } from "../models/transaction";
import { api } from "../services";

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
