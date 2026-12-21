import { onSnapshot } from "firebase/firestore";
import { team, wallet, member, rateRef } from "./client";
import { memberId } from "./auth";
import type { User } from "../../models/user";
import type { Wallet, Snapshot } from "../../models/wallet";

export function observeRole(user: User, leave: () => void) {
  if (user.role === "customer") return;
  return onSnapshot(
    team(user.id),
    (s) => {
      if (!s.exists() || s.data().role !== user.role) leave();
    },
    leave,
  );
}
export function observe(
  memberCode: string | undefined,
  update: (v: Wallet | Snapshot) => void,
  offline: () => void,
) {
  let value: ReturnType<typeof member> | undefined, rate: number | undefined;
  function emit() {
    if (value && (!memberCode || rate))
      update(memberCode ? { ...value, rate } : value);
  }
  const stop = onSnapshot(
    wallet(memberCode || memberId),
    { includeMetadataChanges: true },
    (s) => {
      if (!s.exists() || s.metadata.fromCache) {
        value = undefined;
        offline();
        return;
      }
      value = member(s);
      emit();
    },
    offline,
  );
  const stopRate = memberCode
    ? onSnapshot(
        rateRef,
        { includeMetadataChanges: true },
        (s) => {
          if (!s.exists() || s.metadata.fromCache) {
            rate = undefined;
            offline();
            return;
          }
          rate = s.data().rate;
          emit();
        },
        offline,
      )
    : undefined;
  return () => {
    stop();
    stopRate?.();
  };
}
