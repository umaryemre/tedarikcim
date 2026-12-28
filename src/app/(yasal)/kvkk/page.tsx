import type { Metadata } from "next";
import Link from "next/link";
import { IletisimAdresi, YasalMetin, type YasalBolum } from "@/components/yasal/yasal-metin";

export const metadata: Metadata = {
  title: "KVKK aydınlatma metni",
  description: "Tedarikçim'de hangi kişisel verilerin, hangi amaçla ve hangi hukuki sebeple işlendiği ve haklarınız.",
  alternates: { canonical: "/kvkk" },
};

const bolumler: YasalBolum[] = [
  {
    id: "veri-sorumlusu",
    baslik: "Veri sorumlusu",
    icerik: (
      <p>
        Bu metin, 6698 sayılı Kişisel Verilerin Korunması Kanunu’nun (“Kanun”) 10. maddesi uyarınca,
        Tedarikçim platformunu işleten veri sorumlusu tarafından hazırlanmıştır. Tedarikçim, Bartın
        Üniversitesi’nde hazırlanan bir final projesidir. Bu metinle ilgili her türlü soru için{" "}
        <IletisimAdresi /> yazabilirsiniz.
      </p>
    ),
  },
  {
    id: "islenen-veriler",
    baslik: "İşlenen kişisel veriler",
    icerik: (
      <>
        <p>Platformu kullanırken yalnızca hizmet için gereken veriler işlenir:</p>
        <ul>
          <li><strong className="font-semibold">Kimlik ve iletişim:</strong> ad, soyad, e-posta adresi, verdiyseniz telefon numarası.</li>
          <li><strong className="font-semibold">Firma bilgileri:</strong> firma unvanı, vergi numarası, vergi dairesi, il, vergi levhası belgesi.</li>
          <li><strong className="font-semibold">İşlem bilgileri:</strong> açtığınız talepler ve ilanlar, verdiğiniz teklifler, anlaşmalar ve adımları, kapora kayıtları ve dekontlar, puanlar, yorumlar, şikâyetler ve itirazlar.</li>
          <li><strong className="font-semibold">Yazışmalar:</strong> platform içi mesajlar. Mesajlardaki telefon numarası ve IBAN gönderilmeden önce gizlenir.</li>
          <li><strong className="font-semibold">İşlem güvenliği:</strong> oturum çerezi, giriş ve işlem zamanları, kötüye kullanımı sınırlamak için bağlantı adresi (IP), yönetici kararlarının kaydı.</li>
        </ul>
        <p>Ödeme kartı bilgisi istenmez ve işlenmez; platform para tutmaz.</p>
      </>
    ),
  },
  {
    id: "amaclar",
    baslik: "İşleme amaçları",
    icerik: (
      <ul>
        <li>Hesabınızı açmak, oturumunuzu yönetmek ve kimliğinizi doğrulamak.</li>
        <li>Firmanızın gerçek bir işletme olduğunu vergi levhasıyla denetlemek.</li>
        <li>Talep, teklif, anlaşma, kapora kaydı, puan ve itiraz süreçlerini yürütmek.</li>
        <li>Taraflar arasındaki yazışmayı sağlamak ve size bildirim göndermek.</li>
        <li>Talebinize uygun üretici ve toptancıları önermek.</li>
        <li>Kötüye kullanımı, sahte hesabı ve güvenlik saldırılarını önlemek; şikâyet ve itirazları incelemek.</li>
        <li>Yasal yükümlülükleri yerine getirmek ve yetkili kurumların taleplerini yanıtlamak.</li>
      </ul>
    ),
  },
  {
    id: "hukuki-sebep",
    baslik: "Toplama yöntemi ve hukuki sebepler",
    icerik: (
      <>
        <p>
          Veriler, kayıt, profil, doğrulama ve platformdaki formlar aracılığıyla elektronik ortamda,
          doğrudan sizden toplanır. Oturum ve güvenlik kayıtları siz platformu kullanırken otomatik
          olarak oluşur.
        </p>
        <p>Veriler Kanun’un 5. maddesinin 2. fıkrasındaki şu sebeplere dayanılarak işlenir:</p>
        <ul>
          <li>Kullanım koşullarının, yani sizinle kurulan sözleşmenin kurulması ve ifası (c bendi),</li>
          <li>veri sorumlusunun hukuki yükümlülüğünü yerine getirmesi (ç bendi),</li>
          <li>bir hakkın tesisi, kullanılması veya korunması, özellikle itirazların incelenmesi (e bendi),</li>
          <li>temel hak ve özgürlüklerinize zarar vermemek kaydıyla platformun güvenliği için meşru menfaat (f bendi).</li>
        </ul>
      </>
    ),
  },
  {
    id: "aktarim",
    baslik: "Kimlere aktarılır",
    icerik: (
      <ul>
        <li>
          <strong className="font-semibold">Diğer kullanıcılar:</strong> firma adınız, il, doğrulama
          durumu ve puanlarınız firma sayfasında herkese açıktır. Talep ve ilanlar seçtiğiniz
          görünürlüğe göre gösterilir. Anlaşma yaptığınız karşı taraf, anlaşma ve yazışma için gereken
          bilgileri görür.
        </li>
        <li>
          <strong className="font-semibold">Hizmet sağlayıcılar:</strong> platformun barındırma,
          veritabanı, dosya saklama ve e-posta gönderimi hizmeti aldığı sağlayıcılar. Bu sağlayıcıların
          sunucuları yurt dışında olabilir; aktarım Kanun’un 9. maddesindeki şartlara uygun yapılır.
        </li>
        <li>
          <strong className="font-semibold">Yapay zekâ önerileri:</strong> öneri özelliği açıksa ve siz
          öneri isterseniz, yalnızca talep metniniz yapay zekâ sağlayıcısına gönderilir. Metindeki
          telefon, e-posta, IBAN ve vergi numarası gönderilmeden önce gizlenir. Öneri sizin onayınız olmadan kaydedilmez.
        </li>
        <li>
          <strong className="font-semibold">Benzerlik araması:</strong> özellik açıksa firma tanıtımı ve
          yetenekleri, ürün ve talep metinleri ile “Üretici bul” aramaları, uygun firmaları eşleştirmek
          için aynı yapay zekâ sağlayıcısına otomatik gönderilir. Aynı bilgiler gönderilmeden önce
          gizlenir; adınız ve hesap bilgileriniz gönderilmez.
        </li>
        <li>
          <strong className="font-semibold">Yetkili kurum ve kuruluşlar:</strong> yalnızca kanunun
          zorunlu kıldığı durumlarda ve istenen ölçüde.
        </li>
      </ul>
    ),
  },
  {
    id: "saklama",
    baslik: "Saklama süresi",
    icerik: (
      <p>
        Veriler hesabınız açık olduğu sürece saklanır. Hesap kapatıldığında, yasal saklama süreleri ve
        devam eden itiraz ya da uyuşmazlıklar için gereken kayıtlar dışındaki veriler silinir ya da
        anonim hâle getirilir. Yönetici kararlarının ve anlaşma adımlarının kaydı değiştirilemez;
        yasal süre boyunca korunur.
      </p>
    ),
  },
  {
    id: "haklar",
    baslik: "Haklarınız",
    icerik: (
      <>
        <p>Kanun’un 11. maddesi uyarınca veri sorumlusuna başvurarak:</p>
        <ul>
          <li>kişisel verilerinizin işlenip işlenmediğini öğrenme,</li>
          <li>işlenmişse buna ilişkin bilgi talep etme,</li>
          <li>işlenme amacını ve amacına uygun kullanılıp kullanılmadığını öğrenme,</li>
          <li>yurt içinde veya yurt dışında aktarıldığı üçüncü kişileri bilme,</li>
          <li>eksik veya yanlış işlenmişse düzeltilmesini isteme,</li>
          <li>Kanun’un 7. maddesindeki şartlar çerçevesinde silinmesini veya yok edilmesini isteme,</li>
          <li>düzeltme, silme ve yok etme işlemlerinin aktarıldığı üçüncü kişilere bildirilmesini isteme,</li>
          <li>yalnızca otomatik sistemlerle analiz edilmesi sonucunda aleyhinize bir sonuç çıkmasına itiraz etme,</li>
          <li>kanuna aykırı işleme nedeniyle zarara uğramanız hâlinde zararın giderilmesini talep etme</li>
        </ul>
        <p>haklarına sahipsiniz. Profil bilgilerinizi profil sayfanızdan kendiniz de düzeltebilirsiniz.</p>
      </>
    ),
  },
  {
    id: "basvuru",
    baslik: "Başvuru yolu",
    icerik: (
      <p>
        Başvurunuzu, kimliğinizi ve talebinizi açıkça belirterek <IletisimAdresi /> iletebilirsiniz.
        Başvurular en geç otuz gün içinde ücretsiz yanıtlanır. Platformu kullanma koşulları için{" "}
        <Link href="/kullanim-kosullari" className="text-primary underline underline-offset-4">
          kullanım koşullarına
        </Link>{" "}
        bakabilirsiniz.
      </p>
    ),
  },
];

export default function KvkkSayfasi() {
  return (
    <YasalMetin
      baslik="KVKK aydınlatma metni"
      ozet="Hangi kişisel verilerinizi, neden ve hangi hukuki sebeple işlediğimizi ve haklarınızı anlatır."
      guncelleme="22 Aralık 2026"
      bolumler={bolumler}
    />
  );
}
