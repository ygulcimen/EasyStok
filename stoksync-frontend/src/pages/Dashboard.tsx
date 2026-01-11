import { useEffect, useState } from "react";
import Layout from "../components/layout/Layout";
import StatsGrid from "../components/dashboard/StatsGrid";
import SalesChart from "../components/dashboard/SalesChart";
import RecentOrdersTable from "../components/dashboard/RecentOrdersTable";
import { productsAPI, ordersAPI } from "../services/api";
import type { Order } from "../types";

export default function Dashboard() {
  const [stats, setStats] = useState({
    totalProducts: 0,
    todayOrders: 0,
    monthlySales: 0,
    stockAlerts: 0,
  });

  const [salesData, setSalesData] = useState<
    Array<{ day: string; sales: number }>
  >([]);
  const [recentOrders, setRecentOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadDashboardData();
  }, []);

  const loadDashboardData = async () => {
    try {
      setLoading(true);

      // Load products
      const products = await productsAPI.getAll();

      // Load orders with stats from backend
      // Get recent orders (first 5) and also fetch enough orders for the chart
      const ordersResponse = await ordersAPI.getAll(1, 100);
      const recentOrdersList = ordersResponse.data.slice(0, 5);

      // Use stats from backend - these are calculated from ALL orders, not just paginated ones
      const { monthlySales, todayOrdersCount } = ordersResponse;

      // Calculate stock alerts (products with low stock)
      const stockAlerts = products.filter(
        (product) => product.masterStock <= product.safetyStock
      ).length;

      // Set stats using backend-calculated values
      setStats({
        totalProducts: products.length,
        todayOrders: todayOrdersCount,
        monthlySales: Math.round(monthlySales),
        stockAlerts,
      });

      // Generate sales data for last 30 days from the orders we have
      const last30Days = generateLast30DaysSalesData(ordersResponse.data);
      setSalesData(last30Days);

      // Set recent orders
      setRecentOrders(recentOrdersList);
    } catch (error) {
      console.error("Error loading dashboard data:", error);

      // Set mock data if API fails
      setStats({
        totalProducts: 234,
        todayOrders: 12,
        monthlySales: 45890,
        stockAlerts: 3,
      });

      setSalesData(generateMockSalesData());
      setRecentOrders([]);
    } finally {
      setLoading(false);
    }
  };

  const generateLast30DaysSalesData = (orders: Order[]) => {
    const data: Array<{ day: string; sales: number }> = [];
    const today = new Date();

    for (let i = 29; i >= 0; i--) {
      const date = new Date(today);
      date.setDate(date.getDate() - i);

      const dayOrders = orders.filter((order) => {
        const orderDate = new Date(order.orderDate);
        return orderDate.toDateString() === date.toDateString();
      });

      const daySales = dayOrders.reduce(
        (sum, order) => sum + order.totalAmount,
        0
      );

      data.push({
        day: date.getDate().toString(),
        sales: Math.round(daySales),
      });
    }

    return data;
  };

  const generateMockSalesData = () => {
    // Generate mock data for demo purposes
    const data: Array<{ day: string; sales: number }> = [];
    for (let i = 1; i <= 30; i++) {
      data.push({
        day: i.toString(),
        sales: Math.floor(Math.random() * 3000) + 1000, // Random between 1000-4000
      });
    }
    return data;
  };

  if (loading) {
    return (
      <Layout>
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="space-y-6">
        {/* Stats Grid */}
        <StatsGrid stats={stats} />

        {/* Sales Chart */}
        <SalesChart data={salesData} />

        {/* Recent Orders */}
        <RecentOrdersTable orders={recentOrders} />
      </div>
    </Layout>
  );
}
