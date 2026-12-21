import { sigdir } from "./kurallar";

const HEDEF_BOYUT = 800 * 1024;
const KALITELER = [0.82, 0.7, 0.55];

/**
 * Görseli tarayıcıda küçültüp JPG'ye çevirir. Yeniden çizildiği için
 * fotoğraftaki konum gibi gizli bilgiler de dosyadan çıkar. Görsel olarak
 * açılamayan dosyada null döner.
 */
export async function gorseliKucult(dosya: File): Promise<File | null> {
  let resim: ImageBitmap;
  try {
    resim = await createImageBitmap(dosya);
  } catch {
    return null;
  }
  const { en, boy } = sigdir(resim.width, resim.height);
  const tuval = document.createElement("canvas");
  tuval.width = en;
  tuval.height = boy;
  const cizim = tuval.getContext("2d");
  if (!cizim) return null;
  // JPG saydamlık taşımaz; saydam PNG siyah zeminle çıkmasın.
  cizim.fillStyle = "white";
  cizim.fillRect(0, 0, en, boy);
  cizim.drawImage(resim, 0, 0, en, boy);
  resim.close();

  let sonuc: Blob | null = null;
  for (const kalite of KALITELER) {
    sonuc = await new Promise<Blob | null>((bitti) => tuval.toBlob(bitti, "image/jpeg", kalite));
    if (!sonuc || sonuc.size <= HEDEF_BOYUT) break;
  }
  return sonuc && new File([sonuc], "gorsel.jpg", { type: "image/jpeg" });
}
