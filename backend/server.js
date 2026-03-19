const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");

const authRoutes = require("./routes/auth");

const app = express();

// Middleware
app.use(express.json());
app.use(cors());

// MongoDB connection (defaults to local MongoDB for Compass)
const MONGO_URI = process.env.MONGO_URI || "mongodb://127.0.0.1:27017/DealNow";

mongoose.connect(MONGO_URI)
  .then(() => console.log(`MongoDB Connected: ${MONGO_URI}`))
  .catch(err => console.log(err));

// Routes
app.use("/api/auth", authRoutes);

app.listen(5000, () => {
  console.log("Server running on port 5000");
});
