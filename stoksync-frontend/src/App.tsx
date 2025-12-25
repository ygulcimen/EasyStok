import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { useEffect, useState } from 'react';
import Landing from './pages/Landing';
import Login from './pages/Login';
import Register from './pages/Register';
import Pricing from './pages/Pricing';
import Dashboard from './pages/Dashboard';
import Products from './pages/Products';
import Orders from './pages/Orders';
import Platforms from './pages/Platforms';
import Settings from './pages/Settings';
import Alerts from './pages/Alerts';
import Movements from './pages/Movements';
import TestData from './pages/TestData';
import KVKK from './pages/KVKK';
import Terms from './pages/Terms';
import Checkout from './pages/Checkout';
import PaymentCallback from './pages/PaymentCallback';
import VerifyEmail from './pages/VerifyEmail';
import { paymentAPI } from './services/api';

// Protected Route Component - requires active subscription
function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const token = localStorage.getItem('token');
  const location = useLocation();
  const [subscriptionStatus, setSubscriptionStatus] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const checkSubscription = async () => {
      if (!token) {
        setLoading(false);
        return;
      }
      try {
        const status = await paymentAPI.getSubscriptionStatus();
        setSubscriptionStatus(status.status || 'NO_SUBSCRIPTION');
      } catch (error) {
        console.error('Failed to check subscription:', error);
        setSubscriptionStatus('ERROR');
      } finally {
        setLoading(false);
      }
    };
    checkSubscription();
  }, [token, location.pathname]);

  if (!token) {
    return <Navigate to="/login" />;
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center">
        <div className="text-white">Yükleniyor...</div>
      </div>
    );
  }

  // If subscription is pending, redirect to checkout
  if (subscriptionStatus === 'Pending' || subscriptionStatus === 'NO_SUBSCRIPTION') {
    return <Navigate to="/checkout" />;
  }

  return <>{children}</>;
}

// Auth Route Component - only checks for login, not subscription
function AuthRoute({ children }: { children: React.ReactNode }) {
  const token = localStorage.getItem('token');
  return token ? <>{children}</> : <Navigate to="/login" />;
}

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route path="/login" element={<Login />} />
        <Route path="/pricing" element={<Pricing />} />
        <Route path="/register" element={<Register />} />
        <Route
          path="/dashboard"
          element={
            <ProtectedRoute>
              <Dashboard />
            </ProtectedRoute>
          }
        />
        <Route
          path="/products"
          element={
            <ProtectedRoute>
              <Products />
            </ProtectedRoute>
          }
        />
        <Route
          path="/orders"
          element={
            <ProtectedRoute>
              <Orders />
            </ProtectedRoute>
          }
        />
        <Route
          path="/platforms"
          element={
            <ProtectedRoute>
              <Platforms />
            </ProtectedRoute>
          }
        />
        <Route
          path="/settings"
          element={
            <ProtectedRoute>
              <Settings />
            </ProtectedRoute>
          }
        />
        <Route
          path="/alerts"
          element={
            <ProtectedRoute>
              <Alerts />
            </ProtectedRoute>
          }
        />
        <Route
          path="/movements"
          element={
            <ProtectedRoute>
              <Movements />
            </ProtectedRoute>
          }
        />
        <Route
          path="/test-data"
          element={
            <ProtectedRoute>
              <TestData />
            </ProtectedRoute>
          }
        />
        <Route path="/kvkk" element={<KVKK />} />
        <Route path="/terms" element={<Terms />} />
        <Route
          path="/checkout"
          element={
            <AuthRoute>
              <Checkout />
            </AuthRoute>
          }
        />
        <Route path="/payment/callback" element={<PaymentCallback />} />
        <Route path="/verify-email" element={<VerifyEmail />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
