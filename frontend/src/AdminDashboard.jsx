import { useCallback, useEffect, useState } from "react";
import api from "./api";

const AdminDashboard = ({ setCurrentPage }) => {
  const [status, setStatus] = useState("pending");
  const [userStatus, setUserStatus] = useState("active");
  const [items, setItems] = useState([]);
  const [users, setUsers] = useState([]);
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadItems = useCallback(async () => {
    try {
      setLoading(true);
      setError("");
      const [submissionsResponse, usersResponse] = await Promise.all([
        api.get("/admin/service-selections", { params: { status } }),
        api.get("/admin/users", { params: { status: userStatus, limit: 200 } })
      ]);

      setItems(submissionsResponse.data.submissions || []);
      setUsers(usersResponse.data.users || []);
      setSummary(usersResponse.data.summary || null);
    } catch (err) {
      setError(err.response?.data?.message || "Unable to fetch submissions.");
    } finally {
      setLoading(false);
    }
  }, [status, userStatus]);

  useEffect(() => {
    loadItems();
  }, [loadItems]);

  const updateStatus = async (id, nextStatus) => {
    try {
      await api.patch(`/admin/service-selections/${id}`, { status: nextStatus });
      loadItems();
    } catch (err) {
      setError(err.response?.data?.message || "Unable to update status.");
    }
  };

  const updateUserStatus = async (userId, action, mode = null) => {
    try {
      if (action === "deactivate" && mode === "temporary") {
        await api.patch(`/admin/users/${userId}/status`, {
          action: "deactivate",
          mode: "temporary",
          days: 7,
          reason: "Temporary policy hold"
        });
      } else if (action === "deactivate" && mode === "permanent") {
        await api.patch(`/admin/users/${userId}/status`, {
          action: "deactivate",
          mode: "permanent",
          reason: "Permanent account block by admin"
        });
      } else if (action === "reactivate") {
        await api.patch(`/admin/users/${userId}/status`, { action: "reactivate" });
      }
      loadItems();
    } catch (err) {
      setError(err.response?.data?.message || "Unable to update user status.");
    }
  };

  const deleteUser = async (userId) => {
    try {
      const confirmed = window.confirm("Delete this user permanently? This cannot be undone.");
      if (!confirmed) return;

      await api.delete(`/admin/users/${userId}`);
      loadItems();
    } catch (err) {
      setError(err.response?.data?.message || err.message || "Unable to delete user.");
    }
  };

  return (
    <div className="page-shell">
      <header className="topbar">
        <button className="btn btn-muted" onClick={() => setCurrentPage("customerHome")}>
          Back
        </button>
        <div className="brand">Admin Dashboard</div>
        <button className="btn btn-muted" onClick={() => setCurrentPage("customerHome")}>
          Marketplace
        </button>
      </header>

      <section className="panel">
        <h2>Business Approvals</h2>
        <div className="chips-wrap">
          {["pending", "approved", "rejected"].map((s) => (
            <button
              key={s}
              className={`chip ${status === s ? "chip-active" : ""}`}
              onClick={() => setStatus(s)}
            >
              {s}
            </button>
          ))}
        </div>
      </section>

      {loading && <div className="panel">Loading submissions...</div>}
      {error && <div className="panel error">{error}</div>}
      {!loading && !error && items.length === 0 && <div className="panel">No submissions found.</div>}

      <div className="deal-grid">
        {items.map((item) => (
          <article key={item._id} className="deal-card">
            {item.imageUrl ? <img src={item.imageUrl} alt={item.offerTitle || item.companyName} /> : null}
            <div className="deal-content">
              <h3>{item.companyName}</h3>
              <p className="muted">{item.companyType} • {item.userEmail}</p>
              <p>Owner: {item.ownerName}</p>
              {item.offerTitle ? <p>{item.offerTitle}</p> : null}
              {item.dealPrice && item.originalPrice ? (
                <div className="price-row">
                  <span className="price-main">Rs. {item.dealPrice}</span>
                  <span className="price-cut">Rs. {item.originalPrice}</span>
                </div>
              ) : null}
              <p className="muted">Submitted: {new Date(item.submittedAt).toLocaleDateString()}</p>
              <span className={`chip ${item.status === "approved" ? "chip-active" : ""}`}>{item.status}</span>
              <div className="detail-actions">
                <button className="btn btn-primary" onClick={() => updateStatus(item._id, "approved")}>
                  Approve
                </button>
                <button className="btn btn-secondary" onClick={() => updateStatus(item._id, "rejected")}>
                  Reject
                </button>
              </div>
            </div>
          </article>
        ))}
      </div>

      <section className="panel">
        <h2>Platform Users</h2>
        <p className="muted">
          Marketplace Total: {summary?.totalUsers || 0} | Active: {summary?.activeUsers || 0} | Inactive: {summary?.inactiveUsers || 0} | Active Customers: {summary?.activeCustomerUsers || 0} | Active Sellers: {summary?.activeSellerUsers || 0}
        </p>
        <div className="chips-wrap">
          {["active", "inactive", "all"].map((s) => (
            <button
              key={s}
              className={`chip ${userStatus === s ? "chip-active" : ""}`}
              onClick={() => setUserStatus(s)}
            >
              {s}
            </button>
          ))}
        </div>
      </section>

      {!loading && !error && users.length === 0 && (
        <div className="panel">No users found for selected filter.</div>
      )}

      <div className="deal-grid">
        {users.map((user) => (
          <article key={user._id} className="deal-card">
            <div className="deal-content">
              <div className="deal-top">
                <h3>{user.name}</h3>
                <span className={`chip ${user.isActive ? "chip-active" : ""}`}>
                  {user.isActive ? "active" : "inactive"}
                </span>
              </div>
              <p className="muted">{user.email}</p>
              <p>Role: {user.role}</p>
              <p className="muted">Joined: {new Date(user.createdAt).toLocaleDateString()}</p>
              {!user.isActive && user.deactivationType === "temporary" && user.deactivatedUntil && (
                <p className="muted">Inactive until: {new Date(user.deactivatedUntil).toLocaleDateString()}</p>
              )}
              {!user.isActive && user.deactivationType === "permanent" && (
                <p className="error">Permanently deactivated</p>
              )}
              <div className="detail-actions">
                {user.isActive ? (
                  <>
                    <button className="btn btn-secondary" onClick={() => updateUserStatus(user._id, "deactivate", "temporary")}>
                      Temp Deactivate
                    </button>
                    <button className="btn btn-muted" onClick={() => updateUserStatus(user._id, "deactivate", "permanent")}>
                      Permanent Deactivate
                    </button>
                  </>
                ) : (
                  <button className="btn btn-primary" onClick={() => updateUserStatus(user._id, "reactivate")}>
                    Reactivate
                  </button>
                )}
                <button className="btn btn-secondary" onClick={() => deleteUser(user._id)}>
                  Delete Permanently
                </button>
              </div>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
};

export default AdminDashboard;
