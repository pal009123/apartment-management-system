import { useEffect, useState } from "react";
import { getUsers, updateUserRoleOrStatus } from "../api/users";
import StatusBadge from "../components/StatusBadge";

export default function Users() {
  const [users, setUsers] = useState([]);
  const [error, setError] = useState("");

  async function load() {
    try {
      const data = await getUsers();
      setUsers(data.users || []);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load users");
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function handleUpdate(userId, payload) {
    setError("");
    try {
      await updateUserRoleOrStatus(userId, payload);
      await load();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to update user");
    }
  }

  return (
    <div className="stack-sm" style={{ gap: "1.15rem" }}>
      <div className="page-header">
        <div>
          <h1 className="page-title">User & RBAC Administration</h1>
          <p className="page-subtitle">
            Manage roles (Resident, Staff, Admin) and account active status
          </p>
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      <div className="card table-wrap">
        <table className="table">
          <thead>
            <tr>
              <th>Name</th>
              <th>Email</th>
              <th>Unit</th>
              <th>Role</th>
              <th>Status</th>
              <th>Toggle Active</th>
            </tr>
          </thead>
          <tbody>
            {users.map((u) => (
              <tr key={u._id}>
                <td>
                  <strong>{u.name}</strong>
                  <div className="muted">{u.phone || "No phone"}</div>
                </td>
                <td>{u.email}</td>
                <td>{u.apartment ? `${u.apartment.block}-${u.apartment.unitNumber}` : "—"}</td>
                <td>
                  <select
                    className="select"
                    value={u.role}
                    onChange={(e) => handleUpdate(u._id, { role: e.target.value })}
                  >
                    <option value="resident">Resident</option>
                    <option value="staff">Staff</option>
                    <option value="admin">Admin</option>
                  </select>
                </td>
                <td>
                  <StatusBadge value={u.isActive ? "paid" : "cancelled"} />
                </td>
                <td>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => handleUpdate(u._id, { isActive: !u.isActive })}
                  >
                    {u.isActive ? "Deactivate" : "Activate"}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
