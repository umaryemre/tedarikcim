import type { Metadata } from "next";
import Link from "next/link";
import { IletisimAdresi, YasalMetin, type YasalBolum } from "@/components/yasal/yasal-metin";

export const metadata: Metadata = {
  title: "Kullanım koşulları",
  description: "Tedarikçim'i kullanırken geçerli kurallar: hesap, doğrulama, talep, teklif, kapora, itiraz ve sorumluluk.",
  alternates: { canonical: "/kullanim-kosullari" },
};

const bolumler: YasalBolum[] = [
  {
    id: "kapsam",
    baslik: "Kapsam",
    icerik: (
      <p>
        Bu koşullar, Tedarikçim platformunu (“platform”) kullanan herkes için geçerlidir. Hesap açarak
        ya da platformu kullanarak bu koşulları kabul etmiş olursunuz. Kişisel verilerinizin nasıl
        işlendiği{" "}
        <Link href="/kvkk" className="text-primary underline underline-offset-4">
          KVKK aydınlatma metninde
        </Link>{" "}
        anlatılır.
      </p>
    ),
  },
  {
    id: "hizmet",
    baslik: "Hizmetin tanımı",
    icerik: (
      <>
        <p>
          Platform; alıcıların üretim ya da toptan alım talebi açtığı, üretici ve toptancıların bu
          taleplere teklif verdiği ve kabul edilen teklifin sipariş adımlarıyla izlendiği bir buluşma
          yeridir.
        </p>
        <ul>
          <li>Platform satış sözleşmesinin tarafı değildir; sözleşme alıcı ile satıcı arasında kurulur.</li>
          <li>Platform para tutmaz ve ödeme almaz. Kapora doğrudan satıcıya gönderilir; platformda yalnızca kaydı ve dekontu saklanır.</li>
          <li>Ürünün niteliği, teslimi ve faturası satıcının, ödemenin yapılması alıcının sorumluluğundadır.</li>
        </ul>
      </>
    ),
  },
  {
    id: "hesap",
    baslik: "Hesap",
    icerik: (
      <ul>
        <li>Hesap açan kişi 18 yaşını doldurmuş olmalı ve adına işlem yaptığı firmayı temsil yetkisine sahip olmalıdır.</li>
        <li>Verdiğiniz bilgilerin doğru ve güncel olmasından siz sorumlusunuz.</li>
        <li>Parolanızı kimseyle paylaşmayın. Hesabınızla yapılan işlemler sizin işleminiz sayılır.</li>
        <li>Bir hesap birden fazla rol (alıcı, üretici, toptancı) taşıyabilir.</li>
      </ul>
    ),
  },
  {
    id: "dogrulama",
    baslik: "Firma doğrulaması",
    icerik: (
      <p>
        Üretici ve toptancılar vergi levhasıyla doğrulama başvurusu yapar; başvuruyu platform
        yöneticisi inceler. “Doğrulanmış” rozeti firmanın kayıtlı bir işletme olduğunu gösterir,
        ürün kalitesinin ya da teslimin güvencesi değildir. Yanlış belgeyle yapılan başvuru reddedilir
        ve hesap askıya alınabilir.
      </p>
    ),
  },
  {
    id: "talep-teklif",
    baslik: "Talep, teklif ve anlaşma",
    icerik: (
      <ul>
        <li>Talep ve ilanlar gerçek bir ihtiyacı ya da satışa hazır bir ürünü anlatmalıdır.</li>
        <li>Teklif, geçerlilik süresi boyunca verenin önerisidir. Teklifi geri çekmek ya da düzenlemek, kabul edilmeden önce mümkündür.</li>
        <li>Alıcının kabul ettiği teklif anlaşmaya dönüşür ve geri alınamaz. Anlaşma kapora, numune, üretim ve teslim adımlarından geçer; her adım kayda geçer.</li>
      </ul>
    ),
  },
  {
    id: "yasaklar",
    baslik: "Yasak kullanımlar",
    icerik: (
      <>
        <p>Platformda şunlar yapılamaz:</p>
        <ul>
          <li>yasalara aykırı, sahte, taklit ya da başkasının hakkını ihlal eden ürün veya hizmet sunmak,</li>
          <li>yanıltıcı fiyat, adet ya da teslim süresi yazmak,</li>
          <li>başka bir kişi ya da firma adına izinsiz işlem yapmak,</li>
          <li>hakaret, taciz ya da istenmeyen toplu ileti göndermek,</li>
          <li>platformun güvenliğini aşmaya çalışmak, verileri otomatik araçlarla toplamak.</li>
        </ul>
        <p>
          Güvenliğiniz için mesajlardaki telefon numarası ve IBAN gizlenir; ödemeyi anlaşma ekranındaki
          adımlarla kayda geçirmeniz önerilir.
        </p>
      </>
    ),
  },
  {
    id: "denetim",
    baslik: "Şikâyet, kaldırma ve askı",
    icerik: (
      <p>
        Kullanıcılar uygunsuz ilanı şikâyet edebilir. Platform yöneticisi bu koşullara aykırı içeriği
        kaldırabilir ve hesabı gerekçesini yazarak askıya alabilir. Askıdaki hesap giriş yapabilir ama
        yeni ilan, teklif ya da mesaj gönderemez. Yönetici kararları değiştirilemez bir kayda yazılır.
      </p>
    ),
  },
  {
    id: "itiraz",
    baslik: "İtiraz ve puanlar",
    icerik: (
      <>
        <p>
          Anlaşma sırasında sorun çıkarsa taraflar platform üzerinden itiraz açabilir. Yönetici iki
          tarafın açıklamasını ve kayıtlarını inceleyip karar verir. Bu karar platform içindir; tarafların
          yasal yollara başvurma hakkı saklıdır.
        </p>
        <p>
          Tamamlanan anlaşmadan sonra taraflar birbirini puanlar. Puanlar iki taraf da puan verince ya da
          süre dolunca açılır ve sonradan değiştirilemez.
        </p>
      </>
    ),
  },
  {
    id: "yapay-zeka",
    baslik: "Yapay zekâ önerileri",
    icerik: (
      <p>
        Talep düzenleme, parça ayırma ve firma önerileri yalnızca öneridir; doğru ya da eksiksiz
        olduğu garanti edilmez. Öneri siz onaylamadan kaydedilmez ve onayladığınız içerikten siz
        sorumlusunuz.
      </p>
    ),
  },
  {
    id: "sorumluluk",
    baslik: "Sorumluluğun sınırı",
    icerik: (
      <p>
        Platform, kullanıcıların birbirleriyle yaptığı anlaşmaların yerine getirilmesini, ürünlerin
        niteliğini ya da ödemeleri güvence altına almaz. Platformun kesintisiz ve hatasız çalışması için
        makul özen gösterilir; bakım ve beklenmeyen arızalar nedeniyle hizmet geçici olarak
        durabilir.
      </p>
    ),
  },
  {
    id: "degisiklik",
    baslik: "Değişiklikler ve uygulanacak hukuk",
    icerik: (
      <p>
        Bu koşullar değişirse yeni metin bu sayfada güncelleme tarihiyle yayımlanır. Koşullara Türkiye Cumhuriyeti hukuku
        uygulanır.
      </p>
    ),
  },
  {
    id: "iletisim",
    baslik: "İletişim",
    icerik: (
      <p>
        Koşullarla ilgili sorularınız için <IletisimAdresi /> yazabilirsiniz.
      </p>
    ),
  },
];

export default function KullanimKosullariSayfasi() {
  return (
    <YasalMetin
      baslik="Kullanım koşulları"
      ozet="Tedarikçim’i kullanırken sizin ve platformun uyduğu kurallar."
      guncelleme="22 Aralık 2026"
      bolumler={bolumler}
    />
  );
}
