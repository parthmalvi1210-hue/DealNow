const mongoose = require("mongoose");

const loginSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true
  },
  email: {
    type: String,
    required: true
  },
  role: {
    type: String,
    enum: ["user", "seller", "admin"],
    required: true
  },
  loginTime: {
    type: Date,
    default: Date.now
  },
  ipAddress: {
    type: String
  },
  userAgent: {
    type: String
  }
});

// Create separate collections for each role
const CustomerLogin = mongoose.model("CustomerLogin", loginSchema, "logins_customer");
const BusinessLogin = mongoose.model("BusinessLogin", loginSchema, "logins_business");
const AdminLogin = mongoose.model("AdminLogin", loginSchema, "logins_admin");

// Generic Login model for backward compatibility
const Login = mongoose.model("Login", loginSchema);

module.exports = {
  Login,
  CustomerLogin,
  BusinessLogin,
  AdminLogin
};
