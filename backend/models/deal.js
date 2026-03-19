const mongoose = require("mongoose");

const dealSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    brandName: { type: String, required: true, trim: true },
    category: {
      type: String,
      required: true,
      enum: ["restaurant", "cafe", "fashion", "fashion_shop", "salon", "spa", "fitness", "entertainment", "hotel"]
    },
    city: { type: String, required: true, trim: true, default: "Surat" },
    area: { type: String, required: true, trim: true },
    createdBySellerEmail: { type: String, trim: true, default: null },
    originalPrice: { type: Number, required: true, min: 1 },
    dealPrice: { type: Number, required: true, min: 1 },
    discountPercent: { type: Number, min: 0, max: 100 },
    rating: { type: Number, min: 0, max: 5, default: 4.2 },
    totalReviews: { type: Number, min: 0, default: 0 },
    shortDescription: { type: String, required: true, trim: true },
    highlights: [{ type: String, trim: true }],
    validTill: { type: Date, required: true },
    imageUrl: { type: String, required: true, trim: true },
    sourceServiceSelectionId: { type: mongoose.Schema.Types.ObjectId, ref: "ServiceSelection", default: null },
    isFeatured: { type: Boolean, default: false },
    status: { type: String, enum: ["active", "inactive"], default: "active" }
  },
  { timestamps: true }
);

dealSchema.pre("save", function updateDiscount() {
  if (!this.discountPercent && this.originalPrice > 0 && this.dealPrice > 0) {
    this.discountPercent = Math.max(
      0,
      Math.round(((this.originalPrice - this.dealPrice) / this.originalPrice) * 100)
    );
  }
});

module.exports = mongoose.model("Deal", dealSchema, "deals");
