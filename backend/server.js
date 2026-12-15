require("dotenv").config();
const express = require("express");
const cors = require("cors");
const mongoose = require("mongoose");

const app = express();
app.use(cors());
app.use(express.json());

const port = Number(process.env.PORT) || 5050;

app.get("/", (_req, res) => {
  res.json({
    name: "Escalation Management API",
    health: "/health",
    endpoints: ["/api/auth", "/api/issues"],
  });
});

app.get("/health", (_req, res) => {
  const connected = mongoose.connection.readyState === 1;
  res.status(connected ? 200 : 503).json({
    status: connected ? "ok" : "unavailable",
    database: connected ? "connected" : "disconnected",
  });
});

app.use((req, res, next) => {
  if (mongoose.connection.readyState !== 1) {
    return res.status(503).json({ message: "Database is not connected" });
  }
  next();
});

app.use("/api/auth", require("./routes/auth"));
app.use("/api/issues", require("./routes/issue"));

app.listen(port, "0.0.0.0", () => {
  console.log(`Server running on port ${port}`);
});

async function connectToDatabase() {
  if (!process.env.MONGO_URI) {
    console.error("MONGO_URI is not configured; database requests will return 503");
    return;
  }

  let retryDelay = 5000;
  while (mongoose.connection.readyState !== 1) {
    try {
      await mongoose.connect(process.env.MONGO_URI, {
        serverSelectionTimeoutMS: 10000,
      });
      console.log("MongoDB connected");
      return;
    } catch (err) {
      console.error("DB connection error:", err.message);
      await new Promise((resolve) => setTimeout(resolve, retryDelay));
      retryDelay = Math.min(retryDelay * 2, 30000);
    }
  }
}

connectToDatabase();
