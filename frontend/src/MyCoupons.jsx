import { useEffect, useState } from "react";
import api from "./api";

const MyCoupons = ({ setCurrentPage }) => {
  const [coupons, setCoupons] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const loadCoupons = async () => {
      try {
        setLoading(true);
        const response = await api.get("/my-coupons");
        setCoupons(response.data.coupons || []);
      } catch (err) {
        setError(err.response?.data?.message || "Unable to load coupons.");
      } finally {
        setLoading(false);
      }
    };

    loadCoupons();
  }, []);

  return (
    <div className="page-shell">
      <header className="topbar">
        <button className="btn btn-muted" onClick={() => setCurrentPage("customerHome")}>
          Back
        </button>
        <div className="brand">My Coupons</div>
        <button className="btn btn-muted" onClick={() => setCurrentPage("customerHome")}>
          Deals
        </button>
      </header>

      {loading && <div className="panel">Loading coupons...</div>}
      {error && <div className="panel error">{error}</div>}

      {!loading && !error && coupons.length === 0 && (
        <div className="panel">No coupons redeemed yet.</div>
      )}

      <div className="deal-grid">
        {coupons.map((item) => (
          <article key={item._id} className="deal-card">
            <div className="deal-content">
              <span className={`chip ${item.status === "active" ? "chip-active" : ""}`}>{item.status}</span>
              <h3>{item.dealId?.title || "Deal"}</h3>
              <p className="muted">{item.dealId?.brandName}</p>
              <p><strong>Code:</strong> {item.couponCode}</p>
              <p className="muted">
                Expires: {new Date(item.expiresAt).toLocaleDateString()}
              </p>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
};

export default MyCoupons;
