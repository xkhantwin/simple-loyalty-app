import { useState, useEffect } from "react";
import { type Member } from "../models/wallet";
import { api } from "../services";
import { userMessage } from "../utils/userMessage";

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
