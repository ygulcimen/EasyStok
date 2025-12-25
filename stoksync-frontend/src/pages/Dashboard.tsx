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

      // Load orders with pagination (get first page with 5 items for recent orders)
      // Also get stats from backend
      const ordersResponse = await ordersAPI.getAll(1, 5);
      const recentOrdersList = ordersResponse.data;

      // For sales chart, we need to fetch more orders (last 100 to cover 30 days)
      const ordersForChart = await ordersAPI.getAll(1, 100);

      // Calculate today's orders from the chart data
      const today = new Date().toDateString();
      const todayOrders = ordersForChart.data.filter(
        (order) => new Date(order.orderDate).toDateString() === today
      );

      // Calculate monthly sales from the chart data
      const currentMonth = new Date().getMonth();
      const currentYear = new Date().getFullYear();
      const monthlySales = ordersForChart.data
        .filter((order) => {
          const orderDate = new Date(order.orderDate);
          return (
            orderDate.getMonth() === currentMonth &&
            orderDate.getFullYear() === currentYear
          );
        })
        .reduce((sum, order) => sum + order.totalAmount, 0);

      // Calculate stock alerts (products with low stock)
      const stockAlerts = products.filter(
        (product) => product.masterStock <= product.safetyStock
      ).length;

      // Set stats
      setStats({
        totalProducts: products.length,
        todayOrders: todayOrders.length,
        monthlySales: Math.round(monthlySales),
        stockAlerts,
      });

      // Generate sales data for last 30 days
      const last30Days = generateLast30DaysSalesData(ordersForChart.data);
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
