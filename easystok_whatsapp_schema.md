# EasyStok WhatsApp Bot Schema
## Complete Flow Design

---

# 🎯 MAIN ENTRY POINT

When user sends ANY message for first time or says "merhaba", "hi", "menü", etc:

```
┌─────────────────────────────────────┐
│  👋 Merhaba {{user_name}}!          │
│                                     │
│  EasyStok'a hoş geldiniz.           │
│  Ne yapmak istersiniz?              │
│                                     │
│  [📦 Stok İşlemleri]                │
│  [📊 Raporlar]                      │
│  [⚙️ Ayarlar]                       │
└─────────────────────────────────────┘
```

---

# 📦 STOK İŞLEMLERİ BRANCH

User taps: **[📦 Stok İşlemleri]**

```
┌─────────────────────────────────────┐
│  📦 Stok İşlemleri                  │
│                                     │
│  Hangi işlemi yapmak istersiniz?    │
│                                     │
│  [🔍 Stok Sorgula]                  │
│  [➕ Stok Ekle]                     │
│  [➖ Stok Düş]                      │
└─────────────────────────────────────┘
```

---

## 🔍 STOK SORGULA FLOW

User taps: **[🔍 Stok Sorgula]**

```
┌─────────────────────────────────────┐
│  🔍 Stok Sorgula                    │
│                                     │
│  Ürün adı veya kodunu yazın:        │
│                                     │
│  Örnek: "NIKE-001" veya "nike"      │
│                                     │
│  [📋 Son Ürünlerim]                 │
│  [🔙 Geri]                          │
└─────────────────────────────────────┘
```

### If user types search term (e.g., "nike"):

**Case A: Multiple results found**
```
┌─────────────────────────────────────┐
│  🔍 "nike" için 3 sonuç:            │
│                                     │
│  [NIKE-001 Air Max (24 adet)]       │
│  [NIKE-002 Jordan (12 adet)]        │
│  [NIKE-003 Blazer (8 adet)]         │
└─────────────────────────────────────┘
```

**Case B: Single result found**
→ Go directly to Product Detail

**Case C: No results**
```
┌─────────────────────────────────────┐
│  ❌ "xyz" için sonuç bulunamadı.    │
│                                     │
│  [🔍 Tekrar Ara]                    │
│  [📋 Tüm Ürünler]                   │
│  [🏠 Ana Menü]                      │
└─────────────────────────────────────┘
```

### PRODUCT DETAIL SCREEN

User taps a product from search results:

```
┌─────────────────────────────────────┐
│  📦 NIKE-001                        │
│  ─────────────────────              │
│  Ad: Nike Air Max 90                │
│  Stok: 24 adet                      │
│  Min Stok: 10 adet                  │
│  Durum: ✅ Normal                   │
│                                     │
│  Trendyol: 24 ✓                     │
│  Hepsiburada: 24 ✓                  │
│                                     │
│  Son güncelleme: 2 saat önce        │
│                                     │
│  [➕ Stok Ekle]                     │
│  [➖ Stok Düş]                      │
│  [🔙 Geri]                          │
└─────────────────────────────────────┘
```

---

## ➕ STOK EKLE FLOW

User taps: **[➕ Stok Ekle]** (from main menu)

```
┌─────────────────────────────────────┐
│  ➕ Stok Ekle                       │
│                                     │
│  Hangi ürüne stok eklemek           │
│  istiyorsunuz?                      │
│                                     │
│  Ürün adı veya kodu yazın:          │
│                                     │
│  [📋 Son Ürünlerim]                 │
│  [🔙 Geri]                          │
└─────────────────────────────────────┘
```

### After product selected:

```
┌─────────────────────────────────────┐
│  ➕ Stok Ekle                       │
│  ─────────────────────              │
│  Ürün: NIKE-001 Air Max             │
│  Mevcut: 24 adet                    │
│                                     │
│  Kaç adet eklemek istiyorsunuz?     │
│                                     │
│  [+5]  [+10]  [+20]                 │
└─────────────────────────────────────┘
```

### After user selects amount or types number:

```
┌─────────────────────────────────────┐
│  ✅ Stok Güncellendi!               │
│  ─────────────────────              │
│  Ürün: NIKE-001 Air Max             │
│  Eski Stok: 24                      │
│  Eklenen: +10                       │
│  Yeni Stok: 34 ✓                    │
│                                     │
│  [📦 Başka Ürün]                    │
│  [🏠 Ana Menü]                      │
└─────────────────────────────────────┘
```

---

## ➖ STOK DÜŞ FLOW

User taps: **[➖ Stok Düş]** (from main menu)

```
┌─────────────────────────────────────┐
│  ➖ Stok Düş                        │
│                                     │
│  Hangi üründen stok düşmek          │
│  istiyorsunuz?                      │
│                                     │
│  Ürün adı veya kodu yazın:          │
│                                     │
│  [📋 Son Ürünlerim]                 │
│  [🔙 Geri]                          │
└─────────────────────────────────────┘
```

### After product selected:

```
┌─────────────────────────────────────┐
│  ➖ Stok Düş                        │
│  ─────────────────────              │
│  Ürün: NIKE-001 Air Max             │
│  Mevcut: 34 adet                    │
│                                     │
│  Kaç adet düşmek istiyorsunuz?      │
│                                     │
│  [-5]  [-10]  [-20]                 │
└─────────────────────────────────────┘
```

### After amount selected:

**Success:**
```
┌─────────────────────────────────────┐
│  ✅ Stok Güncellendi!               │
│  ─────────────────────              │
│  Ürün: NIKE-001 Air Max             │
│  Eski Stok: 34                      │
│  Düşülen: -10                       │
│  Yeni Stok: 24 ✓                    │
│                                     │
│  [📦 Başka Ürün]                    │
│  [🏠 Ana Menü]                      │
└─────────────────────────────────────┘
```

**Warning (Low Stock):**
```
┌─────────────────────────────────────┐
│  ⚠️ Stok Güncellendi (Düşük!)      │
│  ─────────────────────              │
│  Ürün: NIKE-001 Air Max             │
│  Eski Stok: 14                      │
│  Düşülen: -10                       │
│  Yeni Stok: 4 ⚠️                    │
│                                     │
│  ⚠️ Minimum stok seviyesinin        │
│  altına düştü! (Min: 10)            │
│                                     │
│  [📦 Başka Ürün]                    │
│  [🏠 Ana Menü]                      │
└─────────────────────────────────────┘
```

**Error (Not enough stock):**
```
┌─────────────────────────────────────┐
│  ❌ İşlem Başarısız                 │
│  ─────────────────────              │
│  Ürün: NIKE-001 Air Max             │
│  Mevcut: 4 adet                     │
│  Düşmek istenen: 10 adet            │
│                                     │
│  Yeterli stok bulunmuyor!           │
│                                     │
│  [🔄 Farklı Miktar]                 │
│  [🏠 Ana Menü]                      │
└─────────────────────────────────────┘
```

---

# 📊 RAPORLAR BRANCH

User taps: **[📊 Raporlar]**

```
┌─────────────────────────────────────┐
│  📊 Raporlar                        │
│                                     │
│  Hangi raporu görmek istersiniz?    │
│                                     │
│  [⚠️ Düşük Stoklar]                 │
│  [📈 Bugünkü Hareketler]            │
│  [🔄 Senkron Durumu]                │
└─────────────────────────────────────┘
```

---

## ⚠️ DÜŞÜK STOKLAR

User taps: **[⚠️ Düşük Stoklar]**

**Has low stock items:**
```
┌─────────────────────────────────────┐
│  ⚠️ Düşük Stok Uyarısı              │
│  ─────────────────────              │
│  5 ürün minimum stok altında:       │
│                                     │
│  🔴 NIKE-001: 4 adet (min:10)       │
│  🔴 ADIDAS-02: 2 adet (min:5)       │
│  🟡 PUMA-07: 8 adet (min:10)        │
│  🟡 REEBOK-03: 6 adet (min:8)       │
│  🟡 NB-001: 3 adet (min:5)          │
│                                     │
│  [📦 Stok Ekle]                     │
│  [🔄 Yenile]                        │
│  [🏠 Ana Menü]                      │
└─────────────────────────────────────┘
```

**No low stock items:**
```
┌─────────────────────────────────────┐
│  ✅ Tebrikler!                      │
│                                     │
│  Tüm ürünleriniz yeterli stok       │
│  seviyesinde.                       │
│                                     │
│  Toplam: 47 ürün                    │
│  Düşük stok: 0                      │
│                                     │
│  [📦 Stok İşlemleri]                │
│  [🏠 Ana Menü]                      │
└─────────────────────────────────────┘
```

---

## 📈 BUGÜNKÜ HAREKETLER

User taps: **[📈 Bugünkü Hareketler]**

```
┌─────────────────────────────────────┐
│  📈 Bugünkü Hareketler              │
│  ─────────────────────              │
│  27 Aralık 2024                     │
│                                     │
│  ➕ 10:30 - NIKE-001 +10 (WhatsApp) │
│  ➖ 11:15 - ADIDAS-02 -3 (Sipariş)  │
│  ➕ 14:20 - PUMA-07 +25 (Web)       │
│  ➖ 15:45 - NIKE-001 -5 (Sipariş)   │
│  🔄 16:00 - Senkronizasyon          │
│                                     │
│  Toplam: 5 hareket                  │
│                                     │
│  [📅 Dün]                           │
│  [🏠 Ana Menü]                      │
└─────────────────────────────────────┘
```

---

## 🔄 SENKRON DURUMU

User taps: **[🔄 Senkron Durumu]**

**All synced:**
```
┌─────────────────────────────────────┐
│  🔄 Senkronizasyon Durumu           │
│  ─────────────────────              │
│                                     │
│  Trendyol:     ✅ Senkron           │
│  Son:          5 dakika önce        │
│  Ürün sayısı:  47                   │
│                                     │
│  Hepsiburada:  ✅ Senkron           │
│  Son:          5 dakika önce        │
│  Ürün sayısı:  42                   │
│                                     │
│  [🔄 Şimdi Senkronize Et]           │
│  [🏠 Ana Menü]                      │
└─────────────────────────────────────┘
```

**Sync issues:**
```
┌─────────────────────────────────────┐
│  🔄 Senkronizasyon Durumu           │
│  ─────────────────────              │
│                                     │
│  Trendyol:     ✅ Senkron           │
│  Son:          5 dakika önce        │
│                                     │
│  Hepsiburada:  ⚠️ 3 ürün bekliyor   │
│  Son:          2 saat önce          │
│                                     │
│  [🔄 Şimdi Senkronize Et]           │
│  [⚠️ Bekleyen Ürünler]              │
│  [🏠 Ana Menü]                      │
└─────────────────────────────────────┘
```

---

# ⚙️ AYARLAR BRANCH

User taps: **[⚙️ Ayarlar]**

```
┌─────────────────────────────────────┐
│  ⚙️ Ayarlar                         │
│                                     │
│  [🔔 Bildirim Ayarları]             │
│  [📱 Hesap Bilgileri]               │
│  [❓ Yardım]                        │
└─────────────────────────────────────┘
```

---

## 🔔 BİLDİRİM AYARLARI

User taps: **[🔔 Bildirim Ayarları]**

```
┌─────────────────────────────────────┐
│  🔔 Bildirim Ayarları               │
│  ─────────────────────              │
│                                     │
│  Düşük stok uyarısı: ✅ Açık        │
│  Senkron hataları:   ✅ Açık        │
│  Günlük özet:        ❌ Kapalı      │
│                                     │
│  [🔕 Bildirimleri Kapat]            │
│  [📊 Günlük Özet Aç]                │
│  [🔙 Geri]                          │
└─────────────────────────────────────┘
```

---

## 📱 HESAP BİLGİLERİ

User taps: **[📱 Hesap Bilgileri]**

```
┌─────────────────────────────────────┐
│  📱 Hesap Bilgileri                 │
│  ─────────────────────              │
│                                     │
│  Ad: Ahmet Yılmaz                   │
│  E-posta: ahmet@shop.com            │
│  Telefon: 0532 XXX XX XX            │
│  Plan: Pro (₺399/ay)                │
│  Yenileme: 15 Ocak 2025             │
│                                     │
│  Ürün sayısı: 47                    │
│  Bağlı mağazalar: 2                 │
│                                     │
│  [🌐 Web Paneline Git]              │
│  [🔙 Geri]                          │
└─────────────────────────────────────┘
```

---

## ❓ YARDIM

User taps: **[❓ Yardım]**

```
┌─────────────────────────────────────┐
│  ❓ Yardım                          │
│  ─────────────────────              │
│                                     │
│  Nasıl yardımcı olabiliriz?         │
│                                     │
│  [📖 Kullanım Kılavuzu]             │
│  [💬 Destek Talebi]                 │
│  [🔙 Geri]                          │
└─────────────────────────────────────┘
```

---

# 🚨 PROACTIVE ALERTS (Bot-Initiated)

These are sent BY the bot when events occur:

## Low Stock Alert
```
┌─────────────────────────────────────┐
│  ⚠️ EasyStok Uyarı                  │
│  ─────────────────────              │
│                                     │
│  NIKE-001 Air Max stoğu             │
│  minimum seviyenin altına düştü!    │
│                                     │
│  Mevcut: 4 adet                     │
│  Minimum: 10 adet                   │
│                                     │
│  [➕ Stok Ekle]                     │
│  [📦 Detay Gör]                     │
│  [🔕 Sustur]                        │
└─────────────────────────────────────┘
```

## Sync Complete Alert
```
┌─────────────────────────────────────┐
│  ✅ EasyStok                        │
│  ─────────────────────              │
│                                     │
│  Senkronizasyon tamamlandı!         │
│                                     │
│  Trendyol: 47 ürün ✓                │
│  Hepsiburada: 42 ürün ✓             │
│                                     │
│  [📊 Rapor Gör]                     │
│  [🏠 Ana Menü]                      │
└─────────────────────────────────────┘
```

## New Order Stock Update
```
┌─────────────────────────────────────┐
│  📦 EasyStok - Sipariş Güncellemesi │
│  ─────────────────────              │
│                                     │
│  Trendyol'dan yeni sipariş!         │
│                                     │
│  NIKE-001 Air Max                   │
│  Satılan: 2 adet                    │
│  Kalan stok: 22 adet                │
│                                     │
│  [📦 Ürünü Gör]                     │
│  [🔕 Bu ürünü sustur]               │
└─────────────────────────────────────┘
```

---

# 🔄 STATE MANAGEMENT

## User States (for conversation flow)

| State | Meaning | Expected Input |
|-------|---------|----------------|
| `IDLE` | Main menu | Button tap |
| `AWAITING_SEARCH` | Waiting for product search | Text (product name/code) |
| `AWAITING_ADD_PRODUCT` | Waiting for product to add stock | Text or button |
| `AWAITING_ADD_AMOUNT` | Waiting for amount to add | Number or button |
| `AWAITING_REDUCE_PRODUCT` | Waiting for product to reduce | Text or button |
| `AWAITING_REDUCE_AMOUNT` | Waiting for amount to reduce | Number or button |
| `VIEWING_PRODUCT` | Showing product details | Button tap |

## State Transitions

```
START
  │
  ▼
IDLE ◄─────────────────────────────────────┐
  │                                        │
  ├─► [Stok Sorgula] ──► AWAITING_SEARCH ──┤
  │                           │            │
  │                           ▼            │
  │                    VIEWING_PRODUCT ────┤
  │                                        │
  ├─► [Stok Ekle] ──► AWAITING_ADD_PRODUCT │
  │                           │            │
  │                           ▼            │
  │                   AWAITING_ADD_AMOUNT ─┤
  │                                        │
  ├─► [Stok Düş] ──► AWAITING_REDUCE_PRODUCT
  │                           │            │
  │                           ▼            │
  │                 AWAITING_REDUCE_AMOUNT─┤
  │                                        │
  ├─► [Raporlar] ──► (direct response) ────┤
  │                                        │
  └─► [Ayarlar] ──► (direct response) ─────┘
```

---

# 🎯 QUICK COMMANDS (Power User Shortcuts)

For experienced users who want to skip menus:

| Command | Action |
|---------|--------|
| `stok [kod]` | Show stock for product |
| `+[kod] [miktar]` | Add stock (e.g., +NIKE-001 10) |
| `-[kod] [miktar]` | Reduce stock (e.g., -NIKE-001 5) |
| `düşük` | Show low stock items |
| `bugün` | Show today's movements |
| `senkron` | Show sync status |
| `menü` | Go to main menu |

Example:
```
User: +NIKE-001 10

Bot:
┌─────────────────────────────────────┐
│  ✅ Stok Güncellendi!               │
│  ─────────────────────              │
│  NIKE-001 Air Max                   │
│  24 → 34 adet (+10)                 │
│                                     │
│  [🔙 Ana Menü]                      │
└─────────────────────────────────────┘
```

---

# 📋 SPECIAL SCREENS

## First Time User (Not Registered)

```
┌─────────────────────────────────────┐
│  👋 Merhaba!                        │
│                                     │
│  Bu numarayla kayıtlı bir           │
│  EasyStok hesabı bulunamadı.        │
│                                     │
│  Hesap oluşturmak için:             │
│  🌐 easystok.com                    │
│                                     │
│  [🌐 Siteye Git]                    │
│  [❓ Bilgi Al]                      │
└─────────────────────────────────────┘
```

## Session Timeout / Return User

```
┌─────────────────────────────────────┐
│  👋 Tekrar hoş geldiniz             │
│  {{user_name}}!                     │
│                                     │
│  ⚠️ 3 düşük stok uyarınız var       │
│                                     │
│  [⚠️ Uyarıları Gör]                 │
│  [📦 Stok İşlemleri]                │
│  [🏠 Ana Menü]                      │
└─────────────────────────────────────┘
```

## No Products Yet

```
┌─────────────────────────────────────┐
│  📦 Henüz ürün eklenmemiş           │
│                                     │
│  Web panelinden ürün ekleyin        │
│  veya Trendyol/Hepsiburada          │
│  mağazanızı bağlayın.               │
│                                     │
│  [🌐 Web Paneli]                    │
│  [🔄 Mağaza Bağla]                  │
│  [❓ Yardım]                        │
└─────────────────────────────────────┘
```

---

# 📐 TECHNICAL NOTES

## Button Limitations (WhatsApp API)

| Type | Max Items | Max Text Length |
|------|-----------|-----------------|
| Reply Buttons | 3 | 20 characters |
| List Items | 10 | 24 characters |
| Body Text | - | 1024 characters |

## Recommendations

1. Use **Reply Buttons** for main actions (max 3)
2. Use **List Messages** for product selection (up to 10)
3. For more than 10 items, implement search + pagination
4. Keep button text short: "Stok Ekle" not "Stok Ekleme İşlemi"

## Message Templates Needed (for proactive alerts)

1. `low_stock_alert` - Düşük stok uyarısı
2. `sync_complete` - Senkronizasyon tamamlandı
3. `daily_summary` - Günlük özet
4. `order_update` - Sipariş güncellemesi

---

# ✅ IMPLEMENTATION CHECKLIST

- [ ] Set up WhatsApp Business API
- [ ] Create webhook endpoint
- [ ] Implement user identification (phone → user_id)
- [ ] Build state machine for conversation flow
- [ ] Create message handlers for each state
- [ ] Implement button response handlers
- [ ] Build product search functionality
- [ ] Implement stock update operations
- [ ] Create report generators
- [ ] Set up proactive alert system
- [ ] Submit message templates for approval
- [ ] Test full flow
- [ ] Deploy!
