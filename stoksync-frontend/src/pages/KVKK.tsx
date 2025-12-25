export default function KVKK() {
  return (
    <div className="min-h-screen bg-gray-50 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-4xl mx-auto bg-white shadow-lg rounded-lg p-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-8">
          KİŞİSEL VERİLERİN İŞLENMESİNE İLİŞKİN AYDINLATMA METNİ
        </h1>

        <div className="space-y-6 text-gray-700">
          <section>
            <h2 className="text-xl font-semibold text-gray-900 mb-3">1. Veri Sorumlusu</h2>
            <p>
              6698 sayılı Kişisel Verilerin Korunması Kanunu ("KVKK") uyarınca, kişisel verileriniz;
              veri sorumlusu olarak StokSync tarafından aşağıda açıklanan kapsamda işlenebilecektir.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-gray-900 mb-3">2. İşlenen Kişisel Veriler</h2>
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
            <h2 className="text-xl font-semibold text-gray-900 mb-3">3. Kişisel Verilerin İşlenme Amaçları</h2>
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
            <h2 className="text-xl font-semibold text-gray-900 mb-3">4. Kişisel Verilerin Aktarılması</h2>
            <p className="mb-2">Kişisel verileriniz:</p>
            <ul className="list-disc pl-6 space-y-1">
              <li>Entegre olduğunuz e-ticaret platformlarına (Trendyol, Hepsiburada vb.) sadece hizmetin sunulması amacıyla aktarılır</li>
              <li>Bulut sunucu hizmeti sağlayıcılarında (yurt içi/yurt dışı) güvenli bir şekilde saklanabilir</li>
              <li>Yasal yükümlülükler kapsamında yetkili kamu kurum ve kuruluşlarına aktarılabilir</li>
              <li>API bilgileriniz AES-256 şifreleme ile korunarak saklanır ve kesinlikle üçüncü şahıslarla paylaşılmaz</li>
            </ul>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-gray-900 mb-3">5. Kişisel Verilerin Toplanma Yöntemi</h2>
            <p>
              Kişisel verileriniz, web sitesi üzerinden kayıt formları, platform entegrasyon ayarları
              ve hizmet kullanımınız sırasında otomatik olarak toplanmaktadır.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-gray-900 mb-3">6. Kişisel Verilerin Saklama Süresi</h2>
            <p>
              Kişisel verileriniz, üyeliğinizin devam ettiği süre boyunca ve yasal saklama yükümlülüklerimiz
              kapsamında gerekli olan süreler boyunca saklanacaktır. Hesabınızı sildiğinizde, yasal saklama
              yükümlülükleri hariç olmak üzere verileriniz 30 gün içinde sistemden silinecektir.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-gray-900 mb-3">7. KVKK Kapsamındaki Haklarınız</h2>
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
            <h2 className="text-xl font-semibold text-gray-900 mb-3">8. Başvuru Yöntemi</h2>
            <p>
              Yukarıda belirtilen haklarınızı kullanmak için kimliğinizi tespit edici gerekli bilgiler ile
              KVKK'nın 11. maddesinde belirtilen haklardan kullanmayı talep ettiğiniz hakkınıza yönelik
              açıklamalarınızı içeren talebinizi;
            </p>
            <ul className="list-disc pl-6 mt-2 space-y-1">
              <li>E-posta: kvkk@stoksync.com.tr</li>
              <li>Veya web sitesi üzerindeki iletişim formu aracılığıyla</li>
            </ul>
            <p className="mt-2">
              iletebilirsiniz. Talebiniz en kısa sürede ve en geç 30 (otuz) gün içinde ücretsiz olarak
              sonuçlandırılacaktır.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-gray-900 mb-3">9. Güvenlik</h2>
            <p>
              Platform entegrasyon bilgileriniz (API anahtarları, şifreler vb.) AES-256 şifreleme algoritması
              ile şifrelenerek saklanmaktadır. Sistemimiz düzenli güvenlik taramaları ve güncellemeler ile
              korunmaktadır. Ancak internet üzerinden yapılan veri aktarımının %100 güvenli olduğunu garanti
              edemeyiz.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-gray-900 mb-3">10. Değişiklikler</h2>
            <p>
              Bu aydınlatma metninde değişiklik yapma hakkımız saklıdır. Önemli değişiklikler olması
              durumunda e-posta veya platform üzerinden bilgilendirileceksiniz.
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
