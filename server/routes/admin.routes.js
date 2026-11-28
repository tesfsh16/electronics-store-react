const express = require("express");
const User = require("../models/User");
const Order = require("../models/Order");
const Product = require("../models/Product");
const { protect, adminOnly } = require("../middleware/auth");

const router = express.Router();

// GET /api/admin/stats
// Returns all the numbers the admin needs for the dashboard
router.get("/stats", protect, adminOnly, async (req, res) => {
  // Run all database queries at the same time (parallel) for speed
  const [
    totalUsers,
    totalProducts,
    totalOrders,
    processingOrders,
    shippedOrders,
    deliveredOrders,
    cancelledOrders,
    revenueResult,
    recentOrders,
  ] = await Promise.all([
    User.countDocuments({ role: "customer" }),
    Product.countDocuments(),
    Order.countDocuments(),
    Order.countDocuments({ status: "processing" }),
    Order.countDocuments({ status: "shipped" }),
    Order.countDocuments({ status: "delivered" }),
    Order.countDocuments({ status: "cancelled" }),
    // Total revenue from delivered orders only
    Order.aggregate([
      { $match: { status: "delivered" } },
      { $group: { _id: null, total: { $sum: "$totalPrice" } } },
    ]),
    // 5 most recent orders
    Order.find({})
      .populate("user", "name email")
      .sort({ createdAt: -1 })
      .limit(5),
  ]);

  res.json({
    totalUsers,
    totalProducts,
    totalOrders,
    ordersByStatus: {
      processing: processingOrders,
      shipped: shippedOrders,
      delivered: deliveredOrders,
      cancelled: cancelledOrders,
    },
    totalRevenue: revenueResult[0]?.total || 0,
    recentOrders,
  });
});

module.exports = router;
