import type { Snapshot } from "./wallet";
export type Sale = Snapshot & { id: string; bill: number; spent: number };
export type Receipt = Sale & {
  paid: number;
  earned: number;
  closing: number;
  time: string;
  staff: string;
};
