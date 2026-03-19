const mongoose = require("mongoose");

const serviceSelectionSchema = new mongoose.Schema({
  userEmail: {
    type: String,
    required: true,
    ref: "User"
  },
  companyName: {
    type: String,
    required: true
  },
  companyType: {
    type: String,
    enum: ['restaurant', 'hotel', 'cafe', 'salon', 'spa', 'fashion_shop'],
    required: true
  },
  ownerName: {
    type: String,
    required: true
  },
  ownerEmail: {
    type: String,
    required: true
  },
  city: {
    type: String,
    trim: true,
    default: "Surat"
  },
  area: {
    type: String,
    trim: true,
    default: ""
  },
  offerTitle: {
    type: String,
    trim: true,
    default: ""
  },
  originalPrice: {
    type: Number,
    min: 1,
    default: null
  },
  dealPrice: {
    type: Number,
    min: 1,
    default: null
  },
  shortDescription: {
    type: String,
    trim: true,
    default: ""
  },
  imageUrl: {
    type: String,
    trim: true,
    default: ""
  },
  highlights: [{
    type: String,
    trim: true
  }],
  syncedDealId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Deal",
    default: null
  },
  status: {
    type: String,
    enum: ['pending', 'approved', 'rejected'],
    default: 'pending'
  },
  submittedAt: {
    type: Date,
    default: Date.now
  }
});

// The 3rd argument forces MongoDB to name the collection exactly "service_selections"
module.exports = mongoose.model("ServiceSelection", serviceSelectionSchema, "service_selections");
