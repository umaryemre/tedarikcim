import { randomUUID } from "node:crypto";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { expect, type Page } from "@playwright/test";
import { vergiNoGecerli } from "../src/lib/dogrulama/kurallar";
import type { Database } from "../src/lib/supabase/veritabani";

export type Rol = Database["public"]["Enums"]["rol"];
export type Yonetim = SupabaseClient<Database>;

/** Bütün örnek hesapların ortak parolası; yalnızca yerel veritabanında bulunur. */
export const PAROLA = "Deneme1234!";
/** Örnek hesapların alan adı: gerçek bir adrese e-posta gitmez, yerel posta kutusuna düşer. */
export const ALAN = "e2e.tedarikcim.test";

function ortam(ad: string): string {
  const deger = process.env[ad];
  if (!deger) {
    throw new Error(`${ad} tanımlı değil. Uçtan uca testleri \`npm run test:e2e\` ile çalıştırın.`);
  }
  return deger;
}

let istemci: Yonetim | null = null;

/** RLS'yi aşan istemci: yalnızca örnek veriyi kurmak ve silmek için. */
export function yonetim(): Yonetim {
  istemci ??= createClient<Database>(ortam("E2E_SUPABASE_URL"), ortam("E2E_SECRET_KEY"), {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  return istemci;
}

export function yeniEposta(on = "e2e"): string {
  return `${on}-${randomUUID().slice(0, 12)}@${ALAN}`;
}

export type Hesap = { id: string; email: string; ad: string; firmaId?: string; firmaAdi?: string };

/** Onaylı örnek hesap açar; isteğe bağlı firma ekler (doğrulanmış ya da değil). */
export async function hesapAc(
  roller: Rol[],
  secenek: { firma?: { ad: string; dogrulandi?: boolean; sehir?: string }; ad?: string } = {},
): Promise<Hesap> {
  const email = yeniEposta(roller.join("-"));
  const ad = secenek.ad ?? "Deneme Kullanıcısı";
  const { data, error } = await yonetim().auth.admin.createUser({
    email,
    password: PAROLA,
    email_confirm: true,
    user_metadata: { ad_soyad: ad, roller: roller.filter((rol) => rol !== "yonetici") },
  });
  if (error || !data.user) throw new Error(`Hesap açılamadı: ${error?.message}`);
  const id = data.user.id;
  if (roller.includes("yonetici")) {
    const { error: rolHata } = await yonetim()
      .from("kullanici_rolleri")
      .insert({ kullanici_id: id, rol: "yonetici" });
    if (rolHata) throw new Error(`Yönetici rolü verilemedi: ${rolHata.message}`);
  }
  const hesap: Hesap = { id, email, ad };
  if (secenek.firma) {
    const { data: firma, error: firmaHata } = await yonetim()
      .from("firmalar")
      .insert({
        sahip_id: id,
        ad: secenek.firma.ad,
        sehir: secenek.firma.sehir ?? "Bursa",
        dogrulandi: secenek.firma.dogrulandi ?? false,
      })
      .select("id")
      .single();
    if (firmaHata) throw new Error(`Firma açılamadı: ${firmaHata.message}`);
    hesap.firmaId = firma.id;
    hesap.firmaAdi = secenek.firma.ad;
  }
  return hesap;
}

/** Testin açtığı hesapları ve onlara bağlı her şeyi siler. */
export async function hesaplariSil(idler: string[]): Promise<void> {
  if (idler.length === 0) return;
  const db = yonetim();
  const liste = `(${idler.join(",")})`;
  // Anlaşmalar hesap silmeyi engeller; önce onlar gider (olaylar, kapora, itiraz zincirleme).
  await db.from("anlasmalar").delete().or(`alici_id.in.${liste},saglayici_id.in.${liste}`);
  for (const id of idler) {
    await db.auth.admin.deleteUser(id);
  }
}

/** Giriş formuyla oturum açar ve yönlendirmeyi bekler. */
export async function girisYap(sayfa: Page, email: string, donus = "/akis"): Promise<void> {
  await sayfa.goto(`/giris?donus=${encodeURIComponent(donus)}`);
  await sayfa.getByLabel("E-posta").fill(email);
  await sayfa.getByLabel("Parola", { exact: true }).fill(PAROLA);
  await sayfa.getByRole("button", { name: "Giriş yap" }).click();
  await expect(sayfa).not.toHaveURL(/\/giris/);
}

type PostaOzeti = { ID: string; Subject: string };

/** Yerel posta kutusundan (Mailpit) adrese gelen son e-postanın HTML gövdesi. */
export async function sonEposta(email: string): Promise<string> {
  const kok = ortam("E2E_POSTA_URL");
  let bulunan: PostaOzeti | undefined;
  await expect
    .poll(
      async () => {
        const yanit = await fetch(`${kok}/api/v1/search?query=${encodeURIComponent(`to:"${email}"`)}`);
        const veri = (await yanit.json()) as { messages: PostaOzeti[] };
        bulunan = veri.messages[0];
        return Boolean(bulunan);
      },
      { message: `${email} adresine e-posta gelmedi`, timeout: 20_000 },
    )
    .toBe(true);
  const yanit = await fetch(`${kok}/api/v1/message/${bulunan!.ID}`);
  return ((await yanit.json()) as { HTML: string }).HTML;
}

/** Talep (üretim) ilanını doğrudan veritabanına yazar; arayüzü denenmeyen adımlar içindir. */
export async function talepAc(
  sahipId: string,
  ek: Partial<Database["public"]["Tables"]["gonderiler"]["Insert"]> = {},
): Promise<string> {
  const { data, error } = await yonetim()
    .from("gonderiler")
    .insert({
      sahip_id: sahipId,
      tur: "uretim_talebi",
      baslik: `Baskılı bez çanta ${randomUUID().slice(0, 6)}`,
      aciklama: "35x40 cm, ham bez, tek renk baskı, uzun sap.",
      adet: 500,
      sehir: "İstanbul",
      ...ek,
    })
    .select("id")
    .single();
  if (error) throw new Error(`Talep açılamadı: ${error.message}`);
  return data.id;
}

/** Rastgele ama algoritmaya uyan 10 haneli vergi numarası. */
export function vergiNo(): string {
  for (;;) {
    const govde = Array.from({ length: 9 }, () => Math.floor(Math.random() * 10)).join("");
    for (let son = 0; son < 10; son++) {
      if (vergiNoGecerli(`${govde}${son}`)) return `${govde}${son}`;
    }
  }
}

/** En küçük geçerli PDF: dosya türü baştaki baytlardan anlaşılır. */
export const ORNEK_PDF = {
  name: "vergi-levhasi.pdf",
  mimeType: "application/pdf",
  buffer: Buffer.from("%PDF-1.4\n1 0 obj<<>>endobj\ntrailer<<>>\n%%EOF\n"),
};

/** Talebe veritabanından bekleyen teklif yazar (arayüzü ayrı testte denenir). */
export async function teklifYaz(
  gonderiId: string,
  verenId: string,
  ek: Partial<Database["public"]["Tables"]["teklifler"]["Insert"]> = {},
): Promise<string> {
  const { data, error } = await yonetim()
    .from("teklifler")
    .insert({
      gonderi_id: gonderiId,
      veren_id: verenId,
      birim_fiyat_kurus: 4200,
      en_az_adet: 100,
      sure_gun: 21,
      ...ek,
    })
    .select("id")
    .single();
  if (error) throw new Error(`Teklif yazılamadı: ${error.message}`);
  return data.id;
}

/** Onay penceresi açan adım düğmesi: düğmeye basar, pencerede onaylar. */
export async function adimAt(sayfa: Page, dugme: string, onayla: string): Promise<void> {
  await sayfa.getByRole("main").getByRole("button", { name: dugme, exact: true }).click();
  const pencere = sayfa.getByRole("alertdialog");
  await pencere.getByRole("button", { name: onayla, exact: true }).click();
  await expect(pencere).toBeHidden();
}

/** Teklifi veritabanında kabul ettirip anlaşmayı açar (sunucu işleviyle değil, doğrudan). */
export async function anlasmaKur(aliciId: string, saglayiciId: string): Promise<{ gonderiId: string; teklifId: string; anlasmaId: string }> {
  const gonderiId = await talepAc(aliciId);
  const teklifId = await teklifYaz(gonderiId, saglayiciId, { durum: "kabul" });
  const { data, error } = await yonetim()
    .from("anlasmalar")
    .insert({
      teklif_id: teklifId,
      gonderi_id: gonderiId,
      alici_id: aliciId,
      saglayici_id: saglayiciId,
      adet: 500,
      birim_fiyat_kurus: 4200,
      kapora_orani: 30,
    })
    .select("id")
    .single();
  if (error) throw new Error(`Anlaşma açılamadı: ${error.message}`);
  return { gonderiId, teklifId, anlasmaId: data.id };
}
