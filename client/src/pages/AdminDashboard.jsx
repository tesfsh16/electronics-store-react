import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { fetchAdminStats } from "../api";

const statusStyles = {
  processing: "bg-yellow-100 text-yellow-700",
  shipped: "bg-blue-100 text-blue-700",
  delivered: "bg-green-100 text-green-700",
  cancelled: "bg-red-100 text-red-700",
};

// A single stat card
function StatCard({ label, value, color, icon }) {
  return (
    <div className={`bg-white rounded-lg shadow p-5 border-l-4 ${color}`}>
      <div className="flex justify-between items-center">
        <div>
          <p className="text-sm text-gray-500">{label}</p>
          <p className="text-3xl font-bold mt-1">{value}</p>
        </div>
        <span className="text-4xl">{icon}</span>
      </div>
    </div>
  );
}

function AdminDashboard() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    fetchAdminStats()
      .then((data) => {
        setStats(data);
        setLoading(false);
      })
      .catch((err) => {
        setError(err.message);
        setLoading(false);
      });
  }, []);

  if (loading) {
    return (
      <div className="max-w-6xl mx-auto px-4 py-8">
        <h1 className="text-2xl font-bold mb-6">Admin Dashboard</h1>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="bg-white rounded-lg shadow p-5 h-24 animate-pulse" />
          ))}
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-8 text-center text-red-500">
        Failed to load stats: {error}
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 py-8">
      <h1 className="text-2xl font-bold mb-6">Admin Dashboard</h1>

      {/* Top stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
        <StatCard
          label="Registered Users"
          value={stats.totalUsers}
          icon="👥"
          color="border-blue-500"
        />
        <StatCard
          label="Total Products"
          value={stats.totalProducts}
          icon="📦"
          color="border-purple-500"
        />
        <StatCard
          label="Total Orders"
          value={stats.totalOrders}
          icon="🛒"
          color="border-yellow-500"
        />
        <StatCard
          label="Revenue (Delivered)"
          value={`ETB ${stats.totalRevenue.toLocaleString()}`}
          icon="💰"
          color="border-green-500"
        />
      </div>

      {/* Orders by status */}
      <div className="bg-white rounded-lg shadow p-5 mb-8">
        <h2 className="font-semibold text-lg mb-4">Orders by Status</h2>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {Object.entries(stats.ordersByStatus).map(([status, count]) => (
            <div key={status} className="text-center">
              <span
                className={`inline-block px-3 py-1 rounded-full text-sm font-medium mb-2 ${statusStyles[status]}`}
              >
                {status}
              </span>
              <p className="text-3xl font-bold">{count}</p>
              <p className="text-xs text-gray-400">orders</p>
            </div>
          ))}
        </div>
      </div>

      {/* Quick links */}
      <div className="grid grid-cols-2 gap-4 mb-8">
        <Link
          to="/admin/products"
          className="bg-blue-600 text-white rounded-lg p-4 text-center hover:bg-blue-700 font-semibold"
        >
          📦 Manage Products
        </Link>
        <Link
          to="/admin/orders"
          className="bg-gray-800 text-white rounded-lg p-4 text-center hover:bg-gray-900 font-semibold"
        >
          📋 Manage Orders
        </Link>
      </div>

      {/* Recent orders */}
      <div className="bg-white rounded-lg shadow p-5">
        <div className="flex justify-between items-center mb-4">
          <h2 className="font-semibold text-lg">Recent Orders</h2>
          <Link
            to="/admin/orders"
            className="text-blue-600 hover:underline text-sm"
          >
            View all →
          </Link>
        </div>

        {stats.recentOrders.length === 0 ? (
          <p className="text-gray-500 text-sm">No orders yet.</p>
        ) : (
          <div className="space-y-3">
            {stats.recentOrders.map((order) => (
              <div
                key={order._id}
                className="flex items-center justify-between py-2 border-b last:border-0"
              >
                <div>
                  <p className="font-medium text-sm">
                    {order.user?.name || "Unknown"}
                  </p>
                  <p className="text-xs text-gray-400">
                    {new Date(order.createdAt).toLocaleDateString("en-ET")}
                    {" · "}
                    {order.items.length} item(s)
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="font-semibold text-sm">
                    ETB {order.totalPrice.toLocaleString()}
                  </span>
                  <span
                    className={`px-2 py-1 rounded-full text-xs font-medium ${
                      statusStyles[order.status]
                    }`}
                  >
                    {order.status}
                  </span>
                  <Link
                    to={`/order/${order._id}`}
                    className="text-blue-600 hover:underline text-xs"
                  >
                    View
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default AdminDashboard;
