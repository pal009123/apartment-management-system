import { useEffect, useState } from "react";
import { getUsers, updateUserRoleOrStatus } from "../api/users";
import StatusBadge from "../components/StatusBadge";
import { useAuth } from "../context/AuthContext";

export default function Users() {
  const { user: currentUser } = useAuth();
  const [users, setUsers] = useState([]);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [updatingId, setUpdatingId] = useState(null);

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

  async function handleUpdate(targetUser, payload) {
    setError("");
    setMessage("");
    setUpdatingId(targetUser._id);
    try {
      const res = await updateUserRoleOrStatus(targetUser._id, payload);
      const updated = res.user;
      setUsers((prev) =>
        prev.map((item) => (item._id === targetUser._id ? updated : item))
      );
      setMessage(
        `Updated ${updated.name}: role is "${updated.role}", status is ${
          updated.isActive ? "Active" : "Inactive"
        }.`
      );
    } catch (err) {
      setError(err.response?.data?.message || "Failed to update user");
    } finally {
      setUpdatingId(null);
    }
  }

  const currentUserId = currentUser?.id || currentUser?._id;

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
      {message && <div className="alert alert-success">{message}</div>}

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
            {users.map((u) => {
              const isSelf = String(u._id) === String(currentUserId);
              const isBusy = updatingId === u._id;
              return (
                <tr key={u._id}>
                  <td>
                    <div className="row-gap">
                      <strong>{u.name}</strong>
                      {isSelf && <span className="badge badge-info">You</span>}
                    </div>
                    <div className="muted">{u.phone || "No phone"}</div>
                  </td>
                  <td>{u.email}</td>
                  <td>
                    {u.apartment ? `${u.apartment.block}-${u.apartment.unitNumber}` : "—"}
                  </td>
                  <td>
                    <select
                      className="select"
                      value={u.role}
                      disabled={isSelf || isBusy}
                      title={isSelf ? "You cannot change your own role" : "Change user role"}
                      onChange={(e) => handleUpdate(u, { role: e.target.value })}
                    >
                      <option value="resident">Resident</option>
                      <option value="staff">Staff</option>
                      <option value="admin">Admin</option>
                    </select>
                  </td>
                  <td>
                    <StatusBadge value={u.isActive ? "active" : "inactive"} />
                  </td>
                  <td>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      disabled={isSelf || isBusy}
                      title={
                        isSelf
                          ? "You cannot deactivate your own account"
                          : "Toggle active status"
                      }
                      onClick={() => handleUpdate(u, { isActive: !u.isActive })}
                    >
                      {isBusy ? "Saving..." : u.isActive ? "Deactivate" : "Activate"}
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
