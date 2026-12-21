import { expect, it, vi } from "vitest";
import { claudeSaglayicisi } from "./claude";
import { parcaCiktisi, talepCiktisi, talepGorevi } from "./gorevler";

vi.mock("server-only", () => ({}));

/** Gerçek istek atılmaz: SDK'ya, akış yanıtı taklit eden bir fetch verilir. */
function taklit(durdurma: string, parcalar: string[]) {
  const olaylar = [
    {
      type: "message_start",
      message: {
        id: "msg_1", type: "message", role: "assistant", model: "m", content: [],
        stop_reason: null, stop_sequence: null,
        usage: { input_tokens: 10, cache_creation_input_tokens: 5, cache_read_input_tokens: 700, output_tokens: 1 },
      },
    },
    { type: "content_block_start", index: 0, content_block: { type: "thinking", thinking: "", signature: "" } },
    { type: "content_block_delta", index: 0, delta: { type: "signature_delta", signature: "s" } },
    { type: "content_block_stop", index: 0 },
    { type: "content_block_start", index: 1, content_block: { type: "text", text: "" } },
    ...parcalar.map((text) => ({ type: "content_block_delta", index: 1, delta: { type: "text_delta", text } })),
    { type: "content_block_stop", index: 1 },
    { type: "message_delta", delta: { stop_reason: durdurma, stop_sequence: null }, usage: { output_tokens: 42 } },
    { type: "message_stop" },
  ];
  return vi.fn<typeof fetch>(
    async () =>
      new Response(olaylar.map((o) => `event: ${o.type}\ndata: ${JSON.stringify(o)}\n\n`).join(""), {
        headers: { "content-type": "text/event-stream" },
      }),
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
  const getir = taklit("end_turn", ['{"a"', ":1}"]);
  const girdi = istek();
  expect(await claudeSaglayicisi("test", getir)(girdi)).toEqual({ metin: '{"a":1}', reddedildi: false });
  expect(girdi.metinGeldi.mock.calls).toEqual([['{"a"'], ['{"a":1}']]);
  expect(girdi.kullanim).toEqual({ girdi: 15, onbellek: 700, cikti: 42 });

  const govde = JSON.parse(String(getir.mock.calls[0][1]!.body));
  expect(govde).toMatchObject({
    model: "claude-haiku-5-5",
    stream: true,
    system: [{ type: "text", text: talepGorevi.sistem, cache_control: { type: "ephemeral" } }],
    output_config: { effort: "low", format: { type: "json_schema" } },
  });
  expect(govde.system[0].text).not.toContain("500 adet bez çanta, telefonum");
  expect(govde.messages).toHaveLength(1);
  expect(JSON.stringify(govde)).not.toContain("123 45 67");
  // Modele araç verilmez; veritabanına ya da dışarıya ulaşamaz.
  expect(govde).not.toHaveProperty("tools");
});

it("ret yanıtını bildirir", async () => {
  const sonuc = await claudeSaglayicisi("test", taklit("refusal", []))(istek(parcaCiktisi));
  expect(sonuc.reddedildi).toBe(true);
});

it("servis hatasında hata fırlatır", async () => {
  const getir = vi.fn<typeof fetch>(async () => new Response('{"type":"error"}', { status: 400 }));
  await expect(claudeSaglayicisi("test", getir)(istek())).rejects.toMatchObject({ status: 400 });
});

it("iptal edilen istek hata fırlatır", async () => {
  const denetleyici = new AbortController();
  denetleyici.abort();
  const girdi = { ...istek(), sinyal: denetleyici.signal };
  await expect(claudeSaglayicisi("test", taklit("end_turn", ["{}"]))(girdi)).rejects.toThrow();
});
