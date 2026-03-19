import { useEffect, useMemo, useState } from "react";
import api from "./api";
import { SURAT_AREAS } from "./suratAreas";

const categories = [
  { label: "All", value: "all" },
  { label: "Restaurant", value: "restaurant" },
  { label: "Cafe", value: "cafe" },
  { label: "Hotel", value: "hotel" },
  { label: "Salon", value: "salon" },
  { label: "Spa", value: "spa" },
  { label: "Fashion Shop", value: "fashion_shop" }
];

const sortOptions = [
  { label: "Featured", value: "featured" },
  { label: "Highest Discount", value: "discount" },
  { label: "Price: Low to High", value: "price_low" },
  { label: "Price: High to Low", value: "price_high" },
  { label: "Top Rated", value: "rating" }
];

const formatArea = (value) => (value === "all" ? "All Surat Areas" : value);

const prettyCategory = (value) => {
  const match = categories.find((item) => item.value === value);
  return match?.label || value;
};

const CustomerHomeSurat = ({ setCurrentPage, onOpenDeal }) => {
  const [deals, setDeals] = useState([]);
  const [businesses, setBusinesses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [filters, setFilters] = useState({
    area: "all",
    category: "all",
    sort: "featured",
    search: ""
  });

  const userName = localStorage.getItem("name");
  const role = localStorage.getItem("role");

  useEffect(() => {
    document.title = "DealNow | Surat Deals";
  }, []);

  useEffect(() => {
    const loadDeals = async () => {
      try {
        setLoading(true);
        setError("");

        const params = {
          sort: filters.sort,
          category: filters.category,
          search: filters.search
        };

        if (filters.area !== "all") {
          params.area = filters.area;
        }

        const [dealsResponse, businessesResponse] = await Promise.all([
          api.get("/deals", { params }),
          api.get("/businesses")
        ]);

        const visibleDeals = dealsResponse.data.deals || [];

        setDeals(visibleDeals);
        setBusinesses(businessesResponse.data.businesses || []);
      } catch (err) {
        setError(err.response?.data?.message || "Unable to fetch deals.");
      } finally {
        setLoading(false);
      }
    };

    loadDeals();
  }, [filters]);

  const featuredDeals = useMemo(() => deals.filter((deal) => deal.isFeatured).slice(0, 4), [deals]);
  const featuredCount = useMemo(() => deals.filter((deal) => deal.isFeatured).length, [deals]);
  const avgDiscount = useMemo(() => {
    if (!deals.length) return 0;
    const total = deals.reduce((sum, deal) => sum + (deal.discountPercent || 0), 0);
    return Math.round(total / deals.length);
  }, [deals]);
  const categoryCounts = useMemo(() => {
    const counts = {};
    for (const deal of deals) {
      counts[deal.category] = (counts[deal.category] || 0) + 1;
    }
    return categories
      .filter((category) => category.value !== "all")
      .map((category) => ({
        ...category,
        count: counts[category.value] || 0
      }));
  }, [deals]);

  const updateFilter = (name, value) => {
    setFilters((prev) => ({ ...prev, [name]: value }));
  };

  return (
    <div className="page-shell">
      <header className="topbar">
        <div className="brand">DealNow</div>
        <nav className="top-actions">
          {role === "seller" ? (
            <button className="btn btn-muted" onClick={() => setCurrentPage("sellerDashboard")}>
              Seller Dashboard
            </button>
          ) : (
            <button className="btn btn-muted" onClick={() => setCurrentPage("serviceSelection")}>
              List Business
            </button>
          )}
          {role === "admin" && (
            <button className="btn btn-muted" onClick={() => setCurrentPage("adminDashboard")}>
              Admin Dashboard
            </button>
          )}
          {role === "user" && (
            <button className="btn btn-muted" onClick={() => setCurrentPage("myCoupons")}>
              My Coupons
            </button>
          )}
          {userName ? (
            <button
              className="btn btn-muted"
              onClick={() => {
                localStorage.clear();
                setCurrentPage("loginChoice");
              }}
            >
              Logout
            </button>
          ) : (
            <>
              <button className="btn btn-muted" onClick={() => setCurrentPage("loginChoice")}>
                Login
              </button>
              <button className="btn btn-primary" onClick={() => setCurrentPage("register")}>
                Register
              </button>
            </>
          )}
        </nav>
      </header>

      <section className="hero panel">
        <div className="orb orb-cyan" />
        <div className="orb orb-purple" />
        <div>
          <p className="eyebrow">Surat deals near you</p>
          <h1>Browse approved local offers using Surat area filters and seller business categories.</h1>
          <p className="muted">Deals shown here come from approved seller submissions and real seller-provided offer data.</p>
        </div>
        <img src="/dealnow-hero.jpg" alt="Surat deals" className="hero-image" />
      </section>

      <section className="bento-grid">
        <article className="bento-card">
          <p className="eyebrow">Live Deals</p>
          <h3>{deals.length}</h3>
          <p className="muted">Approved offers visible to customers</p>
        </article>
        <article className="bento-card">
          <p className="eyebrow">Featured</p>
          <h3>{featuredCount}</h3>
          <p className="muted">Featured seller offers right now</p>
        </article>
        <article className="bento-card">
          <p className="eyebrow">Avg Discount</p>
          <h3>{avgDiscount}%</h3>
          <p className="muted">Average discount across visible deals</p>
        </article>
        <article className="bento-card">
          <p className="eyebrow">City</p>
          <h3>Surat</h3>
          <p className="muted">Location filters only use Surat areas</p>
        </article>
        <article className="bento-card">
          <p className="eyebrow">Approved Services</p>
          <h3>{businesses.length}</h3>
          <p className="muted">Approved businesses feeding customer deals</p>
        </article>
      </section>

      <section className="filters panel">
        <input
          type="text"
          placeholder="Search brand, deal, or Surat area"
          value={filters.search}
          onChange={(e) => updateFilter("search", e.target.value)}
          className="input"
        />
        <select className="select" value={filters.area} onChange={(e) => updateFilter("area", e.target.value)}>
          {["all", ...SURAT_AREAS].map((area) => (
            <option key={area} value={area}>
              {formatArea(area)}
            </option>
          ))}
        </select>
        <select className="select" value={filters.sort} onChange={(e) => updateFilter("sort", e.target.value)}>
          {sortOptions.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </section>

      <section className="chips-wrap">
        {categories.map((category) => (
          <button
            key={category.value}
            className={`chip ${filters.category === category.value ? "chip-active" : ""}`}
            onClick={() => updateFilter("category", category.value)}
          >
            {category.label}
          </button>
        ))}
      </section>

      <section className="panel">
        <h2>Active Categories</h2>
        <div className="category-grid">
          {categoryCounts.map((category) => (
            <button
              key={category.value}
              className={`category-stat-card ${filters.category === category.value ? "category-stat-card-active" : ""}`}
              onClick={() => updateFilter("category", category.value)}
            >
              <p className="category-stat-title">{category.label}</p>
              <p className="category-stat-count">{category.count} active deals</p>
            </button>
          ))}
        </div>
      </section>

      {featuredDeals.length > 0 && (
        <section>
          <h2>Featured Brands</h2>
          <div className="featured-grid">
            {featuredDeals.map((deal) => (
              <article key={deal._id} className="mini-card">
                <img src={deal.imageUrl} alt={deal.title} />
                <div>
                  <h3>{deal.brandName}</h3>
                  <p className="muted">{deal.area}, Surat</p>
                </div>
              </article>
            ))}
          </div>
        </section>
      )}

      <section>
        <h2>Latest Deals</h2>
        {loading && <div className="panel">Loading deals...</div>}
        {error && <div className="panel error">{error}</div>}
        {!loading && !error && deals.length === 0 && <div className="panel">No deals found for selected filters.</div>}

        <div className="deal-grid">
          {deals.map((deal) => (
            <article key={deal._id} className="deal-card">
              <img src={deal.imageUrl} alt={deal.title} />
              <div className="deal-content">
                <div className="deal-top">
                  <span className="chip">{prettyCategory(deal.category)}</span>
                  <span className="discount-tag">{deal.discountPercent}% OFF</span>
                </div>
                <h3>{deal.title}</h3>
                <p className="muted">{deal.brandName} | {deal.area}, Surat</p>
                <p>{deal.shortDescription}</p>
                <div className="price-row">
                  <span className="price-main">Rs. {deal.dealPrice}</span>
                  <span className="price-cut">Rs. {deal.originalPrice}</span>
                </div>
                <button className="btn btn-primary full" onClick={() => onOpenDeal(deal._id)}>
                  View Deal
                </button>
              </div>
            </article>
          ))}
        </div>
      </section>

      <footer className="footer-panel">
        <div>
          <h3>About DealNow</h3>
          <p className="muted">DealNow helps Surat users discover approved real offers from local sellers.</p>
        </div>
        <div className="footer-links">
          <a href="mailto:hello@dealnow.com" target="_blank" rel="noreferrer">Gmail</a>
          <a href="https://www.instagram.com/" target="_blank" rel="noreferrer">Instagram</a>
          <a href="https://www.facebook.com/" target="_blank" rel="noreferrer">Facebook</a>
        </div>
      </footer>
    </div>
  );
};

export default CustomerHomeSurat;
