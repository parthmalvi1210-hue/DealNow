const LoginChoice = ({ setCurrentPage }) => {
  return (
    <div className="page-shell centered">
      <div className="panel auth-card">
        <p className="eyebrow">DealNow Access</p>
        <h1>Choose your login</h1>
        <p className="muted">Use separate sign in for customer, seller, and admin accounts.</p>

        <button className="btn btn-primary full" type="button" onClick={() => setCurrentPage("loginUser")}>
          Customer Login
        </button>
        <button className="btn btn-secondary full" type="button" onClick={() => setCurrentPage("loginSeller")}>
          Seller Login
        </button>
        <button className="btn btn-muted full" type="button" onClick={() => setCurrentPage("loginAdmin")}>
          Admin Login
        </button>

        <button className="btn btn-muted full" type="button" onClick={() => setCurrentPage("register")}>
          Create account
        </button>
        <button className="btn btn-muted full" type="button" onClick={() => setCurrentPage("customerHome")}>
          Back to deals
        </button>
      </div>
    </div>
  );
};

export default LoginChoice;
