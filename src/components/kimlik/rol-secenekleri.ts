import type { Secenek } from "@/components/ortak/alan";
import { ROL_ETIKETI } from "@/lib/etiketler";
import type { SECILEBILIR_ROLLER } from "@/lib/kimlik/sema";

const ACIKLAMA: Record<(typeof SECILEBILIR_ROLLER)[number], string> = {
  alici: "Talep açar, teklifleri karşılaştırırım.",
  uretici: "Üretim taleplerine teklif veririm.",
  toptanci: "Stoktaki ürünlerimi toptan satarım.",
};

export const ROL_SECENEKLERI: readonly Secenek[] = Object.entries(ACIKLAMA).map(
  ([deger, aciklama]) => ({ deger, etiket: ROL_ETIKETI[deger as keyof typeof ACIKLAMA], aciklama }),
);
