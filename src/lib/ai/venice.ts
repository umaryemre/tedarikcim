import "server-only";
import OpenAI from "openai";
import type { ChatCompletionCreateParamsStreaming } from "openai/resources/chat/completions";
import { z } from "zod";
import type { Saglayici } from "./saglayici";

const VENICE_ADRESI = "https://api.venice.ai/api/v1";

/** Her modelin kabul etmediği sınırlar; şemadan çıkarılıp açıklamaya yazılır. */
const SINIRLAR = new Set([
  "minLength", "maxLength", "minimum", "maximum", "minItems", "maxItems", "pattern", "format",
]);

/** Şema düğümündeki sınırları açıklamaya taşır; asıl denetimi çağıran Zod ile yapar. */
function sadelestir(dugum: unknown): unknown {
  if (Array.isArray(dugum)) return dugum.map(sadelestir);
  if (typeof dugum !== "object" || dugum === null) return dugum;
  const kalan: Record<string, unknown> = {};
  const sinirlar: string[] = [];
  for (const [ad, deger] of Object.entries(dugum)) {
    if (ad === "$schema") continue;
    if (SINIRLAR.has(ad) && typeof deger !== "object") {
      // Tam sayı türünün kendi sınırı bilgi taşımaz.
      if (Math.abs(Number(deger)) !== Number.MAX_SAFE_INTEGER) sinirlar.push(`${ad}: ${deger}`);
    } else {
      kalan[ad] = sadelestir(deger);
    }
  }
  if (sinirlar.length) kalan.description = sinirlar.join(", ");
  return kalan;
}

/** Zod şemasının modele gönderilen JSON şeması karşılığı. */
export function modelSemasi(sema: z.ZodType): Record<string, unknown> {
  return sadelestir(z.toJSONSchema(sema)) as Record<string, unknown>;
}

/**
 * Venice API sağlayıcısı (OpenAI uyumlu uç). `getir` yalnızca testte verilir;
 * gerçek istek atılmaz.
 */
export function veniceSaglayicisi(apiKey: string, getir?: typeof fetch): Saglayici {
  const istemci = new OpenAI({
    apiKey,
    baseURL: VENICE_ADRESI,
    // Ortamdaki OPENAI_* değişkenleri Venice'e gönderilmez.
    organization: null,
    project: null,
    maxRetries: 1,
    ...(getir && { fetch: getir }),
  });

  return async ({ model, sistem, mesaj, sema, enCokToken, sinyal, metinGeldi, kullanim }) => {
    const govde: ChatCompletionCreateParamsStreaming & { venice_parameters: object } = {
      model,
      stream: true,
      stream_options: { include_usage: true },
      max_completion_tokens: enCokToken,
      reasoning_effort: "low",
      messages: [
        { role: "system", content: sistem },
        { role: "user", content: mesaj },
      ],
      response_format: {
        type: "json_schema",
        json_schema: { name: "yanit", strict: true, schema: modelSemasi(sema) },
      },
      // Venice'in kendi talimatı eklenmez, model internette arama yapmaz.
      venice_parameters: { include_venice_system_prompt: false, enable_web_search: "off" },
    };

    let metin = "";
    let reddedildi = false;
    let basladi = false;
    let sayildi = false;
    try {
      for await (const parca of await istemci.chat.completions.create(govde, { signal: sinyal })) {
        basladi = true;
        if (parca.usage) {
          const onbellek = parca.usage.prompt_tokens_details?.cached_tokens ?? 0;
          // Sayı birikimlidir ve son parçada gelir.
          if (!sayildi) {
            kullanim.girdi += Math.max(0, parca.usage.prompt_tokens - onbellek);
            kullanim.onbellek += onbellek;
            kullanim.cikti += parca.usage.completion_tokens;
          }
          sayildi = true;
        }
        const secenek = parca.choices?.[0];
        if (!secenek) continue;
        if (secenek.delta?.content) {
          metin += secenek.delta.content;
          metinGeldi(metin);
        }
        if (secenek.delta?.refusal || secenek.finish_reason === "content_filter") reddedildi = true;
      }
    } finally {
      // Yarıda kesilen akışta sayı gelmez; token harcandığı için kabaca hesaplanır.
      if (basladi && !sayildi) {
        kullanim.girdi += Math.ceil((sistem.length + mesaj.length) / 3);
        kullanim.cikti += Math.ceil(metin.length / 3);
      }
    }
    sinyal.throwIfAborted();
    return { metin, reddedildi };
  };
}
