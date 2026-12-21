import { type Registration } from "../../models/user";

export function readAccountFields(form: HTMLFormElement): Registration {
  const data = new FormData(form);
  return {
    name: String(data.get("name") ?? ""),
    email: String(data.get("email")),
    password: String(data.get("password")),
  };
}
export function AccountFields({ register }: { register: boolean }) {
  return (
    <>
      {register && (
        <label>
          Name
          <input name="name" required maxLength={60} autoComplete="name" />
        </label>
      )}
      <label>
        Email
        <input type="email" required name="email" autoComplete="username" />
      </label>
      <label>
        Password
        <input
          name="password"
          type="password"
          required
          minLength={8}
          maxLength={128}
          autoComplete={register ? "new-password" : "current-password"}
        />
      </label>
      {register && (
        <small>Use 8 or more characters. Use a unique password.</small>
      )}
    </>
  );
}
