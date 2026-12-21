import { tarihYaz } from "@/lib/bicim";
import { ROL_ETIKETI } from "@/lib/etiketler";
import { OLCUT_ETIKETI, OLCUTLER } from "@/lib/puan/kurallar";
import type { ListedekiPuan } from "@/lib/puan/liste";
import { PuanDegeri } from "./puan-degeri";

/** Verilmiş puan: genel puan, ölçütler, yorum. Puanlayanın adı değil sıfatı yazılır. */
export function PuanKaydi({
  puan,
  baslik,
}: {
  puan: Omit<ListedekiPuan, "id">;
  /** Verilmezse puanlayanın sıfatı yazılır. */
  baslik?: string;
}) {
  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="font-semibold">{baslik ?? ROL_ETIKETI[puan.puanlayan_sifati]}</p>
        <PuanDegeri puan={puan.puan} />
      </div>
      <p className="text-sm text-muted-foreground">
        {OLCUTLER.filter((olcut) => puan[olcut] !== null)
          .map((olcut) => `${OLCUT_ETIKETI[olcut]}: ${puan[olcut]}`)
          .join(" · ")}
      </p>
      {puan.yorum && <p className="whitespace-pre-line wrap-anywhere">{puan.yorum}</p>}
      <time dateTime={puan.olusturulma} className="text-sm text-muted-foreground">
        {tarihYaz(puan.olusturulma)}
      </time>
    </div>
  );
}
