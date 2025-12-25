namespace StokSync.Core.Enums;

/// <summary>
/// EasyStok Subscription Plans
/// Temel: ₺149/ay - Standalone stok yönetimi, sınırsız ürün, WhatsApp
/// Pro: ₺399/ay - Trendyol + Hepsiburada entegrasyonu, sınırsız ürün
/// </summary>
public enum SubscriptionPlanType
{
    /// <summary>
    /// Temel Plan - ₺149/ay
    /// - Sınırsız ürün
    /// - WhatsApp stok yönetimi
    /// - Manuel ürün ekleme
    /// - Düşük stok uyarıları
    /// - Temel raporlar
    /// - E-posta desteği
    /// - Platform entegrasyonu YOK
    /// </summary>
    Temel = 1,

    /// <summary>
    /// Pro Plan - ₺399/ay
    /// - Sınırsız ürün
    /// - WhatsApp stok yönetimi
    /// - Trendyol entegrasyonu
    /// - Hepsiburada entegrasyonu
    /// - Otomatik stok senkronizasyonu
    /// - Detaylı raporlar
    /// - Excel dışa aktarma
    /// - Öncelikli destek
    /// </summary>
    Pro = 2
}
