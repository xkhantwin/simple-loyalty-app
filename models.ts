export type Role = "customer" | "admin" | "staff" | "owner";
export type User = { id: string; name: string; email: string; role: Role };
export type Credentials = { email: string; password: string };
export type Registration = Credentials & { name: string };
export type TeamRole = "staff" | "admin";
export type Session = { token: string; user: User };
export type Member = { member: string; name: string };
export type Wallet = Member & { member: string; balance: number; last: string };
export type Snapshot = Wallet & { rate: number };
export type Sale = Snapshot & { id: string; bill: number; spent: number };
export type Receipt = Sale & {
  paid: number;
  earned: number;
  closing: number;
  time: string;
  staff: string;
};
export interface API {
  login(input: Credentials): Promise<Session>;
  signup(input: Registration): Promise<Session>;
  logout(): Promise<boolean>;
  me(): Promise<User>;
  users(): Promise<User[]>;
  create(input: Registration & { role: TeamRole }): Promise<User>;
  role(id: string, role: TeamRole): Promise<User>;
  members(): Promise<Member[]>;
  wallet(): Promise<Wallet>;
  scan(member: string): Promise<Snapshot>;
  rate(): Promise<number>;
  set(rate: number): Promise<number>;
  save(sale: Sale): Promise<Receipt>;
  lookup(sale: Sale): Promise<Receipt | null>;
  history(member: string): Promise<Receipt[]>;
  reset(): Promise<boolean>;
}
export const fmt = (n: number) => n.toLocaleString("en-US");
export const positive = (n: number) => Number.isSafeInteger(n) && n > 0;
export function calculate({ bill, spent, balance, rate }: Sale) {
  if (
    !positive(bill) ||
    !positive(rate) ||
    !Number.isSafeInteger(spent) ||
    spent < 0 ||
    spent > Math.min(balance, bill)
  )
    return null;
  const paid = bill - spent,
    earned = Math.floor(paid / rate),
    closing = balance - spent + earned;
  return Number.isSafeInteger(closing) ? { paid, earned, closing } : null;
}
