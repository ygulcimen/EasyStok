export default function Terms() {
  return (
    <div className="min-h-screen bg-gray-50 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-4xl mx-auto bg-white shadow-lg rounded-lg p-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-8">
          KULLANIM KOŞULLARI
        </h1>

        <div className="space-y-6 text-gray-700">
          <section>
            <h2 className="text-xl font-semibold text-gray-900 mb-3">1. Genel Hükümler</h2>
            <p>
              StokSync platformunu kullanarak aşağıdaki kullanım koşullarını kabul etmiş sayılırsınız.
              Bu koşulları kabul etmiyorsanız, platformu kullanmamalısınız. StokSync, bu koşulları
              önceden bildirimde bulunmaksızın değiştirme hakkını saklı tutar.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-gray-900 mb-3">2. Hizmet Tanımı</h2>
            <p className="mb-2">StokSync, aşağıdaki hizmetleri sunmaktadır:</p>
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
            <h2 className="text-xl font-semibold text-gray-900 mb-3">3. Üyelik ve Hesap Güvenliği</h2>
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
            <h2 className="text-xl font-semibold text-gray-900 mb-3">4. Platform Entegrasyonları</h2>
            <p className="mb-2">E-ticaret platformlarıyla entegrasyon için:</p>
            <ul className="list-disc pl-6 space-y-1">
              <li>İlgili platformlarda aktif bir satıcı hesabınız olmalıdır</li>
              <li>API anahtarlarınızı ve kimlik bilgilerinizi güvenli bir şekilde saklarız (AES-256 şifreleme)</li>
              <li>Platform API'lerinin kullanım koşullarına uymayı kabul edersiniz</li>
              <li>API limitlerinin aşılmasından kaynaklanan sorunlardan StokSync sorumlu değildir</li>
              <li>Entegre platformların politika değişikliklerinden kaynaklanabilecek hizmet kesintilerinden sorumlu değiliz</li>
            </ul>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-gray-900 mb-3">5. Kullanıcı Sorumlulukları</h2>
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
            <h2 className="text-xl font-semibold text-gray-900 mb-3">6. Fikri Mülkiyet Hakları</h2>
            <p>
              StokSync platformu, logosu, tasarımı, yazılımı ve tüm içeriği StokSync'in fikri
              mülkiyetidir ve telif hakları ile korunmaktadır. Platform üzerindeki hiçbir içerik,
              StokSync'in yazılı izni olmadan kopyalanamaz, değiştirilemez veya dağıtılamaz.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-gray-900 mb-3">7. Hizmet Kesintileri ve Bakım</h2>
            <p className="mb-2">StokSync:</p>
            <ul className="list-disc pl-6 space-y-1">
              <li>Planlı bakım çalışmaları için hizmet kesintisi yapabilir</li>
              <li>Acil güvenlik güncellemeleri için hizmeti geçici olarak durdurabilir</li>
              <li>Mücbir sebepler nedeniyle oluşabilecek kesintilerden sorumlu değildir</li>
              <li>Hizmet kesintilerinden en az 24 saat önce bildirim yapmaya çalışır</li>
            </ul>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-gray-900 mb-3">8. Veri Yedekleme</h2>
            <p>
              Verilerinizin güvenliği için düzenli yedekleme yapıyoruz. Ancak kullanıcıların kendi
              önemli verilerini de yedeğini almalarını öneririz. Veri kaybı durumunda mümkün olan
              en son yedekten geri yükleme yapılacaktır.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-gray-900 mb-3">9. Ücretlendirme ve Ödeme</h2>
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
            <h2 className="text-xl font-semibold text-gray-900 mb-3">10. Hesap İptali</h2>
            <p className="mb-2">Hesabınızı dilediğiniz zaman iptal edebilirsiniz. Hesap iptali durumunda:</p>
            <ul className="list-disc pl-6 space-y-1">
              <li>Kalan abonelik süresi için kullanım devam eder, ödeme iadesi yapılmaz</li>
              <li>Verileriniz 30 gün süreyle saklanır, sonrasında kalıcı olarak silinir</li>
              <li>Yasal saklama yükümlülüğü olan veriler (faturalar vb.) mevzuat gereği saklanmaya devam eder</li>
            </ul>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-gray-900 mb-3">11. Hesap Askıya Alma ve Sonlandırma</h2>
            <p className="mb-2">StokSync, aşağıdaki durumlarda hesabınızı askıya alabilir veya sonlandırabilir:</p>
            <ul className="list-disc pl-6 space-y-1">
              <li>Kullanım koşullarının ihlali</li>
              <li>Ödeme yapılmaması</li>
              <li>Platformun kötüye kullanımı</li>
              <li>Yasadışı faaliyetler</li>
              <li>Güvenlik tehdidi oluşturması</li>
            </ul>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-gray-900 mb-3">12. Sorumluluk Sınırlaması</h2>
            <p className="mb-2">StokSync:</p>
            <ul className="list-disc pl-6 space-y-1">
              <li>Entegre platformların (Trendyol, Hepsiburada vb.) politika değişikliklerinden sorumlu değildir</li>
              <li>İnternet bağlantı sorunlarından kaynaklanan hizmet kesintilerinden sorumlu değildir</li>
              <li>Kullanıcının yanlış veri girişinden kaynaklanan sorunlardan sorumlu değildir</li>
              <li>Üçüncü taraf platformlardaki teknik sorunlardan sorumlu değildir</li>
              <li>Dolaylı, arızi veya sonuç olarak ortaya çıkan zararlardan sorumlu tutulamaz</li>
            </ul>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-gray-900 mb-3">13. Gizlilik</h2>
            <p>
              Kişisel verilerinizin işlenmesi KVKK Aydınlatma Metni'nde detaylı olarak açıklanmıştır.
              KVKK Aydınlatma Metni'ni okumak için{' '}
              <a href="/kvkk" className="text-blue-600 hover:underline">buraya tıklayın</a>.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-gray-900 mb-3">14. Güvenlik</h2>
            <p className="mb-2">Verilerinizin güvenliği için:</p>
            <ul className="list-disc pl-6 space-y-1">
              <li>API anahtarları AES-256 şifreleme ile korunur</li>
              <li>SSL/TLS şifreleme ile veri aktarımı sağlanır</li>
              <li>Düzenli güvenlik taramaları yapılır</li>
              <li>Güvenlik güncellemeleri düzenli olarak uygulanır</li>
              <li>Erişim logları tutulur ve izlenir</li>
            </ul>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-gray-900 mb-3">15. Destek ve İletişim</h2>
            <p className="mb-2">Sorularınız ve destek talepleriniz için:</p>
            <ul className="list-disc pl-6 space-y-1">
              <li>E-posta: destek@stoksync.com.tr</li>
              <li>Platform içi destek sistemi</li>
              <li>Çalışma saatleri: Hafta içi 09:00 - 18:00</li>
            </ul>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-gray-900 mb-3">16. Uyuşmazlık Çözümü</h2>
            <p>
              Bu sözleşmeden doğabilecek uyuşmazlıkların çözümünde Türk Hukuku uygulanır.
              İstanbul Merkez (Çağlayan) Mahkemeleri ve İcra Daireleri yetkilidir.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-gray-900 mb-3">17. Değişiklikler</h2>
            <p>
              StokSync, bu kullanım koşullarını önceden bildirimde bulunmaksızın değiştirme
              hakkını saklı tutar. Önemli değişiklikler e-posta veya platform bildirimleri
              yoluyla duyurulacaktır. Değişikliklerden sonra platformu kullanmaya devam etmeniz,
              yeni koşulları kabul ettiğiniz anlamına gelir.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-gray-900 mb-3">18. Yürürlük</h2>
            <p>
              Bu kullanım koşulları, üyelik başvurunuzun onaylanmasıyla yürürlüğe girer ve
              üyeliğiniz sona erene kadar geçerli kalır.
            </p>
          </section>

          <section className="pt-4 border-t border-gray-200">
            <p className="text-sm text-gray-600">
              Son güncelleme tarihi: {new Date().toLocaleDateString('tr-TR')}
            </p>
          </section>
        </div>

        <div className="mt-8 pt-6 border-t border-gray-200">
          <button
            onClick={() => window.history.back()}
            className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition"
          >
            Geri Dön
          </button>
        </div>
      </div>
    </div>
  );
}
