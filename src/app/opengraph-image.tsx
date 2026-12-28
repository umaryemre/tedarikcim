import { ImageResponse } from "next/og";
import { SITE_ADI } from "@/lib/site";

// Görsel derlemede bir kez üretilir. Satori CSS değişkeni ve oklch okumadığı için
// renkler `globals.css` paletinin karşılıklarıdır: koyu petrol zemin, safran, açık metin.
const RENK = { vurgu: "#f0b43c", metin: "#f3f8f9", soluk: "#c2ced1", zemin: "#052f3a", cizgi: "#36565f" };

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
          background: RENK.zemin,
          borderTop: `16px solid ${RENK.vurgu}`,
          color: RENK.metin,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
          <div
            style={{
              width: 64,
              height: 64,
              borderRadius: 14,
              background: RENK.vurgu,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <svg viewBox="0 0 32 32" width="64" height="64">
          <path d="M7 8h8v16h-3.5V12.5H7z" fill="#04262f" />
          <path d="M17 8h8v4.5h-4.5V24H17z" fill="#04262f" />
        </svg>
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
                border: `2px solid ${RENK.cizgi}`,
                fontSize: 28,
              }}
            >
              <span style={{ color: RENK.vurgu }}>{sira + 1}</span>
              {adim}
            </div>
          ))}
        </div>
      </div>
    ),
    size,
  );
}
