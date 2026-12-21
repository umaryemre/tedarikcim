import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import type { Saglayici } from "./saglayici";

/** Claude API sağlayıcısı. `getir` yalnızca testte verilir; gerçek istek atılmaz. */
export function claudeSaglayicisi(apiKey: string, getir?: typeof fetch): Saglayici {
  const istemci = new Anthropic({ apiKey, maxRetries: 1, ...(getir && { fetch: getir }) });

  return async ({ model, sistem, mesaj, sema, enCokToken, sinyal, metinGeldi, kullanim }) => {
    // Yalnızca şema verilir: yanıtı SDK değil, çağıran kendi Zod şemasıyla denetler.
    const { type, schema } = zodOutputFormat(sema);
    const akis = istemci.messages.stream(
      {
        model,
        max_tokens: enCokToken,
        system: [{ type: "text", text: sistem, cache_control: { type: "ephemeral" } }],
        output_config: { effort: "low", format: { type, schema } },
        messages: [{ role: "user", content: mesaj }],
      },
      { signal: sinyal },
    );

    let metin = "";
    let ciktiSayilan = 0;
    let reddedildi = false;
    for await (const olay of akis) {
      if (olay.type === "message_start") {
        const { usage } = olay.message;
        kullanim.girdi += usage.input_tokens + (usage.cache_creation_input_tokens ?? 0);
        kullanim.onbellek += usage.cache_read_input_tokens ?? 0;
      } else if (olay.type === "content_block_delta" && olay.delta.type === "text_delta") {
        metin += olay.delta.text;
        metinGeldi(metin);
      } else if (olay.type === "message_delta") {
        // Sayı birikimlidir; yalnızca artış eklenir.
        kullanim.cikti += olay.usage.output_tokens - ciktiSayilan;
        ciktiSayilan = olay.usage.output_tokens;
        reddedildi = olay.delta.stop_reason === "refusal";
      }
    }
    sinyal.throwIfAborted();
    return { metin, reddedildi };
  };
}
