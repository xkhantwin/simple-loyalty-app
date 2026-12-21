export type Role = "customer" | "admin" | "staff" | "owner";
export type User = { id: string; name: string; email: string; role: Role };
export type Credentials = { email: string; password: string };
export type Registration = Credentials & { name: string };
export type TeamRole = "staff" | "admin";
export type Session = { token: string; user: User };
