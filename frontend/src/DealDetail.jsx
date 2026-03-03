import { useEffect, useState } from "react";
import api from "./api";

const DealDetail = ({ dealId, setCurrentPage, goToHome }) => {
  const [deal, setDeal] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [couponMsg, setCouponMsg] = useState("");

  useEffect(() => {
    const loadDeal = async () => {
      try {
        setLoading(true);
        const response = await api.get(`/deal/${dealId}`);
        setDeal(response.data);
      } catch (err) {
        setError(err.response?.data?.message || "Unable to load deal details.");
      } finally {
        setLoading(false);
      }
    };

    loadDeal();
  }, [dealId]);

  const handleRedeem = async () => {
    const role = localStorage.getItem("role");
    if (role !== "user") {
      setCurrentPage("login");
      return;
    }

    try {
      setCouponMsg("");
      const response = await api.post(`/deal/${dealId}/redeem`);
      setCouponMsg(`Coupon code: ${response.data.coupon.couponCode}`);
    } catch (err) {
      setCouponMsg(err.response?.data?.message || "Unable to redeem coupon.");
    }
  };

  if (loading) {
    return (
      <div className="page-shell centered">
        <div className="panel">Loading deal details...</div>
      </div>
    );
  }

  if (error || !deal) {
    return (
      <div className="page-shell centered">
        <div className="panel">
          <p>{error || "Deal not found."}</p>
          <button className="btn btn-primary" onClick={goToHome}>
            Back to Deals
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="page-shell">
      <header className="topbar">
        <button className="btn btn-muted" onClick={goToHome}>
          Back
        </button>
        <div className="brand">DealNow</div>
        <button className="btn btn-muted" onClick={() => setCurrentPage("myCoupons")}>
          My Coupons
        </button>
      </header>

      <main className="detail-wrap">
        <img src={deal.imageUrl} alt={deal.title} className="detail-image" />
        <section className="detail-content panel">
          <span className="chip">{deal.category}</span>
          <h1>{deal.title}</h1>
          <p className="muted">{deal.brandName} | {deal.area}, {deal.city}</p>
          <p>{deal.shortDescription}</p>

          <div className="price-row">
            <span className="price-main">Rs. {deal.dealPrice}</span>
            <span className="price-cut">Rs. {deal.originalPrice}</span>
            <span className="discount-tag">{deal.discountPercent}% OFF</span>
          </div>

          <ul className="detail-list">
            {(deal.highlights || []).map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>

          <p className="muted">
            Rating {deal.rating}/5 ({deal.totalReviews} reviews)
          </p>
          {couponMsg && <p className="success">{couponMsg}</p>}

          <div className="detail-actions">
            <button className="btn btn-primary" onClick={handleRedeem}>
              Get Coupon
            </button>
            <button className="btn btn-secondary" onClick={() => setCurrentPage("register")}>
              Create Account
            </button>
          </div>
        </section>
      </main>
    </div>
  );
};

export default DealDetail;
