import { useMemo, useState } from "react";
import Register from "./Register";
import Login from "./Login";
import LoginChoice from "./LoginChoice";
import ChangePassword from "./ChangePassword";
import CustomerHome from "./CustomerHomeSurat";
import ServiceSelection from "./ServiceSelection";
import DealDetail from "./DealDetail";
import SellerDashboard from "./SellerDashboard";
import AdminDashboard from "./AdminDashboard";
import MyCoupons from "./MyCoupons";

function App() {
  const initialPage = useMemo(() => {
    const token = localStorage.getItem("token");
    const role = localStorage.getItem("role");
    if (token && role === "seller") return "sellerDashboard";
    if (token && role === "admin") return "adminDashboard";
    if (token && role === "user") return "customerHome";
    return "customerHome";
  }, []);

  const [currentPage, setCurrentPage] = useState(initialPage);
  const [selectedDealId, setSelectedDealId] = useState(null);

  const goToHome = () => {
    setCurrentPage("customerHome");
    setSelectedDealId(null);
  };

  if (currentPage === "register") {
    return <Register setCurrentPage={setCurrentPage} />;
  }

  if (currentPage === "login" || currentPage === "loginChoice") {
    return <LoginChoice setCurrentPage={setCurrentPage} />;
  }

  if (currentPage === "loginUser") {
    return <Login setCurrentPage={setCurrentPage} fixedRole="user" />;
  }

  if (currentPage === "loginSeller") {
    return <Login setCurrentPage={setCurrentPage} fixedRole="seller" />;
  }

  if (currentPage === "loginAdmin") {
    return <Login setCurrentPage={setCurrentPage} fixedRole="admin" />;
  }

  if (currentPage === "changePassword") {
    return <ChangePassword setCurrentPage={setCurrentPage} />;
  }

  if (currentPage === "serviceSelection") {
    return <ServiceSelection setCurrentPage={setCurrentPage} />;
  }

  if (currentPage === "sellerDashboard") {
    return <SellerDashboard setCurrentPage={setCurrentPage} />;
  }

  if (currentPage === "adminDashboard") {
    return <AdminDashboard setCurrentPage={setCurrentPage} />;
  }

  if (currentPage === "myCoupons") {
    return <MyCoupons setCurrentPage={setCurrentPage} />;
  }

  if (currentPage === "dealDetail" && selectedDealId) {
    return (
      <DealDetail
        dealId={selectedDealId}
        setCurrentPage={setCurrentPage}
        goToHome={goToHome}
      />
    );
  }

  return (
    <CustomerHome
      setCurrentPage={setCurrentPage}
      onOpenDeal={(id) => {
        setSelectedDealId(id);
        setCurrentPage("dealDetail");
      }}
    />
  );
}

export default App;
