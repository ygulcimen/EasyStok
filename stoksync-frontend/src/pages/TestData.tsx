import { useState } from "react";
import Layout from "../components/layout/Layout";
import { Database, Trash2, CheckCircle, XCircle } from "lucide-react";
import Swal from 'sweetalert2';

export default function TestData() {
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<{
    type: "success" | "error" | null;
    message: string;
    data?: any;
  }>({ type: null, message: "" });

  const seedData = async () => {
    setLoading(true);
    setResult({ type: null, message: "" });

    try {
      const token = localStorage.getItem("token");
      if (!token) {
        setResult({ type: "error", message: "Please login first!" });
        return;
      }

      const response = await fetch("http://localhost:5145/api/TestData/seed", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
      });

      const data = await response.json();

      if (response.ok) {
        setResult({
          type: "success",
          message: data.message,
          data: data.data,
        });
      } else {
        setResult({
          type: "error",
          message: data.error || data.message || "Failed to seed data",
        });
      }
    } catch (error: any) {
      setResult({
        type: "error",
        message: `Network error: ${error.message}. Make sure backend is running on port 5145`,
      });
    } finally {
      setLoading(false);
    }
  };

  const clearData = async () => {
    const result = await Swal.fire({
      icon: 'warning',
      title: 'Emin misiniz?',
      text: 'Tüm test verilerini silmek istediğinize emin misiniz? Bu işlem geri alınamaz!',
      background: '#1e293b',
      color: '#fff',
      showCancelButton: true,
      confirmButtonColor: '#ef4444',
      cancelButtonColor: '#64748b',
      confirmButtonText: 'Evet, Sil',
      cancelButtonText: 'İptal',
    });

    if (!result.isConfirmed) {
      return;
    }

    setLoading(true);
    setResult({ type: null, message: "" });

    try {
      const token = localStorage.getItem("token");
      if (!token) {
        setResult({ type: "error", message: "Please login first!" });
        return;
      }

      const response = await fetch("http://localhost:5145/api/TestData/clear", {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
      });

      const data = await response.json();

      if (response.ok) {
        setResult({
          type: "success",
          message: data.message,
        });
      } else {
        setResult({
          type: "error",
          message: data.error || "Failed to clear data",
        });
      }
    } catch (error: any) {
      setResult({
        type: "error",
        message: `Network error: ${error.message}`,
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Layout>
      <div className="max-w-4xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex items-center space-x-3">
          <div className="p-3 bg-gradient-to-br from-orange-500 to-red-600 rounded-xl shadow-lg shadow-orange-500/30">
            <Database className="w-7 h-7 text-white" />
          </div>
          <div>
            <h1 className="text-4xl font-extrabold bg-gradient-to-r from-gray-900 to-gray-600 bg-clip-text text-transparent">
              Test Data Manager
            </h1>
            <p className="text-slate-600 font-medium mt-1">
              Development testing tool for seeding and clearing test data
            </p>
          </div>
        </div>

        {/* Warning Card */}
        <div className="relative bg-gradient-to-r from-yellow-50 to-orange-50 border-2 border-yellow-300 rounded-2xl p-6 shadow-lg overflow-hidden">
          <div className="absolute top-0 right-0 w-64 h-64 bg-gradient-to-br from-yellow-400/20 to-transparent rounded-full blur-3xl"></div>
          <div className="relative z-10">
            <h3 className="text-xl font-bold text-yellow-900 mb-2 flex items-center gap-2">
              ⚠️ Development Tool Only
            </h3>
            <p className="text-yellow-800 text-sm leading-relaxed">
              This page is for testing purposes only. It creates mock data
              including products, orders, and platform connections. Use this to
              test the application without real platform integrations.
            </p>
          </div>
        </div>

        {/* Instructions */}
        <div className="relative bg-white rounded-2xl border border-blue-200/50 p-6 shadow-lg overflow-hidden">
          <div className="absolute top-0 right-0 w-64 h-64 bg-gradient-to-br from-blue-500/5 to-transparent rounded-full blur-3xl"></div>
          <div className="relative z-10">
            <h3 className="text-lg font-bold text-gray-900 mb-4">
              📋 What will be created:
            </h3>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
              <div className="flex items-start space-x-3">
                <div className="flex-shrink-0 w-8 h-8 bg-blue-100 rounded-lg flex items-center justify-center">
                  <span className="text-blue-600 font-bold">8</span>
                </div>
                <div>
                  <p className="font-semibold text-gray-900">Products</p>
                  <p className="text-sm text-gray-600">
                    iPhone, Samsung, MacBook, etc.
                  </p>
                </div>
              </div>
              <div className="flex items-start space-x-3">
                <div className="flex-shrink-0 w-8 h-8 bg-green-100 rounded-lg flex items-center justify-center">
                  <span className="text-green-600 font-bold">6</span>
                </div>
                <div>
                  <p className="font-semibold text-gray-900">Orders</p>
                  <p className="text-sm text-gray-600">
                    Different statuses & platforms
                  </p>
                </div>
              </div>
              <div className="flex items-start space-x-3">
                <div className="flex-shrink-0 w-8 h-8 bg-purple-100 rounded-lg flex items-center justify-center">
                  <span className="text-purple-600 font-bold">2</span>
                </div>
                <div>
                  <p className="font-semibold text-gray-900">Platforms</p>
                  <p className="text-sm text-gray-600">
                    Trendyol & Hepsiburada
                  </p>
                </div>
              </div>
              <div className="flex items-start space-x-3">
                <div className="flex-shrink-0 w-8 h-8 bg-orange-100 rounded-lg flex items-center justify-center">
                  <span className="text-orange-600 font-bold">10</span>
                </div>
                <div>
                  <p className="font-semibold text-gray-900">Order Items</p>
                  <p className="text-sm text-gray-600">Linking orders to products</p>
                </div>
              </div>
              <div className="flex items-start space-x-3">
                <div className="flex-shrink-0 w-8 h-8 bg-teal-100 rounded-lg flex items-center justify-center">
                  <span className="text-teal-600 font-bold">13</span>
                </div>
                <div>
                  <p className="font-semibold text-gray-900">Product Mappings</p>
                  <p className="text-sm text-gray-600">Platform connections</p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="grid grid-cols-2 gap-4">
          <button
            onClick={seedData}
            disabled={loading}
            className="group relative bg-white rounded-2xl border border-green-200/50 p-8 shadow-lg hover:shadow-xl transition-all duration-300 hover:-translate-y-1 overflow-hidden disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <div className="absolute top-0 right-0 w-32 h-32 bg-gradient-to-br from-green-500/10 to-transparent rounded-full blur-2xl"></div>
            <div className="relative z-10 text-center">
              <div className="inline-flex items-center justify-center w-16 h-16 bg-gradient-to-br from-green-500 to-green-600 rounded-2xl shadow-lg mb-4 group-hover:scale-110 transition-transform">
                <Database className="w-8 h-8 text-white" />
              </div>
              <h3 className="text-xl font-bold text-gray-900 mb-2">
                {loading ? "Seeding..." : "Seed Test Data"}
              </h3>
              <p className="text-sm text-gray-600">
                Create mock products, orders & platforms
              </p>
            </div>
          </button>

          <button
            onClick={clearData}
            disabled={loading}
            className="group relative bg-white rounded-2xl border border-red-200/50 p-8 shadow-lg hover:shadow-xl transition-all duration-300 hover:-translate-y-1 overflow-hidden disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <div className="absolute top-0 right-0 w-32 h-32 bg-gradient-to-br from-red-500/10 to-transparent rounded-full blur-2xl"></div>
            <div className="relative z-10 text-center">
              <div className="inline-flex items-center justify-center w-16 h-16 bg-gradient-to-br from-red-500 to-red-600 rounded-2xl shadow-lg mb-4 group-hover:scale-110 transition-transform">
                <Trash2 className="w-8 h-8 text-white" />
              </div>
              <h3 className="text-xl font-bold text-gray-900 mb-2">
                {loading ? "Clearing..." : "Clear All Data"}
              </h3>
              <p className="text-sm text-gray-600">
                Delete all test data from database
              </p>
            </div>
          </button>
        </div>

        {/* Result */}
        {result.type && (
          <div
            className={`relative rounded-2xl p-6 shadow-lg border-2 ${
              result.type === "success"
                ? "bg-green-50 border-green-300"
                : "bg-red-50 border-red-300"
            }`}
          >
            <div className="flex items-start space-x-3">
              <div className="flex-shrink-0">
                {result.type === "success" ? (
                  <CheckCircle className="w-6 h-6 text-green-600" />
                ) : (
                  <XCircle className="w-6 h-6 text-red-600" />
                )}
              </div>
              <div className="flex-1">
                <h3
                  className={`font-bold mb-2 ${
                    result.type === "success"
                      ? "text-green-900"
                      : "text-red-900"
                  }`}
                >
                  {result.message}
                </h3>
                {result.data && (
                  <div className="grid grid-cols-2 md:grid-cols-5 gap-3 mt-4">
                    <div className="bg-white rounded-lg p-3 text-center border border-green-200">
                      <div className="text-2xl font-bold text-green-600">
                        {result.data.productsCreated}
                      </div>
                      <div className="text-xs text-gray-600 mt-1">Products</div>
                    </div>
                    <div className="bg-white rounded-lg p-3 text-center border border-green-200">
                      <div className="text-2xl font-bold text-green-600">
                        {result.data.ordersCreated}
                      </div>
                      <div className="text-xs text-gray-600 mt-1">Orders</div>
                    </div>
                    <div className="bg-white rounded-lg p-3 text-center border border-green-200">
                      <div className="text-2xl font-bold text-green-600">
                        {result.data.platformConnectionsCreated}
                      </div>
                      <div className="text-xs text-gray-600 mt-1">
                        Platforms
                      </div>
                    </div>
                    <div className="bg-white rounded-lg p-3 text-center border border-green-200">
                      <div className="text-2xl font-bold text-green-600">
                        {result.data.orderItemsCreated}
                      </div>
                      <div className="text-xs text-gray-600 mt-1">Items</div>
                    </div>
                    <div className="bg-white rounded-lg p-3 text-center border border-green-200">
                      <div className="text-2xl font-bold text-green-600">
                        {result.data.productMappingsCreated}
                      </div>
                      <div className="text-xs text-gray-600 mt-1">Mappings</div>
                    </div>
                  </div>
                )}
                {result.type === "success" && (
                  <p className="text-sm text-green-700 mt-4">
                    ✨ You can now test the app with realistic data! Check the
                    Products, Orders, and Platforms pages.
                  </p>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Next Steps */}
        <div className="relative bg-white rounded-2xl border border-gray-200/50 p-6 shadow-lg overflow-hidden">
          <div className="absolute top-0 left-0 w-64 h-64 bg-gradient-to-br from-blue-500/5 to-transparent rounded-full blur-3xl"></div>
          <div className="relative z-10">
            <h3 className="text-lg font-bold text-gray-900 mb-4">
              🧪 Testing Steps:
            </h3>
            <ol className="space-y-2 text-sm text-gray-700">
              <li className="flex items-start space-x-2">
                <span className="flex-shrink-0 w-6 h-6 bg-blue-100 rounded-full flex items-center justify-center text-blue-600 font-bold text-xs">
                  1
                </span>
                <span>
                  Click <strong>"Seed Test Data"</strong> to create mock data
                </span>
              </li>
              <li className="flex items-start space-x-2">
                <span className="flex-shrink-0 w-6 h-6 bg-blue-100 rounded-full flex items-center justify-center text-blue-600 font-bold text-xs">
                  2
                </span>
                <span>
                  Go to <strong>Products page</strong> - See 8 products
                </span>
              </li>
              <li className="flex items-start space-x-2">
                <span className="flex-shrink-0 w-6 h-6 bg-blue-100 rounded-full flex items-center justify-center text-blue-600 font-bold text-xs">
                  3
                </span>
                <span>
                  Go to <strong>Orders page</strong> - See 6 orders, test
                  filters
                </span>
              </li>
              <li className="flex items-start space-x-2">
                <span className="flex-shrink-0 w-6 h-6 bg-blue-100 rounded-full flex items-center justify-center text-blue-600 font-bold text-xs">
                  4
                </span>
                <span>
                  Go to <strong>Invoices page</strong> - Create invoices from
                  orders
                </span>
              </li>
              <li className="flex items-start space-x-2">
                <span className="flex-shrink-0 w-6 h-6 bg-blue-100 rounded-full flex items-center justify-center text-blue-600 font-bold text-xs">
                  5
                </span>
                <span>
                  Go to <strong>Platforms page</strong> - See connected
                  platforms
                </span>
              </li>
            </ol>
          </div>
        </div>
      </div>
    </Layout>
  );
}
