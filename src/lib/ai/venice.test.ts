import { expect, it, vi } from "vitest";
import { parcaCiktisi, talepCiktisi, talepGorevi } from "./gorevler";
import { modelSemasi, veniceSaglayicisi } from "./venice";

vi.mock("server-only", () => ({}));

const secenek = (delta: object, finish_reason: string | null = null) => ({
  id: "c1", object: "chat.completion.chunk", created: 1, model: "m",
  choices: [{ index: 0, delta, finish_reason }],
});
const SAYIM = {
  id: "c1", object: "chat.completion.chunk", created: 1, model: "m", choices: [],
  usage: { prompt_tokens: 715, completion_tokens: 42, total_tokens: 757, prompt_tokens_details: { cached_tokens: 700 } },
};

/** Gerçek istek atılmaz: SDK'ya, akış yanıtı taklit eden bir fetch verilir. */
function taklit(olaylar: object[], bitir = true) {
  const satirlar = olaylar.map((o) => `data: ${JSON.stringify(o)}\n\n`).join("") + (bitir ? "data: [DONE]\n\n" : "");
  return vi.fn<typeof fetch>(
    async () => new Response(satirlar, { headers: { "content-type": "text/event-stream" } }),
  );
}

const istek = (sema: typeof talepCiktisi | typeof parcaCiktisi = talepCiktisi) => ({
  model: "claude-haiku-5-5",
  sistem: talepGorevi.sistem,
  mesaj: talepGorevi.mesaj({ aciklama: "500 adet bez çanta, telefonum 0532 123 45 67" }),
  sema,
  enCokToken: 4000,
  sinyal: new AbortController().signal,
  metinGeldi: vi.fn(),
  kullanim: { girdi: 0, onbellek: 0, cikti: 0 },
});

it("metni akıtır, token sayar; talimat ile veri ayrı gider", async () => {
  const getir = taklit([
    secenek({ role: "assistant", reasoning_content: "düşünce" }),
    secenek({ content: '{"a"' }),
    secenek({ content: ":1}" }),
    secenek({}, "stop"),
    SAYIM,
  ]);
  const girdi = istek();
  expect(await veniceSaglayicisi("test", getir)(girdi)).toEqual({ metin: '{"a":1}', reddedildi: false });
  expect(girdi.metinGeldi.mock.calls).toEqual([['{"a"'], ['{"a":1}']]);
  expect(girdi.kullanim).toEqual({ girdi: 15, onbellek: 700, cikti: 42 });

  const [adres, ayar] = getir.mock.calls[0];
  expect(String(adres)).toBe("https://api.venice.ai/api/v1/chat/completions");
  expect(new Headers(ayar!.headers).get("authorization")).toBe("Bearer test");
  const govde = JSON.parse(String(ayar!.body));
  expect(govde).toMatchObject({
    model: "claude-haiku-5-5",
    stream: true,
    max_completion_tokens: 4000,
    reasoning_effort: "low",
    response_format: { type: "json_schema", json_schema: { strict: true } },
    venice_parameters: { include_venice_system_prompt: false, enable_web_search: "off" },
  });
  expect(govde.messages).toHaveLength(2);
  expect(govde.messages[0]).toEqual({ role: "system", content: talepGorevi.sistem });
  expect(govde.messages[0].content).not.toContain("500 adet bez çanta, telefonum");
  expect(JSON.stringify(govde)).not.toContain("123 45 67");
  // Modele araç verilmez; veritabanına ya da dışarıya ulaşamaz.
  expect(govde).not.toHaveProperty("tools");
});

it("şemada sınır anahtarı kalmaz, bütün alanlar zorunludur", () => {
  for (const sema of [talepCiktisi, parcaCiktisi]) {
    const json = modelSemasi(sema);
    expect(json).toMatchObject({ type: "object", additionalProperties: false });
    expect(json.required).toEqual(Object.keys(json.properties as object));
    expect(JSON.stringify(json)).not.toMatch(/"(maxLength|minLength|minimum|maximum|maxItems|minItems|\$schema)":/);
  }
  expect(JSON.stringify(modelSemasi(parcaCiktisi))).toContain("minimum: 1, maximum: 10000");
});

it("ret yanıtını bildirir", async () => {
  for (const olay of [secenek({}, "content_filter"), secenek({ refusal: "olmaz" }, "stop")]) {
    const sonuc = await veniceSaglayicisi("test", taklit([olay, SAYIM]))(istek(parcaCiktisi));
    expect(sonuc.reddedildi).toBe(true);
  }
});

it("servis hatasında hata fırlatır, token yazmaz", async () => {
  const getir = vi.fn<typeof fetch>(async () => new Response('{"error":"Insufficient balance"}', { status: 402 }));
  const girdi = istek();
  await expect(veniceSaglayicisi("test", getir)(girdi)).rejects.toMatchObject({ status: 402 });
  expect(girdi.kullanim).toEqual({ girdi: 0, onbellek: 0, cikti: 0 });
});

it("akış yarıda hata verirse harcanan token kabaca sayılır", async () => {
  const getir = taklit([secenek({ content: '{"urun"' }), { error: { message: "kesildi" } }], false);
  const girdi = istek();
  await expect(veniceSaglayicisi("test", getir)(girdi)).rejects.toThrow();
  expect(girdi.kullanim.girdi).toBeGreaterThan(0);
  expect(girdi.kullanim.cikti).toBeGreaterThan(0);
});

it("iptal edilen istek hata fırlatır", async () => {
  const denetleyici = new AbortController();
  denetleyici.abort();
  const girdi = { ...istek(), sinyal: denetleyici.signal };
  await expect(veniceSaglayicisi("test", taklit([secenek({ content: "{}" })]))(girdi)).rejects.toThrow();
});
