const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const User = require("../models/user");
const { Login, CustomerLogin, BusinessLogin, AdminLogin } = require("../models/login");
const { validateEmail, validatePassword } = require("../utils/validation");
const ServiceSelection = require("../models/serviceSelection"); 
const Deal = require("../models/deal");
const CouponClaim = require("../models/couponClaim");

const router = express.Router();
const JWT_SECRET = "secretKey";

const authRequired = (req, res, next) => {
  try {
    const authHeader = req.headers.authorization || "";
    const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7) : null;

    if (!token) {
      return res.status(401).json({ message: "Missing authorization token" });
    }

    const decoded = jwt.verify(token, JWT_SECRET);
    req.user = decoded;
    return next();
  } catch (error) {
    return res.status(401).json({ message: "Invalid or expired token" });
  }
};

const roleRequired = (roles) => (req, res, next) => {
  if (!req.user || !roles.includes(req.user.role)) {
    return res.status(403).json({ message: "Access denied for this role" });
  }
  return next();
};

const randomCouponCode = (dealTitle) => {
  const prefix = (dealTitle || "DEAL")
    .replace(/[^a-zA-Z0-9]/g, "")
    .toUpperCase()
    .slice(0, 4) || "DEAL";
  const random = Math.random().toString(36).slice(2, 8).toUpperCase();
  return `${prefix}-${random}`;
};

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
      JWT_SECRET,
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

router.get("/me", authRequired, async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select("name email role");
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    res.json(user);
  } catch (error) {
    console.error("Profile fetch error:", error);
    res.status(500).json({ message: "Unable to fetch profile" });
  }
});

// DEAL LISTING
router.get("/deals", async (req, res) => {
  try {
    const { city, category, search, sort = "featured" } = req.query;

    const query = { status: "active" };

    if (city) {
      query.city = new RegExp(`^${city}$`, "i");
    }

    if (category && category !== "all") {
      query.category = category;
    }

    if (search) {
      query.$or = [
        { title: { $regex: search, $options: "i" } },
        { brandName: { $regex: search, $options: "i" } },
        { area: { $regex: search, $options: "i" } }
      ];
    }

    let sortBy = { isFeatured: -1, createdAt: -1 };

    if (sort === "price_low") sortBy = { dealPrice: 1 };
    if (sort === "price_high") sortBy = { dealPrice: -1 };
    if (sort === "discount") sortBy = { discountPercent: -1, isFeatured: -1 };
    if (sort === "rating") sortBy = { rating: -1, totalReviews: -1 };

    const deals = await Deal.find(query).sort(sortBy).limit(200);

    res.json({ count: deals.length, deals });
  } catch (error) {
    console.error("Deal listing error:", error);
    res.status(500).json({ message: "Server error while fetching deals" });
  }
});

// DEAL DETAIL
router.get("/deal/:id", async (req, res) => {
  try {
    const deal = await Deal.findById(req.params.id);
    if (!deal || deal.status !== "active") {
      return res.status(404).json({ message: "Deal not found" });
    }

    res.json(deal);
  } catch (error) {
    console.error("Deal detail error:", error);
    res.status(500).json({ message: "Server error while fetching deal detail" });
  }
});

// REDEEM COUPON (USER)
router.post("/deal/:id/redeem", authRequired, roleRequired(["user"]), async (req, res) => {
  try {
    const deal = await Deal.findById(req.params.id);
    if (!deal || deal.status !== "active") {
      return res.status(404).json({ message: "Deal not found" });
    }

    const now = new Date();
    if (new Date(deal.validTill) < now) {
      return res.status(400).json({ message: "This deal is expired" });
    }

    const existing = await CouponClaim.findOne({
      userId: req.user.id,
      dealId: deal._id,
      status: "active",
      expiresAt: { $gt: now }
    });

    if (existing) {
      return res.json({
        message: "Coupon already redeemed",
        coupon: existing
      });
    }

    const coupon = await CouponClaim.create({
      userId: req.user.id,
      userEmail: req.user.email,
      dealId: deal._id,
      couponCode: randomCouponCode(deal.title),
      expiresAt: deal.validTill
    });

    res.status(201).json({
      message: "Coupon redeemed successfully",
      coupon
    });
  } catch (error) {
    console.error("Redeem error:", error);
    res.status(500).json({ message: "Failed to redeem coupon" });
  }
});

// USER COUPONS
router.get("/my-coupons", authRequired, roleRequired(["user"]), async (req, res) => {
  try {
    const now = new Date();
    await CouponClaim.updateMany(
      { userId: req.user.id, status: "active", expiresAt: { $lt: now } },
      { $set: { status: "expired" } }
    );

    const coupons = await CouponClaim.find({ userId: req.user.id })
      .sort({ createdAt: -1 })
      .populate("dealId", "title brandName city area imageUrl validTill");

    res.json({ count: coupons.length, coupons });
  } catch (error) {
    console.error("My coupon fetch error:", error);
    res.status(500).json({ message: "Unable to fetch coupons" });
  }
});

// SELLER DASHBOARD SUMMARY
router.get("/seller/dashboard", authRequired, roleRequired(["seller"]), async (req, res) => {
  try {
    const business = await ServiceSelection.findOne({ userEmail: req.user.email });
    const deals = await Deal.find({ createdBySellerEmail: req.user.email }).sort({ createdAt: -1 });

    res.json({
      business,
      dealsCount: deals.length,
      featuredCount: deals.filter((deal) => deal.isFeatured).length,
      deals
    });
  } catch (error) {
    console.error("Seller dashboard error:", error);
    res.status(500).json({ message: "Unable to load seller dashboard" });
  }
});

// SELLER CREATE DEAL
router.post("/seller/deals", authRequired, roleRequired(["seller"]), async (req, res) => {
  try {
    const business = await ServiceSelection.findOne({ userEmail: req.user.email });
    if (!business || business.status !== "approved") {
      return res.status(403).json({ message: "Business not approved by admin yet" });
    }

    const {
      title,
      category,
      city,
      area,
      originalPrice,
      dealPrice,
      shortDescription,
      imageUrl,
      highlights = []
    } = req.body;

    if (!title || !category || !city || !area || !originalPrice || !dealPrice || !shortDescription || !imageUrl) {
      return res.status(400).json({ message: "All required deal fields must be filled" });
    }

    const validTill = new Date();
    validTill.setDate(validTill.getDate() + 30);

    const created = await Deal.create({
      title,
      brandName: business.companyName,
      category,
      city,
      area,
      createdBySellerEmail: req.user.email,
      originalPrice,
      dealPrice,
      shortDescription,
      highlights,
      validTill,
      imageUrl,
      status: "active"
    });

    res.status(201).json({ message: "Deal created", deal: created });
  } catch (error) {
    console.error("Seller create deal error:", error);
    res.status(500).json({ message: "Unable to create deal" });
  }
});

// ADMIN: LIST BUSINESS SUBMISSIONS
router.get("/admin/service-selections", authRequired, roleRequired(["admin"]), async (req, res) => {
  try {
    const { status } = req.query;
    const query = {};
    if (status && ["pending", "approved", "rejected"].includes(status)) {
      query.status = status;
    }

    const submissions = await ServiceSelection.find(query).sort({ submittedAt: -1 });
    res.json({ count: submissions.length, submissions });
  } catch (error) {
    console.error("Admin list service selection error:", error);
    res.status(500).json({ message: "Unable to fetch service selections" });
  }
});

// ADMIN: UPDATE BUSINESS STATUS
router.patch("/admin/service-selections/:id", authRequired, roleRequired(["admin"]), async (req, res) => {
  try {
    const { status } = req.body;
    if (!["pending", "approved", "rejected"].includes(status)) {
      return res.status(400).json({ message: "Invalid status value" });
    }

    const updated = await ServiceSelection.findByIdAndUpdate(
      req.params.id,
      { status },
      { new: true }
    );

    if (!updated) {
      return res.status(404).json({ message: "Business submission not found" });
    }

    res.json({ message: "Business status updated", submission: updated });
  } catch (error) {
    console.error("Admin update status error:", error);
    res.status(500).json({ message: "Unable to update status" });
  }
});

// DEV SEED: create base sample deals if collection is empty
router.post("/deals/seed", async (_req, res) => {
  try {
    const existing = await Deal.countDocuments();
    if (existing > 0) {
      return res.json({ message: "Deals already seeded", count: existing });
    }

    const baseDate = new Date();
    baseDate.setDate(baseDate.getDate() + 30);

    const sampleDeals = [
      {
        title: "Unlimited Buffet Lunch",
        brandName: "Spice Nation",
        category: "restaurant",
        city: "Surat",
        area: "Adajan",
        originalPrice: 899,
        dealPrice: 449,
        rating: 4.4,
        totalReviews: 231,
        shortDescription: "Family buffet with 60+ veg and non-veg options.",
        highlights: ["Weekday valid", "Kids below 5 free", "Reservation recommended"],
        validTill: baseDate,
        imageUrl: "/restro.jpeg",
        isFeatured: true
      },
      {
        title: "Premium Haircut + Beard Styling",
        brandName: "Urban Trim Studio",
        category: "salon",
        city: "Surat",
        area: "Vesu",
        originalPrice: 799,
        dealPrice: 349,
        rating: 4.7,
        totalReviews: 142,
        shortDescription: "Get style consultation with premium grooming package.",
        highlights: ["Includes wash", "Weekend slots available", "Top stylists"],
        validTill: baseDate,
        imageUrl: "/salon.jpeg",
        isFeatured: true
      },
      {
        title: "Flat 55% Off on Ethnic Collection",
        brandName: "Rangoli Couture",
        category: "fashion",
        city: "Surat",
        area: "Ghod Dod Road",
        originalPrice: 5000,
        dealPrice: 2250,
        rating: 4.3,
        totalReviews: 89,
        shortDescription: "Fresh arrivals in wedding and festive wear.",
        highlights: ["New stock weekly", "Trial room available", "Alteration support"],
        validTill: baseDate,
        imageUrl: "/cloth.jpeg",
        isFeatured: true
      },
      {
        title: "Couple Spa Therapy 90 Minutes",
        brandName: "Aroma Wellness",
        category: "spa",
        city: "Surat",
        area: "Piplod",
        originalPrice: 3600,
        dealPrice: 1899,
        rating: 4.6,
        totalReviews: 64,
        shortDescription: "Deep tissue and aroma session with steam access.",
        highlights: ["Private suite", "Professional therapists", "Hygienic setup"],
        validTill: baseDate,
        imageUrl: "/dealnow-hero.jpg"
      },
      {
        title: "One Month Gym Membership",
        brandName: "CoreFit Arena",
        category: "fitness",
        city: "Surat",
        area: "Pal",
        originalPrice: 2200,
        dealPrice: 1199,
        rating: 4.1,
        totalReviews: 117,
        shortDescription: "Strength and cardio access with trainer induction.",
        highlights: ["6 AM to 11 PM", "Separate cardio floor", "Locker facility"],
        validTill: baseDate,
        imageUrl: "/surat.png"
      },
      {
        title: "Weekend Stay with Breakfast",
        brandName: "Hotel Riverfront",
        category: "hotel",
        city: "Surat",
        area: "Dumas Road",
        originalPrice: 6200,
        dealPrice: 3599,
        rating: 4.5,
        totalReviews: 156,
        shortDescription: "Deluxe room stay with buffet breakfast for two.",
        highlights: ["Free Wi-Fi", "Late checkout", "Pool access"],
        validTill: baseDate,
        imageUrl: "/surat-cityscape-modern-skyline-vector-10468584.avif"
      }
    ];

    const created = await Deal.insertMany(sampleDeals);
    res.status(201).json({ message: "Deals seeded successfully", count: created.length });
  } catch (error) {
    console.error("Deal seed error:", error);
    res.status(500).json({ message: "Server error while seeding deals" });
  }
});

module.exports = router;
