import { ImageResponse } from "next/og";
import { SITE_ADI } from "@/lib/site";

// Görsel derlemede bir kez üretilir. Satori CSS değişkeni ve oklch okumadığı için
// renkler `globals.css` paletinin karşılıklarıdır: ana renk, ön plan, soluk metin, zemin.
const RENK = { ana: "#17559b", metin: "#15191d", soluk: "#585e66", zemin: "#f3f5f8", cizgi: "#dbdee2" };

export const alt = "Tedarikçim: alıcıyı üretici ve toptancıyla buluşturan B2B platformu";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const ADIMLAR = ["Talep aç", "Teklifleri karşılaştır", "Siparişi izle"];

export default function PaylasimGorseli() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: 72,
          background: "white",
          borderTop: `16px solid ${RENK.ana}`,
          color: RENK.metin,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
          <div
            style={{
              width: 64,
              height: 64,
              borderRadius: 12,
              background: RENK.ana,
              color: "white",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: 44,
            }}
          >
            T
          </div>
          <div style={{ fontSize: 44 }}>{SITE_ADI}</div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
          <div style={{ fontSize: 64, lineHeight: 1.15, maxWidth: 1000 }}>
            Alıcıyı üretici ve toptancıyla buluşturan platform
          </div>
          <div style={{ fontSize: 32, color: RENK.soluk }}>
            Türkiye&apos;deki işletmeler için talep, teklif ve sipariş takibi tek yerde.
          </div>
        </div>
        <div style={{ display: "flex", gap: 16 }}>
          {ADIMLAR.map((adim, sira) => (
            <div
              key={adim}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 12,
                padding: "12px 24px",
                borderRadius: 999,
                background: RENK.zemin,
                border: `2px solid ${RENK.cizgi}`,
                fontSize: 28,
              }}
            >
              <span style={{ color: RENK.ana }}>{sira + 1}</span>
              {adim}
            </div>
          ))}
        </div>
      </div>
    ),
    size,
  );
}
