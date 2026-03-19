import { useEffect, useMemo, useState } from "react";
import api from "./api";

const categories = [
  { label: "All", value: "all", icon: "✨" },
  { label: "Restaurant", value: "restaurant", icon: "🍽" },
  { label: "Fashion", value: "fashion", icon: "👗" },
  { label: "Salon", value: "salon", icon: "💇" },
  { label: "Spa", value: "spa", icon: "🧖" },
  { label: "Fitness", value: "fitness", icon: "🏋" },
  { label: "Entertainment", value: "entertainment", icon: "🎬" },
  { label: "Hotel", value: "hotel", icon: "🏨" }
];

const sortOptions = [
  { label: "Featured", value: "featured" },
  { label: "Highest Discount", value: "discount" },
  { label: "Price: Low to High", value: "price_low" },
  { label: "Price: High to Low", value: "price_high" },
  { label: "Top Rated", value: "rating" }
];

const cities = ["all", "Surat", "Ahmedabad", "Vadodara", "Rajkot"];

const formatCity = (cityValue) => (cityValue === "all" ? "All Cities" : cityValue);

const CustomerHome = ({ setCurrentPage, onOpenDeal }) => {
  const [deals, setDeals] = useState([]);
  const [businesses, setBusinesses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [filters, setFilters] = useState({
    city: "all",
    category: "all",
    sort: "featured",
    search: ""
  });

  const userName = localStorage.getItem("name");
  const role = localStorage.getItem("role");

  useEffect(() => {
    document.title = "DealNow | Local Deals";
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

        if (filters.city !== "all") {
          params.city = filters.city;
        }

        const [dealsResponse, businessesResponse] = await Promise.all([
          api.get("/deals", { params }),
          api.get("/businesses")
        ]);

        setDeals(dealsResponse.data.deals || []);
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
  const activeCities = useMemo(() => new Set(deals.map((deal) => deal.city)).size, [deals]);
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
  const approvedBusinessCount = businesses.length;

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
          <p className="eyebrow">Deals near you</p>
          <h1>Discover top offers on dining, shopping, wellness and more.</h1>
          <p className="muted">
            City-first marketplace inspired by Dealwala style experience with verified local brands.
          </p>
        </div>
        <img src="/dealnow-hero.jpg" alt="Local offers" className="hero-image" />
      </section>

      <section className="bento-grid">
        <article className="bento-card">
          <p className="eyebrow">Live Deals</p>
          <h3>{deals.length}</h3>
          <p className="muted">Active listings across local businesses</p>
        </article>
        <article className="bento-card">
          <p className="eyebrow">Featured</p>
          <h3>{featuredCount}</h3>
          <p className="muted">Premium highlighted offers right now</p>
        </article>
        <article className="bento-card">
          <p className="eyebrow">Avg Discount</p>
          <h3>{avgDiscount}%</h3>
          <p className="muted">Marketplace-wide discount intensity</p>
        </article>
        <article className="bento-card">
          <p className="eyebrow">Cities</p>
          <h3>{activeCities}</h3>
          <p className="muted">Live urban coverage in your network</p>
        </article>
        <article className="bento-card">
          <p className="eyebrow">Approved Services</p>
          <h3>{approvedBusinessCount}</h3>
          <p className="muted">Businesses approved by admin and visible to customers</p>
        </article>
      </section>

      <section className="filters panel">
        <input
          type="text"
          placeholder="Search brand, deal, or location"
          value={filters.search}
          onChange={(e) => updateFilter("search", e.target.value)}
          className="input"
        />
        <select className="select" value={filters.city} onChange={(e) => updateFilter("city", e.target.value)}>
          {cities.map((city) => (
            <option key={city} value={city}>
              {formatCity(city)}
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
            {category.icon} {category.label}
          </button>
        ))}
      </section>

      <section className="panel">
        <h2>✦ Active Categories</h2>
        <div className="category-grid">
          {categoryCounts.map((category) => (
            <button
              key={category.value}
              className={`category-stat-card ${filters.category === category.value ? "category-stat-card-active" : ""}`}
              onClick={() => updateFilter("category", category.value)}
            >
              <p className="category-stat-title">{category.icon} {category.label}</p>
              <p className="category-stat-count">{category.count} active deals</p>
            </button>
          ))}
        </div>
      </section>

      {featuredDeals.length > 0 && (
        <section>
          <h2>✧ Featured Brands</h2>
          <div className="featured-grid">
            {featuredDeals.map((deal) => (
              <article key={deal._id} className="mini-card">
                <img src={deal.imageUrl} alt={deal.title} />
                <div>
                  <h3>{deal.brandName}</h3>
                  <p className="muted">{deal.area}, {deal.city}</p>
                </div>
              </article>
            ))}
          </div>
        </section>
      )}

      <section>
        <h2>⚡ Latest Deals</h2>
        {loading && <div className="panel">Loading deals...</div>}
        {error && <div className="panel error">{error}</div>}
        {!loading && !error && deals.length === 0 && <div className="panel">No deals found for selected filters.</div>}

        <div className="deal-grid">
          {deals.map((deal) => (
            <article key={deal._id} className="deal-card">
              <img src={deal.imageUrl} alt={deal.title} />
              <div className="deal-content">
                <div className="deal-top">
                  <span className="chip">{deal.category}</span>
                  <span className="discount-tag">{deal.discountPercent}% OFF</span>
                </div>
                <h3>{deal.title}</h3>
                <p className="muted">{deal.brandName} | {deal.area}</p>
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
          <p className="muted">
            DealNow helps local users discover trusted restaurants, fashion stores, salons, spas, hotels, and more with real discounts.
          </p>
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

export default CustomerHome;
