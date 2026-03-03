import { useEffect, useMemo, useState } from "react";
import api from "./api";

const categories = [
  { label: "All", value: "all" },
  { label: "Restaurant", value: "restaurant" },
  { label: "Fashion", value: "fashion" },
  { label: "Salon", value: "salon" },
  { label: "Spa", value: "spa" },
  { label: "Fitness", value: "fitness" },
  { label: "Hotel", value: "hotel" }
];

const sortOptions = [
  { label: "Featured", value: "featured" },
  { label: "Highest Discount", value: "discount" },
  { label: "Price: Low to High", value: "price_low" },
  { label: "Price: High to Low", value: "price_high" },
  { label: "Top Rated", value: "rating" }
];

const cities = ["Surat", "Ahmedabad", "Vadodara", "Rajkot"];

const CustomerHome = ({ setCurrentPage, onOpenDeal }) => {
  const [deals, setDeals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [filters, setFilters] = useState({
    city: "Surat",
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
        const response = await api.get("/deals", { params: filters });
        setDeals(response.data.deals || []);

        if ((response.data.deals || []).length === 0 && filters.city === "Surat" && filters.category === "all") {
          await api.post("/deals/seed");
          const seeded = await api.get("/deals", { params: filters });
          setDeals(seeded.data.deals || []);
        }
      } catch (err) {
        setError(err.response?.data?.message || "Unable to fetch deals.");
      } finally {
        setLoading(false);
      }
    };

    loadDeals();
  }, [filters]);

  const featuredDeals = useMemo(() => deals.filter((deal) => deal.isFeatured).slice(0, 4), [deals]);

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
                setCurrentPage("login");
              }}
            >
              Logout
            </button>
          ) : (
            <>
              <button className="btn btn-muted" onClick={() => setCurrentPage("login")}>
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
        <div>
          <p className="eyebrow">Deals near you</p>
          <h1>Discover top offers on dining, shopping, wellness and more.</h1>
          <p className="muted">
            City-first marketplace inspired by Dealwala style experience with verified local brands.
          </p>
        </div>
        <img src="/dealnow-hero.jpg" alt="Local offers" className="hero-image" />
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
              {city}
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

      {featuredDeals.length > 0 && (
        <section>
          <h2>Featured Brands</h2>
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
    </div>
  );
};

export default CustomerHome;
