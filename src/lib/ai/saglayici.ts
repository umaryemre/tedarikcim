import type { z } from "zod";

export type Kullanim = { girdi: number; onbellek: number; cikti: number };

export type ModelIstegi = {
  model: string;
  /** Sabit talimat; kullanıcı metni buraya hiçbir zaman girmez. */
  sistem: string;
  /** Kullanıcı verisini taşıyan ileti. */
  mesaj: string;
  /** Yanıtın uyması istenen şema. Uyduğu ayrıca denetlenir. */
  sema: z.ZodType;
  enCokToken: number;
  sinyal: AbortSignal;
  /** Yanıtın o ana kadarki tamamıyla çağrılır. */
  metinGeldi: (metin: string) => void;
  /** Harcanan token buraya eklenir; istek yarıda kesilse de sayılmış olur. */
  kullanim: Kullanim;
};

/** Metin üreten servis. Gerçeği `venice.ts`, anahtarsız deneme için olanı `sahte.ts`. */
export type Saglayici = (istek: ModelIstegi) => Promise<{ metin: string; reddedildi: boolean }>;
