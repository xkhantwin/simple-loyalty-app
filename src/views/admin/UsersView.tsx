import React from "react";
import { Users } from "lucide-react";
import { type TeamRole } from "../../models/user";
import { useUsers } from "../../controllers/useUsers";
import { AccountFields, readAccountFields } from "../shared/AccountFields";

export function UsersView() {
  const team = useUsers();
  const [adding, add] = React.useState(false);
  return (
    <section>
      <h1>
        <Users />
        Users
      </h1>
      <p>
        Staff handle checkout. Admins can also change settings and read history.
      </p>
      {team.error && <p role="alert">{team.error}</p>}
      <div role="status">{team.status}</div>
      {adding ? (
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            const formElement = e.currentTarget;
            if (
              await team.save({
                ...readAccountFields(formElement),
                role: new FormData(formElement).get("role") as TeamRole,
              })
            )
              add(false);
          }}
        >
          <AccountFields register />
          <label>
            Role
            <select name="role">
              <option value="staff">Staff</option>
              <option value="admin">Admin</option>
            </select>
          </label>
          <button className="main" disabled={team.busy}>
            Create user
          </button>
          <button type="button" onClick={() => add(false)}>
            Cancel
          </button>
        </form>
      ) : (
        <>
          <button className="main" onClick={() => add(true)}>
            Add user
          </button>
          {team.users.map((user) => (
            <div className="user" key={user.id}>
              <div>
                <b>{user.name}</b>
                <small>{user.email}</small>
              </div>
              <select
                aria-label={"Role for " + user.email}
                disabled={team.busy}
                value={user.role}
                onChange={(e) =>
                  team.save({ id: user.id, role: e.target.value as TeamRole })
                }
              >
                <option value="staff">Staff</option>
                <option value="admin">Admin</option>
              </select>
            </div>
          ))}
        </>
      )}
    </section>
  );
}
