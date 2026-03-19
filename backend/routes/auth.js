const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const User = require("../models/user");
const { Login, CustomerLogin, BusinessLogin, AdminLogin } = require("../models/login");
const { validateEmail, validatePassword } = require("../utils/validation");
const ServiceSelection = require("../models/serviceSelection"); 
const Deal = require("../models/deal");
const CouponClaim = require("../models/couponClaim");
const Review = require("../models/review");

const router = express.Router();
const JWT_SECRET = "secretKey";
const ADMIN_EMAIL = "admin@dealnow.com";
const ADMIN_PASSWORD = "Admin@1234";

const ensureAdminAccount = async () => {
  let adminUser = await User.findOne({ email: ADMIN_EMAIL });
  const hashedPassword = await bcrypt.hash(ADMIN_PASSWORD, 10);

  if (!adminUser) {
    adminUser = await User.create({
      name: "DealNow Super Admin",
      email: ADMIN_EMAIL,
      password: hashedPassword,
      role: "admin",
      isActive: true
    });
    return adminUser;
  }

  adminUser.name = "DealNow Super Admin";
  adminUser.role = "admin";
  adminUser.isActive = true;
  adminUser.password = hashedPassword;
  await adminUser.save();
  return adminUser;
};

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

const PUBLIC_DEAL_STATUSES = ["active", "approved"];
const PUBLIC_BUSINESS_STATUS = "approved";

const getApprovedBusinessNames = async () => {
  const approvedBusinesses = await ServiceSelection.find({ status: PUBLIC_BUSINESS_STATUS })
    .select("companyName")
    .lean();

  return approvedBusinesses.map((business) => business.companyName);
};

const hasCompleteSellerOffer = (business) => (
  Boolean(
    business &&
    business.offerTitle?.trim() &&
    business.city?.trim() &&
    business.area?.trim() &&
    business.shortDescription?.trim() &&
    business.imageUrl?.trim() &&
    Array.isArray(business.highlights) &&
    business.highlights.filter(Boolean).length > 0 &&
    Number(business.originalPrice) > 0 &&
    Number(business.dealPrice) > 0
  )
);

const syncBusinessOfferDeal = async (business) => {
  if (!business) return null;

  const existingLinkedDeal = business.syncedDealId ? await Deal.findById(business.syncedDealId) : null;
  const existingDeal = existingLinkedDeal || await Deal.findOne({ sourceServiceSelectionId: business._id });

  if (business.status !== PUBLIC_BUSINESS_STATUS || !hasCompleteSellerOffer(business)) {
    if (existingDeal) {
      existingDeal.status = "inactive";
      await existingDeal.save();
    }
    return null;
  }

  const validTill = new Date();
  validTill.setDate(validTill.getDate() + 30);

  const payload = {
    title: business.offerTitle.trim(),
    brandName: business.companyName,
    category: business.companyType,
    city: business.city.trim(),
    area: business.area.trim(),
    createdBySellerEmail: business.userEmail,
    originalPrice: Number(business.originalPrice),
    dealPrice: Number(business.dealPrice),
    shortDescription: business.shortDescription.trim(),
    highlights: business.highlights.filter(Boolean),
    validTill,
    imageUrl: business.imageUrl.trim(),
    sourceServiceSelectionId: business._id,
    status: "active"
  };

  let deal = existingDeal;

  if (!deal) {
    deal = await Deal.create(payload);
  } else {
    Object.assign(deal, payload);
    await deal.save();
  }

  if (!business.syncedDealId || String(business.syncedDealId) !== String(deal._id)) {
    business.syncedDealId = deal._id;
  }

  await business.save();

  return deal;
};

const ensureApprovedBusinessDealsSynced = async () => {
  const approvedBusinesses = await ServiceSelection.find({ status: PUBLIC_BUSINESS_STATUS });

  for (const business of approvedBusinesses) {
    await syncBusinessOfferDeal(business);
  }
};

const refreshDealReviewStats = async (dealId) => {
  const reviews = await Review.find({ dealId }).select("rating").lean();
  const totalReviews = reviews.length;
  const rating = totalReviews
    ? Number((reviews.reduce((sum, review) => sum + review.rating, 0) / totalReviews).toFixed(1))
    : 0;

  await Deal.findByIdAndUpdate(dealId, { rating, totalReviews });
};

// REGISTER
router.post("/register", async (req, res) => {
  try {
    const { name, email, password, role } = req.body;
    const finalRole = role || "user";

    if (finalRole === "admin") {
      return res.status(403).json({ message: "Admin registration is disabled. Contact system owner." });
    }

    if (!validateEmail(email)) {
      return res.status(400).json({ message: "Invalid email format" });
    }

    if (!validatePassword(password)) {
      return res.status(400).json({ message: "Password must be 12+ characters OR contain letters + symbols (min 6 chars)" });
    }

    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ message: "User with this email already exists" });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const newUser = new User({
      name,
      email,
      password: hashedPassword,
      role: finalRole,
      isActive: true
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
    const {
      userEmail,
      companyName,
      companyType,
      ownerName,
      ownerEmail,
      city,
      area,
      offerTitle,
      originalPrice,
      dealPrice,
      shortDescription,
      imageUrl,
      highlights = []
    } = req.body;

    if (!userEmail || !companyName || !companyType || !ownerName || !ownerEmail || !city || !area || !offerTitle || !originalPrice || !dealPrice || !shortDescription || !imageUrl) {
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
      city,
      area,
      offerTitle,
      originalPrice: Number(originalPrice),
      dealPrice: Number(dealPrice),
      shortDescription,
      imageUrl,
      highlights: Array.isArray(highlights) ? highlights.filter(Boolean) : [],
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

    let user = null;

    if (role === "admin") {
      if (email !== ADMIN_EMAIL) {
        return res.status(400).json({ message: "Only the configured admin account is allowed" });
      }
      user = await ensureAdminAccount();
    } else {
      user = await User.findOne({ email, role });
      if (!user) {
        return res.status(400).json({ message: "Invalid email, role, or account not registered" });
      }
    }

    if (!user.isActive) {
      if (user.deactivationType === "temporary" && user.deactivatedUntil && new Date(user.deactivatedUntil) <= new Date()) {
        user.isActive = true;
        user.deactivationType = null;
        user.deactivatedUntil = null;
        user.deactivationReason = "";
        await user.save();
      }
    }

    if (!user.isActive) {
      if (user.deactivationType === "temporary" && user.deactivatedUntil) {
        return res.status(403).json({
          message: `This account is temporarily inactive until ${new Date(user.deactivatedUntil).toLocaleString()}`
        });
      }
      return res.status(403).json({ message: "This account is inactive. Contact admin." });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(400).json({ message: role === "admin" ? "Invalid admin credentials" : "Invalid password" });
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

// CUSTOMER HOME: APPROVED BUSINESSES
router.get("/businesses", async (_req, res) => {
  try {
    await ensureApprovedBusinessDealsSynced();

    const businesses = await ServiceSelection.find({ status: PUBLIC_BUSINESS_STATUS })
      .select("companyName companyType ownerName submittedAt")
      .sort({ submittedAt: -1 })
      .lean();

    const activeDeals = await Deal.find({
      brandName: { $in: businesses.map((business) => business.companyName) },
      status: { $in: PUBLIC_DEAL_STATUSES }
    })
      .select("brandName")
      .lean();

    const dealCounts = activeDeals.reduce((counts, deal) => {
      counts[deal.brandName] = (counts[deal.brandName] || 0) + 1;
      return counts;
    }, {});

    const approvedBusinesses = businesses.map((business) => ({
      ...business,
      activeDealCount: dealCounts[business.companyName] || 0
    }));

    res.json({ count: approvedBusinesses.length, businesses: approvedBusinesses });
  } catch (error) {
    console.error("Business listing error:", error);
    res.status(500).json({ message: "Unable to fetch approved businesses" });
  }
});

router.get("/me", authRequired, async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select("name email role isActive");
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
    await ensureApprovedBusinessDealsSynced();

    const { area, category, search, sort = "featured" } = req.query;
    const approvedBusinessNames = await getApprovedBusinessNames();

    if (!approvedBusinessNames.length) {
      return res.json({ count: 0, deals: [] });
    }

    const query = {
      status: { $in: PUBLIC_DEAL_STATUSES },
      brandName: { $in: approvedBusinessNames },
      city: /^Surat$/i
    };

    if (area && area !== "all") {
      query.area = new RegExp(`^${area}$`, "i");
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
    await ensureApprovedBusinessDealsSynced();

    const deal = await Deal.findById(req.params.id);
    if (!deal || !PUBLIC_DEAL_STATUSES.includes(deal.status)) {
      return res.status(404).json({ message: "Deal not found" });
    }

    const approvedBusinessNames = await getApprovedBusinessNames();
    if (!approvedBusinessNames.includes(deal.brandName)) {
      return res.status(404).json({ message: "Deal not found" });
    }

    res.json(deal);
  } catch (error) {
    console.error("Deal detail error:", error);
    res.status(500).json({ message: "Server error while fetching deal detail" });
  }
});

router.get("/deal/:id/reviews", async (req, res) => {
  try {
    const reviews = await Review.find({ dealId: req.params.id })
      .sort({ createdAt: -1 })
      .select("userEmail rating comment createdAt")
      .lean();

    res.json({ count: reviews.length, reviews });
  } catch (error) {
    console.error("Deal reviews fetch error:", error);
    res.status(500).json({ message: "Unable to fetch deal reviews" });
  }
});

router.post("/deal/:id/reviews", authRequired, roleRequired(["user"]), async (req, res) => {
  try {
    const { rating, comment } = req.body;
    const numericRating = Number(rating);
    const deal = await Deal.findById(req.params.id);

    if (!deal || !PUBLIC_DEAL_STATUSES.includes(deal.status)) {
      return res.status(404).json({ message: "Deal not found" });
    }

    const approvedBusinessNames = await getApprovedBusinessNames();
    if (!approvedBusinessNames.includes(deal.brandName)) {
      return res.status(404).json({ message: "Deal not found" });
    }

    if (!numericRating || numericRating < 1 || numericRating > 5 || !comment?.trim()) {
      return res.status(400).json({ message: "Rating and comment are required" });
    }

    const redeemedCoupon = await CouponClaim.findOne({
      userId: req.user.id,
      dealId: deal._id
    });

    if (!redeemedCoupon) {
      return res.status(403).json({ message: "Redeem this deal before submitting a review" });
    }

    const existingReview = await Review.findOne({
      userId: req.user.id,
      dealId: deal._id
    });

    if (existingReview) {
      return res.status(400).json({ message: "You have already reviewed this deal" });
    }

    const review = await Review.create({
      dealId: deal._id,
      userId: req.user.id,
      userEmail: req.user.email,
      rating: numericRating,
      comment: comment.trim()
    });

    await refreshDealReviewStats(deal._id);

    res.status(201).json({ message: "Review submitted successfully", review });
  } catch (error) {
    console.error("Deal review create error:", error);
    res.status(500).json({ message: "Unable to submit review" });
  }
});

// REDEEM COUPON (USER)
router.post("/deal/:id/redeem", authRequired, roleRequired(["user"]), async (req, res) => {
  try {
    const deal = await Deal.findById(req.params.id);
    if (!deal || !PUBLIC_DEAL_STATUSES.includes(deal.status)) {
      return res.status(404).json({ message: "Deal not found" });
    }

    const approvedBusinessNames = await getApprovedBusinessNames();
    if (!approvedBusinessNames.includes(deal.brandName)) {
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
    await ensureApprovedBusinessDealsSynced();

    const business = await ServiceSelection.findOne({ userEmail: req.user.email });
    const deals = await Deal.find({ createdBySellerEmail: req.user.email }).sort({ createdAt: -1 });
    const dealIds = deals.map((deal) => deal._id);
    const [couponClaims, reviews] = await Promise.all([
      CouponClaim.find({ dealId: { $in: dealIds } })
        .sort({ createdAt: -1 })
        .populate("dealId", "title imageUrl")
        .lean(),
      Review.find({ dealId: { $in: dealIds } })
        .sort({ createdAt: -1 })
        .populate("dealId", "title imageUrl")
        .lean()
    ]);

    const redeemCounts = couponClaims.reduce((acc, claim) => {
      const key = String(claim.dealId?._id || claim.dealId);
      acc[key] = (acc[key] || 0) + 1;
      return acc;
    }, {});

    const reviewCounts = reviews.reduce((acc, review) => {
      const key = String(review.dealId?._id || review.dealId);
      acc[key] = (acc[key] || 0) + 1;
      return acc;
    }, {});

    const enrichedDeals = deals.map((deal) => ({
      ...deal.toObject(),
      redeemCount: redeemCounts[String(deal._id)] || 0,
      reviewCount: reviewCounts[String(deal._id)] || 0
    }));

    const totalRedeems = couponClaims.length;
    const uniqueCustomers = new Set(couponClaims.map((claim) => claim.userEmail)).size;
    const averageRating = reviews.length
      ? Number((reviews.reduce((sum, review) => sum + review.rating, 0) / reviews.length).toFixed(1))
      : 0;

    res.json({
      business,
      dealsCount: deals.length,
      featuredCount: deals.filter((deal) => deal.isFeatured).length,
      deals: enrichedDeals,
      analytics: {
        totalRedeems,
        uniqueCustomers,
        averageRating,
        reviewsCount: reviews.length
      },
      recentCoupons: couponClaims.slice(0, 8),
      recentReviews: reviews.slice(0, 8)
    });
  } catch (error) {
    console.error("Seller dashboard error:", error);
    res.status(500).json({ message: "Unable to load seller dashboard" });
  }
});

router.patch("/seller/business-offer", authRequired, roleRequired(["seller"]), async (req, res) => {
  try {
    const business = await ServiceSelection.findOne({ userEmail: req.user.email });

    if (!business) {
      return res.status(404).json({ message: "Business profile not found" });
    }

    const {
      companyName,
      companyType,
      ownerName,
      ownerEmail,
      city,
      area,
      offerTitle,
      originalPrice,
      dealPrice,
      shortDescription,
      imageUrl,
      highlights = []
    } = req.body;

    if (!companyName || !companyType || !ownerName || !ownerEmail || !city || !area || !offerTitle || !originalPrice || !dealPrice || !shortDescription || !imageUrl) {
      return res.status(400).json({ message: "All business offer fields are required" });
    }

    business.companyName = companyName;
    business.companyType = companyType;
    business.ownerName = ownerName;
    business.ownerEmail = ownerEmail;
    business.city = city;
    business.area = area;
    business.offerTitle = offerTitle;
    business.originalPrice = Number(originalPrice);
    business.dealPrice = Number(dealPrice);
    business.shortDescription = shortDescription;
    business.imageUrl = imageUrl;
    business.highlights = Array.isArray(highlights) ? highlights.filter(Boolean) : [];

    await business.save();
    await syncBusinessOfferDeal(business);

    res.json({
      message: business.status === PUBLIC_BUSINESS_STATUS
        ? "Business offer updated and published"
        : "Business offer updated. Pending admin approval.",
      business
    });
  } catch (error) {
    console.error("Seller business offer update error:", error);
    res.status(500).json({ message: "Unable to update business offer" });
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

    const updated = await ServiceSelection.findById(req.params.id);

    if (!updated) {
      return res.status(404).json({ message: "Business submission not found" });
    }

    updated.status = status;
    await updated.save();
    await syncBusinessOfferDeal(updated);

    res.json({ message: "Business status updated", submission: updated });
  } catch (error) {
    console.error("Admin update status error:", error);
    res.status(500).json({ message: "Unable to update status" });
  }
});

// ADMIN: LIST USERS (with active filter)
router.get("/admin/users", authRequired, roleRequired(["admin"]), async (req, res) => {
  try {
    const { status = "active", limit = 200 } = req.query;
    const parsedLimit = Math.min(Math.max(Number(limit) || 200, 1), 500);

    const query = { role: { $ne: "admin" } };
    if (status === "active") query.isActive = true;
    if (status === "inactive") query.isActive = false;

    const users = await User.find(query)
      .select("name email role isActive deactivationType deactivatedUntil deactivationReason createdAt")
      .sort({ createdAt: -1 })
      .limit(parsedLimit);

    const [totalUsers, activeUsers, inactiveUsers, sellerUsers, customerUsers, activeSellerUsers, activeCustomerUsers] = await Promise.all([
      User.countDocuments({ role: { $ne: "admin" } }),
      User.countDocuments({ role: { $ne: "admin" }, isActive: true }),
      User.countDocuments({ role: { $ne: "admin" }, isActive: false }),
      User.countDocuments({ role: "seller" }),
      User.countDocuments({ role: "user" }),
      User.countDocuments({ role: "seller", isActive: true }),
      User.countDocuments({ role: "user", isActive: true })
    ]);

    res.json({
      count: users.length,
      users,
      summary: {
        totalUsers,
        activeUsers,
        inactiveUsers,
        sellerUsers,
        customerUsers,
        activeSellerUsers,
        activeCustomerUsers
      }
    });
  } catch (error) {
    console.error("Admin users fetch error:", error);
    res.status(500).json({ message: "Unable to fetch users" });
  }
});

// ADMIN: DEACTIVATE OR REACTIVATE USER
router.patch("/admin/users/:id/status", authRequired, roleRequired(["admin"]), async (req, res) => {
  try {
    const { action, mode, days = 0, reason = "" } = req.body;
    const user = await User.findById(req.params.id);

    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    if (user.role === "admin") {
      return res.status(400).json({ message: "Admin account status cannot be changed" });
    }

    if (action === "reactivate") {
      user.isActive = true;
      user.deactivationType = null;
      user.deactivatedUntil = null;
      user.deactivationReason = "";
      await user.save();
      return res.json({ message: "User reactivated successfully", user });
    }

    if (action !== "deactivate") {
      return res.status(400).json({ message: "Invalid action. Use deactivate or reactivate." });
    }

    if (!["temporary", "permanent"].includes(mode)) {
      return res.status(400).json({ message: "Invalid mode. Use temporary or permanent." });
    }

    user.isActive = false;
    user.deactivationType = mode;
    user.deactivationReason = reason || "";

    if (mode === "temporary") {
      const safeDays = Math.max(1, Number(days) || 7);
      const until = new Date();
      until.setDate(until.getDate() + safeDays);
      user.deactivatedUntil = until;
    } else {
      user.deactivatedUntil = null;
    }

    await user.save();

    return res.json({ message: "User status updated successfully", user });
  } catch (error) {
    console.error("Admin user status update error:", error);
    res.status(500).json({ message: "Unable to update user status" });
  }
});

router.delete("/admin/users/:id", authRequired, roleRequired(["admin"]), async (req, res) => {
  try {
    const user = await User.findById(req.params.id);

    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    if (user.role === "admin") {
      return res.status(400).json({ message: "Admin account cannot be deleted" });
    }

    const sellerDeals = user.role === "seller"
      ? await Deal.find({ createdBySellerEmail: user.email }).select("_id").lean()
      : [];
    const sellerDealIds = sellerDeals.map((deal) => deal._id);

    const couponDeleteQuery = sellerDealIds.length
      ? { $or: [{ userId: user._id }, { dealId: { $in: sellerDealIds } }] }
      : { userId: user._id };

    const reviewDeleteQuery = sellerDealIds.length
      ? { $or: [{ userId: user._id }, { dealId: { $in: sellerDealIds } }] }
      : { userId: user._id };

    await CouponClaim.deleteMany(couponDeleteQuery);
    await Review.deleteMany(reviewDeleteQuery);

    if (user.role === "seller") {
      await ServiceSelection.deleteMany({ userEmail: user.email });
      await Deal.deleteMany({ createdBySellerEmail: user.email });
    }

    await CustomerLogin.deleteMany({ email: user.email });
    await BusinessLogin.deleteMany({ email: user.email });
    await AdminLogin.deleteMany({ email: user.email });
    await User.findByIdAndDelete(user._id);

    res.json({ message: "User deleted permanently" });
  } catch (error) {
    console.error("Admin user delete error:", error);
    res.status(500).json({ message: "Unable to delete user" });
  }
});

module.exports = router;
