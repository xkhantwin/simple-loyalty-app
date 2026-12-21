import type {
  Credentials,
  Session,
  Registration,
  TeamRole,
  User,
} from "../models/user";
import type { Member, Wallet, Snapshot } from "../models/wallet";
import type { Sale, Receipt } from "../models/transaction";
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
