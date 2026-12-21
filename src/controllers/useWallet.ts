import QR from "qrcode";
import { useState, useEffect } from "react";
import { useLive } from "./useLive";

export function useWallet() {
  const { data, offline } = useLive();
  const member = data?.member;
  const [qr, set] = useState("");
  useEffect(() => {
    if (member) QR.toDataURL(member, { margin: 4, width: 640 }).then(set);
  }, [member]);
  return { data, offline, qr };
}
