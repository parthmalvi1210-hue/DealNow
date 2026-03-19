import { useState } from "react";
import api from "./api";
import { validateEmail } from "./utils/validation";

const roleLabels = {
  user: "Customer",
  seller: "Seller",
  admin: "Admin"
};

const Login = ({ setCurrentPage, fixedRole = "user" }) => {
  const [formData, setFormData] = useState({
    email: "",
    password: "",
    role: fixedRole
  });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!validateEmail(formData.email)) {
      setError("Enter a valid email address.");
      return;
    }

    try {
      setLoading(true);
      const response = await api.post("/login", formData);
      localStorage.setItem("token", response.data.token);
      localStorage.setItem("role", response.data.role);
      localStorage.setItem("name", response.data.name);
      localStorage.setItem("email", formData.email);

      if (response.data.role === "seller") {
        setCurrentPage("sellerDashboard");
      } else if (response.data.role === "admin") {
        setCurrentPage("adminDashboard");
      } else {
        setCurrentPage("customerHome");
      }
    } catch (err) {
      setError(err.response?.data?.message || "Login failed.");
    } finally {
      setLoading(false);
    }
  };

  const roleLabel = roleLabels[fixedRole] || "User";

  return (
    <div className="page-shell centered">
      <form className="panel auth-card" onSubmit={handleSubmit}>
        <p className="eyebrow">{roleLabel} Portal</p>
        <h1>{roleLabel} Login</h1>
        <p className="muted">Access your account with role-specific sign in.</p>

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
        <input className="input" value={roleLabel} readOnly />

        {error && <p className="error">{error}</p>}

        <button className="btn btn-primary full" type="submit" disabled={loading}>
          {loading ? "Signing in..." : "Login"}
        </button>
        <button className="btn btn-muted full" type="button" onClick={() => setCurrentPage("register")}>
          Create account
        </button>
        <button className="btn btn-muted full" type="button" onClick={() => setCurrentPage("changePassword")}>
          Change password
        </button>
        <button className="btn btn-muted full" type="button" onClick={() => setCurrentPage("loginChoice")}>
          Switch login type
        </button>
      </form>
    </div>
  );
};

export default Login;
