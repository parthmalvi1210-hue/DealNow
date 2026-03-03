const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const User = require("../models/user");
const { Login, CustomerLogin, BusinessLogin, AdminLogin } = require("../models/login");
const { validateEmail, validatePassword } = require("../utils/validation");
const ServiceSelection = require("../models/serviceSelection"); 

const router = express.Router();

// REGISTER
router.post("/register", async (req, res) => {
  try {
    const { name, email, password, role } = req.body;

    if (!validateEmail(email)) {
      return res.status(400).json({ message: "Invalid email format" });
    }

    if (!validatePassword(password)) {
      return res.status(400).json({ message: "Password must be 12+ characters OR contain letters + symbols (min 6 chars)" });
    }

    const existingUser = await User.findOne({ email, role });
    if (existingUser) {
      return res.status(400).json({ message: `User with this email already registered as ${role}` });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const newUser = new User({
      name,
      email,
      password: hashedPassword,
      role
    });

    await newUser.save();
    console.log("✓ New user registered:", email);

    res.status(201).json({ message: "User registered successfully" });

  } catch (error) {
    console.error("Registration error:", error);
    res.status(500).json({ message: "Server error during registration" });
  }
});

// SUBMIT SERVICE SELECTION (BUSINESS DETAILS)
router.post("/service-selection", async (req, res) => {
  try {
    console.log("📥 Received Service Selection Data:", req.body);
    const { userEmail, companyName, companyType, ownerName, ownerEmail } = req.body;

    if (!userEmail || !companyName || !companyType || !ownerName || !ownerEmail) {
      return res.status(400).json({ message: "All fields are required" });
    }

    if (!validateEmail(ownerEmail)) {
      return res.status(400).json({ message: "Invalid owner email format" });
    }

    const existingProfile = await ServiceSelection.findOne({ userEmail });
    if (existingProfile) {
      return res.status(400).json({ message: "Business details already submitted for this account" });
    }

    const newService = new ServiceSelection({
      userEmail,
      companyName,
      companyType,
      ownerName,
      ownerEmail,
      status: 'pending'
    });

    await newService.save();
    console.log("✅ SUCCESSFULLY SAVED TO MONGODB:", newService.companyName);

    res.status(201).json({ message: "Business details submitted successfully for review" });

  } catch (error) {
    console.error("❌ Service selection error inside backend:", error);
    res.status(500).json({ message: "Server error while saving business details" });
  }
});

// LOGIN
router.post("/login", async (req, res) => {
  try {
    const { email, password, role } = req.body;

    if (!email || !password || !role) {
      return res.status(400).json({ message: "Email, password, and role are required" });
    }

    if (!validateEmail(email)) {
      return res.status(400).json({ message: "Invalid email format" });
    }

    const user = await User.findOne({ email });
    if (!user) {
      return res.status(400).json({ message: "Invalid email or user not registered" });
    }

    if (user.role !== role) {
      return res.status(400).json({ message: `Invalid role. This account is registered as ${user.role}` });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(400).json({ message: "Invalid password" });
    }

    const token = jwt.sign(
      { id: user._id, email: user.email, role: user.role },
      "secretKey",
      { expiresIn: "1d" }
    );

    let loginRecord;
    if (user.role === "user") {
      loginRecord = new CustomerLogin({ userId: user._id, email: user.email, role: user.role, ipAddress: req.ip, userAgent: req.get('user-agent') });
    } else if (user.role === "seller") {
      loginRecord = new BusinessLogin({ userId: user._id, email: user.email, role: user.role, ipAddress: req.ip, userAgent: req.get('user-agent') });
    } else if (user.role === "admin") {
      loginRecord = new AdminLogin({ userId: user._id, email: user.email, role: user.role, ipAddress: req.ip, userAgent: req.get('user-agent') });
    }

    await loginRecord.save();

    res.json({
      message: "Login successful",
      token,
      role: user.role,
      name: user.name
    });

  } catch (error) {
    console.error("Login error:", error);
    res.status(500).json({ message: "Server error during login" });
  }
});

// CHANGE PASSWORD
router.post("/change-password", async (req, res) => {
  try {
    const { email, previousPassword, newPassword } = req.body;

    if (!email || !previousPassword || !newPassword) {
      return res.status(400).json({ message: "All fields are required" });
    }

    if (!validateEmail(email)) {
      return res.status(400).json({ message: "Invalid email format" });
    }

    if (!validatePassword(newPassword)) {
      return res.status(400).json({ message: "Password must be 12+ characters OR contain letters + symbols (min 6 chars)" });
    }

    const user = await User.findOne({ email });
    if (!user) {
      return res.status(400).json({ message: "User not found" });
    }

    const isPasswordMatch = await bcrypt.compare(previousPassword, user.password);
    if (!isPasswordMatch) {
      return res.status(401).json({ message: "Previous password is incorrect" });
    }

    const isSamePassword = await bcrypt.compare(newPassword, user.password);
    if (isSamePassword) {
      return res.status(400).json({ message: "New password cannot be the same as previous password" });
    }

    const hashedPassword = await bcrypt.hash(newPassword, 10);
    user.password = hashedPassword;
    await user.save();

    res.json({ message: "Password changed successfully" });

  } catch (error) {
    console.error("Change password error:", error);
    res.status(500).json({ message: "Server error during password change" });
  }
});

// VERIFY EMAIL EXISTS
router.post("/verify-email", async (req, res) => {
  try {
    const { email } = req.body;

    if (!email || !validateEmail(email)) {
      return res.status(400).json({ message: "Invalid email format" });
    }

    const user = await User.findOne({ email });
    if (!user) {
      return res.status(404).json({ message: "Email not found" });
    }

    res.json({ message: "Email verified", exists: true, name: user.name });

  } catch (error) {
    console.error("Email verification error:", error);
    res.status(500).json({ message: "Server error during email verification" });
  }
});

module.exports = router;