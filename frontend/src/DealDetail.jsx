import { useEffect, useState } from "react";
import api from "./api";

const DealDetail = ({ dealId, setCurrentPage, goToHome }) => {
  const [deal, setDeal] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [couponMsg, setCouponMsg] = useState("");
  const [reviewForm, setReviewForm] = useState({ rating: "5", comment: "" });
  const [reviewMsg, setReviewMsg] = useState("");

  useEffect(() => {
    const loadDeal = async () => {
      try {
        setLoading(true);
        const [dealResponse, reviewsResponse] = await Promise.all([
          api.get(`/deal/${dealId}`),
          api.get(`/deal/${dealId}/reviews`)
        ]);
        setDeal(dealResponse.data);
        setReviews(reviewsResponse.data.reviews || []);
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
      setCurrentPage("loginUser");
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

  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    setReviewMsg("");

    const role = localStorage.getItem("role");
    if (role !== "user") {
      setCurrentPage("loginUser");
      return;
    }

    try {
      await api.post(`/deal/${dealId}/reviews`, {
        rating: Number(reviewForm.rating),
        comment: reviewForm.comment
      });

      const reviewsResponse = await api.get(`/deal/${dealId}/reviews`);
      const dealResponse = await api.get(`/deal/${dealId}`);
      setReviews(reviewsResponse.data.reviews || []);
      setDeal(dealResponse.data);
      setReviewForm({ rating: "5", comment: "" });
      setReviewMsg("Review submitted successfully.");
    } catch (err) {
      setReviewMsg(err.response?.data?.message || "Unable to submit review.");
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
          {reviewMsg && <p className="success">{reviewMsg}</p>}

          <div className="detail-actions">
            <button className="btn btn-primary" onClick={handleRedeem}>
              Get Coupon
            </button>
            <button className="btn btn-secondary" onClick={() => setCurrentPage("register")}>
              Create Account
            </button>
          </div>

          <form className="form-grid" onSubmit={handleReviewSubmit}>
            <select
              className="select"
              value={reviewForm.rating}
              onChange={(e) => setReviewForm((prev) => ({ ...prev, rating: e.target.value }))}
            >
              {[5, 4, 3, 2, 1].map((value) => (
                <option key={value} value={value}>
                  {value} Stars
                </option>
              ))}
            </select>
            <textarea
              className="input form-wide"
              rows="3"
              placeholder="Share your experience after redeeming this deal"
              value={reviewForm.comment}
              onChange={(e) => setReviewForm((prev) => ({ ...prev, comment: e.target.value }))}
              required
            />
            <button className="btn btn-secondary form-wide" type="submit">
              Submit Review
            </button>
          </form>
        </section>
      </main>

      <section className="panel">
        <h2>Customer Reviews</h2>
        {reviews.length === 0 ? (
          <p className="muted">No customer reviews yet.</p>
        ) : (
          <div className="deal-grid">
            {reviews.map((review) => (
              <article key={`${review.userEmail}-${review.createdAt}`} className="deal-card">
                <div className="deal-content">
                  <div className="deal-top">
                    <h3>{review.userEmail}</h3>
                    <span className="chip">{review.rating}/5</span>
                  </div>
                  <p>{review.comment}</p>
                  <p className="muted">{new Date(review.createdAt).toLocaleDateString()}</p>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};

export default DealDetail;
