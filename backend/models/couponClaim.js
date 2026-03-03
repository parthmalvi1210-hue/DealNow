const mongoose = require("mongoose");

const couponClaimSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    userEmail: { type: String, required: true, trim: true },
    dealId: { type: mongoose.Schema.Types.ObjectId, ref: "Deal", required: true },
    couponCode: { type: String, required: true, unique: true, trim: true },
    status: { type: String, enum: ["active", "used", "expired"], default: "active" },
    expiresAt: { type: Date, required: true }
  },
  { timestamps: true }
);

module.exports = mongoose.model("CouponClaim", couponClaimSchema, "coupon_claims");
