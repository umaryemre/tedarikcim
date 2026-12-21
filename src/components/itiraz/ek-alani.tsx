"use client";

import { MetinAlani } from "@/components/ortak/alan";
import { IZINLI_TURLER } from "@/lib/dogrulama/sema";

/** İtirazın ve yanıtın isteğe bağlı kanıt dosyası. */
export function EkAlani() {
  return (
    <MetinAlani
      ad="ek"
      etiket="Ek dosya"
      istegeBagli
      type="file"
      accept={IZINLI_TURLER.join(",")}
      yardim="Fotoğraf, irsaliye ya da yazışma gibi tek dosya. PDF, JPG ya da PNG; en fazla 5 MB. İki taraf ve yönetici görür."
    />
  );
}
