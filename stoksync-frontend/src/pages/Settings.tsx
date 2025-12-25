import { useState, useEffect } from 'react';
import { userAPI, platformsAPI } from '../services/api';
import Layout from '../components/layout/Layout';
import type { PlatformConnection } from '../types';

export default function Settings() {
  const [activeTab, setActiveTab] = useState<'profile' | 'company' | 'platforms' | 'whatsapp' | 'notifications' | 'password'>('profile');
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
    whatsAppAlertNotifications: true,
    emailAlertNotifications: true,
    notifyCriticalAlerts: true,
    notifyWarningAlerts: true,
    notifyInfoAlerts: false,
  });

  // Platform credentials state
  const [platforms, setPlatforms] = useState<PlatformConnection[]>([]);

  useEffect(() => {
    loadProfile();
    loadPlatforms();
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
        whatsAppAlertNotifications: data.whatsAppAlertNotifications ?? true,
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
            onClick={() => setActiveTab('whatsapp')}
            className={`py-4 px-1 border-b-2 font-medium text-sm ${
              activeTab === 'whatsapp'
                ? 'border-green-500 text-green-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
            }`}
          >
            WhatsApp Bot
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
                  Phone Number (WhatsApp icin gerekli)
                </label>
                <input
                  type="tel"
                  value={profile.phoneNumber}
                  onChange={(e) => setProfile({ ...profile, phoneNumber: e.target.value })}
                  placeholder="+90 5XX XXX XX XX"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
                />
                <p className="text-xs text-gray-500 mt-1">WhatsApp botunu kullanmak icin telefon numaranizi ekleyin</p>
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

      {/* WhatsApp Bot Tab */}
      {activeTab === 'whatsapp' && (
        <div className="space-y-6">
          {/* Connection Status */}
          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-semibold flex items-center gap-2">
                <svg className="w-6 h-6 text-green-500" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/>
                </svg>
                WhatsApp Bot
              </h2>
              <span className={`px-3 py-1 rounded-full text-sm font-medium ${
                profile.phoneNumber
                  ? 'bg-green-100 text-green-800'
                  : 'bg-yellow-100 text-yellow-800'
              }`}>
                {profile.phoneNumber ? 'Hazir' : 'Telefon Numarasi Gerekli'}
              </span>
            </div>

            {!profile.phoneNumber && (
              <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 mb-4">
                <p className="text-yellow-800">
                  <strong>Dikkat:</strong> WhatsApp botunu kullanabilmek icin profil sekmesinden telefon numaranizi kaydetmeniz gerekmektedir.
                </p>
                <button
                  onClick={() => setActiveTab('profile')}
                  className="mt-2 text-yellow-700 underline hover:text-yellow-900"
                >
                  Profil ayarlarina git
                </button>
              </div>
            )}

            <div className="bg-gray-50 rounded-lg p-4">
              <h3 className="font-medium text-gray-900 mb-2">Kayitli Telefon Numarasi</h3>
              <p className="text-lg font-mono text-gray-700">
                {profile.phoneNumber || 'Henuz eklenmedi'}
              </p>
            </div>
          </div>

          {/* How to Use */}
          <div className="bg-white rounded-lg shadow p-6">
            <h2 className="text-xl font-semibold mb-4">Nasil Kullanilir?</h2>
            <div className="space-y-4">
              <div className="flex gap-4">
                <div className="flex-shrink-0 w-8 h-8 bg-green-100 rounded-full flex items-center justify-center text-green-600 font-bold">
                  1
                </div>
                <div>
                  <h3 className="font-medium">EasyStok WhatsApp numarasini kaydedin</h3>
                  <p className="text-gray-600 text-sm">+90 XXX XXX XX XX numarasini telefonunuza kaydedin</p>
                </div>
              </div>
              <div className="flex gap-4">
                <div className="flex-shrink-0 w-8 h-8 bg-green-100 rounded-full flex items-center justify-center text-green-600 font-bold">
                  2
                </div>
                <div>
                  <h3 className="font-medium">Profil ayarlarindan telefon numaranizi dogrulayin</h3>
                  <p className="text-gray-600 text-sm">Sistem, WhatsApp mesajlarinizi kayitli numaranizla eslestirip hesabinizi bulur</p>
                </div>
              </div>
              <div className="flex gap-4">
                <div className="flex-shrink-0 w-8 h-8 bg-green-100 rounded-full flex items-center justify-center text-green-600 font-bold">
                  3
                </div>
                <div>
                  <h3 className="font-medium">WhatsApp'tan komut gonderin</h3>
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
                  <span className="bg-green-100 text-green-800 px-2 py-1 rounded font-mono text-sm">stok URUN-KODU</span>
                </div>
                <p className="text-gray-600 text-sm">Urun stok durumunu sorgular</p>
                <p className="text-gray-400 text-xs mt-1">Ornek: stok NIKE-001</p>
              </div>

              <div className="border border-gray-200 rounded-lg p-4">
                <div className="flex items-center gap-2 mb-2">
                  <span className="bg-green-100 text-green-800 px-2 py-1 rounded font-mono text-sm">stok URUN-KODU +MIKTAR</span>
                </div>
                <p className="text-gray-600 text-sm">Stok ekler</p>
                <p className="text-gray-400 text-xs mt-1">Ornek: stok NIKE-001 +10</p>
              </div>

              <div className="border border-gray-200 rounded-lg p-4">
                <div className="flex items-center gap-2 mb-2">
                  <span className="bg-green-100 text-green-800 px-2 py-1 rounded font-mono text-sm">stok URUN-KODU -MIKTAR</span>
                </div>
                <p className="text-gray-600 text-sm">Stok duser</p>
                <p className="text-gray-400 text-xs mt-1">Ornek: stok NIKE-001 -5</p>
              </div>

              <div className="border border-gray-200 rounded-lg p-4">
                <div className="flex items-center gap-2 mb-2">
                  <span className="bg-green-100 text-green-800 px-2 py-1 rounded font-mono text-sm">stoklar</span>
                </div>
                <p className="text-gray-600 text-sm">Dusuk stoklu urunleri listeler</p>
              </div>

              <div className="border border-gray-200 rounded-lg p-4">
                <div className="flex items-center gap-2 mb-2">
                  <span className="bg-green-100 text-green-800 px-2 py-1 rounded font-mono text-sm">yardim</span>
                </div>
                <p className="text-gray-600 text-sm">Tum komutlari gosterir</p>
              </div>
            </div>
          </div>

          {/* Example Conversation */}
          <div className="bg-white rounded-lg shadow p-6">
            <h2 className="text-xl font-semibold mb-4">Ornek Konusma</h2>
            <div className="bg-gray-100 rounded-lg p-4 space-y-3">
              <div className="flex justify-end">
                <div className="bg-green-500 text-white rounded-lg px-4 py-2 max-w-xs">
                  stok NIKE-001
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
                <div className="bg-green-500 text-white rounded-lg px-4 py-2 max-w-xs">
                  stok NIKE-001 +15
                </div>
              </div>
              <div className="flex justify-start">
                <div className="bg-white border border-gray-200 rounded-lg px-4 py-2 max-w-xs text-sm">
                  <p className="text-green-600 font-medium">Stok Guncellendi!</p>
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
                      <svg className="w-6 h-6 text-green-500" fill="currentColor" viewBox="0 0 24 24">
                        <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/>
                      </svg>
                      <div>
                        <p className="font-medium text-gray-900">WhatsApp Bildirimleri</p>
                        <p className="text-sm text-gray-500">Stok uyarilari WhatsApp'a gonderilsin</p>
                      </div>
                    </div>
                    <input
                      type="checkbox"
                      checked={notifications.whatsAppAlertNotifications}
                      onChange={(e) => setNotifications({ ...notifications, whatsAppAlertNotifications: e.target.checked })}
                      className="w-5 h-5 text-green-600 border-gray-300 rounded focus:ring-green-500"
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
