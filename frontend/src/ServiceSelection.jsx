import { useState } from "react";
import api from "./api";
import { validateEmail } from "./utils/validation";

const ServiceSelection = ({ setCurrentPage }) => {
  const [formData, setFormData] = useState({
    companyName: "",
    companyType: "restaurant",
    ownerName: "",
    ownerEmail: ""
  });
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setMessage("");

    const userEmail = localStorage.getItem("pendingBusinessEmail");
    if (!userEmail) {
      setError("Business registration email missing. Please register again.");
      return;
    }
    if (!validateEmail(formData.ownerEmail)) {
      setError("Enter a valid owner email.");
      return;
    }

    try {
      setLoading(true);
      await api.post("/service-selection", { ...formData, userEmail });
      setMessage("Business profile submitted for review.");
      localStorage.removeItem("pendingBusinessEmail");
      setTimeout(() => setCurrentPage("login"), 900);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to submit business details.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="page-shell centered">
      <form className="panel auth-card" onSubmit={handleSubmit}>
        <h1>Business onboarding</h1>
        <p className="muted">Submit your store profile to start publishing deals.</p>

        <input
          className="input"
          type="text"
          placeholder="Company name"
          value={formData.companyName}
          onChange={(e) => setFormData((prev) => ({ ...prev, companyName: e.target.value }))}
          required
        />
        <select
          className="select"
          value={formData.companyType}
          onChange={(e) => setFormData((prev) => ({ ...prev, companyType: e.target.value }))}
        >
          <option value="restaurant">Restaurant</option>
          <option value="hotel">Hotel</option>
          <option value="cafe">Cafe</option>
          <option value="salon">Salon</option>
          <option value="spa">Spa</option>
          <option value="fashion_shop">Fashion Shop</option>
        </select>
        <input
          className="input"
          type="text"
          placeholder="Owner name"
          value={formData.ownerName}
          onChange={(e) => setFormData((prev) => ({ ...prev, ownerName: e.target.value }))}
          required
        />
        <input
          className="input"
          type="email"
          placeholder="Owner email"
          value={formData.ownerEmail}
          onChange={(e) => setFormData((prev) => ({ ...prev, ownerEmail: e.target.value }))}
          required
        />

        {error && <p className="error">{error}</p>}
        {message && <p className="success">{message}</p>}

        <button className="btn btn-primary full" type="submit" disabled={loading}>
          {loading ? "Submitting..." : "Submit for approval"}
        </button>
        <button className="btn btn-muted full" type="button" onClick={() => setCurrentPage("customerHome")}>
          Back to deals
        </button>
      </form>
    </div>
  );
};

export default ServiceSelection;
