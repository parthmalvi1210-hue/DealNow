import { useEffect, useState } from "react";
import api from "./api";

const initialForm = {
  title: "",
  category: "restaurant",
  city: "Surat",
  area: "",
  originalPrice: "",
  dealPrice: "",
  shortDescription: "",
  imageUrl: "",
  highlights: ""
};

const SellerDashboard = ({ setCurrentPage }) => {
  const [dashboard, setDashboard] = useState(null);
  const [form, setForm] = useState(initialForm);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const loadDashboard = async () => {
    try {
      setLoading(true);
      const response = await api.get("/seller/dashboard");
      setDashboard(response.data);
    } catch (err) {
      setError(err.response?.data?.message || "Unable to load seller dashboard.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboard();
  }, []);

  const handleCreateDeal = async (e) => {
    e.preventDefault();
    setError("");
    setMessage("");

    try {
      await api.post("/seller/deals", {
        ...form,
        originalPrice: Number(form.originalPrice),
        dealPrice: Number(form.dealPrice),
        highlights: form.highlights
          .split(",")
          .map((item) => item.trim())
          .filter(Boolean)
      });
      setMessage("Deal created successfully.");
      setForm(initialForm);
      loadDashboard();
    } catch (err) {
      setError(err.response?.data?.message || "Unable to create deal.");
    }
  };

  const businessStatus = dashboard?.business?.status || "not_submitted";

  return (
    <div className="page-shell">
      <header className="topbar">
        <button className="btn btn-muted" onClick={() => setCurrentPage("customerHome")}>
          Back
        </button>
        <div className="brand">Seller Dashboard</div>
        <button className="btn btn-muted" onClick={() => setCurrentPage("serviceSelection")}>
          Business Profile
        </button>
      </header>

      {loading && <div className="panel">Loading dashboard...</div>}
      {error && <div className="panel error">{error}</div>}

      {!loading && dashboard && (
        <>
          <section className="panel">
            <h2>{dashboard.business?.companyName || "Business Profile Pending"}</h2>
            <p className="muted">Approval status: {businessStatus}</p>
            <p className="muted">Total deals: {dashboard.dealsCount}</p>
          </section>

          <section className="panel">
            <h2>Create New Deal</h2>
            <p className="muted">Only approved businesses can create public deals.</p>
            <form className="form-grid" onSubmit={handleCreateDeal}>
              <input className="input" placeholder="Deal title" value={form.title} onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))} required />
              <select className="select" value={form.category} onChange={(e) => setForm((p) => ({ ...p, category: e.target.value }))}>
                <option value="restaurant">Restaurant</option>
                <option value="fashion">Fashion</option>
                <option value="salon">Salon</option>
                <option value="spa">Spa</option>
                <option value="fitness">Fitness</option>
                <option value="entertainment">Entertainment</option>
                <option value="hotel">Hotel</option>
              </select>
              <input className="input" placeholder="City" value={form.city} onChange={(e) => setForm((p) => ({ ...p, city: e.target.value }))} required />
              <input className="input" placeholder="Area" value={form.area} onChange={(e) => setForm((p) => ({ ...p, area: e.target.value }))} required />
              <input className="input" type="number" placeholder="Original price" value={form.originalPrice} onChange={(e) => setForm((p) => ({ ...p, originalPrice: e.target.value }))} required />
              <input className="input" type="number" placeholder="Deal price" value={form.dealPrice} onChange={(e) => setForm((p) => ({ ...p, dealPrice: e.target.value }))} required />
              <input className="input form-wide" placeholder="Image URL (or /local-image.jpg)" value={form.imageUrl} onChange={(e) => setForm((p) => ({ ...p, imageUrl: e.target.value }))} required />
              <input className="input form-wide" placeholder="Highlights (comma separated)" value={form.highlights} onChange={(e) => setForm((p) => ({ ...p, highlights: e.target.value }))} />
              <textarea className="input form-wide" rows="3" placeholder="Short description" value={form.shortDescription} onChange={(e) => setForm((p) => ({ ...p, shortDescription: e.target.value }))} required />
              <button className="btn btn-primary form-wide" type="submit" disabled={businessStatus !== "approved"}>
                {businessStatus === "approved" ? "Publish deal" : "Approval required"}
              </button>
            </form>
            {message && <p className="success">{message}</p>}
          </section>

          <section>
            <h2>Your Deals</h2>
            <div className="deal-grid">
              {dashboard.deals.map((deal) => (
                <article key={deal._id} className="deal-card">
                  <img src={deal.imageUrl} alt={deal.title} />
                  <div className="deal-content">
                    <h3>{deal.title}</h3>
                    <p className="muted">{deal.city} • {deal.area}</p>
                    <div className="price-row">
                      <span className="price-main">Rs. {deal.dealPrice}</span>
                      <span className="price-cut">Rs. {deal.originalPrice}</span>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </section>
        </>
      )}
    </div>
  );
};

export default SellerDashboard;
