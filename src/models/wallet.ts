export type Member = { member: string; name: string };
export type Wallet = Member & { balance: number; last: string };
export type Snapshot = Wallet & { rate: number };
