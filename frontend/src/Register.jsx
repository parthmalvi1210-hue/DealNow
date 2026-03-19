import { useState } from "react";
import api from "./api";
import { getPasswordErrorMessage, validateEmail, validatePassword } from "./utils/validation";

const Register = ({ setCurrentPage }) => {
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    password: "",
    role: "user"
  });
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setMessage("");

    if (!validateEmail(formData.email)) {
      setError("Enter a valid email address.");
      return;
    }

    if (!validatePassword(formData.password)) {
      setError(getPasswordErrorMessage(formData.password));
      return;
    }

    try {
      setLoading(true);
      await api.post("/register", formData);
      localStorage.setItem("pendingBusinessEmail", formData.email);
      setMessage("Account created successfully.");

      if (formData.role === "seller") {
        setTimeout(() => setCurrentPage("serviceSelection"), 400);
      } else {
        setTimeout(() => setCurrentPage("loginChoice"), 900);
      }
    } catch (err) {
      setError(err.response?.data?.message || "Registration failed.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="page-shell centered">
      <form className="panel auth-card" onSubmit={handleSubmit}>
        <h1>Create account</h1>
        <p className="muted">Join DealNow to unlock local discounts.</p>

        <input
          className="input"
          type="text"
          placeholder="Full name"
          value={formData.name}
          onChange={(e) => setFormData((prev) => ({ ...prev, name: e.target.value }))}
          required
        />
        <input
          className="input"
          type="email"
          placeholder="Email"
          value={formData.email}
          onChange={(e) => setFormData((prev) => ({ ...prev, email: e.target.value }))}
          required
        />
        <input
          className="input"
          type="password"
          placeholder="Password"
          value={formData.password}
          onChange={(e) => setFormData((prev) => ({ ...prev, password: e.target.value }))}
          required
        />
        <select
          className="select"
          value={formData.role}
          onChange={(e) => setFormData((prev) => ({ ...prev, role: e.target.value }))}
        >
          <option value="user">Customer</option>
          <option value="seller">Business Owner</option>
          <option value="admin">Admin</option>
        </select>

        {error && <p className="error">{error}</p>}
        {message && <p className="success">{message}</p>}

        <button className="btn btn-primary full" type="submit" disabled={loading}>
          {loading ? "Creating..." : "Register"}
        </button>
        <button className="btn btn-muted full" type="button" onClick={() => setCurrentPage("loginChoice")}>
          Already have an account
        </button>
        <button className="btn btn-muted full" type="button" onClick={() => setCurrentPage("customerHome")}>
          Back to deals
        </button>
      </form>
    </div>
  );
};

export default Register;
