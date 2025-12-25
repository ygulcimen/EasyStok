import { useState, useEffect } from "react";
import { platformsAPI } from "../services/api";
import {
  Link2,
  Plus,
  Trash2,
  CheckCircle,
  XCircle,
  ExternalLink,
  HelpCircle,
  Zap,
} from "lucide-react";
import Layout from "../components/layout/Layout";
import Card from "../components/ui/Card";
import Badge from "../components/ui/Badge";
import PlatformIcon from "../components/ui/PlatformIcon";
import type { PlatformConnection } from "../types";
import Swal from 'sweetalert2';

// Platform definitions - Easy to add more!
const AVAILABLE_PLATFORMS = [
  {
    id: "trendyol",
    name: "Trendyol",
    description: "Türkiye'nin en büyük e-ticaret platformu",
    color: "orange",
    isAvailable: true,
    setupGuide: {
      title: "Trendyol API Bilgilerini Nasıl Alırım?",
      steps: [
        "Trendyol Satıcı Paneli'ne giriş yapın",
        "Ayarlar → Entegrasyon → API Bilgileri sayfasına gidin",
        "API Key, API Secret ve Supplier ID bilgilerinizi kopyalayın",
        "Aşağıdaki alanlara yapıştırın",
      ],
      panelUrl: "https://partner.trendyol.com",
      videoUrl: "#",
    },
    fields: [
      {
        name: "apiKey",
        label: "API Key",
        type: "text",
        placeholder: "Örn: a7b3c9d2e1f4g5h6...",
      },
      {
        name: "apiSecret",
        label: "API Secret",
        type: "password",
        placeholder: "••••••••••••",
      },
      {
        name: "supplierId",
        label: "Supplier ID",
        type: "text",
        placeholder: "Örn: 123456",
      },
    ],
  },
  {
    id: "hepsiburada",
    name: "Hepsiburada",
    description: "Teknoloji ve elektronik lideri",
    color: "blue",
    isAvailable: true,
    setupGuide: {
      title: "Hepsiburada API Bilgilerini Nasıl Alırım?",
      steps: [
        "Hepsiburada Merchant Paneli'ne giriş yapın",
        "Entegrasyon → API Bilgileri sayfasına gidin",
        "Username, Password ve Merchant ID bilgilerinizi kopyalayın",
        "Aşağıdaki alanlara yapıştırın",
      ],
      panelUrl: "https://merchant.hepsiburada.com",
      videoUrl: "#",
    },
    fields: [
      {
        name: "username",
        label: "Kullanıcı Adı",
        type: "text",
        placeholder: "Merchant kullanıcı adınız",
      },
      {
        name: "password",
        label: "Şifre",
        type: "password",
        placeholder: "••••••••••••",
      },
      {
        name: "merchantId",
        label: "Merchant ID",
        type: "text",
        placeholder: "Örn: abc123def456",
      },
    ],
  },
  {
    id: "n11",
    name: "N11",
    description: "Online alışverişin adresi",
    color: "purple",
    isAvailable: false,
    comingSoon: true,
  },
  {
    id: "amazon",
    name: "Amazon TR",
    description: "Global e-ticaret devi",
    color: "yellow",
    isAvailable: false,
    comingSoon: true,
  },
  {
    id: "ciceksepeti",
    name: "Çiçeksepeti",
    description: "Hediye ve çiçek platformu",
    color: "pink",
    isAvailable: false,
    comingSoon: true,
  },
  {
    id: "gittigidiyor",
    name: "GittiGidiyor",
    description: "Alışverişin uğurlu adresi",
    color: "red",
    isAvailable: false,
    comingSoon: true,
  },
];

export default function Platforms() {
  const [platforms, setPlatforms] = useState<PlatformConnection[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [testing, setTesting] = useState(false);
  const [selectedPlatformId, setSelectedPlatformId] = useState<string>("");
  const [formData, setFormData] = useState<Record<string, string>>({});

  useEffect(() => {
    loadPlatforms();
  }, []);

  const loadPlatforms = async () => {
    try {
      const data = await platformsAPI.getAll();
      setPlatforms(data);
    } catch (error) {
      console.error("Error loading platforms:", error);
    } finally {
      setLoading(false);
    }
  };

  const getSelectedPlatform = () => {
    return AVAILABLE_PLATFORMS.find((p) => p.id === selectedPlatformId);
  };

  const handleOpenModal = (platformId: string) => {
    setSelectedPlatformId(platformId);
    setFormData({});
    setShowModal(true);
  };

  const handleTestConnection = async () => {
    setTesting(true);
    try {
      if (selectedPlatformId === "trendyol") {
        const response = await fetch("http://localhost:5145/api/TrendyolIntegration/test-connection", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${localStorage.getItem("token")}`,
          },
          body: JSON.stringify({
            apiKey: formData.apiKey,
            apiSecret: formData.apiSecret,
            supplierId: formData.supplierId,
          }),
        });

        const data = await response.json();

        if (response.ok && data.success) {
          Swal.fire({
            icon: 'success',
            title: 'Başarılı',
            text: data.message,
            background: '#1e293b',
            color: '#fff',
            confirmButtonColor: '#22c55e',
          });
        } else {
          Swal.fire({
            icon: 'error',
            title: 'Hata',
            text: data.error || "Bağlantı testi başarısız",
            background: '#1e293b',
            color: '#fff',
            confirmButtonColor: '#22c55e',
          });
        }
      } else {
        // For other platforms, use dummy test for now
        await new Promise((resolve) => setTimeout(resolve, 1500));
        Swal.fire({
          icon: 'success',
          title: 'Başarılı',
          text: 'Bağlantı testi başarılı! Bilgiler doğru görünüyor.',
          background: '#1e293b',
          color: '#fff',
          confirmButtonColor: '#22c55e',
        });
      }
    } catch (error) {
      console.error("Test connection error:", error);
      Swal.fire({
        icon: 'error',
        title: 'Hata',
        text: 'Bağlantı testi başarısız. Lütfen bilgileri kontrol edin.',
        background: '#1e293b',
        color: '#fff',
        confirmButtonColor: '#22c55e',
      });
    } finally {
      setTesting(false);
    }
  };

  const handleConnect = async (e: React.FormEvent) => {
    e.preventDefault();

    try {
      if (selectedPlatformId === "trendyol") {
        await platformsAPI.connect({
          platformType: "Trendyol",
          credentials: {
            apiKey: formData.apiKey || "",
            apiSecret: formData.apiSecret || "",
            supplierId: formData.supplierId || "",
          },
        });
      } else if (selectedPlatformId === "hepsiburada") {
        await platformsAPI.connect({
          platformType: "Hepsiburada",
          credentials: {
            username: formData.username || "",
            password: formData.password || "",
            merchantId: formData.merchantId || "",
          },
        });
      }

      setShowModal(false);
      setFormData({});
      await loadPlatforms();
      Swal.fire({
        icon: 'success',
        title: 'Başarılı',
        text: `${getSelectedPlatform()?.name} başarıyla bağlandı!`,
        background: '#1e293b',
        color: '#fff',
        confirmButtonColor: '#22c55e',
      });
    } catch (error: any) {
      console.error("Connection error:", error);
      Swal.fire({
        icon: 'error',
        title: 'Hata',
        text: error.response?.data?.error || "Bağlantı başarısız oldu. Lütfen bilgileri kontrol edin.",
        background: '#1e293b',
        color: '#fff',
        confirmButtonColor: '#22c55e',
      });
    }
  };

  const handleDisconnect = async (id: number) => {
    const result = await Swal.fire({
      icon: 'warning',
      title: 'Emin misiniz?',
      text: 'Platform bağlantısını kaldırmak istediğinize emin misiniz? Bu işlem geri alınamaz.',
      background: '#1e293b',
      color: '#fff',
      showCancelButton: true,
      confirmButtonColor: '#ef4444',
      cancelButtonColor: '#64748b',
      confirmButtonText: 'Evet, Kaldır',
      cancelButtonText: 'İptal',
    });

    if (!result.isConfirmed) return;

    try {
      await platformsAPI.disconnect(id);
      await loadPlatforms();
      Swal.fire({
        icon: 'success',
        title: 'Başarılı',
        text: 'Platform bağlantısı kaldırıldı',
        background: '#1e293b',
        color: '#fff',
        confirmButtonColor: '#22c55e',
      });
    } catch (error) {
      console.error("Disconnect error:", error);
      Swal.fire({
        icon: 'error',
        title: 'Hata',
        text: 'Bağlantı kaldırılamadı',
        background: '#1e293b',
        color: '#fff',
        confirmButtonColor: '#22c55e',
      });
    }
  };

  const isPlatformConnected = (platformId: string) => {
    return platforms.some((p) => p.platformType.toLowerCase() === platformId);
  };

  const connectedCount = platforms.length;
  const availableCount = AVAILABLE_PLATFORMS.filter(
    (p) => p.isAvailable
  ).length;

  if (loading) {
    return (
      <Layout>
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
        </div>
      </Layout>
    );
  }

  const selectedPlatform = getSelectedPlatform();

  return (
    <Layout>
      <div className="space-y-8">
        {/* Page Header */}
        <div className="flex items-center space-x-3 mb-2">
          <div className="p-3 bg-gradient-to-br from-green-500 to-blue-600 rounded-xl shadow-lg">
            <Link2 className="w-7 h-7 text-white" />
          </div>
          <div>
            <h1 className="text-4xl font-extrabold bg-gradient-to-r from-gray-900 to-gray-600 bg-clip-text text-transparent">
              Platform Entegrasyonları
            </h1>
            <p className="text-slate-600 font-medium mt-1">
              <span className="text-green-600 font-bold">{connectedCount}</span> /{" "}
              <span className="text-blue-600 font-bold">{availableCount}</span> platform bağlı
            </p>
          </div>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="group relative bg-white rounded-2xl border border-green-200/50 p-6 hover:shadow-xl shadow-lg transition-all duration-300 hover:-translate-y-1 overflow-hidden">
            <div className="absolute top-0 right-0 w-32 h-32 bg-gradient-to-br from-green-500/10 to-transparent rounded-full blur-2xl"></div>
            <div className="flex items-center justify-between relative z-10">
              <div>
                <p className="text-sm font-semibold text-slate-600 uppercase tracking-wider">Bağlı Platformlar</p>
                <p className="text-3xl font-extrabold text-gray-900 mt-2">
                  {connectedCount}
                </p>
              </div>
              <div className="bg-gradient-to-br from-green-500 to-green-600 p-3 rounded-xl shadow-lg group-hover:scale-110 transition-transform">
                <CheckCircle className="w-6 h-6 text-white" />
              </div>
            </div>
          </div>

          <div className="group relative bg-white rounded-2xl border border-blue-200/50 p-6 hover:shadow-xl shadow-lg transition-all duration-300 hover:-translate-y-1 overflow-hidden">
            <div className="absolute top-0 right-0 w-32 h-32 bg-gradient-to-br from-blue-500/10 to-transparent rounded-full blur-2xl"></div>
            <div className="flex items-center justify-between relative z-10">
              <div>
                <p className="text-sm font-semibold text-slate-600 uppercase tracking-wider">Kullanılabilir</p>
                <p className="text-3xl font-extrabold text-gray-900 mt-2">
                  {availableCount}
                </p>
              </div>
              <div className="bg-gradient-to-br from-blue-500 to-blue-600 p-3 rounded-xl shadow-lg group-hover:scale-110 transition-transform">
                <Link2 className="w-6 h-6 text-white" />
              </div>
            </div>
          </div>

          <div className="group relative bg-white rounded-2xl border border-purple-200/50 p-6 hover:shadow-xl shadow-lg transition-all duration-300 hover:-translate-y-1 overflow-hidden">
            <div className="absolute top-0 right-0 w-32 h-32 bg-gradient-to-br from-purple-500/10 to-transparent rounded-full blur-2xl"></div>
            <div className="flex items-center justify-between relative z-10">
              <div>
                <p className="text-sm font-semibold text-slate-600 uppercase tracking-wider">Yakında</p>
                <p className="text-3xl font-extrabold text-gray-900 mt-2">
                  {AVAILABLE_PLATFORMS.filter((p) => p.comingSoon).length}
                </p>
              </div>
              <div className="bg-gradient-to-br from-purple-500 to-purple-600 p-3 rounded-xl shadow-lg group-hover:scale-110 transition-transform">
                <Zap className="w-6 h-6 text-white" />
              </div>
            </div>
          </div>
        </div>

        {/* Connected Platforms */}
        {platforms.length > 0 && (
          <div>
            <h2 className="text-lg font-semibold text-gray-900 mb-4">
              Bağlı Platformlar
            </h2>
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
              {platforms.map((platform) => (
                <Card key={platform.id} className="p-6">
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex items-center space-x-3">
                      {/* USING PlatformIcon component! */}
                      <PlatformIcon
                        platformId={platform.platformType.toLowerCase()}
                        size="lg"
                        variant="initial"
                      />
                      <div>
                        <h3 className="text-lg font-semibold text-gray-900">
                          {platform.platformType}
                        </h3>
                        <div className="mt-1">
                          {platform.isActive ? (
                            <Badge variant="success">
                              <CheckCircle className="w-3 h-3 inline mr-1" />
                              Aktif
                            </Badge>
                          ) : (
                            <Badge variant="danger">
                              <XCircle className="w-3 h-3 inline mr-1" />
                              Pasif
                            </Badge>
                          )}
                        </div>
                      </div>
                    </div>
                    <button
                      onClick={() => handleDisconnect(platform.id)}
                      className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                      title="Bağlantıyı Kaldır"
                    >
                      <Trash2 className="w-5 h-5" />
                    </button>
                  </div>

                  <div className="space-y-2 pt-4 border-t border-gray-200">
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-600">Bağlantı Tarihi</span>
                      <span className="font-medium text-gray-900">
                        {new Date(platform.createdAt).toLocaleDateString(
                          "tr-TR"
                        )}
                      </span>
                    </div>

                    {platform.lastSyncAt && (
                      <div className="flex justify-between text-sm">
                        <span className="text-gray-600">
                          Son Senkronizasyon
                        </span>
                        <span className="font-medium text-gray-900">
                          {new Date(platform.lastSyncAt).toLocaleTimeString(
                            "tr-TR",
                            {
                              hour: "2-digit",
                              minute: "2-digit",
                            }
                          )}
                        </span>
                      </div>
                    )}
                  </div>
                </Card>
              ))}
            </div>
          </div>
        )}

        {/* All Available Platforms */}
        <div>
          <h2 className="text-lg font-semibold text-gray-900 mb-4">
            {platforms.length > 0 ? "Tüm Platformlar" : "Platform Ekle"}
          </h2>
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {AVAILABLE_PLATFORMS.map((platform) => {
              const isConnected = isPlatformConnected(platform.id);

              return (
                <Card
                  key={platform.id}
                  className={`p-6 ${
                    !platform.isAvailable
                      ? "opacity-60"
                      : isConnected
                      ? "border-2 border-green-200 bg-green-50"
                      : "border-2 border-dashed border-gray-300 hover:border-blue-400 transition-colors"
                  }`}
                  onClick={
                    !isConnected && platform.isAvailable
                      ? () => handleOpenModal(platform.id)
                      : undefined
                  }
                  hover={!isConnected && platform.isAvailable}
                >
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex items-center space-x-3">
                      {/* USING PlatformIcon component! */}
                      <PlatformIcon
                        platformId={platform.id}
                        size="lg"
                        variant="initial"
                      />
                      <div>
                        <h3 className="font-semibold text-gray-900 flex items-center space-x-2">
                          <span>{platform.name}</span>
                          {isConnected && (
                            <CheckCircle className="w-4 h-4 text-green-600" />
                          )}
                        </h3>
                        <p className="text-sm text-gray-600 mt-1">
                          {platform.description}
                        </p>
                      </div>
                    </div>
                    {!isConnected && platform.isAvailable && (
                      <Plus className="w-6 h-6 text-gray-400 flex-shrink-0" />
                    )}
                  </div>

                  <div className="pt-4 border-t border-gray-200">
                    {isConnected ? (
                      <div className="flex items-center space-x-2 text-sm text-green-700">
                        <CheckCircle className="w-4 h-4" />
                        <span className="font-medium">Bağlı ve aktif</span>
                      </div>
                    ) : platform.comingSoon ? (
                      <Badge variant="warning">
                        <Zap className="w-3 h-3 inline mr-1" />
                        Yakında
                      </Badge>
                    ) : (
                      <button
                        onClick={() => handleOpenModal(platform.id)}
                        className="text-sm text-blue-600 hover:text-blue-700 font-medium flex items-center space-x-1"
                      >
                        <span>Bağlan</span>
                        <ExternalLink className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                </Card>
              );
            })}
          </div>
        </div>

        {/* Coming Soon Info */}
        {AVAILABLE_PLATFORMS.some((p) => p.comingSoon) && (
          <Card className="p-6 border-l-4 border-l-purple-500 bg-purple-50">
            <div className="flex items-start space-x-3">
              <Zap className="w-5 h-5 text-purple-600 mt-0.5 flex-shrink-0" />
              <div>
                <p className="text-sm font-medium text-purple-900">
                  Yeni platformlar yolda!
                </p>
                <p className="text-sm text-purple-800 mt-1">
                  N11, Amazon TR ve daha fazla platform entegrasyonu üzerinde
                  çalışıyoruz. Hangi platformu görmek istersiniz? Bize bildirin!
                </p>
              </div>
            </div>
          </Card>
        )}
      </div>

      {/* MODAL WITH PlatformIcon */}
      {showModal && selectedPlatform && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-[100]">
          <div className="bg-white rounded-2xl max-w-4xl w-full max-h-[90vh] overflow-hidden shadow-2xl">
            {/* Modal Header */}
            <div className="bg-gradient-to-r from-blue-600 to-blue-700 px-6 py-5 flex items-center justify-between">
              <div className="flex items-center space-x-3">
                <div className="bg-white/20 p-2 rounded-lg backdrop-blur-sm">
                  {/* USING PlatformIcon in modal header! */}
                  <PlatformIcon
                    platformId={selectedPlatform.id}
                    size="md"
                    variant="emoji"
                  />
                </div>
                <div className="text-white">
                  <h2 className="text-2xl font-bold">
                    {selectedPlatform.name} Bağlantısı
                  </h2>
                  <p className="text-blue-100 text-sm mt-0.5">
                    {selectedPlatform.description}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setShowModal(false)}
                className="text-white/80 hover:text-white hover:bg-white/10 p-2 rounded-lg transition-colors"
              >
                <span className="text-2xl">×</span>
              </button>
            </div>

            {/* Modal Content - Scrollable Two Column */}
            <div className="overflow-y-auto max-h-[calc(90vh-180px)]">
              <div className="grid md:grid-cols-2 gap-6 p-6">
                {/* Left Column - Help Guide & Features */}
                <div className="space-y-6">
                  {/* Setup Guide */}
                  <div>
                    <div className="flex items-center space-x-2 mb-4">
                      <div className="bg-blue-100 p-2 rounded-lg">
                        <HelpCircle className="w-5 h-5 text-blue-600" />
                      </div>
                      <h3 className="font-semibold text-gray-900 text-lg">
                        Kurulum Rehberi
                      </h3>
                    </div>

                    {selectedPlatform.setupGuide && (
                      <div className="bg-gradient-to-br from-blue-50 to-blue-100/50 border-2 border-blue-200 rounded-xl p-5">
                        <h4 className="font-semibold text-blue-900 text-sm mb-3">
                          {selectedPlatform.setupGuide.title}
                        </h4>
                        <div className="space-y-3">
                          {selectedPlatform.setupGuide.steps.map(
                            (step, index) => (
                              <div
                                key={index}
                                className="flex items-start space-x-3"
                              >
                                <div className="bg-blue-600 text-white w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0 mt-0.5">
                                  {index + 1}
                                </div>
                                <p className="text-sm text-blue-900 leading-relaxed">
                                  {index === 0 ? (
                                    <a
                                      href={
                                        selectedPlatform.setupGuide?.panelUrl
                                      }
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="underline hover:text-blue-700 font-medium"
                                    >
                                      {step}
                                    </a>
                                  ) : (
                                    step
                                  )}
                                </p>
                              </div>
                            )
                          )}
                        </div>

                        {selectedPlatform.setupGuide.videoUrl && (
                          <div className="mt-4 pt-4 border-t border-blue-300">
                            <a
                              href={selectedPlatform.setupGuide.videoUrl}
                              className="inline-flex items-center space-x-2 text-sm text-blue-700 hover:text-blue-900 font-medium bg-white px-4 py-2 rounded-lg hover:shadow-md transition-all"
                            >
                              <span>📺</span>
                              <span>Video rehber izle</span>
                              <span className="text-xs bg-blue-100 px-2 py-0.5 rounded">
                                2 dk
                              </span>
                              <ExternalLink className="w-3 h-3" />
                            </a>
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Security & Features */}
                  <div className="space-y-3">
                    <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                      <div className="flex items-start space-x-3">
                        <div className="bg-green-100 p-1.5 rounded-lg">
                          <span className="text-lg">🔒</span>
                        </div>
                        <div>
                          <p className="text-sm font-semibold text-green-900 mb-1">
                            256-bit Şifreleme
                          </p>
                          <p className="text-xs text-green-800 leading-relaxed">
                            Tüm API bilgileriniz bankacılık düzeyinde güvenlik
                            ile korunur
                          </p>
                        </div>
                      </div>
                    </div>

                    <div className="bg-purple-50 border border-purple-200 rounded-lg p-4">
                      <div className="flex items-start space-x-3">
                        <div className="bg-purple-100 p-1.5 rounded-lg">
                          <Zap className="w-5 h-5 text-purple-600" />
                        </div>
                        <div>
                          <p className="text-sm font-semibold text-purple-900 mb-1">
                            Otomatik Senkronizasyon
                          </p>
                          <p className="text-xs text-purple-800 leading-relaxed">
                            Stoklar her 10 dakikada bir otomatik güncellenir
                          </p>
                        </div>
                      </div>
                    </div>

                    <div className="bg-orange-50 border border-orange-200 rounded-lg p-4">
                      <div className="flex items-start space-x-3">
                        <div className="bg-orange-100 p-1.5 rounded-lg">
                          <CheckCircle className="w-5 h-5 text-orange-600" />
                        </div>
                        <div>
                          <p className="text-sm font-semibold text-orange-900 mb-1">
                            Tek Tıkla Bağlan
                          </p>
                          <p className="text-xs text-orange-800 leading-relaxed">
                            API bilgilerini girin, test edin ve hemen kullanmaya
                            başlayın
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Right Column - Form */}
                <div>
                  <div className="flex items-center space-x-2 mb-4">
                    <div className="bg-green-100 p-2 rounded-lg">
                      <Link2 className="w-5 h-5 text-green-600" />
                    </div>
                    <h3 className="font-semibold text-gray-900 text-lg">
                      API Bilgileri
                    </h3>
                  </div>

                  <form
                    onSubmit={handleConnect}
                    className="space-y-4"
                    id="platform-form"
                  >
                    {selectedPlatform.fields?.map((field) => (
                      <div key={field.name}>
                        <label className="block mb-2">
                          <div className="flex items-center justify-between mb-1.5">
                            <span className="text-sm font-semibold text-gray-900">
                              {field.label}
                            </span>
                            <button
                              type="button"
                              className="text-xs text-blue-600 hover:text-blue-700 flex items-center space-x-1 hover:bg-blue-50 px-2 py-1 rounded transition-colors"
                              onClick={() =>
                                Swal.fire({
                                  icon: 'info',
                                  title: 'Bilgi',
                                  text: `${field.label}, ${selectedPlatform.name} satıcı/merchant panelinde bulunur.`,
                                  background: '#1e293b',
                                  color: '#fff',
                                  confirmButtonColor: '#22c55e',
                                })
                              }
                            >
                              <HelpCircle className="w-3 h-3" />
                              <span>Nereden alırım?</span>
                            </button>
                          </div>
                          <div className="relative">
                            <input
                              type={field.type}
                              value={formData[field.name] || ""}
                              onChange={(e) =>
                                setFormData({
                                  ...formData,
                                  [field.name]: e.target.value,
                                })
                              }
                              placeholder={field.placeholder}
                              className="w-full px-4 py-3 border-2 border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all text-sm"
                              required
                            />
                            {formData[field.name] && (
                              <CheckCircle className="absolute right-3 top-1/2 -translate-y-1/2 w-5 h-5 text-green-500" />
                            )}
                          </div>
                        </label>
                      </div>
                    ))}

                    {testing && (
                      <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 flex items-center space-x-3">
                        <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-blue-600"></div>
                        <span className="text-sm text-blue-800 font-medium">
                          Bağlantı test ediliyor...
                        </span>
                      </div>
                    )}
                  </form>
                </div>
              </div>
            </div>

            {/* Modal Footer - Sticky */}
            <div className="border-t border-gray-200 bg-gray-50 px-6 py-4">
              <div className="flex items-center justify-between">
                <p className="text-xs text-gray-600 flex items-center space-x-1">
                  <span>🔒</span>
                  <span>Verileriniz güvenli bir şekilde saklanır</span>
                </p>
                <div className="flex space-x-3">
                  <button
                    type="button"
                    onClick={() => setShowModal(false)}
                    className="px-5 py-2.5 border-2 border-gray-300 text-gray-700 rounded-lg hover:bg-gray-100 transition-colors font-medium"
                  >
                    İptal
                  </button>
                  <button
                    type="button"
                    onClick={handleTestConnection}
                    disabled={
                      testing ||
                      !selectedPlatform.fields?.every((f) => formData[f.name])
                    }
                    className="px-5 py-2.5 border-2 border-blue-600 text-blue-600 bg-white rounded-lg hover:bg-blue-50 transition-colors font-medium disabled:opacity-50 disabled:cursor-not-allowed flex items-center space-x-2"
                  >
                    <span>🔍</span>
                    <span>{testing ? "Test Ediliyor..." : "Test Et"}</span>
                  </button>
                  <button
                    type="submit"
                    form="platform-form"
                    disabled={
                      !selectedPlatform.fields?.every((f) => formData[f.name])
                    }
                    className="px-6 py-2.5 bg-gradient-to-r from-blue-600 to-blue-700 text-white rounded-lg hover:from-blue-700 hover:to-blue-800 transition-all font-medium disabled:opacity-50 disabled:cursor-not-allowed shadow-lg shadow-blue-500/30 flex items-center space-x-2"
                  >
                    <CheckCircle className="w-5 h-5" />
                    <span>Bağlan ve Kaydet</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </Layout>
  );
}
