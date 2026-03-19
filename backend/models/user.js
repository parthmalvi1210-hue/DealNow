const mongoose = require("mongoose");

const userSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true
  },
  email: {
    type: String,
    required: true,
    unique: true
  },
  password: {
    type: String,
    required: true
  },
  role: {
    type: String,
    enum: ["user", "seller", "admin"],
    default: "user"
  },
  isActive: {
    type: Boolean,
    default: true
  },
  deactivationType: {
    type: String,
    enum: ["temporary", "permanent", null],
    default: null
  },
  deactivatedUntil: {
    type: Date,
    default: null
  },
  deactivationReason: {
    type: String,
    default: ""
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

module.exports = mongoose.model("User", userSchema);
