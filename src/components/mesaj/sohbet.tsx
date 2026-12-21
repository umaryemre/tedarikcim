"use client";

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { ArrowDown, CircleAlert, WifiOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { gidenKutusu, type SakliGiden } from "@/lib/mesaj/giden";
import { mesajGonder, mesajlariGetir, sohbetiOkunduYap } from "@/lib/mesaj/islemler";
import {
  canliMesajEkle,
  mesajlariBirlestir,
  sayfayiTazele,
  type MesajSayfasi,
} from "@/lib/mesaj/kurallar";
import type { ListedekiMesaj } from "@/lib/mesaj/liste";
import { MesajBalonu } from "./mesaj-balonu";
import { YazmaAlani } from "./yazma-alani";

type Giden = SakliGiden & {
  /** Boşsa gönderiliyor; doluysa neden gönderilemediği. */
  hata: string | null;
};

const ULASILAMADI = "Bağlantı kurulamadı.";

export function Sohbet({
  sohbetId,
  kullaniciId,
  karsiAd,
  numaraGizli,
  ilkSayfa,
}: {
  sohbetId: string;
  kullaniciId: string;
  karsiAd: string;
  /** Anlaşma yapılmadıysa telefon ve IBAN gizlenir. */
  numaraGizli: boolean;
  ilkSayfa: MesajSayfasi;
}) {
  const [sayfa, setSayfa] = useState(ilkSayfa);
  const [gidenler, setGidenler] = useState<Giden[]>([]);
  const [kopuk, setKopuk] = useState(false);
  const [yeniVar, setYeniVar] = useState(false);
  const [eskiler, setEskiler] = useState<"hazir" | "yukleniyor" | "hata">("hazir");
  const son = useRef<HTMLDivElement>(null);
  const altta = useRef(true);
  /** Eski mesajlar eklenmeden önce sayfanın altına uzaklık. */
  const alttanUzaklik = useRef<number | null>(null);
  const kutu = useMemo(
    () => gidenKutusu(() => window.sessionStorage, kullaniciId, sohbetId),
    [kullaniciId, sohbetId],
  );

  // Canlı kanal: yalnızca bu sohbet açıkken dinlenir, sayfadan çıkınca bırakılır.
  useEffect(() => {
    let kapandi = false;
    let birak: (() => void) | undefined;
    let okunuyor = false;
    let okunacakVar = false;

    async function okunduYap() {
      okunacakVar = true;
      if (okunuyor || document.hidden || kapandi) return;
      okunuyor = true;
      okunacakVar = false;
      // Hata olursa mesajlar okunmamış kalır; sonraki mesajda yeniden denenir.
      await sohbetiOkunduYap(sohbetId).catch(() => null);
      okunuyor = false;
      if (okunacakVar) void okunduYap();
    }

    async function tazele() {
      const sonuc = await mesajlariGetir({ sohbet_id: sohbetId, imlec: null }).catch(() => null);
      if (kapandi) return;
      if (sonuc?.tamam) setSayfa((onceki) => sayfayiTazele(onceki, sonuc.veri));
      setKopuk(!sonuc?.tamam);
      void okunduYap();
    }

    async function baglan() {
      const { tarayiciIstemcisi } = await import("@/lib/supabase/tarayici");
      if (kapandi) return;
      setGidenler((onceki) => [
        ...kutu
          .oku()
          .filter(({ id }) => !onceki.some((giden) => giden.id === id))
          .map((giden) => ({ ...giden, hata: "Bu mesaj gönderilmedi." })),
        ...onceki,
      ]);

      const istemci = tarayiciIstemcisi();
      const kanal = istemci
        .channel(`sohbet:${sohbetId}`)
        .on(
          "postgres_changes",
          {
            event: "INSERT",
            schema: "public",
            table: "mesajlar",
            filter: `sohbet_id=eq.${sohbetId}`,
          },
          ({ new: yeni }) => {
            const { id, gonderen_id, icerik, olusturulma } = yeni as ListedekiMesaj;
            setSayfa((onceki) =>
              canliMesajEkle(onceki, { id, gonderen_id, icerik, olusturulma }),
            );
            if (gonderen_id === kullaniciId) return;
            if (!altta.current) setYeniVar(true);
            void okunduYap();
          },
        )
        // Dinleme başladığında arada yazılmış mesajlar okunur; yeniden bağlanınca da.
        .on("system", {}, ({ extension, status }: { extension?: string; status?: string }) => {
          if (extension !== "postgres_changes" || kapandi) return;
          if (status === "ok") void tazele();
          else setKopuk(true);
        });
      birak = () => void istemci.removeChannel(kanal);
      // Kanal, oturumun belirteciyle açılır; satırları RLS süzer.
      await istemci.realtime.setAuth();
      if (kapandi) return;
      kanal.subscribe((durum) => {
        if (!kapandi && durum !== "SUBSCRIBED") setKopuk(true);
      });
    }

    const gorunurlukDegisti = () => {
      if (okunacakVar) void okunduYap();
    };
    document.addEventListener("visibilitychange", gorunurlukDegisti);
    baglan().catch(() => {
      if (!kapandi) setKopuk(true);
    });
    return () => {
      kapandi = true;
      document.removeEventListener("visibilitychange", gorunurlukDegisti);
      birak?.();
    };
  }, [sohbetId, kullaniciId, kutu]);

  useEffect(() => {
    if (!son.current) return;
    const gozlemci = new IntersectionObserver(
      ([girdi]) => {
        altta.current = girdi.isIntersecting;
        if (girdi.isIntersecting) setYeniVar(false);
      },
      { rootMargin: "0px 0px 160px 0px" },
    );
    gozlemci.observe(son.current);
    // Telefonda klavye açılınca sayfa kısalır; alttaysa son mesaj yine görünür.
    const boyutDegisti = () => {
      if (altta.current) son.current?.scrollIntoView({ block: "end" });
    };
    window.addEventListener("resize", boyutDegisti);
    return () => {
      gozlemci.disconnect();
      window.removeEventListener("resize", boyutDegisti);
    };
  }, []);

  const kayitli = new Set(sayfa.mesajlar.map(({ id }) => id));
  const bekleyenler = gidenler.filter(({ id }) => !kayitli.has(id));
  const enEski = sayfa.mesajlar.at(0)?.id;
  const hatali = bekleyenler.filter(({ hata }) => hata !== null).length;
  const enYeni = bekleyenler.at(-1)?.id ?? sayfa.mesajlar.at(-1)?.id;

  // Eski mesajlar üste eklenince okunan yer kaymaz.
  useLayoutEffect(() => {
    if (alttanUzaklik.current === null) return;
    window.scrollTo(0, document.documentElement.scrollHeight - alttanUzaklik.current);
    alttanUzaklik.current = null;
  }, [enEski]);

  // Açılışta, alttayken gelen mesajda ve gönderim hatasında son mesaj görünür; yukarıyı okuyan kaydırılmaz.
  useEffect(() => {
    if (altta.current) son.current?.scrollIntoView({ block: "end" });
  }, [enYeni, hatali]);

  async function gonder({ id, icerik }: SakliGiden) {
    altta.current = true;
    kutu.ekle({ id, icerik });
    setGidenler((onceki) => {
      const giden = { id, icerik, hata: null };
      return onceki.some((o) => o.id === id)
        ? onceki.map((o) => (o.id === id ? giden : o))
        : [...onceki, giden];
    });
    const sonuc = await mesajGonder({ id, sohbet_id: sohbetId, icerik }).catch(
      () => ({ tamam: false, hata: ULASILAMADI }) as const,
    );
    if (!sonuc.tamam) {
      setGidenler((onceki) =>
        onceki.map((o) => (o.id === id ? { ...o, hata: sonuc.hata } : o)),
      );
      return;
    }
    kutu.sil(id);
    setSayfa((onceki) => ({
      ...onceki,
      mesajlar: mesajlariBirlestir(onceki.mesajlar, [sonuc.veri]),
    }));
    setGidenler((onceki) => onceki.filter((o) => o.id !== id));
  }

  function vazgec(id: string) {
    kutu.sil(id);
    setGidenler((onceki) => onceki.filter((giden) => giden.id !== id));
  }

  async function eskileriYukle() {
    setEskiler("yukleniyor");
    const sonuc = await mesajlariGetir({ sohbet_id: sohbetId, imlec: sayfa.sonraki }).catch(
      () => null,
    );
    if (!sonuc?.tamam) {
      setEskiler("hata");
      return;
    }
    alttanUzaklik.current = document.documentElement.scrollHeight - window.scrollY;
    setSayfa((onceki) => ({
      mesajlar: mesajlariBirlestir(onceki.mesajlar, sonuc.veri.mesajlar),
      sonraki: sonuc.veri.sonraki,
    }));
    setEskiler("hazir");
  }

  return (
    <div className="flex flex-col gap-4">
      {sayfa.sonraki && (
        <div className="flex flex-col items-center gap-2">
          <Button
            type="button"
            variant="outline"
            disabled={eskiler === "yukleniyor"}
            onClick={eskileriYukle}
          >
            {eskiler === "yukleniyor" ? "Yükleniyor…" : "Daha eski mesajlar"}
          </Button>
          {eskiler === "hata" && (
            <p role="alert" className="text-sm text-destructive">
              Eski mesajlar yüklenemedi. Yeniden deneyin.
            </p>
          )}
        </div>
      )}

      {sayfa.mesajlar.length === 0 && bekleyenler.length === 0 && (
        <p className="rounded-lg border border-dashed px-4 py-12 text-center text-muted-foreground">
          Henüz mesaj yok. İlk mesajı yazdığınızda {karsiAd} bildirim alır.
        </p>
      )}
      <ol role="log" aria-label={`${karsiAd} ile mesajlar`} className="flex flex-col gap-3">
        {sayfa.mesajlar.map(({ id, gonderen_id, icerik, olusturulma }) => (
          <MesajBalonu
            key={id}
            benim={gonderen_id === kullaniciId}
            gonderen={gonderen_id === kullaniciId ? "Siz" : karsiAd}
            icerik={icerik}
            zaman={olusturulma}
          />
        ))}
        {bekleyenler.map(({ id, icerik, hata }) => (
          <MesajBalonu key={id} benim gonderen="Siz" icerik={icerik}>
            {hata === null ? (
              <p className="text-sm text-muted-foreground">Gönderiliyor…</p>
            ) : (
              <div className="flex flex-col gap-2">
                <p className="flex gap-1 text-sm text-destructive">
                  <CircleAlert aria-hidden className="mt-0.5 size-4 shrink-0" />
                  Gönderilemedi. {hata}
                </p>
                <div className="flex flex-wrap gap-2">
                  <Button type="button" variant="outline" onClick={() => gonder({ id, icerik })}>
                    Yeniden gönder
                  </Button>
                  <Button type="button" variant="ghost" onClick={() => vazgec(id)}>
                    Sil
                  </Button>
                </div>
              </div>
            )}
          </MesajBalonu>
        ))}
      </ol>

      <div className="sticky bottom-24 flex justify-center empty:hidden">
        {yeniVar && (
          <Button
            type="button"
            variant="outline"
            onClick={() => son.current?.scrollIntoView({ block: "end" })}
          >
            <ArrowDown aria-hidden />
            Yeni mesaj
          </Button>
        )}
      </div>
      {kopuk && (
        <p role="status" className="flex gap-2 text-sm text-warning">
          <WifiOff aria-hidden className="mt-0.5 size-4 shrink-0" />
          Canlı bağlantı kurulamadı; yeniden deneniyor. Yeni mesajlar için sayfayı yenileyebilirsiniz.
        </p>
      )}
      <YazmaAlani
        numaraGizli={numaraGizli}
        gonder={(icerik) => void gonder({ id: crypto.randomUUID(), icerik })}
      />
      <div ref={son} aria-hidden />
    </div>
  );
}
