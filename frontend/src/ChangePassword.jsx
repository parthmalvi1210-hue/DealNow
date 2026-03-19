import { useState } from "react";
import api from "./api";
import { getPasswordErrorMessage, validateEmail, validatePassword } from "./utils/validation";

const ChangePassword = ({ setCurrentPage }) => {
  const [formData, setFormData] = useState({
    email: localStorage.getItem("email") || "",
    previousPassword: "",
    newPassword: "",
    confirmPassword: ""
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
    if (formData.newPassword !== formData.confirmPassword) {
      setError("New password and confirm password do not match.");
      return;
    }
    if (!validatePassword(formData.newPassword)) {
      setError(getPasswordErrorMessage(formData.newPassword));
      return;
    }

    try {
      setLoading(true);
      await api.post("/change-password", {
        email: formData.email,
        previousPassword: formData.previousPassword,
        newPassword: formData.newPassword
      });
      setMessage("Password updated. Please login again.");
      setTimeout(() => setCurrentPage("loginChoice"), 800);
    } catch (err) {
      setError(err.response?.data?.message || "Unable to update password.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="page-shell centered">
      <form className="panel auth-card" onSubmit={handleSubmit}>
        <h1>Change password</h1>
        <p className="muted">Use your current password to set a new one.</p>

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
          placeholder="Current password"
          value={formData.previousPassword}
          onChange={(e) => setFormData((prev) => ({ ...prev, previousPassword: e.target.value }))}
          required
        />
        <input
          className="input"
          type="password"
          placeholder="New password"
          value={formData.newPassword}
          onChange={(e) => setFormData((prev) => ({ ...prev, newPassword: e.target.value }))}
          required
        />
        <input
          className="input"
          type="password"
          placeholder="Confirm new password"
          value={formData.confirmPassword}
          onChange={(e) => setFormData((prev) => ({ ...prev, confirmPassword: e.target.value }))}
          required
        />

        {error && <p className="error">{error}</p>}
        {message && <p className="success">{message}</p>}

        <button className="btn btn-primary full" type="submit" disabled={loading}>
          {loading ? "Updating..." : "Update password"}
        </button>
        <button className="btn btn-muted full" type="button" onClick={() => setCurrentPage("loginChoice")}>
          Back to login
        </button>
      </form>
    </div>
  );
};

export default ChangePassword;
