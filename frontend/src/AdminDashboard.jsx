import { useCallback, useEffect, useState } from "react";
import api from "./api";

const AdminDashboard = ({ setCurrentPage }) => {
  const [status, setStatus] = useState("pending");
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadItems = useCallback(async () => {
    try {
      setLoading(true);
      const response = await api.get("/admin/service-selections", { params: { status } });
      setItems(response.data.submissions || []);
    } catch (err) {
      setError(err.response?.data?.message || "Unable to fetch submissions.");
    } finally {
      setLoading(false);
    }
  }, [status]);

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
            <div className="deal-content">
              <h3>{item.companyName}</h3>
              <p className="muted">{item.companyType} • {item.userEmail}</p>
              <p>Owner: {item.ownerName}</p>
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
    </div>
  );
};

export default AdminDashboard;
