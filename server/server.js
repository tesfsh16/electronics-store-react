require("dotenv").config();
const express = require("express");
require("express-async-errors");
const cors = require("cors");
const helmet = require("helmet");
const mongoSanitize = require("express-mongo-sanitize");
const { rateLimit } = require("express-rate-limit");
const connectDB = require("./config/db");

// Import routes
const authRoutes = require("./routes/auth.routes");
const productRoutes = require("./routes/product.routes");
const orderRoutes = require("./routes/order.routes");
const paymentRoutes = require("./routes/payment.routes");
const adminRoutes = require("./routes/admin.routes");
const uploadRoutes = require("./routes/upload.routes");
const aiRoutes = require("./routes/ai.routes");

// Connect to MongoDB
connectDB();

const app = express();

// ─── Security Middleware ───────────────────────────────────────────────────────

/*
  helmet sets security-related HTTP response headers automatically.
  It does several things in one line:
  - Hides X-Powered-By: Express (stops revealing our tech stack)
  - Sets X-Content-Type-Options: nosniff (stops browser guessing file types)
  - Sets X-Frame-Options: DENY (stops our site being embedded in iframes)
  - And several more protections
*/
app.use(helmet());

// CORS: allow requests only from our known frontend origins
const allowedOrigins = [
  "http://localhost:5173",
  process.env.CLIENT_URL,
].filter(Boolean);

app.use(
  cors({
    origin: (origin, callback) => {
      // Allow requests with no origin (mobile apps, Postman, curl)
      if (!origin) return callback(null, true);
      if (allowedOrigins.includes(origin)) return callback(null, true);
      callback(new Error(`CORS blocked: ${origin}`));
    },
    credentials: true,
  })
);

/*
  Limit request body size to 10kb.
  Without this, an attacker could send a 100MB JSON body
  and slow down or crash the server.
*/
app.use(express.json({ limit: "10kb" }));

/*
  mongoSanitize removes any keys that start with $ or contain dots
  from req.body, req.query, and req.params.
  This blocks NoSQL injection attacks like:
    { "email": { "$gt": "" } }
  which would match every user in MongoDB.
*/
app.use(mongoSanitize());

// ─── Rate Limiting ─────────────────────────────────────────────────────────────

/*
  General rate limit: applies to all API routes.
  Allows 100 requests per 15 minutes per IP address.
  This stops general API abuse.
*/
const generalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100,
  message: { message: "Too many requests, please try again later." },
  standardHeaders: true,  // sends rate limit info in response headers
  legacyHeaders: false,
});

/*
  Auth rate limit: stricter limit only on login and register.
  Allows 10 attempts per 15 minutes per IP address.
  This stops brute force password attacks.
  Example: attacker trying thousands of passwords → blocked after 10 tries.
*/
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 10,
  message: { message: "Too many attempts, please try again in 15 minutes." },
  standardHeaders: true,
  legacyHeaders: false,
});

// Apply general limiter to all /api routes
app.use("/api", generalLimiter);

// Apply stricter limiter to auth routes only
app.use("/api/auth/login", authLimiter);
app.use("/api/auth/register", authLimiter);

// ─── Routes ───────────────────────────────────────────────────────────────────

// Health check route - used to see if the server is alive
app.get("/", (req, res) => {
  res.json({ message: "Electronics Store API is running" });
});

app.use("/api/auth", authRoutes);
app.use("/api/products", productRoutes);
app.use("/api/orders", orderRoutes);
app.use("/api/payments", paymentRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/upload", uploadRoutes);
app.use("/api/ai", aiRoutes);

// ─── Error Handlers ───────────────────────────────────────────────────────────

// 404 handler - runs when no route matches
app.use((req, res) => {
  res.status(404).json({ message: "Route not found" });
});

/*
  Global error handler.
  In production we hide the real error message for 500 errors
  so attackers cannot see internal details like file paths or
  database error messages.
  In development we show the real message so we can debug.
*/
app.use((err, req, res, next) => {
  console.error(err);

  const statusCode = err.statusCode || 500;
  const isProduction = process.env.NODE_ENV === "production";

  res.status(statusCode).json({
    message:
      statusCode === 500 && isProduction
        ? "Something went wrong. Please try again."
        : err.message || "Server error",
  });
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
