import { useEffect } from 'react';
import { X } from 'lucide-react';

interface LegalModalProps {
  isOpen: boolean;
  onClose: () => void;
  type: 'kvkk' | 'terms';
}

export default function LegalModal({ isOpen, onClose, type }: LegalModalProps) {
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'unset';
    }
    return () => {
      document.body.style.overflow = 'unset';
    };
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/60 backdrop-blur-sm"
        onClick={onClose}
      />

      {/* Modal */}
      <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-3xl max-h-[85vh] mx-4 overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        {/* Header */}
        <div className="sticky top-0 bg-white border-b border-slate-200 px-6 py-4 flex items-center justify-between z-10">
          <h2 className="text-xl font-bold text-slate-900">
            {type === 'kvkk' ? 'KVKK Aydınlatma Metni' : 'Kullanım Koşulları'}
          </h2>
          <button
            onClick={onClose}
            className="p-2 hover:bg-slate-100 rounded-lg transition-colors"
          >
            <X className="w-5 h-5 text-slate-500" />
          </button>
        </div>

        {/* Content */}
        <div className="overflow-y-auto max-h-[calc(85vh-140px)] p-6">
          {type === 'kvkk' ? <KVKKContent /> : <TermsContent />}
        </div>

        {/* Footer */}
        <div className="sticky bottom-0 bg-white border-t border-slate-200 px-6 py-4">
          <button
            onClick={onClose}
            className="w-full bg-gradient-to-r from-green-500 to-emerald-600 text-white py-3 px-6 rounded-xl font-semibold hover:from-green-600 hover:to-emerald-700 transition-all"
          >
            Anladım
          </button>
        </div>
      </div>
    </div>
  );
}

function KVKKContent() {
  return (
    <div className="space-y-6 text-slate-700">
      <section>
        <h3 className="text-lg font-semibold text-slate-900 mb-3">1. Veri Sorumlusu</h3>
        <p>
          6698 sayılı Kişisel Verilerin Korunması Kanunu ("KVKK") uyarınca, kişisel verileriniz;
          veri sorumlusu olarak EasyStok tarafından aşağıda açıklanan kapsamda işlenebilecektir.
        </p>
      </section>

      <section>
        <h3 className="text-lg font-semibold text-slate-900 mb-3">2. İşlenen Kişisel Veriler</h3>
        <p className="mb-2">Platform üzerinden aşağıdaki kişisel verileriniz işlenmektedir:</p>
        <ul className="list-disc pl-6 space-y-1">
          <li><strong>Kimlik Bilgileri:</strong> Ad, soyad</li>
          <li><strong>İletişim Bilgileri:</strong> E-posta adresi, telefon numarası</li>
          <li><strong>Müşteri İşlem Bilgileri:</strong> Ürün bilgileri, sipariş bilgileri, platform entegrasyonları</li>
          <li><strong>İşlem Güvenliği Bilgileri:</strong> IP adresi, kullanıcı işlem bilgileri</li>
          <li><strong>Finansal Bilgiler:</strong> Vergi numarası, vergi dairesi, şirket bilgileri</li>
          <li><strong>Platform Entegrasyon Bilgileri:</strong> Trendyol, Hepsiburada ve diğer e-ticaret platformlarına ait API anahtarları ve kimlik bilgileri (şifreli olarak saklanır)</li>
        </ul>
      </section>

      <section>
        <h3 className="text-lg font-semibold text-slate-900 mb-3">3. Kişisel Verilerin İşlenme Amaçları</h3>
        <p className="mb-2">Kişisel verileriniz aşağıdaki amaçlarla işlenmektedir:</p>
        <ul className="list-disc pl-6 space-y-1">
          <li>Üyelik işlemlerinin gerçekleştirilmesi ve yönetilmesi</li>
          <li>E-ticaret platformlarıyla entegrasyonların sağlanması</li>
          <li>Stok ve sipariş yönetimi hizmetlerinin sunulması</li>
          <li>Müşteri ilişkileri yönetimi ve destek hizmetlerinin verilmesi</li>
          <li>Yasal yükümlülüklerin yerine getirilmesi</li>
          <li>Sistem güvenliğinin sağlanması ve kötüye kullanımın önlenmesi</li>
          <li>Hizmet kalitesinin geliştirilmesi ve analiz edilmesi</li>
        </ul>
      </section>

      <section>
        <h3 className="text-lg font-semibold text-slate-900 mb-3">4. Kişisel Verilerin Aktarılması</h3>
        <p className="mb-2">Kişisel verileriniz:</p>
        <ul className="list-disc pl-6 space-y-1">
          <li>Entegre olduğunuz e-ticaret platformlarına (Trendyol, Hepsiburada vb.) sadece hizmetin sunulması amacıyla aktarılır</li>
          <li>Bulut sunucu hizmeti sağlayıcılarında (yurt içi/yurt dışı) güvenli bir şekilde saklanabilir</li>
          <li>Yasal yükümlülükler kapsamında yetkili kamu kurum ve kuruluşlarına aktarılabilir</li>
          <li>API bilgileriniz AES-256 şifreleme ile korunarak saklanır ve kesinlikle üçüncü şahıslarla paylaşılmaz</li>
        </ul>
      </section>

      <section>
        <h3 className="text-lg font-semibold text-slate-900 mb-3">5. Kişisel Verilerin Toplanma Yöntemi</h3>
        <p>
          Kişisel verileriniz, web sitesi üzerinden kayıt formları, platform entegrasyon ayarları
          ve hizmet kullanımınız sırasında otomatik olarak toplanmaktadır.
        </p>
      </section>

      <section>
        <h3 className="text-lg font-semibold text-slate-900 mb-3">6. Kişisel Verilerin Saklama Süresi</h3>
        <p>
          Kişisel verileriniz, üyeliğinizin devam ettiği süre boyunca ve yasal saklama yükümlülüklerimiz
          kapsamında gerekli olan süreler boyunca saklanacaktır. Hesabınızı sildiğinizde, yasal saklama
          yükümlülükleri hariç olmak üzere verileriniz 30 gün içinde sistemden silinecektir.
        </p>
      </section>

      <section>
        <h3 className="text-lg font-semibold text-slate-900 mb-3">7. KVKK Kapsamındaki Haklarınız</h3>
        <p className="mb-2">KVKK'nın 11. maddesi uyarınca aşağıdaki haklara sahipsiniz:</p>
        <ul className="list-disc pl-6 space-y-1">
          <li>Kişisel verilerinizin işlenip işlenmediğini öğrenme</li>
          <li>Kişisel verileriniz işlenmişse buna ilişkin bilgi talep etme</li>
          <li>Kişisel verilerinizin işlenme amacını ve bunların amacına uygun kullanılıp kullanılmadığını öğrenme</li>
          <li>Yurt içinde veya yurt dışında kişisel verilerinizin aktarıldığı üçüncü kişileri bilme</li>
          <li>Kişisel verilerinizin eksik veya yanlış işlenmiş olması hâlinde bunların düzeltilmesini isteme</li>
          <li>KVKK'nın 7. maddesinde öngörülen şartlar çerçevesinde kişisel verilerinizin silinmesini veya yok edilmesini isteme</li>
          <li>Kişisel verilerinizin düzeltilmesi, silinmesi ya da yok edilmesi halinde bu işlemlerin aktarıldığı üçüncü kişilere bildirilmesini isteme</li>
          <li>İşlenen verilerin münhasıran otomatik sistemler vasıtasıyla analiz edilmesi suretiyle aleyhinize bir sonucun ortaya çıkmasına itiraz etme</li>
          <li>Kişisel verilerinizin kanuna aykırı olarak işlenmesi sebebiyle zarara uğramanız hâlinde zararın giderilmesini talep etme</li>
        </ul>
      </section>

      <section>
        <h3 className="text-lg font-semibold text-slate-900 mb-3">8. Başvuru Yöntemi</h3>
        <p>
          Yukarıda belirtilen haklarınızı kullanmak için kimliğinizi tespit edici gerekli bilgiler ile
          KVKK'nın 11. maddesinde belirtilen haklardan kullanmayı talep ettiğiniz hakkınıza yönelik
          açıklamalarınızı içeren talebinizi;
        </p>
        <ul className="list-disc pl-6 mt-2 space-y-1">
          <li>E-posta: kvkk@easystok.com.tr</li>
          <li>Veya web sitesi üzerindeki iletişim formu aracılığıyla</li>
        </ul>
        <p className="mt-2">
          iletebilirsiniz. Talebiniz en kısa sürede ve en geç 30 (otuz) gün içinde ücretsiz olarak
          sonuçlandırılacaktır.
        </p>
      </section>

      <section>
        <h3 className="text-lg font-semibold text-slate-900 mb-3">9. Güvenlik</h3>
        <p>
          Platform entegrasyon bilgileriniz (API anahtarları, şifreler vb.) AES-256 şifreleme algoritması
          ile şifrelenerek saklanmaktadır. Sistemimiz düzenli güvenlik taramaları ve güncellemeler ile
          korunmaktadır.
        </p>
      </section>

      <section className="pt-4 border-t border-slate-200">
        <p className="text-sm text-slate-500">
          Son güncelleme tarihi: {new Date().toLocaleDateString('tr-TR')}
        </p>
      </section>
    </div>
  );
}

function TermsContent() {
  return (
    <div className="space-y-6 text-slate-700">
      <section>
        <h3 className="text-lg font-semibold text-slate-900 mb-3">1. Genel Hükümler</h3>
        <p>
          EasyStok platformunu kullanarak aşağıdaki kullanım koşullarını kabul etmiş sayılırsınız.
          Bu koşulları kabul etmiyorsanız, platformu kullanmamalısınız. EasyStok, bu koşulları
          önceden bildirimde bulunmaksızın değiştirme hakkını saklı tutar.
        </p>
      </section>

      <section>
        <h3 className="text-lg font-semibold text-slate-900 mb-3">2. Hizmet Tanımı</h3>
        <p className="mb-2">EasyStok, aşağıdaki hizmetleri sunmaktadır:</p>
        <ul className="list-disc pl-6 space-y-1">
          <li>E-ticaret platformları (Trendyol, Hepsiburada, vb.) ile entegrasyon</li>
          <li>Stok yönetimi ve senkronizasyonu</li>
          <li>Sipariş yönetimi ve takibi</li>
          <li>Fatura oluşturma ve yönetimi</li>
          <li>Ürün katalog yönetimi</li>
          <li>Raporlama ve analiz araçları</li>
        </ul>
      </section>

      <section>
        <h3 className="text-lg font-semibold text-slate-900 mb-3">3. Üyelik ve Hesap Güvenliği</h3>
        <p className="mb-2">Platform kullanımı için üyelik gereklidir. Üye olarak:</p>
        <ul className="list-disc pl-6 space-y-1">
          <li>Doğru, güncel ve eksiksiz bilgiler vermeyi kabul edersiniz</li>
          <li>Hesap bilgilerinizin güvenliğinden siz sorumlusunuz</li>
          <li>Şifrenizi başkalarıyla paylaşmamalısınız</li>
          <li>Hesabınızda gerçekleşen tüm faaliyetlerden sorumlusunuz</li>
          <li>Yetkisiz erişim veya güvenlik ihlali durumunda hemen bize bildirmelisiniz</li>
          <li>Her kullanıcı yalnızca bir hesap oluşturabilir</li>
        </ul>
      </section>

      <section>
        <h3 className="text-lg font-semibold text-slate-900 mb-3">4. Platform Entegrasyonları</h3>
        <p className="mb-2">E-ticaret platformlarıyla entegrasyon için:</p>
        <ul className="list-disc pl-6 space-y-1">
          <li>İlgili platformlarda aktif bir satıcı hesabınız olmalıdır</li>
          <li>API anahtarlarınızı ve kimlik bilgilerinizi güvenli bir şekilde saklarız (AES-256 şifreleme)</li>
          <li>Platform API'lerinin kullanım koşullarına uymayı kabul edersiniz</li>
          <li>API limitlerinin aşılmasından kaynaklanan sorunlardan EasyStok sorumlu değildir</li>
          <li>Entegre platformların politika değişikliklerinden kaynaklanabilecek hizmet kesintilerinden sorumlu değiliz</li>
        </ul>
      </section>

      <section>
        <h3 className="text-lg font-semibold text-slate-900 mb-3">5. Kullanıcı Sorumlulukları</h3>
        <p className="mb-2">Platform kullanıcısı olarak:</p>
        <ul className="list-disc pl-6 space-y-1">
          <li>Yasalara ve düzenlemelere uygun hareket etmeyi taahhüt edersiniz</li>
          <li>Platformu kötü amaçlı faaliyetler için kullanmayacaksınız</li>
          <li>Sahte, yanıltıcı veya yasadışı ürün bilgileri girmeyeceksiniz</li>
          <li>Diğer kullanıcıların hesaplarına yetkisiz erişim sağlamaya çalışmayacaksınız</li>
          <li>Sistemin güvenliğini tehlikeye atmaya çalışmayacaksınız</li>
          <li>Platformu spam, kötü amaçlı yazılım veya zararlı içerik yaymak için kullanmayacaksınız</li>
        </ul>
      </section>

      <section>
        <h3 className="text-lg font-semibold text-slate-900 mb-3">6. Fikri Mülkiyet Hakları</h3>
        <p>
          EasyStok platformu, logosu, tasarımı, yazılımı ve tüm içeriği EasyStok'un fikri
          mülkiyetidir ve telif hakları ile korunmaktadır. Platform üzerindeki hiçbir içerik,
          EasyStok'un yazılı izni olmadan kopyalanamaz, değiştirilemez veya dağıtılamaz.
        </p>
      </section>

      <section>
        <h3 className="text-lg font-semibold text-slate-900 mb-3">7. Hizmet Kesintileri ve Bakım</h3>
        <p className="mb-2">EasyStok:</p>
        <ul className="list-disc pl-6 space-y-1">
          <li>Planlı bakım çalışmaları için hizmet kesintisi yapabilir</li>
          <li>Acil güvenlik güncellemeleri için hizmeti geçici olarak durdurabilir</li>
          <li>Mücbir sebepler nedeniyle oluşabilecek kesintilerden sorumlu değildir</li>
          <li>Hizmet kesintilerinden en az 24 saat önce bildirim yapmaya çalışır</li>
        </ul>
      </section>

      <section>
        <h3 className="text-lg font-semibold text-slate-900 mb-3">8. Ücretlendirme ve Ödeme</h3>
        <p className="mb-2">Platform kullanım ücretleri:</p>
        <ul className="list-disc pl-6 space-y-1">
          <li>Web sitesinde belirtilen fiyat tarifesine göre tahsil edilir</li>
          <li>Ödemeler aylık veya yıllık olarak yapılabilir</li>
          <li>Fiyat değişiklikleri en az 30 gün önceden duyurulur</li>
          <li>Ödeme yapılmaması durumunda hesap askıya alınabilir</li>
          <li>İade talepleri, iade politikamıza göre değerlendirilir</li>
        </ul>
      </section>

      <section>
        <h3 className="text-lg font-semibold text-slate-900 mb-3">9. Hesap İptali</h3>
        <p className="mb-2">Hesabınızı dilediğiniz zaman iptal edebilirsiniz. Hesap iptali durumunda:</p>
        <ul className="list-disc pl-6 space-y-1">
          <li>Kalan abonelik süresi için kullanım devam eder, ödeme iadesi yapılmaz</li>
          <li>Verileriniz 30 gün süreyle saklanır, sonrasında kalıcı olarak silinir</li>
          <li>Yasal saklama yükümlülüğü olan veriler (faturalar vb.) mevzuat gereği saklanmaya devam eder</li>
        </ul>
      </section>

      <section>
        <h3 className="text-lg font-semibold text-slate-900 mb-3">10. Sorumluluk Sınırlaması</h3>
        <p className="mb-2">EasyStok:</p>
        <ul className="list-disc pl-6 space-y-1">
          <li>Entegre platformların (Trendyol, Hepsiburada vb.) politika değişikliklerinden sorumlu değildir</li>
          <li>İnternet bağlantı sorunlarından kaynaklanan hizmet kesintilerinden sorumlu değildir</li>
          <li>Kullanıcının yanlış veri girişinden kaynaklanan sorunlardan sorumlu değildir</li>
          <li>Üçüncü taraf platformlardaki teknik sorunlardan sorumlu değildir</li>
          <li>Dolaylı, arızi veya sonuç olarak ortaya çıkan zararlardan sorumlu tutulamaz</li>
        </ul>
      </section>

      <section>
        <h3 className="text-lg font-semibold text-slate-900 mb-3">11. Uyuşmazlık Çözümü</h3>
        <p>
          Bu sözleşmeden doğabilecek uyuşmazlıkların çözümünde Türk Hukuku uygulanır.
          İstanbul Merkez (Çağlayan) Mahkemeleri ve İcra Daireleri yetkilidir.
        </p>
      </section>

      <section className="pt-4 border-t border-slate-200">
        <p className="text-sm text-slate-500">
          Son güncelleme tarihi: {new Date().toLocaleDateString('tr-TR')}
        </p>
      </section>
    </div>
  );
}
