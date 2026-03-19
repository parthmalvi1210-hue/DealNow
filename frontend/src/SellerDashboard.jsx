import { useEffect, useState } from "react";
import api from "./api";
import { SURAT_AREAS } from "./suratAreas";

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

const buildBusinessOfferForm = (business) => ({
  companyName: business?.companyName || "",
  companyType: business?.companyType || "restaurant",
  ownerName: business?.ownerName || "",
  ownerEmail: business?.ownerEmail || "",
  city: business?.city || "Surat",
  area: business?.area || "",
  offerTitle: business?.offerTitle || "",
  originalPrice: business?.originalPrice || "",
  dealPrice: business?.dealPrice || "",
  shortDescription: business?.shortDescription || "",
  imageUrl: business?.imageUrl || "",
  highlights: Array.isArray(business?.highlights) ? business.highlights.join(", ") : ""
});

const SellerDashboard = ({ setCurrentPage }) => {
  const [dashboard, setDashboard] = useState(null);
  const [form, setForm] = useState(initialForm);
  const [businessOffer, setBusinessOffer] = useState(buildBusinessOfferForm());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const loadDashboard = async () => {
    try {
      setLoading(true);
      const response = await api.get("/seller/dashboard");
      setDashboard(response.data);
      setBusinessOffer(buildBusinessOfferForm(response.data.business));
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

  const handleUpdateBusinessOffer = async (e) => {
    e.preventDefault();
    setError("");
    setMessage("");

    try {
      const response = await api.patch("/seller/business-offer", {
        ...businessOffer,
        originalPrice: Number(businessOffer.originalPrice),
        dealPrice: Number(businessOffer.dealPrice),
        highlights: businessOffer.highlights
          .split(",")
          .map((item) => item.trim())
          .filter(Boolean)
      });

      setBusinessOffer(buildBusinessOfferForm(response.data.business));
      setMessage(response.data.message || "Business offer updated.");
      loadDashboard();
    } catch (err) {
      setError(err.response?.data?.message || "Unable to update business offer.");
    }
  };

  const businessStatus = dashboard?.business?.status || "not_submitted";
  const analytics = dashboard?.analytics || {
    totalRedeems: 0,
    uniqueCustomers: 0,
    averageRating: 0,
    reviewsCount: 0
  };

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

          <section className="bento-grid">
            <article className="bento-card">
              <p className="eyebrow">Active Deals</p>
              <h3>{dashboard.dealsCount}</h3>
              <p className="muted">Deals live on the marketplace</p>
            </article>
            <article className="bento-card">
              <p className="eyebrow">Redeems</p>
              <h3>{analytics.totalRedeems}</h3>
              <p className="muted">Coupons redeemed by customers</p>
            </article>
            <article className="bento-card">
              <p className="eyebrow">Customers</p>
              <h3>{analytics.uniqueCustomers}</h3>
              <p className="muted">Unique users who redeemed your deals</p>
            </article>
            <article className="bento-card">
              <p className="eyebrow">Reviews</p>
              <h3>{analytics.reviewsCount}</h3>
              <p className="muted">Average rating {analytics.averageRating || 0}/5</p>
            </article>
          </section>

          <section className="panel">
            <h2>Approved Offer On Home</h2>
            <p className="muted">This offer becomes the main redeemable card for your business after admin approval.</p>
            <form className="form-grid" onSubmit={handleUpdateBusinessOffer}>
              <input className="input" placeholder="Company name" value={businessOffer.companyName} onChange={(e) => setBusinessOffer((p) => ({ ...p, companyName: e.target.value }))} required />
              <select className="select" value={businessOffer.companyType} onChange={(e) => setBusinessOffer((p) => ({ ...p, companyType: e.target.value }))}>
                <option value="restaurant">Restaurant</option>
                <option value="hotel">Hotel</option>
                <option value="cafe">Cafe</option>
                <option value="salon">Salon</option>
                <option value="spa">Spa</option>
                <option value="fashion_shop">Fashion Shop</option>
              </select>
              <input className="input" placeholder="Owner name" value={businessOffer.ownerName} onChange={(e) => setBusinessOffer((p) => ({ ...p, ownerName: e.target.value }))} required />
              <input className="input" type="email" placeholder="Owner email" value={businessOffer.ownerEmail} onChange={(e) => setBusinessOffer((p) => ({ ...p, ownerEmail: e.target.value }))} required />
              <input className="input" value={businessOffer.city} readOnly required />
              <select className="select" value={businessOffer.area} onChange={(e) => setBusinessOffer((p) => ({ ...p, area: e.target.value }))} required>
                <option value="">Select Surat area</option>
                {SURAT_AREAS.map((area) => (
                  <option key={area} value={area}>
                    {area}
                  </option>
                ))}
              </select>
              <input className="input form-wide" placeholder="Offer title" value={businessOffer.offerTitle} onChange={(e) => setBusinessOffer((p) => ({ ...p, offerTitle: e.target.value }))} required />
              <input className="input" type="number" placeholder="Original price" value={businessOffer.originalPrice} onChange={(e) => setBusinessOffer((p) => ({ ...p, originalPrice: e.target.value }))} required />
              <input className="input" type="number" placeholder="Deal price" value={businessOffer.dealPrice} onChange={(e) => setBusinessOffer((p) => ({ ...p, dealPrice: e.target.value }))} required />
              <input className="input form-wide" placeholder="Image URL (or /local-image.jpg)" value={businessOffer.imageUrl} onChange={(e) => setBusinessOffer((p) => ({ ...p, imageUrl: e.target.value }))} required />
              <input className="input form-wide" placeholder="Highlights (comma separated)" value={businessOffer.highlights} onChange={(e) => setBusinessOffer((p) => ({ ...p, highlights: e.target.value }))} />
              <textarea className="input form-wide" rows="3" placeholder="Short description" value={businessOffer.shortDescription} onChange={(e) => setBusinessOffer((p) => ({ ...p, shortDescription: e.target.value }))} required />
              <button className="btn btn-primary form-wide" type="submit">
                {businessStatus === "approved" ? "Save And Publish On Home" : "Save For Approval"}
              </button>
            </form>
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
              <input className="input" value={form.city} readOnly required />
              <select className="select" value={form.area} onChange={(e) => setForm((p) => ({ ...p, area: e.target.value }))} required>
                <option value="">Select Surat area</option>
                {SURAT_AREAS.map((area) => (
                  <option key={area} value={area}>
                    {area}
                  </option>
                ))}
              </select>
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
                    <div className="deal-top">
                      <h3>{deal.title}</h3>
                      <span className="chip">{deal.redeemCount || 0} redeems</span>
                    </div>
                    <p className="muted">{deal.city} • {deal.area}</p>
                    <div className="price-row">
                      <span className="price-main">Rs. {deal.dealPrice}</span>
                      <span className="price-cut">Rs. {deal.originalPrice}</span>
                    </div>
                    <p className="muted">Rating {deal.rating || 0}/5 from {deal.reviewCount || 0} reviews</p>
                  </div>
                </article>
              ))}
            </div>
          </section>
          <section className="panel">
            <h2>Recent Coupon Activity</h2>
            {dashboard.recentCoupons?.length ? (
              <div className="deal-grid">
                {dashboard.recentCoupons.map((coupon) => (
                  <article key={coupon._id} className="deal-card">
                    <div className="deal-content">
                      <h3>{coupon.dealId?.title || "Deal"}</h3>
                      <p className="muted">Customer: {coupon.userEmail}</p>
                      <p>Coupon: {coupon.couponCode}</p>
                      <p className="muted">Redeemed on {new Date(coupon.createdAt).toLocaleDateString()}</p>
                    </div>
                  </article>
                ))}
              </div>
            ) : (
              <p className="muted">No coupon redemptions yet.</p>
            )}
          </section>

          <section className="panel">
            <h2>Recent Customer Reviews</h2>
            {dashboard.recentReviews?.length ? (
              <div className="deal-grid">
                {dashboard.recentReviews.map((review) => (
                  <article key={review._id} className="deal-card">
                    <div className="deal-content">
                      <div className="deal-top">
                        <h3>{review.dealId?.title || "Deal Review"}</h3>
                        <span className="chip">{review.rating}/5</span>
                      </div>
                      <p>{review.comment}</p>
                      <p className="muted">By {review.userEmail}</p>
                      <p className="muted">{new Date(review.createdAt).toLocaleDateString()}</p>
                    </div>
                  </article>
                ))}
              </div>
            ) : (
              <p className="muted">No customer reviews yet.</p>
            )}
          </section>
        </>
      )}
    </div>
  );
};

export default SellerDashboard;
