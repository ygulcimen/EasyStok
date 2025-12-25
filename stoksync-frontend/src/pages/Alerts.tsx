import { useState, useEffect } from 'react';
import { alertsAPI } from '../services/api';
import Layout from '../components/layout/Layout';
import Swal from 'sweetalert2';
import {
  Bell,
  AlertTriangle,
  AlertCircle,
  Info,
  CheckCircle,
  RefreshCw,
  CheckCheck,
  X,
  Package,
  TrendingDown,
  Clock,
} from 'lucide-react';

interface Alert {
  id: number;
  productId: number;
  productName: string;
  productCode: string;
  alertType: number;
  alertTypeText: string;
  severity: number;
  severityText: string;
  message: string;
  currentStock: number;
  safetyStock: number;
  daysUntilStockout?: number;
  avgDailySales?: number;
  isRead: boolean;
  isDismissed: boolean;
  createdAt: string;
  timeAgo: string;
}

interface AlertSummary {
  totalAlerts: number;
  unreadAlerts: number;
  criticalCount: number;
  warningCount: number;
  infoCount: number;
}

export default function Alerts() {
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [summary, setSummary] = useState<AlertSummary>({
    totalAlerts: 0,
    unreadAlerts: 0,
    criticalCount: 0,
    warningCount: 0,
    infoCount: 0,
  });
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'all' | 'critical' | 'warning' | 'info'>('all');
  const [includeRead, setIncludeRead] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    loadAlerts();
  }, [filter, includeRead]);

  const loadAlerts = async () => {
    setLoading(true);
    try {
      const severityMap: Record<string, number | undefined> = {
        all: undefined,
        critical: 0,
        warning: 1,
        info: 2,
      };

      const response = await alertsAPI.getAll({
        severity: severityMap[filter],
        includeRead,
      });

      setAlerts(response.alerts);
      setSummary(response.summary);
    } catch (error) {
      console.error('Failed to load alerts:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleMarkAsRead = async (alertId: number) => {
    try {
      await alertsAPI.markAsRead([alertId]);
      setAlerts(alerts.map(a =>
        a.id === alertId ? { ...a, isRead: true } : a
      ));
      setSummary(prev => ({
        ...prev,
        unreadAlerts: prev.unreadAlerts - 1,
      }));
    } catch (error) {
      console.error('Failed to mark as read:', error);
    }
  };

  const handleMarkAllAsRead = async () => {
    try {
      await alertsAPI.markAllAsRead();
      setAlerts(alerts.map(a => ({ ...a, isRead: true })));
      setSummary(prev => ({
        ...prev,
        unreadAlerts: 0,
        criticalCount: 0,
        warningCount: 0,
        infoCount: 0,
      }));
      Swal.fire({
        icon: 'success',
        title: 'Başarılı',
        text: 'Tüm uyarılar okundu olarak işaretlendi',
        background: '#1e293b',
        color: '#fff',
        confirmButtonColor: '#22c55e',
        timer: 2000,
        timerProgressBar: true,
      });
    } catch (error) {
      console.error('Failed to mark all as read:', error);
    }
  };

  const handleDismiss = async (alertId: number) => {
    try {
      await alertsAPI.dismiss([alertId]);
      setAlerts(alerts.filter(a => a.id !== alertId));
      setSummary(prev => ({
        ...prev,
        totalAlerts: prev.totalAlerts - 1,
        unreadAlerts: alerts.find(a => a.id === alertId)?.isRead ? prev.unreadAlerts : prev.unreadAlerts - 1,
      }));
    } catch (error) {
      console.error('Failed to dismiss:', error);
    }
  };

  const handleGenerateAlerts = async () => {
    setRefreshing(true);
    try {
      const result = await alertsAPI.generate();
      Swal.fire({
        icon: 'success',
        title: 'Başarılı',
        text: `${result.count} yeni uyarı oluşturuldu`,
        background: '#1e293b',
        color: '#fff',
        confirmButtonColor: '#22c55e',
        timer: 2500,
        timerProgressBar: true,
      });
      loadAlerts();
    } catch (error) {
      console.error('Failed to generate alerts:', error);
      Swal.fire({
        icon: 'error',
        title: 'Hata',
        text: 'Uyarılar oluşturulurken bir hata oluştu',
        background: '#1e293b',
        color: '#fff',
        confirmButtonColor: '#22c55e',
      });
    } finally {
      setRefreshing(false);
    }
  };

  const getSeverityConfig = (severity: number) => {
    switch (severity) {
      case 0: // Critical
        return {
          icon: AlertTriangle,
          bgColor: 'bg-red-500',
          lightBg: 'bg-red-50',
          borderColor: 'border-red-500',
          textColor: 'text-red-600',
          badgeBg: 'bg-red-100',
          badgeText: 'text-red-700',
        };
      case 1: // Warning
        return {
          icon: AlertCircle,
          bgColor: 'bg-orange-500',
          lightBg: 'bg-orange-50',
          borderColor: 'border-orange-500',
          textColor: 'text-orange-600',
          badgeBg: 'bg-orange-100',
          badgeText: 'text-orange-700',
        };
      case 2: // Info
        return {
          icon: Info,
          bgColor: 'bg-yellow-500',
          lightBg: 'bg-yellow-50',
          borderColor: 'border-yellow-500',
          textColor: 'text-yellow-600',
          badgeBg: 'bg-yellow-100',
          badgeText: 'text-yellow-700',
        };
      default:
        return {
          icon: Bell,
          bgColor: 'bg-gray-500',
          lightBg: 'bg-gray-50',
          borderColor: 'border-gray-500',
          textColor: 'text-gray-600',
          badgeBg: 'bg-gray-100',
          badgeText: 'text-gray-700',
        };
    }
  };

  if (loading) {
    return (
      <Layout>
        <div className="flex items-center justify-center min-h-[60vh]">
          <div className="text-center">
            <div className="w-16 h-16 border-4 border-green-500/30 border-t-green-500 rounded-full animate-spin mx-auto mb-4"></div>
            <p className="text-slate-600 font-medium">Uyarılar yükleniyor...</p>
          </div>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-center space-x-3">
            <div className="p-3 bg-gradient-to-br from-orange-500 to-red-600 rounded-xl shadow-lg shadow-orange-500/30">
              <Bell className="w-7 h-7 text-white" />
            </div>
            <div>
              <h1 className="text-3xl font-extrabold bg-gradient-to-r from-gray-900 to-gray-600 bg-clip-text text-transparent">
                Stok Uyarıları
              </h1>
              <p className="text-slate-600 font-medium mt-0.5">
                Düşük stok ve kritik durumları takip edin
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={handleGenerateAlerts}
              disabled={refreshing}
              className="flex items-center gap-2 px-4 py-2.5 bg-white border-2 border-slate-200 text-slate-700 rounded-xl hover:bg-slate-50 hover:border-slate-300 transition-all font-semibold disabled:opacity-50"
            >
              <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
              <span>Yenile</span>
            </button>
            {summary.unreadAlerts > 0 && (
              <button
                onClick={handleMarkAllAsRead}
                className="flex items-center gap-2 px-4 py-2.5 bg-gradient-to-r from-green-500 to-emerald-600 text-white rounded-xl hover:shadow-lg hover:shadow-green-500/30 transition-all font-semibold"
              >
                <CheckCheck className="w-4 h-4" />
                <span>Tümünü Okundu İşaretle</span>
              </button>
            )}
          </div>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Total */}
          <div className="relative bg-white rounded-2xl border border-slate-200/60 p-5 shadow-lg shadow-slate-200/50 overflow-hidden">
            <div className="absolute top-0 right-0 w-24 h-24 bg-gradient-to-br from-slate-500/10 to-transparent rounded-full blur-2xl"></div>
            <div className="relative z-10">
              <div className="flex items-center justify-between mb-3">
                <div className="w-12 h-12 bg-slate-100 rounded-xl flex items-center justify-center">
                  <Bell className="w-6 h-6 text-slate-600" />
                </div>
                <span className="text-3xl font-bold text-slate-900">{summary.totalAlerts}</span>
              </div>
              <p className="text-sm font-medium text-slate-500">Toplam Uyarı</p>
            </div>
          </div>

          {/* Critical */}
          <button
            onClick={() => setFilter(filter === 'critical' ? 'all' : 'critical')}
            className={`relative bg-white rounded-2xl border-2 p-5 shadow-lg overflow-hidden transition-all text-left ${
              filter === 'critical'
                ? 'border-red-500 shadow-red-200/50'
                : 'border-slate-200/60 shadow-slate-200/50 hover:border-red-300'
            }`}
          >
            <div className="absolute top-0 right-0 w-24 h-24 bg-gradient-to-br from-red-500/10 to-transparent rounded-full blur-2xl"></div>
            <div className="relative z-10">
              <div className="flex items-center justify-between mb-3">
                <div className="w-12 h-12 bg-red-100 rounded-xl flex items-center justify-center">
                  <AlertTriangle className="w-6 h-6 text-red-600" />
                </div>
                <span className="text-3xl font-bold text-red-600">{summary.criticalCount}</span>
              </div>
              <p className="text-sm font-medium text-slate-500">Kritik</p>
            </div>
          </button>

          {/* Warning */}
          <button
            onClick={() => setFilter(filter === 'warning' ? 'all' : 'warning')}
            className={`relative bg-white rounded-2xl border-2 p-5 shadow-lg overflow-hidden transition-all text-left ${
              filter === 'warning'
                ? 'border-orange-500 shadow-orange-200/50'
                : 'border-slate-200/60 shadow-slate-200/50 hover:border-orange-300'
            }`}
          >
            <div className="absolute top-0 right-0 w-24 h-24 bg-gradient-to-br from-orange-500/10 to-transparent rounded-full blur-2xl"></div>
            <div className="relative z-10">
              <div className="flex items-center justify-between mb-3">
                <div className="w-12 h-12 bg-orange-100 rounded-xl flex items-center justify-center">
                  <AlertCircle className="w-6 h-6 text-orange-600" />
                </div>
                <span className="text-3xl font-bold text-orange-600">{summary.warningCount}</span>
              </div>
              <p className="text-sm font-medium text-slate-500">Uyarı</p>
            </div>
          </button>

          {/* Info */}
          <button
            onClick={() => setFilter(filter === 'info' ? 'all' : 'info')}
            className={`relative bg-white rounded-2xl border-2 p-5 shadow-lg overflow-hidden transition-all text-left ${
              filter === 'info'
                ? 'border-yellow-500 shadow-yellow-200/50'
                : 'border-slate-200/60 shadow-slate-200/50 hover:border-yellow-300'
            }`}
          >
            <div className="absolute top-0 right-0 w-24 h-24 bg-gradient-to-br from-yellow-500/10 to-transparent rounded-full blur-2xl"></div>
            <div className="relative z-10">
              <div className="flex items-center justify-between mb-3">
                <div className="w-12 h-12 bg-yellow-100 rounded-xl flex items-center justify-center">
                  <Info className="w-6 h-6 text-yellow-600" />
                </div>
                <span className="text-3xl font-bold text-yellow-600">{summary.infoCount}</span>
              </div>
              <p className="text-sm font-medium text-slate-500">Bilgi</p>
            </div>
          </button>
        </div>

        {/* Filter Options */}
        <div className="flex items-center justify-between">
          <label className="flex items-center gap-3 cursor-pointer group">
            <div className="relative">
              <input
                type="checkbox"
                checked={includeRead}
                onChange={(e) => setIncludeRead(e.target.checked)}
                className="sr-only peer"
              />
              <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-green-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-green-500"></div>
            </div>
            <span className="text-sm font-medium text-slate-600 group-hover:text-slate-900">
              Okunmuşları da göster
            </span>
          </label>

          {filter !== 'all' && (
            <button
              onClick={() => setFilter('all')}
              className="text-sm font-medium text-green-600 hover:text-green-700 flex items-center gap-1"
            >
              <X className="w-4 h-4" />
              Filtreyi Temizle
            </button>
          )}
        </div>

        {/* Alerts List */}
        {alerts.length === 0 ? (
          <div className="relative bg-white rounded-2xl border border-slate-200/60 p-12 shadow-lg overflow-hidden">
            <div className="absolute inset-0 bg-gradient-to-br from-green-500/5 to-transparent"></div>
            <div className="relative z-10 text-center">
              <div className="w-20 h-20 bg-gradient-to-br from-green-500 to-emerald-600 rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-lg shadow-green-500/30">
                <CheckCircle className="w-10 h-10 text-white" />
              </div>
              <h3 className="text-xl font-bold text-gray-900 mb-2">Harika! Her Şey Yolunda</h3>
              <p className="text-slate-500 max-w-md mx-auto">
                Şu anda dikkat gerektiren bir uyarı bulunmuyor. Stok durumunuz gayet iyi görünüyor.
              </p>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            {alerts.map((alert) => {
              const config = getSeverityConfig(alert.severity);
              const Icon = config.icon;

              return (
                <div
                  key={alert.id}
                  className={`relative bg-white rounded-2xl border-l-4 ${config.borderColor} shadow-lg overflow-hidden transition-all ${
                    alert.isRead ? 'opacity-70' : 'hover:shadow-xl'
                  }`}
                >
                  <div className="p-5">
                    <div className="flex items-start gap-4">
                      {/* Icon */}
                      <div className={`flex-shrink-0 w-12 h-12 ${config.lightBg} rounded-xl flex items-center justify-center`}>
                        <Icon className={`w-6 h-6 ${config.textColor}`} />
                      </div>

                      {/* Content */}
                      <div className="flex-1 min-w-0">
                        {/* Header */}
                        <div className="flex items-center gap-2 mb-2 flex-wrap">
                          <span className={`px-2.5 py-1 text-xs font-semibold rounded-lg ${config.badgeBg} ${config.badgeText}`}>
                            {alert.alertTypeText}
                          </span>
                          <span className="flex items-center gap-1 text-xs text-slate-500">
                            <Clock className="w-3 h-3" />
                            {alert.timeAgo}
                          </span>
                          {!alert.isRead && (
                            <span className="flex items-center gap-1 text-xs text-green-600 font-medium">
                              <span className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></span>
                              Yeni
                            </span>
                          )}
                        </div>

                        {/* Product Info */}
                        <div className="flex items-center gap-2 mb-1">
                          <Package className="w-4 h-4 text-slate-400" />
                          <h3 className="font-bold text-gray-900 truncate">{alert.productName}</h3>
                        </div>
                        <p className="text-sm text-slate-500 mb-2">SKU: {alert.productCode}</p>
                        <p className="text-sm text-slate-700">{alert.message}</p>

                        {/* Stats */}
                        <div className="flex flex-wrap gap-4 mt-3 pt-3 border-t border-slate-100">
                          <div className="flex items-center gap-2">
                            <div className="w-8 h-8 bg-slate-100 rounded-lg flex items-center justify-center">
                              <Package className="w-4 h-4 text-slate-600" />
                            </div>
                            <div>
                              <p className="text-xs text-slate-500">Mevcut</p>
                              <p className="text-sm font-bold text-slate-900">{alert.currentStock}</p>
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            <div className="w-8 h-8 bg-orange-100 rounded-lg flex items-center justify-center">
                              <AlertTriangle className="w-4 h-4 text-orange-600" />
                            </div>
                            <div>
                              <p className="text-xs text-slate-500">Güvenlik</p>
                              <p className="text-sm font-bold text-slate-900">{alert.safetyStock}</p>
                            </div>
                          </div>
                          {alert.avgDailySales && (
                            <div className="flex items-center gap-2">
                              <div className="w-8 h-8 bg-blue-100 rounded-lg flex items-center justify-center">
                                <TrendingDown className="w-4 h-4 text-blue-600" />
                              </div>
                              <div>
                                <p className="text-xs text-slate-500">Günlük Satış</p>
                                <p className="text-sm font-bold text-slate-900">{alert.avgDailySales.toFixed(1)}</p>
                              </div>
                            </div>
                          )}
                          {alert.daysUntilStockout && (
                            <div className="flex items-center gap-2">
                              <div className="w-8 h-8 bg-red-100 rounded-lg flex items-center justify-center">
                                <Clock className="w-4 h-4 text-red-600" />
                              </div>
                              <div>
                                <p className="text-xs text-slate-500">Tükenme</p>
                                <p className="text-sm font-bold text-red-600">~{alert.daysUntilStockout} gün</p>
                              </div>
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Actions */}
                      <div className="flex-shrink-0 flex flex-col gap-2">
                        {!alert.isRead && (
                          <button
                            onClick={() => handleMarkAsRead(alert.id)}
                            className="flex items-center gap-1.5 px-3 py-2 text-sm font-medium text-slate-600 hover:text-green-600 hover:bg-green-50 rounded-lg transition-colors"
                          >
                            <CheckCircle className="w-4 h-4" />
                            <span>Okundu</span>
                          </button>
                        )}
                        <button
                          onClick={() => handleDismiss(alert.id)}
                          className="flex items-center gap-1.5 px-3 py-2 text-sm font-medium text-slate-600 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                        >
                          <X className="w-4 h-4" />
                          <span>Kapat</span>
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </Layout>
  );
}
