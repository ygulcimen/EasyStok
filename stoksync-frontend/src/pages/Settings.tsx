import { useState, useEffect } from 'react';
import { userAPI, platformsAPI } from '../services/api';
import Layout from '../components/layout/Layout';
import type { PlatformConnection } from '../types';

export default function Settings() {
  const [activeTab, setActiveTab] = useState<'profile' | 'company' | 'platforms' | 'telegram' | 'notifications' | 'password'>('profile');
  const [loading, setLoading] = useState(false);
  const [initialLoading, setInitialLoading] = useState(true);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Profile state
  const [profile, setProfile] = useState({
    firstName: '',
    lastName: '',
    phoneNumber: '',
  });

  // Company state
  const [company, setCompany] = useState({
    companyName: '',
    taxNumber: '',
    taxOffice: '',
  });

  // Password state
  const [password, setPassword] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });

  // Notification preferences state
  const [notifications, setNotifications] = useState({
    telegramAlertNotifications: true,
    emailAlertNotifications: true,
    notifyCriticalAlerts: true,
    notifyWarningAlerts: true,
    notifyInfoAlerts: false,
  });

  // Platform credentials state
  const [platforms, setPlatforms] = useState<PlatformConnection[]>([]);

  // Telegram state
  const [telegramStatus, setTelegramStatus] = useState<{
    isConnected: boolean;
    username?: string;
    connectedAt?: string;
  } | null>(null);
  const [telegramLinkCode, setTelegramLinkCode] = useState<{
    code: string;
    expiresAt: string;
    deepLink: string;
  } | null>(null);
  const [telegramLoading, setTelegramLoading] = useState(false);

  useEffect(() => {
    loadProfile();
    loadPlatforms();
    loadTelegramStatus();
  }, []);

  const loadProfile = async () => {
    try {
      const data = await userAPI.getProfile();
      setProfile({
        firstName: data.firstName || '',
        lastName: data.lastName || '',
        phoneNumber: data.phoneNumber || '',
      });
      setCompany({
        companyName: data.companyName || '',
        taxNumber: data.taxNumber || '',
        taxOffice: data.taxOffice || '',
      });
      setNotifications({
        telegramAlertNotifications: data.telegramAlertNotifications ?? true,
        emailAlertNotifications: data.emailAlertNotifications ?? true,
        notifyCriticalAlerts: data.notifyCriticalAlerts ?? true,
        notifyWarningAlerts: data.notifyWarningAlerts ?? true,
        notifyInfoAlerts: data.notifyInfoAlerts ?? false,
      });
    } catch (error: any) {
      showMessage('error', error.response?.data?.message || 'Failed to load profile');
    } finally {
      setInitialLoading(false);
    }
  };

  const loadPlatforms = async () => {
    try {
      const data = await platformsAPI.getAll();
      setPlatforms(data);
    } catch (error: any) {
      showMessage('error', error.response?.data?.message || 'Failed to load platforms');
    }
  };

  const loadTelegramStatus = async () => {
    try {
      const data = await userAPI.getTelegramStatus();
      setTelegramStatus({
        isConnected: data.isConnected,
        username: data.username,
        connectedAt: data.connectedAt,
      });
    } catch (error: any) {
      console.error('Failed to load Telegram status:', error);
    }
  };

  const handleGenerateTelegramCode = async () => {
    setTelegramLoading(true);
    try {
      const data = await userAPI.generateTelegramCode();
      setTelegramLinkCode({
        code: data.linkCode,
        expiresAt: data.expiresAt,
        deepLink: data.deepLink,
      });
      showMessage('success', 'Baglanti kodu olusturuldu! 15 dakika icinde gecerlidir.');
    } catch (error: any) {
      showMessage('error', error.response?.data?.message || 'Kod olusturulamadi');
    } finally {
      setTelegramLoading(false);
    }
  };

  const handleDisconnectTelegram = async () => {
    if (!confirm('Telegram baglantisinizi kesmek istediginize emin misiniz?')) return;

    setTelegramLoading(true);
    try {
      await userAPI.disconnectTelegram();
      setTelegramStatus({ isConnected: false });
      setTelegramLinkCode(null);
      showMessage('success', 'Telegram baglantisi kesildi');
    } catch (error: any) {
      showMessage('error', error.response?.data?.message || 'Baglanti kesilemedi');
    } finally {
      setTelegramLoading(false);
    }
  };

  const showMessage = (type: 'success' | 'error', text: string) => {
    setMessage({ type, text });
    setTimeout(() => setMessage(null), 5000);
  };

  const handleProfileSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await userAPI.updateProfile({
        firstName: profile.firstName,
        lastName: profile.lastName,
        phoneNumber: profile.phoneNumber || undefined,
        companyName: company.companyName || undefined,
        taxNumber: company.taxNumber || undefined,
        taxOffice: company.taxOffice || undefined,
      });
      showMessage('success', 'Profile updated successfully');
    } catch (error: any) {
      showMessage('error', error.response?.data?.message || 'Failed to update profile');
    } finally {
      setLoading(false);
    }
  };

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (password.newPassword !== password.confirmPassword) {
      showMessage('error', 'New passwords do not match');
      return;
    }

    if (password.newPassword.length < 6) {
      showMessage('error', 'Password must be at least 6 characters');
      return;
    }

    setLoading(true);
    try {
      await userAPI.changePassword({
        currentPassword: password.currentPassword,
        newPassword: password.newPassword,
      });
      showMessage('success', 'Password changed successfully');
      setPassword({ currentPassword: '', newPassword: '', confirmPassword: '' });
    } catch (error: any) {
      showMessage('error', error.response?.data?.message || 'Failed to change password');
    } finally {
      setLoading(false);
    }
  };

  const handleNotificationsSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await userAPI.updateNotificationPreferences(notifications);
      showMessage('success', 'Bildirim tercihleri guncellendi');
    } catch (error: any) {
      showMessage('error', error.response?.data?.message || 'Bildirim tercihleri guncellenemedi');
    } finally {
      setLoading(false);
    }
  };

  if (initialLoading) {
    return (
      <Layout>
        <div className="p-6 flex items-center justify-center">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-600 mx-auto mb-4"></div>
            <p className="text-gray-600">Loading settings...</p>
          </div>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="p-6">
        <h1 className="text-2xl font-bold mb-6">Settings</h1>

      {message && (
        <div className={`mb-6 p-4 rounded-lg ${
          message.type === 'success'
            ? 'bg-green-50 text-green-800 border border-green-200'
            : 'bg-red-50 text-red-800 border border-red-200'
        }`}>
          {message.text}
        </div>
      )}

      {/* Tabs */}
      <div className="border-b border-gray-200 mb-6">
        <nav className="-mb-px flex space-x-8">
          <button
            onClick={() => setActiveTab('profile')}
            className={`py-4 px-1 border-b-2 font-medium text-sm ${
              activeTab === 'profile'
                ? 'border-green-500 text-green-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
            }`}
          >
            Profile
          </button>
          <button
            onClick={() => setActiveTab('company')}
            className={`py-4 px-1 border-b-2 font-medium text-sm ${
              activeTab === 'company'
                ? 'border-green-500 text-green-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
            }`}
          >
            Company Information
          </button>
          <button
            onClick={() => setActiveTab('platforms')}
            className={`py-4 px-1 border-b-2 font-medium text-sm ${
              activeTab === 'platforms'
                ? 'border-green-500 text-green-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
            }`}
          >
            Platform Credentials
          </button>
          <button
            onClick={() => setActiveTab('telegram')}
            className={`py-4 px-1 border-b-2 font-medium text-sm ${
              activeTab === 'telegram'
                ? 'border-blue-500 text-blue-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
            }`}
          >
            Telegram Bot
          </button>
          <button
            onClick={() => setActiveTab('notifications')}
            className={`py-4 px-1 border-b-2 font-medium text-sm ${
              activeTab === 'notifications'
                ? 'border-green-500 text-green-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
            }`}
          >
            Bildirimler
          </button>
          <button
            onClick={() => setActiveTab('password')}
            className={`py-4 px-1 border-b-2 font-medium text-sm ${
              activeTab === 'password'
                ? 'border-green-500 text-green-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
            }`}
          >
            Change Password
          </button>
        </nav>
      </div>

      {/* Profile Tab */}
      {activeTab === 'profile' && (
        <div className="bg-white rounded-lg shadow p-6">
          <h2 className="text-xl font-semibold mb-4">Personal Information</h2>
          <form onSubmit={handleProfileSubmit}>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  First Name
                </label>
                <input
                  type="text"
                  value={profile.firstName}
                  onChange={(e) => setProfile({ ...profile, firstName: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Last Name
                </label>
                <input
                  type="text"
                  value={profile.lastName}
                  onChange={(e) => setProfile({ ...profile, lastName: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Phone Number
                </label>
                <input
                  type="tel"
                  value={profile.phoneNumber}
                  onChange={(e) => setProfile({ ...profile, phoneNumber: e.target.value })}
                  placeholder="+90 5XX XXX XX XX"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
                />
                <p className="text-xs text-gray-500 mt-1">Iletisim icin telefon numaranizi ekleyin</p>
              </div>
            </div>
            <button
              type="submit"
              disabled={loading}
              className="px-6 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:bg-gray-400"
            >
              {loading ? 'Saving...' : 'Save Changes'}
            </button>
          </form>
        </div>
      )}

      {/* Company Tab */}
      {activeTab === 'company' && (
        <div className="bg-white rounded-lg shadow p-6">
          <h2 className="text-xl font-semibold mb-4">Company Information</h2>
          <form onSubmit={handleProfileSubmit}>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Company Name
                </label>
                <input
                  type="text"
                  value={company.companyName}
                  onChange={(e) => setCompany({ ...company, companyName: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Tax Number
                </label>
                <input
                  type="text"
                  value={company.taxNumber}
                  onChange={(e) => setCompany({ ...company, taxNumber: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Tax Office
                </label>
                <input
                  type="text"
                  value={company.taxOffice}
                  onChange={(e) => setCompany({ ...company, taxOffice: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
                />
              </div>
            </div>
            <button
              type="submit"
              disabled={loading}
              className="px-6 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:bg-gray-400"
            >
              {loading ? 'Saving...' : 'Save Changes'}
            </button>
          </form>
        </div>
      )}

      {/* Platform Credentials Tab */}
      {activeTab === 'platforms' && (
        <div className="bg-white rounded-lg shadow p-6">
          <h2 className="text-xl font-semibold mb-4">Platform Credentials</h2>
          <p className="text-gray-600 mb-4">
            Manage your marketplace platform connections. You can update or remove credentials as needed.
          </p>
          {platforms.length === 0 ? (
            <div className="text-center py-8 text-gray-500">
              No platform connections found. Connect a platform from the Platforms page.
            </div>
          ) : (
            <div className="space-y-4">
              {platforms.map((platform) => (
                <div key={platform.id} className="border border-gray-200 rounded-lg p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="font-semibold text-lg">{platform.platformType}</h3>
                      <p className="text-sm text-gray-500">
                        Status: <span className={platform.isActive ? 'text-green-600' : 'text-red-600'}>
                          {platform.isActive ? 'Active' : 'Inactive'}
                        </span>
                      </p>
                      <p className="text-xs text-gray-400 mt-1">
                        Connected on {new Date(platform.createdAt).toLocaleDateString()}
                      </p>
                    </div>
                    <button
                      onClick={() => window.location.href = '/platforms'}
                      className="px-4 py-2 text-green-600 border border-green-600 rounded-lg hover:bg-green-50"
                    >
                      Manage
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Telegram Bot Tab */}
      {activeTab === 'telegram' && (
        <div className="space-y-6">
          {/* Connection Status */}
          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-semibold flex items-center gap-2">
                <svg className="w-6 h-6 text-blue-500" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M11.944 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0a12 12 0 0 0-.056 0zm4.962 7.224c.1-.002.321.023.465.14a.506.506 0 0 1 .171.325c.016.093.036.306.02.472-.18 1.898-.962 6.502-1.36 8.627-.168.9-.499 1.201-.82 1.23-.696.065-1.225-.46-1.9-.902-1.056-.693-1.653-1.124-2.678-1.8-1.185-.78-.417-1.21.258-1.91.177-.184 3.247-2.977 3.307-3.23.007-.032.014-.15-.056-.212s-.174-.041-.249-.024c-.106.024-1.793 1.14-5.061 3.345-.48.33-.913.49-1.302.48-.428-.008-1.252-.241-1.865-.44-.752-.245-1.349-.374-1.297-.789.027-.216.325-.437.893-.663 3.498-1.524 5.83-2.529 6.998-3.014 3.332-1.386 4.025-1.627 4.476-1.635z"/>
                </svg>
                Telegram Bot
              </h2>
              {telegramStatus?.isConnected ? (
                <span className="px-3 py-1 rounded-full text-sm font-medium bg-green-100 text-green-800">
                  Bagli
                </span>
              ) : (
                <span className="px-3 py-1 rounded-full text-sm font-medium bg-yellow-100 text-yellow-800">
                  Bagli Degil
                </span>
              )}
            </div>

            {/* Connected State */}
            {telegramStatus?.isConnected ? (
              <div className="bg-green-50 border border-green-200 rounded-lg p-4 mb-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-green-800 font-medium">Telegram hesabiniz bagli!</p>
                    {telegramStatus.username && (
                      <p className="text-green-700 text-sm">@{telegramStatus.username}</p>
                    )}
                    {telegramStatus.connectedAt && (
                      <p className="text-green-600 text-xs mt-1">
                        Baglanti tarihi: {new Date(telegramStatus.connectedAt).toLocaleDateString('tr-TR')}
                      </p>
                    )}
                  </div>
                  <button
                    onClick={handleDisconnectTelegram}
                    disabled={telegramLoading}
                    className="px-4 py-2 text-red-600 border border-red-300 rounded-lg hover:bg-red-50 disabled:opacity-50"
                  >
                    {telegramLoading ? 'Isleniyor...' : 'Baglantıyı Kes'}
                  </button>
                </div>
              </div>
            ) : (
              /* Not Connected - Show Link Instructions */
              <div className="space-y-4">
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                  <p className="text-blue-800 mb-3">
                    <strong>Hesabinizi baglamak icin:</strong>
                  </p>
                  <ol className="list-decimal list-inside text-blue-700 space-y-2 text-sm">
                    <li>Asagidaki butona tiklayarak baglanti kodu olusturun</li>
                    <li>Telegram'da @EasyStok_Bot'a gidin</li>
                    <li>Bota <code className="bg-blue-100 px-1 rounded">/start KODUNUZ</code> yazin</li>
                  </ol>
                </div>

                {/* Generate Code Section */}
                <div className="border border-gray-200 rounded-lg p-4">
                  {telegramLinkCode ? (
                    <div className="text-center">
                      <p className="text-gray-600 mb-2">Baglanti Kodunuz:</p>
                      <div className="bg-gray-100 rounded-lg p-4 mb-3">
                        <span className="text-3xl font-mono font-bold text-blue-600 tracking-widest">
                          {telegramLinkCode.code}
                        </span>
                      </div>
                      <p className="text-sm text-gray-500 mb-3">
                        Bu kod {new Date(telegramLinkCode.expiresAt).toLocaleTimeString('tr-TR')} tarihine kadar gecerlidir.
                      </p>
                      <div className="flex gap-3 justify-center">
                        <a
                          href={telegramLinkCode.deepLink}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 flex items-center gap-2"
                        >
                          <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
                            <path d="M11.944 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0a12 12 0 0 0-.056 0zm4.962 7.224c.1-.002.321.023.465.14a.506.506 0 0 1 .171.325c.016.093.036.306.02.472-.18 1.898-.962 6.502-1.36 8.627-.168.9-.499 1.201-.82 1.23-.696.065-1.225-.46-1.9-.902-1.056-.693-1.653-1.124-2.678-1.8-1.185-.78-.417-1.21.258-1.91.177-.184 3.247-2.977 3.307-3.23.007-.032.014-.15-.056-.212s-.174-.041-.249-.024c-.106.024-1.793 1.14-5.061 3.345-.48.33-.913.49-1.302.48-.428-.008-1.252-.241-1.865-.44-.752-.245-1.349-.374-1.297-.789.027-.216.325-.437.893-.663 3.498-1.524 5.83-2.529 6.998-3.014 3.332-1.386 4.025-1.627 4.476-1.635z"/>
                          </svg>
                          Telegram'da Ac
                        </a>
                        <button
                          onClick={handleGenerateTelegramCode}
                          disabled={telegramLoading}
                          className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 disabled:opacity-50"
                        >
                          Yeni Kod Olustur
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="text-center">
                      <button
                        onClick={handleGenerateTelegramCode}
                        disabled={telegramLoading}
                        className="px-6 py-3 bg-blue-500 text-white rounded-lg hover:bg-blue-600 disabled:opacity-50 flex items-center gap-2 mx-auto"
                      >
                        {telegramLoading ? (
                          <>
                            <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24">
                              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                            </svg>
                            Olusturuluyor...
                          </>
                        ) : (
                          <>
                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1" />
                            </svg>
                            Baglanti Kodu Olustur
                          </>
                        )}
                      </button>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* How to Use */}
          <div className="bg-white rounded-lg shadow p-6">
            <h2 className="text-xl font-semibold mb-4">Nasil Kullanilir?</h2>
            <div className="space-y-4">
              <div className="flex gap-4">
                <div className="flex-shrink-0 w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center text-blue-600 font-bold">
                  1
                </div>
                <div>
                  <h3 className="font-medium">Telegram'da @EasyStokBot'u acin</h3>
                  <p className="text-gray-600 text-sm">Yukaridaki linke tiklayarak veya Telegram'da aratarak botu bulun</p>
                </div>
              </div>
              <div className="flex gap-4">
                <div className="flex-shrink-0 w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center text-blue-600 font-bold">
                  2
                </div>
                <div>
                  <h3 className="font-medium">/start komutu ile baslayin</h3>
                  <p className="text-gray-600 text-sm">Bot size hosgeldin mesaji gonderecek ve hesabinizi baglayacak</p>
                </div>
              </div>
              <div className="flex gap-4">
                <div className="flex-shrink-0 w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center text-blue-600 font-bold">
                  3
                </div>
                <div>
                  <h3 className="font-medium">Komutlari kullanmaya baslayin</h3>
                  <p className="text-gray-600 text-sm">Asagidaki komutlarla stoklarinizi yonetin</p>
                </div>
              </div>
            </div>
          </div>

          {/* Commands Reference */}
          <div className="bg-white rounded-lg shadow p-6">
            <h2 className="text-xl font-semibold mb-4">Kullanilabilir Komutlar</h2>
            <div className="space-y-4">
              <div className="border border-gray-200 rounded-lg p-4">
                <div className="flex items-center gap-2 mb-2">
                  <span className="bg-blue-100 text-blue-800 px-2 py-1 rounded font-mono text-sm">/stok URUN-KODU</span>
                </div>
                <p className="text-gray-600 text-sm">Urun stok durumunu sorgular</p>
                <p className="text-gray-400 text-xs mt-1">Ornek: /stok NIKE-001</p>
              </div>

              <div className="border border-gray-200 rounded-lg p-4">
                <div className="flex items-center gap-2 mb-2">
                  <span className="bg-blue-100 text-blue-800 px-2 py-1 rounded font-mono text-sm">/ekle URUN-KODU MIKTAR</span>
                </div>
                <p className="text-gray-600 text-sm">Stok ekler</p>
                <p className="text-gray-400 text-xs mt-1">Ornek: /ekle NIKE-001 10</p>
              </div>

              <div className="border border-gray-200 rounded-lg p-4">
                <div className="flex items-center gap-2 mb-2">
                  <span className="bg-blue-100 text-blue-800 px-2 py-1 rounded font-mono text-sm">/dus URUN-KODU MIKTAR</span>
                </div>
                <p className="text-gray-600 text-sm">Stok duser</p>
                <p className="text-gray-400 text-xs mt-1">Ornek: /dus NIKE-001 5</p>
              </div>

              <div className="border border-gray-200 rounded-lg p-4">
                <div className="flex items-center gap-2 mb-2">
                  <span className="bg-blue-100 text-blue-800 px-2 py-1 rounded font-mono text-sm">/dusukstok</span>
                </div>
                <p className="text-gray-600 text-sm">Dusuk stoklu urunleri listeler</p>
              </div>

              <div className="border border-gray-200 rounded-lg p-4">
                <div className="flex items-center gap-2 mb-2">
                  <span className="bg-blue-100 text-blue-800 px-2 py-1 rounded font-mono text-sm">/yardim</span>
                </div>
                <p className="text-gray-600 text-sm">Tum komutlari gosterir</p>
              </div>
            </div>
          </div>

          {/* Example Conversation */}
          <div className="bg-white rounded-lg shadow p-6">
            <h2 className="text-xl font-semibold mb-4">Ornek Konusma</h2>
            <div className="bg-slate-100 rounded-lg p-4 space-y-3">
              <div className="flex justify-end">
                <div className="bg-blue-500 text-white rounded-lg px-4 py-2 max-w-xs">
                  /stok NIKE-001
                </div>
              </div>
              <div className="flex justify-start">
                <div className="bg-white border border-gray-200 rounded-lg px-4 py-2 max-w-xs text-sm">
                  <p className="font-medium">Nike Air Max 90</p>
                  <p>Kod: NIKE-001</p>
                  <p>Stok: <strong>25</strong> adet</p>
                  <p className="text-gray-500">Guvenlik Stogu: 10 adet</p>
                </div>
              </div>
              <div className="flex justify-end">
                <div className="bg-blue-500 text-white rounded-lg px-4 py-2 max-w-xs">
                  /ekle NIKE-001 15
                </div>
              </div>
              <div className="flex justify-start">
                <div className="bg-white border border-gray-200 rounded-lg px-4 py-2 max-w-xs text-sm">
                  <p className="text-blue-600 font-medium">Stok Guncellendi!</p>
                  <p>Nike Air Max 90</p>
                  <p>Onceki: 25</p>
                  <p>Degisim: +15</p>
                  <p><strong>Yeni: 40</strong></p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Notifications Tab */}
      {activeTab === 'notifications' && (
        <div className="space-y-6">
          <div className="bg-white rounded-lg shadow p-6">
            <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
              <svg className="w-6 h-6 text-green-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
              </svg>
              Bildirim Tercihleri
            </h2>
            <p className="text-gray-600 mb-6">
              Stok uyarilari icin bildirim kanallarini ve onem derecelerini ayarlayin.
            </p>

            <form onSubmit={handleNotificationsSubmit}>
              {/* Notification Channels */}
              <div className="mb-8">
                <h3 className="text-lg font-medium text-gray-900 mb-4">Bildirim Kanallari</h3>
                <div className="space-y-4">
                  <label className="flex items-center justify-between p-4 border border-gray-200 rounded-lg hover:bg-gray-50 cursor-pointer">
                    <div className="flex items-center gap-3">
                      <svg className="w-6 h-6 text-blue-500" fill="currentColor" viewBox="0 0 24 24">
                        <path d="M11.944 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0a12 12 0 0 0-.056 0zm4.962 7.224c.1-.002.321.023.465.14a.506.506 0 0 1 .171.325c.016.093.036.306.02.472-.18 1.898-.962 6.502-1.36 8.627-.168.9-.499 1.201-.82 1.23-.696.065-1.225-.46-1.9-.902-1.056-.693-1.653-1.124-2.678-1.8-1.185-.78-.417-1.21.258-1.91.177-.184 3.247-2.977 3.307-3.23.007-.032.014-.15-.056-.212s-.174-.041-.249-.024c-.106.024-1.793 1.14-5.061 3.345-.48.33-.913.49-1.302.48-.428-.008-1.252-.241-1.865-.44-.752-.245-1.349-.374-1.297-.789.027-.216.325-.437.893-.663 3.498-1.524 5.83-2.529 6.998-3.014 3.332-1.386 4.025-1.627 4.476-1.635z"/>
                      </svg>
                      <div>
                        <p className="font-medium text-gray-900">Telegram Bildirimleri</p>
                        <p className="text-sm text-gray-500">Stok uyarilari Telegram'a gonderilsin</p>
                      </div>
                    </div>
                    <input
                      type="checkbox"
                      checked={notifications.telegramAlertNotifications}
                      onChange={(e) => setNotifications({ ...notifications, telegramAlertNotifications: e.target.checked })}
                      className="w-5 h-5 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                    />
                  </label>

                  <label className="flex items-center justify-between p-4 border border-gray-200 rounded-lg hover:bg-gray-50 cursor-pointer">
                    <div className="flex items-center gap-3">
                      <svg className="w-6 h-6 text-blue-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                      </svg>
                      <div>
                        <p className="font-medium text-gray-900">E-posta Bildirimleri</p>
                        <p className="text-sm text-gray-500">Stok uyarilari e-posta adresinize gonderilsin</p>
                      </div>
                    </div>
                    <input
                      type="checkbox"
                      checked={notifications.emailAlertNotifications}
                      onChange={(e) => setNotifications({ ...notifications, emailAlertNotifications: e.target.checked })}
                      className="w-5 h-5 text-green-600 border-gray-300 rounded focus:ring-green-500"
                    />
                  </label>
                </div>
              </div>

              {/* Alert Severity Preferences */}
              <div className="mb-8">
                <h3 className="text-lg font-medium text-gray-900 mb-4">Uyari Seviyeleri</h3>
                <p className="text-sm text-gray-500 mb-4">Hangi seviyedeki uyarilar icin bildirim almak istiyorsunuz?</p>
                <div className="space-y-4">
                  <label className="flex items-center justify-between p-4 border border-red-200 rounded-lg hover:bg-red-50 cursor-pointer">
                    <div className="flex items-center gap-3">
                      <div className="w-3 h-3 bg-red-500 rounded-full"></div>
                      <div>
                        <p className="font-medium text-gray-900">Kritik Uyarilar</p>
                        <p className="text-sm text-gray-500">Stok tukenmek uzere veya tukenmis urunler</p>
                      </div>
                    </div>
                    <input
                      type="checkbox"
                      checked={notifications.notifyCriticalAlerts}
                      onChange={(e) => setNotifications({ ...notifications, notifyCriticalAlerts: e.target.checked })}
                      className="w-5 h-5 text-green-600 border-gray-300 rounded focus:ring-green-500"
                    />
                  </label>

                  <label className="flex items-center justify-between p-4 border border-yellow-200 rounded-lg hover:bg-yellow-50 cursor-pointer">
                    <div className="flex items-center gap-3">
                      <div className="w-3 h-3 bg-yellow-500 rounded-full"></div>
                      <div>
                        <p className="font-medium text-gray-900">Uyari Seviyesi</p>
                        <p className="text-sm text-gray-500">Dusuk stoklu urunler</p>
                      </div>
                    </div>
                    <input
                      type="checkbox"
                      checked={notifications.notifyWarningAlerts}
                      onChange={(e) => setNotifications({ ...notifications, notifyWarningAlerts: e.target.checked })}
                      className="w-5 h-5 text-green-600 border-gray-300 rounded focus:ring-green-500"
                    />
                  </label>

                  <label className="flex items-center justify-between p-4 border border-blue-200 rounded-lg hover:bg-blue-50 cursor-pointer">
                    <div className="flex items-center gap-3">
                      <div className="w-3 h-3 bg-blue-500 rounded-full"></div>
                      <div>
                        <p className="font-medium text-gray-900">Bilgi Seviyesi</p>
                        <p className="text-sm text-gray-500">Yavas hareket eden urunler ve oneriler</p>
                      </div>
                    </div>
                    <input
                      type="checkbox"
                      checked={notifications.notifyInfoAlerts}
                      onChange={(e) => setNotifications({ ...notifications, notifyInfoAlerts: e.target.checked })}
                      className="w-5 h-5 text-green-600 border-gray-300 rounded focus:ring-green-500"
                    />
                  </label>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="px-6 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:bg-gray-400"
              >
                {loading ? 'Kaydediliyor...' : 'Tercihleri Kaydet'}
              </button>
            </form>
          </div>

          {/* Info Box */}
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
            <div className="flex gap-3">
              <svg className="w-5 h-5 text-blue-500 flex-shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <div>
                <p className="text-blue-800 font-medium">Bildirimler Ne Zaman Gonderilir?</p>
                <p className="text-blue-700 text-sm mt-1">
                  Sistem duzenli olarak stoklarinizi kontrol eder ve yeni uyarilar olusturuldugunda
                  sectiginiz kanallara bildirim gonderir. Kritik uyarilar icin aninda, diger uyarilar
                  icin ozet bildirimi gonderilir.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Change Password Tab */}
      {activeTab === 'password' && (
        <div className="bg-white rounded-lg shadow p-6">
          <h2 className="text-xl font-semibold mb-4">Change Password</h2>
          <form onSubmit={handlePasswordSubmit} className="max-w-md">
            <div className="space-y-4 mb-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Current Password
                </label>
                <input
                  type="password"
                  value={password.currentPassword}
                  onChange={(e) => setPassword({ ...password, currentPassword: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  New Password
                </label>
                <input
                  type="password"
                  value={password.newPassword}
                  onChange={(e) => setPassword({ ...password, newPassword: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
                  required
                  minLength={6}
                />
                <p className="text-xs text-gray-500 mt-1">Minimum 6 characters</p>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Confirm New Password
                </label>
                <input
                  type="password"
                  value={password.confirmPassword}
                  onChange={(e) => setPassword({ ...password, confirmPassword: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
                  required
                />
              </div>
            </div>
            <button
              type="submit"
              disabled={loading}
              className="px-6 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:bg-gray-400"
            >
              {loading ? 'Changing...' : 'Change Password'}
            </button>
          </form>
        </div>
      )}
      </div>
    </Layout>
  );
}
