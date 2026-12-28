
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  
  "public": {
          Tables: {
            "ai_kullanimi": {
                  Row: {
                    "cikti_token": number,"durum": string,"girdi_token": number,"id": string,"islem": string,"kullanici_id": string,"model": string,"olusturulma": string,"onbellek_token": number
                  }
                  ComputedFields: never
                  Insert: {
                    "cikti_token"?: number,"durum"?: string,"girdi_token"?: number,"id"?: string,"islem": string,"kullanici_id": string,"model": string,"olusturulma"?: string,"onbellek_token"?: number
                  }
                  Update: {
                    "cikti_token"?: number,"durum"?: string,"girdi_token"?: number,"id"?: string,"islem"?: string,"kullanici_id"?: string,"model"?: string,"olusturulma"?: string,"onbellek_token"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "ai_kullanimi_kullanici_id_fkey"
      columns: ["kullanici_id"]
isOneToOne: false
      referencedRelation: "profiller"
      referencedColumns: ["id"]
    }
                  ]
                },"anlasma_olaylari": {
                  Row: {
                    "aciklama": string | null,"anlasma_id": string,"id": string,"olusturulma": string,"onceki_durum": Database["public"]['Enums']["anlasma_durumu"] | null,"yapan_id": string | null,"yeni_durum": Database["public"]['Enums']["anlasma_durumu"]
                  }
                  ComputedFields: never
                  Insert: {
                    "aciklama"?: string | null,"anlasma_id": string,"id"?: string,"olusturulma"?: string,"onceki_durum"?: Database["public"]['Enums']["anlasma_durumu"] | null,"yapan_id"?: string | null,"yeni_durum": Database["public"]['Enums']["anlasma_durumu"]
                  }
                  Update: {
                    "aciklama"?: string | null,"anlasma_id"?: string,"id"?: string,"olusturulma"?: string,"onceki_durum"?: Database["public"]['Enums']["anlasma_durumu"] | null,"yapan_id"?: string | null,"yeni_durum"?: Database["public"]['Enums']["anlasma_durumu"]
                  }
                  Relationships: [
                    {
      foreignKeyName: "anlasma_olaylari_anlasma_id_fkey"
      columns: ["anlasma_id"]
isOneToOne: false
      referencedRelation: "anlasmalar"
      referencedColumns: ["id"]
    }
                  ]
                },"anlasmalar": {
                  Row: {
                    "adet": number,"alici_ad": string,"alici_id": string,"baslik": string,"birim_fiyat_kurus": number,"durum": Database["public"]['Enums']["anlasma_durumu"],"gonderi_id": string,"guncellenme": string,"id": string,"kalip_maliyeti_kurus": number,"kapora_orani": number,"kapora_tutari_kurus": number,"numune": boolean,"numune_ucreti_kurus": number,"olusturulma": string,"parca_aciklamasi": string | null,"parca_ad": string | null,"puan_bitis": string | null,"saglayici_ad": string,"saglayici_id": string,"sira_kimde": string | null,"talep_aciklamasi": string,"teklif_id": string,"tur": Database["public"]['Enums']["gonderi_turu"]
                  }
                  ComputedFields: never
                  Insert: {
                    "adet": number,"alici_ad"?: string,"alici_id": string,"baslik"?: string,"birim_fiyat_kurus": number,"durum"?: Database["public"]['Enums']["anlasma_durumu"],"gonderi_id": string,"guncellenme"?: string,"id"?: string,"kalip_maliyeti_kurus"?: number,"kapora_orani": number,"kapora_tutari_kurus"?: never,"numune"?: boolean,"numune_ucreti_kurus"?: number,"olusturulma"?: string,"parca_aciklamasi"?: string | null,"parca_ad"?: string | null,"puan_bitis"?: string | null,"saglayici_ad"?: string,"saglayici_id": string,"sira_kimde"?: never,"talep_aciklamasi"?: string,"teklif_id": string,"tur"?: Database["public"]['Enums']["gonderi_turu"]
                  }
                  Update: {
                    "adet"?: number,"alici_ad"?: string,"alici_id"?: string,"baslik"?: string,"birim_fiyat_kurus"?: number,"durum"?: Database["public"]['Enums']["anlasma_durumu"],"gonderi_id"?: string,"guncellenme"?: string,"id"?: string,"kalip_maliyeti_kurus"?: number,"kapora_orani"?: number,"kapora_tutari_kurus"?: never,"numune"?: boolean,"numune_ucreti_kurus"?: number,"olusturulma"?: string,"parca_aciklamasi"?: string | null,"parca_ad"?: string | null,"puan_bitis"?: string | null,"saglayici_ad"?: string,"saglayici_id"?: string,"sira_kimde"?: never,"talep_aciklamasi"?: string,"teklif_id"?: string,"tur"?: Database["public"]['Enums']["gonderi_turu"]
                  }
                  Relationships: [
                    {
      foreignKeyName: "anlasmalar_alici_id_fkey"
      columns: ["alici_id"]
isOneToOne: false
      referencedRelation: "profiller"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "anlasmalar_gonderi_id_fkey"
      columns: ["gonderi_id"]
isOneToOne: false
      referencedRelation: "gonderiler"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "anlasmalar_saglayici_id_fkey"
      columns: ["saglayici_id"]
isOneToOne: false
      referencedRelation: "profiller"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "anlasmalar_teklif_id_fkey"
      columns: ["teklif_id"]
isOneToOne: true
      referencedRelation: "teklifler"
      referencedColumns: ["id"]
    }
                  ]
                },"arama_kayitlari": {
                  Row: {
                    "firma_id": string | null,"gonderi_id": string | null,"guncellenme": string,"id": string,"metin": string,"olusturulma": string,"parca_id": string | null,"sozcukler": unknown,"stok_urunu_id": string | null,"tur": string,"vektor": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "firma_id"?: string | null,"gonderi_id"?: string | null,"guncellenme"?: string,"id"?: string,"metin": string,"olusturulma"?: string,"parca_id"?: string | null,"sozcukler"?: never,"stok_urunu_id"?: string | null,"tur": string,"vektor"?: string | null
                  }
                  Update: {
                    "firma_id"?: string | null,"gonderi_id"?: string | null,"guncellenme"?: string,"id"?: string,"metin"?: string,"olusturulma"?: string,"parca_id"?: string | null,"sozcukler"?: never,"stok_urunu_id"?: string | null,"tur"?: string,"vektor"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "arama_kayitlari_firma_id_fkey"
      columns: ["firma_id"]
isOneToOne: false
      referencedRelation: "firmalar"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "arama_kayitlari_gonderi_id_fkey"
      columns: ["gonderi_id"]
isOneToOne: true
      referencedRelation: "gonderiler"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "arama_kayitlari_parca_id_fkey"
      columns: ["parca_id"]
isOneToOne: true
      referencedRelation: "gonderi_parcalari"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "arama_kayitlari_stok_urunu_id_fkey"
      columns: ["stok_urunu_id"]
isOneToOne: true
      referencedRelation: "stok_urunleri"
      referencedColumns: ["id"]
    }
                  ]
                },"bildirimler": {
                  Row: {
                    "baglanti": string | null,"baslik": string,"govde": string | null,"id": string,"kullanici_id": string,"okundu": boolean,"olusturulma": string,"tur": string
                  }
                  ComputedFields: never
                  Insert: {
                    "baglanti"?: string | null,"baslik": string,"govde"?: string | null,"id"?: string,"kullanici_id": string,"okundu"?: boolean,"olusturulma"?: string,"tur": string
                  }
                  Update: {
                    "baglanti"?: string | null,"baslik"?: string,"govde"?: string | null,"id"?: string,"kullanici_id"?: string,"okundu"?: boolean,"olusturulma"?: string,"tur"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "bildirimler_kullanici_id_fkey"
      columns: ["kullanici_id"]
isOneToOne: false
      referencedRelation: "profiller"
      referencedColumns: ["id"]
    }
                  ]
                },"dogrulama_basvurulari": {
                  Row: {
                    "basvuran_id": string,"durum": Database["public"]['Enums']["basvuru_durumu"],"firma_id": string,"guncellenme": string,"id": string,"inceleyen_id": string | null,"karar_zamani": string | null,"levha_yolu": string,"olusturulma": string,"ret_gerekcesi": string | null,"vergi_dairesi": string,"vergi_no": string
                  }
                  ComputedFields: never
                  Insert: {
                    "basvuran_id": string,"durum"?: Database["public"]['Enums']["basvuru_durumu"],"firma_id": string,"guncellenme"?: string,"id"?: string,"inceleyen_id"?: string | null,"karar_zamani"?: string | null,"levha_yolu": string,"olusturulma"?: string,"ret_gerekcesi"?: string | null,"vergi_dairesi": string,"vergi_no": string
                  }
                  Update: {
                    "basvuran_id"?: string,"durum"?: Database["public"]['Enums']["basvuru_durumu"],"firma_id"?: string,"guncellenme"?: string,"id"?: string,"inceleyen_id"?: string | null,"karar_zamani"?: string | null,"levha_yolu"?: string,"olusturulma"?: string,"ret_gerekcesi"?: string | null,"vergi_dairesi"?: string,"vergi_no"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "dogrulama_basvurulari_basvuran_id_fkey"
      columns: ["basvuran_id"]
isOneToOne: false
      referencedRelation: "profiller"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "dogrulama_basvurulari_firma_id_fkey"
      columns: ["firma_id"]
isOneToOne: false
      referencedRelation: "firmalar"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "dogrulama_basvurulari_inceleyen_id_fkey"
      columns: ["inceleyen_id"]
isOneToOne: false
      referencedRelation: "profiller"
      referencedColumns: ["id"]
    }
                  ]
                },"firmalar": {
                  Row: {
                    "aciklama": string | null,"ad": string,"dogrulandi": boolean,"dogrulanma": string | null,"guncellenme": string,"id": string,"ilce": string | null,"iletisim_ortalamasi": number | null,"kalite_ortalamasi": number | null,"kapora_orani": number,"odeme_ortalamasi": number | null,"olusturulma": string,"puan_ortalamasi": number,"puan_sayisi": number,"sahip_id": string,"sehir": string,"tamamlanan_is_sayisi": number,"teslim_ortalamasi": number | null,"yetenekler": (string)[]
                  }
                  ComputedFields: never
                  Insert: {
                    "aciklama"?: string | null,"ad": string,"dogrulandi"?: boolean,"dogrulanma"?: string | null,"guncellenme"?: string,"id"?: string,"ilce"?: string | null,"iletisim_ortalamasi"?: number | null,"kalite_ortalamasi"?: number | null,"kapora_orani"?: number,"odeme_ortalamasi"?: number | null,"olusturulma"?: string,"puan_ortalamasi"?: number,"puan_sayisi"?: number,"sahip_id": string,"sehir": string,"tamamlanan_is_sayisi"?: number,"teslim_ortalamasi"?: number | null,"yetenekler"?: (string)[]
                  }
                  Update: {
                    "aciklama"?: string | null,"ad"?: string,"dogrulandi"?: boolean,"dogrulanma"?: string | null,"guncellenme"?: string,"id"?: string,"ilce"?: string | null,"iletisim_ortalamasi"?: number | null,"kalite_ortalamasi"?: number | null,"kapora_orani"?: number,"odeme_ortalamasi"?: number | null,"olusturulma"?: string,"puan_ortalamasi"?: number,"puan_sayisi"?: number,"sahip_id"?: string,"sehir"?: string,"tamamlanan_is_sayisi"?: number,"teslim_ortalamasi"?: number | null,"yetenekler"?: (string)[]
                  }
                  Relationships: [
                    {
      foreignKeyName: "firmalar_sahip_id_fkey"
      columns: ["sahip_id"]
isOneToOne: true
      referencedRelation: "profiller"
      referencedColumns: ["id"]
    }
                  ]
                },"fiyat_kademeleri": {
                  Row: {
                    "birim_fiyat_kurus": number,"en_az_adet": number,"id": string,"olusturulma": string,"stok_urunu_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "birim_fiyat_kurus": number,"en_az_adet": number,"id"?: string,"olusturulma"?: string,"stok_urunu_id": string
                  }
                  Update: {
                    "birim_fiyat_kurus"?: number,"en_az_adet"?: number,"id"?: string,"olusturulma"?: string,"stok_urunu_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "fiyat_kademeleri_stok_urunu_id_fkey"
      columns: ["stok_urunu_id"]
isOneToOne: false
      referencedRelation: "stok_urunleri"
      referencedColumns: ["id"]
    }
                  ]
                },"gonderi_gorselleri": {
                  Row: {
                    "gonderi_id": string,"id": string,"olusturulma": string,"sira": number,"yol": string
                  }
                  ComputedFields: never
                  Insert: {
                    "gonderi_id": string,"id"?: string,"olusturulma"?: string,"sira": number,"yol": string
                  }
                  Update: {
                    "gonderi_id"?: string,"id"?: string,"olusturulma"?: string,"sira"?: number,"yol"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "gonderi_gorselleri_gonderi_id_fkey"
      columns: ["gonderi_id"]
isOneToOne: false
      referencedRelation: "gonderiler"
      referencedColumns: ["id"]
    }
                  ]
                },"gonderi_parcalari": {
                  Row: {
                    "aciklama": string | null,"ad": string,"adet": number,"gonderi_id": string,"id": string,"olusturulma": string,"sira": number
                  }
                  ComputedFields: never
                  Insert: {
                    "aciklama"?: string | null,"ad": string,"adet": number,"gonderi_id": string,"id"?: string,"olusturulma"?: string,"sira"?: number
                  }
                  Update: {
                    "aciklama"?: string | null,"ad"?: string,"adet"?: number,"gonderi_id"?: string,"id"?: string,"olusturulma"?: string,"sira"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "gonderi_parcalari_gonderi_id_fkey"
      columns: ["gonderi_id"]
isOneToOne: false
      referencedRelation: "gonderiler"
      referencedColumns: ["id"]
    }
                  ]
                },"gonderiler": {
                  Row: {
                    "aciklama": string,"adet": number,"baslik": string,"butce_kurus": number | null,"durum": Database["public"]['Enums']["gonderi_durumu"],"gorunurluk": Database["public"]['Enums']["gorunurluk"],"guncellenme": string,"id": string,"kaldirilma": string | null,"kaldirma_gerekcesi": string | null,"kategori_id": string | null,"olusturulma": string,"sahip_askida": boolean,"sahip_id": string,"sehir": string,"son_tarih": string | null,"tur": Database["public"]['Enums']["gonderi_turu"],"firma": {
              "aciklama": string | null,
"ad": string,
"dogrulandi": boolean,
"dogrulanma": string | null,
"guncellenme": string,
"id": string,
"ilce": string | null,
"iletisim_ortalamasi": number | null,
"kalite_ortalamasi": number | null,
"kapora_orani": number,
"odeme_ortalamasi": number | null,
"olusturulma": string,
"puan_ortalamasi": number,
"puan_sayisi": number,
"sahip_id": string,
"sehir": string,
"tamamlanan_is_sayisi": number,
"teslim_ortalamasi": number | null,
"yetenekler": (string)[]
            } | null
                  }
                  ComputedFields: "firma"
                  Insert: {
                    "aciklama"?: string,"adet": number,"baslik": string,"butce_kurus"?: number | null,"durum"?: Database["public"]['Enums']["gonderi_durumu"],"gorunurluk"?: Database["public"]['Enums']["gorunurluk"],"guncellenme"?: string,"id"?: string,"kaldirilma"?: string | null,"kaldirma_gerekcesi"?: string | null,"kategori_id"?: string | null,"olusturulma"?: string,"sahip_askida"?: boolean,"sahip_id": string,"sehir": string,"son_tarih"?: string | null,"tur": Database["public"]['Enums']["gonderi_turu"]
                  }
                  Update: {
                    "aciklama"?: string,"adet"?: number,"baslik"?: string,"butce_kurus"?: number | null,"durum"?: Database["public"]['Enums']["gonderi_durumu"],"gorunurluk"?: Database["public"]['Enums']["gorunurluk"],"guncellenme"?: string,"id"?: string,"kaldirilma"?: string | null,"kaldirma_gerekcesi"?: string | null,"kategori_id"?: string | null,"olusturulma"?: string,"sahip_askida"?: boolean,"sahip_id"?: string,"sehir"?: string,"son_tarih"?: string | null,"tur"?: Database["public"]['Enums']["gonderi_turu"]
                  }
                  Relationships: [
                    {
      foreignKeyName: "gonderiler_kategori_id_fkey"
      columns: ["kategori_id"]
isOneToOne: false
      referencedRelation: "kategoriler"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "gonderiler_sahip_id_fkey"
      columns: ["sahip_id"]
isOneToOne: false
      referencedRelation: "profiller"
      referencedColumns: ["id"]
    }
                  ]
                },"hiz_sinirlari": {
                  Row: {
                    "anahtar": string,"bitis": string,"id": string,"olusturulma": string,"sayac": number
                  }
                  ComputedFields: never
                  Insert: {
                    "anahtar": string,"bitis": string,"id"?: string,"olusturulma"?: string,"sayac"?: number
                  }
                  Update: {
                    "anahtar"?: string,"bitis"?: string,"id"?: string,"olusturulma"?: string,"sayac"?: number
                  }
                  Relationships: [
                    
                  ]
                },"ilan_sikayetleri": {
                  Row: {
                    "aciklama": string | null,"durum": Database["public"]['Enums']["sikayet_durumu"],"gonderi_id": string,"id": string,"karar_gerekcesi": string | null,"karar_veren_id": string | null,"karar_zamani": string | null,"neden": Database["public"]['Enums']["sikayet_nedeni"],"olusturulma": string,"sikayet_eden_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "aciklama"?: string | null,"durum"?: Database["public"]['Enums']["sikayet_durumu"],"gonderi_id": string,"id"?: string,"karar_gerekcesi"?: string | null,"karar_veren_id"?: string | null,"karar_zamani"?: string | null,"neden": Database["public"]['Enums']["sikayet_nedeni"],"olusturulma"?: string,"sikayet_eden_id": string
                  }
                  Update: {
                    "aciklama"?: string | null,"durum"?: Database["public"]['Enums']["sikayet_durumu"],"gonderi_id"?: string,"id"?: string,"karar_gerekcesi"?: string | null,"karar_veren_id"?: string | null,"karar_zamani"?: string | null,"neden"?: Database["public"]['Enums']["sikayet_nedeni"],"olusturulma"?: string,"sikayet_eden_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "ilan_sikayetleri_gonderi_id_fkey"
      columns: ["gonderi_id"]
isOneToOne: false
      referencedRelation: "gonderiler"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "ilan_sikayetleri_karar_veren_id_fkey"
      columns: ["karar_veren_id"]
isOneToOne: false
      referencedRelation: "profiller"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "ilan_sikayetleri_sikayet_eden_id_fkey"
      columns: ["sikayet_eden_id"]
isOneToOne: false
      referencedRelation: "profiller"
      referencedColumns: ["id"]
    }
                  ]
                },"islem_kaydi": {
                  Row: {
                    "ayrinti": NonNullable<Json>,"eylem": string,"gerekce": string | null,"hedef_id": string | null,"hedef_tablo": string | null,"id": string,"olusturulma": string,"yapan_id": string | null,"yapan": {
              "ad_soyad": string,
"aski_gerekcesi": string | null,
"askiya_alinma": string | null,
"guncellenme": string,
"id": string,
"olusturulma": string,
"telefon": string | null
            } | null
                  }
                  ComputedFields: "yapan"
                  Insert: {
                    "ayrinti"?: NonNullable<Json>,"eylem": string,"gerekce"?: string | null,"hedef_id"?: string | null,"hedef_tablo"?: string | null,"id"?: string,"olusturulma"?: string,"yapan_id"?: string | null
                  }
                  Update: {
                    "ayrinti"?: NonNullable<Json>,"eylem"?: string,"gerekce"?: string | null,"hedef_id"?: string | null,"hedef_tablo"?: string | null,"id"?: string,"olusturulma"?: string,"yapan_id"?: string | null
                  }
                  Relationships: [
                    
                  ]
                },"itirazlar": {
                  Row: {
                    "acan_id": string,"anlasma_id": string,"durum": Database["public"]['Enums']["itiraz_durumu"],"ek_yolu": string | null,"gerekce": string,"guncellenme": string,"id": string,"karar": string | null,"karar_veren_id": string | null,"karar_zamani": string | null,"neden": Database["public"]['Enums']["itiraz_nedeni"],"olay_id": string | null,"olusturulma": string,"sonuc": Database["public"]['Enums']["itiraz_sonucu"] | null,"yanit": string | null,"yanit_ek_yolu": string | null,"yanit_zamani": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "acan_id": string,"anlasma_id": string,"durum"?: Database["public"]['Enums']["itiraz_durumu"],"ek_yolu"?: string | null,"gerekce": string,"guncellenme"?: string,"id"?: string,"karar"?: string | null,"karar_veren_id"?: string | null,"karar_zamani"?: string | null,"neden"?: Database["public"]['Enums']["itiraz_nedeni"],"olay_id"?: string | null,"olusturulma"?: string,"sonuc"?: Database["public"]['Enums']["itiraz_sonucu"] | null,"yanit"?: string | null,"yanit_ek_yolu"?: string | null,"yanit_zamani"?: string | null
                  }
                  Update: {
                    "acan_id"?: string,"anlasma_id"?: string,"durum"?: Database["public"]['Enums']["itiraz_durumu"],"ek_yolu"?: string | null,"gerekce"?: string,"guncellenme"?: string,"id"?: string,"karar"?: string | null,"karar_veren_id"?: string | null,"karar_zamani"?: string | null,"neden"?: Database["public"]['Enums']["itiraz_nedeni"],"olay_id"?: string | null,"olusturulma"?: string,"sonuc"?: Database["public"]['Enums']["itiraz_sonucu"] | null,"yanit"?: string | null,"yanit_ek_yolu"?: string | null,"yanit_zamani"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "itirazlar_acan_id_fkey"
      columns: ["acan_id"]
isOneToOne: false
      referencedRelation: "profiller"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "itirazlar_anlasma_id_fkey"
      columns: ["anlasma_id"]
isOneToOne: false
      referencedRelation: "anlasmalar"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "itirazlar_karar_veren_id_fkey"
      columns: ["karar_veren_id"]
isOneToOne: false
      referencedRelation: "profiller"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "itirazlar_olay_id_fkey"
      columns: ["olay_id"]
isOneToOne: true
      referencedRelation: "anlasma_olaylari"
      referencedColumns: ["id"]
    }
                  ]
                },"kapora_kayitlari": {
                  Row: {
                    "anlasma_id": string,"dekont_yolu": string | null,"gonderen_id": string,"gonderim_tarihi": string,"id": string,"olay_id": string | null,"olusturulma": string,"onay_zamani": string | null,"onaylandi": boolean,"onaylayan_id": string | null,"tutar_kurus": number,"ulasmadi_zamani": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "anlasma_id": string,"dekont_yolu"?: string | null,"gonderen_id": string,"gonderim_tarihi"?: string,"id"?: string,"olay_id"?: string | null,"olusturulma"?: string,"onay_zamani"?: string | null,"onaylandi"?: boolean,"onaylayan_id"?: string | null,"tutar_kurus": number,"ulasmadi_zamani"?: string | null
                  }
                  Update: {
                    "anlasma_id"?: string,"dekont_yolu"?: string | null,"gonderen_id"?: string,"gonderim_tarihi"?: string,"id"?: string,"olay_id"?: string | null,"olusturulma"?: string,"onay_zamani"?: string | null,"onaylandi"?: boolean,"onaylayan_id"?: string | null,"tutar_kurus"?: number,"ulasmadi_zamani"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "kapora_kayitlari_anlasma_id_fkey"
      columns: ["anlasma_id"]
isOneToOne: false
      referencedRelation: "anlasmalar"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "kapora_kayitlari_gonderen_id_fkey"
      columns: ["gonderen_id"]
isOneToOne: false
      referencedRelation: "profiller"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "kapora_kayitlari_olay_id_fkey"
      columns: ["olay_id"]
isOneToOne: true
      referencedRelation: "anlasma_olaylari"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "kapora_kayitlari_onaylayan_id_fkey"
      columns: ["onaylayan_id"]
isOneToOne: false
      referencedRelation: "profiller"
      referencedColumns: ["id"]
    }
                  ]
                },"kategoriler": {
                  Row: {
                    "ad": string,"id": string,"olusturulma": string,"sira": number,"slug": string
                  }
                  ComputedFields: never
                  Insert: {
                    "ad": string,"id"?: string,"olusturulma"?: string,"sira"?: number,"slug": string
                  }
                  Update: {
                    "ad"?: string,"id"?: string,"olusturulma"?: string,"sira"?: number,"slug"?: string
                  }
                  Relationships: [
                    
                  ]
                },"kullanici_rolleri": {
                  Row: {
                    "id": string,"kullanici_id": string,"olusturulma": string,"rol": Database["public"]['Enums']["rol"]
                  }
                  ComputedFields: never
                  Insert: {
                    "id"?: string,"kullanici_id": string,"olusturulma"?: string,"rol": Database["public"]['Enums']["rol"]
                  }
                  Update: {
                    "id"?: string,"kullanici_id"?: string,"olusturulma"?: string,"rol"?: Database["public"]['Enums']["rol"]
                  }
                  Relationships: [
                    {
      foreignKeyName: "kullanici_rolleri_kullanici_id_fkey"
      columns: ["kullanici_id"]
isOneToOne: false
      referencedRelation: "profiller"
      referencedColumns: ["id"]
    }
                  ]
                },"mesajlar": {
                  Row: {
                    "gonderen_id": string,"icerik": string,"id": string,"okundu": boolean,"olusturulma": string,"sohbet_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "gonderen_id": string,"icerik": string,"id"?: string,"okundu"?: boolean,"olusturulma"?: string,"sohbet_id": string
                  }
                  Update: {
                    "gonderen_id"?: string,"icerik"?: string,"id"?: string,"okundu"?: boolean,"olusturulma"?: string,"sohbet_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "mesajlar_gonderen_id_fkey"
      columns: ["gonderen_id"]
isOneToOne: false
      referencedRelation: "profiller"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "mesajlar_sohbet_id_fkey"
      columns: ["sohbet_id"]
isOneToOne: false
      referencedRelation: "sohbetler"
      referencedColumns: ["id"]
    }
                  ]
                },"profiller": {
                  Row: {
                    "ad_soyad": string,"aski_gerekcesi": string | null,"askiya_alinma": string | null,"guncellenme": string,"id": string,"olusturulma": string,"telefon": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "ad_soyad"?: string,"aski_gerekcesi"?: string | null,"askiya_alinma"?: string | null,"guncellenme"?: string,"id": string,"olusturulma"?: string,"telefon"?: string | null
                  }
                  Update: {
                    "ad_soyad"?: string,"aski_gerekcesi"?: string | null,"askiya_alinma"?: string | null,"guncellenme"?: string,"id"?: string,"olusturulma"?: string,"telefon"?: string | null
                  }
                  Relationships: [
                    
                  ]
                },"puanlar": {
                  Row: {
                    "acik": boolean,"anlasma_id": string,"id": string,"iletisim": number | null,"kalite": number | null,"odeme": number | null,"olusturulma": string,"puan": number,"puanlanan_id": string,"puanlayan_id": string,"puanlayan_sifati": Database["public"]['Enums']["rol"],"yorum": string | null,"zamaninda_teslim": number | null
                  }
                  ComputedFields: never
                  Insert: {
                    "acik"?: boolean,"anlasma_id": string,"id"?: string,"iletisim"?: number | null,"kalite"?: number | null,"odeme"?: number | null,"olusturulma"?: string,"puan": number,"puanlanan_id": string,"puanlayan_id": string,"puanlayan_sifati"?: Database["public"]['Enums']["rol"],"yorum"?: string | null,"zamaninda_teslim"?: number | null
                  }
                  Update: {
                    "acik"?: boolean,"anlasma_id"?: string,"id"?: string,"iletisim"?: number | null,"kalite"?: number | null,"odeme"?: number | null,"olusturulma"?: string,"puan"?: number,"puanlanan_id"?: string,"puanlayan_id"?: string,"puanlayan_sifati"?: Database["public"]['Enums']["rol"],"yorum"?: string | null,"zamaninda_teslim"?: number | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "puanlar_anlasma_id_fkey"
      columns: ["anlasma_id"]
isOneToOne: false
      referencedRelation: "anlasmalar"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "puanlar_puanlanan_id_fkey"
      columns: ["puanlanan_id"]
isOneToOne: false
      referencedRelation: "profiller"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "puanlar_puanlayan_id_fkey"
      columns: ["puanlayan_id"]
isOneToOne: false
      referencedRelation: "profiller"
      referencedColumns: ["id"]
    }
                  ]
                },"sohbetler": {
                  Row: {
                    "alici_ad": string,"alici_id": string,"anlasma_id": string | null,"baslik": string,"firma_id": string | null,"id": string,"olusturulma": string,"parca_ad": string | null,"saglayici_ad": string,"saglayici_id": string,"son_mesaj_zamani": string | null,"teklif_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "alici_ad"?: string,"alici_id": string,"anlasma_id"?: string | null,"baslik"?: string,"firma_id"?: string | null,"id"?: string,"olusturulma"?: string,"parca_ad"?: string | null,"saglayici_ad"?: string,"saglayici_id": string,"son_mesaj_zamani"?: string | null,"teklif_id"?: string | null
                  }
                  Update: {
                    "alici_ad"?: string,"alici_id"?: string,"anlasma_id"?: string | null,"baslik"?: string,"firma_id"?: string | null,"id"?: string,"olusturulma"?: string,"parca_ad"?: string | null,"saglayici_ad"?: string,"saglayici_id"?: string,"son_mesaj_zamani"?: string | null,"teklif_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "sohbetler_alici_id_fkey"
      columns: ["alici_id"]
isOneToOne: false
      referencedRelation: "profiller"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "sohbetler_anlasma_id_fkey"
      columns: ["anlasma_id"]
isOneToOne: false
      referencedRelation: "anlasmalar"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "sohbetler_firma_id_fkey"
      columns: ["firma_id"]
isOneToOne: false
      referencedRelation: "firmalar"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "sohbetler_saglayici_id_fkey"
      columns: ["saglayici_id"]
isOneToOne: false
      referencedRelation: "profiller"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "sohbetler_teklif_id_fkey"
      columns: ["teklif_id"]
isOneToOne: false
      referencedRelation: "teklifler"
      referencedColumns: ["id"]
    }
                  ]
                },"stok_urunleri": {
                  Row: {
                    "aciklama": string,"ad": string,"aktif": boolean,"birim": string,"gorsel_yolu": string | null,"guncellenme": string,"id": string,"kaldirilma": string | null,"kaldirma_gerekcesi": string | null,"kategori_id": string | null,"olusturulma": string,"sahip_askida": boolean,"sahip_id": string,"stok_adedi": number,"firma": {
              "aciklama": string | null,
"ad": string,
"dogrulandi": boolean,
"dogrulanma": string | null,
"guncellenme": string,
"id": string,
"ilce": string | null,
"iletisim_ortalamasi": number | null,
"kalite_ortalamasi": number | null,
"kapora_orani": number,
"odeme_ortalamasi": number | null,
"olusturulma": string,
"puan_ortalamasi": number,
"puan_sayisi": number,
"sahip_id": string,
"sehir": string,
"tamamlanan_is_sayisi": number,
"teslim_ortalamasi": number | null,
"yetenekler": (string)[]
            } | null
                  }
                  ComputedFields: "firma"
                  Insert: {
                    "aciklama"?: string,"ad": string,"aktif"?: boolean,"birim"?: string,"gorsel_yolu"?: string | null,"guncellenme"?: string,"id"?: string,"kaldirilma"?: string | null,"kaldirma_gerekcesi"?: string | null,"kategori_id"?: string | null,"olusturulma"?: string,"sahip_askida"?: boolean,"sahip_id": string,"stok_adedi"?: number
                  }
                  Update: {
                    "aciklama"?: string,"ad"?: string,"aktif"?: boolean,"birim"?: string,"gorsel_yolu"?: string | null,"guncellenme"?: string,"id"?: string,"kaldirilma"?: string | null,"kaldirma_gerekcesi"?: string | null,"kategori_id"?: string | null,"olusturulma"?: string,"sahip_askida"?: boolean,"sahip_id"?: string,"stok_adedi"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "stok_urunleri_kategori_id_fkey"
      columns: ["kategori_id"]
isOneToOne: false
      referencedRelation: "kategoriler"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "stok_urunleri_sahip_id_fkey"
      columns: ["sahip_id"]
isOneToOne: false
      referencedRelation: "profiller"
      referencedColumns: ["id"]
    }
                  ]
                },"teklif_istekleri": {
                  Row: {
                    "firma_id": string,"gonderi_id": string,"id": string,"olusturulma": string
                  }
                  ComputedFields: never
                  Insert: {
                    "firma_id": string,"gonderi_id": string,"id"?: string,"olusturulma"?: string
                  }
                  Update: {
                    "firma_id"?: string,"gonderi_id"?: string,"id"?: string,"olusturulma"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "teklif_istekleri_firma_id_fkey"
      columns: ["firma_id"]
isOneToOne: false
      referencedRelation: "firmalar"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "teklif_istekleri_gonderi_id_fkey"
      columns: ["gonderi_id"]
isOneToOne: false
      referencedRelation: "gonderiler"
      referencedColumns: ["id"]
    }
                  ]
                },"teklifler": {
                  Row: {
                    "birim_fiyat_kurus": number,"durum": Database["public"]['Enums']["teklif_durumu"],"en_az_adet": number,"gecerlilik_tarihi": string,"gonderi_id": string,"guncellenme": string,"id": string,"kalip_maliyeti_kurus": number | null,"kapora_orani": number,"not_metni": string | null,"numune": boolean,"numune_ucreti_kurus": number | null,"olusturulma": string,"parca_id": string | null,"ret_nedeni": string | null,"sure_gun": number,"veren_id": string,"firma": {
              "aciklama": string | null,
"ad": string,
"dogrulandi": boolean,
"dogrulanma": string | null,
"guncellenme": string,
"id": string,
"ilce": string | null,
"iletisim_ortalamasi": number | null,
"kalite_ortalamasi": number | null,
"kapora_orani": number,
"odeme_ortalamasi": number | null,
"olusturulma": string,
"puan_ortalamasi": number,
"puan_sayisi": number,
"sahip_id": string,
"sehir": string,
"tamamlanan_is_sayisi": number,
"teslim_ortalamasi": number | null,
"yetenekler": (string)[]
            } | null
                  }
                  ComputedFields: "firma"
                  Insert: {
                    "birim_fiyat_kurus": number,"durum"?: Database["public"]['Enums']["teklif_durumu"],"en_az_adet": number,"gecerlilik_tarihi"?: string,"gonderi_id": string,"guncellenme"?: string,"id"?: string,"kalip_maliyeti_kurus"?: number | null,"kapora_orani"?: number,"not_metni"?: string | null,"numune"?: boolean,"numune_ucreti_kurus"?: number | null,"olusturulma"?: string,"parca_id"?: string | null,"ret_nedeni"?: string | null,"sure_gun": number,"veren_id": string
                  }
                  Update: {
                    "birim_fiyat_kurus"?: number,"durum"?: Database["public"]['Enums']["teklif_durumu"],"en_az_adet"?: number,"gecerlilik_tarihi"?: string,"gonderi_id"?: string,"guncellenme"?: string,"id"?: string,"kalip_maliyeti_kurus"?: number | null,"kapora_orani"?: number,"not_metni"?: string | null,"numune"?: boolean,"numune_ucreti_kurus"?: number | null,"olusturulma"?: string,"parca_id"?: string | null,"ret_nedeni"?: string | null,"sure_gun"?: number,"veren_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "teklifler_gonderi_id_fkey"
      columns: ["gonderi_id"]
isOneToOne: false
      referencedRelation: "gonderiler"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "teklifler_parca_fk"
      columns: ["parca_id","gonderi_id"]
isOneToOne: false
      referencedRelation: "gonderi_parcalari"
      referencedColumns: ["id","gonderi_id"]
    },{
      foreignKeyName: "teklifler_veren_id_fkey"
      columns: ["veren_id"]
isOneToOne: false
      referencedRelation: "profiller"
      referencedColumns: ["id"]
    }
                  ]
                }
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "ai_hakki_al":
{ Args: { "p_islem": string,"p_kota": number,"p_kullanici_id": string,"p_model": string }; Returns: string
                           },
"ai_kullanilan_hak":
{ Args: { "p_kullanici_id": string }; Returns: number
                           },
"anlasilan_kapsamlar":
{ Args: { "p_gonderi_id": string }; Returns: string[]
                           },
"anlasma_gecir":
{ Args: { "p_aciklama": string,"p_anlasma_id": string,"p_surum": string,"p_yeni": Database["public"]['Enums']["anlasma_durumu"] }; Returns: string
                           },
"anlasma_gecisleri":
{ Args: Record<PropertyKey, never>; Returns: {
              "gerekce": boolean,"kapora": boolean,"numune": boolean,"onceki": Database["public"]['Enums']["anlasma_durumu"],"taraf": string,"yeni": Database["public"]['Enums']["anlasma_durumu"]
            }[]
                           },
"anlasma_ilerlet":
{ Args: { "p_aciklama"?: string,"p_anlasma_id": string,"p_surum": string,"p_yeni": Database["public"]['Enums']["anlasma_durumu"] }; Returns: undefined
                           },
"anlasma_puanlari":
{ Args: { "p_anlasma_id": string }; Returns: {
              "acik": boolean,"benim": boolean,"iletisim": number,"kalite": number,"odeme": number,"olusturulma": string,"puan": number,"puanlayan_sifati": Database["public"]['Enums']["rol"],"yorum": string,"zamaninda_teslim": number
            }[]
                           },
"arama_kokleri":
{ Args: { "p_metin": string }; Returns: {
              "kok": unknown
            }[]
                           },
"arama_sorgusu":
{ Args: { "p_metin": string }; Returns: unknown
                           },
"arama_sozcukleri":
{ Args: { "p_metin": string }; Returns: {
              "duz": string,"turkce": string
            }[]
                           },
"arama_vektoru":
{ Args: { "p_metin": string }; Returns: unknown
                           },
"askida_eksik_tablolar":
{ Args: Record<PropertyKey, never>; Returns: string[]
                           },
"askida_mi":
{ Args: Record<PropertyKey, never>; Returns: boolean
                           },
"dogrulanmis_mi":
{ Args: Record<PropertyKey, never>; Returns: boolean
                           },
"eslesme_esigi":
{ Args: { "p_tur": string }; Returns: number
                           },
"firma":
{ Args: { "": Database["public"]['Tables']["gonderiler"]['Row'] }; Returns: { error: true } & "the function public.firma with parameter or with a single unnamed json/jsonb parameter, but no matches were found in the schema cache"
                          SetofOptions: {
        from: "gonderiler"
        to: "firmalar"
        isOneToOne: true
        isSetofReturn: true
      } } |
{ Args: { "": Database["public"]['Tables']["stok_urunleri"]['Row'] }; Returns: { error: true } & "the function public.firma with parameter or with a single unnamed json/jsonb parameter, but no matches were found in the schema cache"
                          SetofOptions: {
        from: "stok_urunleri"
        to: "firmalar"
        isOneToOne: true
        isSetofReturn: true
      } } |
{ Args: { "": Database["public"]['Tables']["teklifler"]['Row'] }; Returns: { error: true } & "the function public.firma with parameter or with a single unnamed json/jsonb parameter, but no matches were found in the schema cache"
                          SetofOptions: {
        from: "teklifler"
        to: "firmalar"
        isOneToOne: true
        isSetofReturn: true
      } },
"firma_ara":
{ Args: { "p_metin": string,"p_roller"?: (Database["public"]['Enums']["rol"])[],"p_sinir"?: number,"p_vektor"?: string }; Returns: {
              "benzerlik": number,"eslesen": string,"firma_id": string,"kaynak": string,"metin_orani": number,"puan": number,"stok_urunu_id": string
            }[]
                           },
"firma_istatistigini_yenile":
{ Args: { "p_sahipler": (string)[] }; Returns: undefined
                           },
"firma_metinleri":
{ Args: { "p_aciklama": string,"p_yetenekler": (string)[] }; Returns: {
              "metin": string,"tur": string
            }[]
                           },
"firma_sohbeti_ac":
{ Args: { "p_firma_id": string }; Returns: string
                           },
"firma_talep_turleri":
{ Args: { "p_firma_id": string }; Returns: (Database["public"]['Enums']["gonderi_turu"])[]
                           },
"gecerli_teklif_var":
{ Args: { "p_gonderi_id": string,"p_parca_id": string }; Returns: boolean
                           },
"gonderi_ac":
{ Args: { "p_aciklama": string,"p_adet": number,"p_baslik": string,"p_gorseller"?: (string)[],"p_gorunurluk": Database["public"]['Enums']["gorunurluk"],"p_kategori_id": string,"p_parcalar"?: Json,"p_sehir": string,"p_son_tarih"?: string,"p_tur": Database["public"]['Enums']["gonderi_turu"] }; Returns: string
                           },
"gonderi_ara":
{ Args: { "p_metin": string }; Returns: {
              "aciklama": string,
"adet": number,
"baslik": string,
"butce_kurus": number | null,
"durum": Database["public"]['Enums']["gonderi_durumu"],
"gorunurluk": Database["public"]['Enums']["gorunurluk"],
"guncellenme": string,
"id": string,
"kaldirilma": string | null,
"kaldirma_gerekcesi": string | null,
"kategori_id": string | null,
"olusturulma": string,
"sahip_askida": boolean,
"sahip_id": string,
"sehir": string,
"son_tarih": string | null,
"tur": Database["public"]['Enums']["gonderi_turu"]
            }[]
                          SetofOptions: {
        from: "*"
        to: "gonderiler"
        isOneToOne: false
        isSetofReturn: true
      } },
"gonderi_ara_kimlikler":
{ Args: { "p_metin": string }; Returns: string[]
                           },
"gonderi_duzenle":
{ Args: { "p_aciklama": string,"p_adet": number,"p_baslik": string,"p_gorunurluk": Database["public"]['Enums']["gorunurluk"],"p_id": string,"p_kalan_gorseller"?: (string)[],"p_kategori_id": string,"p_parcalar"?: Json,"p_sehir": string,"p_son_tarih"?: string,"p_yeni_gorseller"?: (string)[] }; Returns: (string)[]
                           },
"hesap_askisi":
{ Args: { "p_askida": boolean,"p_gerekce": string,"p_kullanici_id": string }; Returns: undefined
                           },
"hiz_siniri_bekle":
{ Args: { "p_anahtar": string,"p_saniye": number,"p_sinir": number }; Returns: number
                           },
"hiz_siniri_dene":
{ Args: { "p_anahtar": string,"p_saniye": number,"p_sinir": number }; Returns: boolean
                           },
"ilan_anlasmasi_tamam":
{ Args: { "p_gonderi_id": string }; Returns: boolean
                           },
"ilan_kaldir":
{ Args: { "p_gerekce": string,"p_gonderi_id": string }; Returns: undefined
                           },
"iletisim_maskele":
{ Args: { "p_metin": string }; Returns: string
                           },
"islem_kaydi_ara":
{ Args: { "p_kisi": string }; Returns: {
              "ayrinti": NonNullable<Json>,
"eylem": string,
"gerekce": string | null,
"hedef_id": string | null,
"hedef_tablo": string | null,
"id": string,
"olusturulma": string,
"yapan_id": string | null
            }[]
                          SetofOptions: {
        from: "*"
        to: "islem_kaydi"
        isOneToOne: false
        isSetofReturn: true
      } },
"itiraz_ac":
{ Args: { "p_aciklama": string,"p_anlasma_id": string,"p_ek_yolu"?: string,"p_neden": Database["public"]['Enums']["itiraz_nedeni"],"p_surum": string }; Returns: undefined
                           },
"itiraz_eki_denetle":
{ Args: { "p_anlasma_id": string,"p_yol": string,"p_yukleyen": string }; Returns: undefined
                           },
"itiraz_karar_ver":
{ Args: { "p_gerekce": string,"p_itiraz_id": string,"p_sonuc": Database["public"]['Enums']["itiraz_sonucu"] }; Returns: undefined
                           },
"itiraz_yanitla":
{ Args: { "p_ek_yolu"?: string,"p_itiraz_id": string,"p_yanit": string }; Returns: undefined
                           },
"itiraz_yazismasi":
{ Args: { "p_id"?: string,"p_itiraz_id": string,"p_zaman"?: string }; Returns: {
              "gonderen_id": string,"icerik": string,"id": string,"olusturulma": string
            }[]
                           },
"kapora_gonder":
{ Args: { "p_anlasma_id": string,"p_dekont_yolu"?: string,"p_gonderim_tarihi": string,"p_surum": string }; Returns: undefined
                           },
"kayit_eslestir":
{ Args: { "p_ben": string,"p_metin": string,"p_roller": (Database["public"]['Enums']["rol"])[],"p_sinir": number,"p_talep": boolean,"p_vektor": string }; Returns: {
              "benzerlik": number,"kayit_id": string,"metin_orani": number,"puan": number
            }[]
                           },
"kayit_onerilebilir":
{ Args: { "p_ben": string,"p_kayit": Omit<Database["public"]['Tables']["arama_kayitlari"]['Row'], Database["public"]['Tables']["arama_kayitlari"]['ComputedFields']>,"p_roller": (Database["public"]['Enums']["rol"])[] }; Returns: boolean
                           },
"kullanici_ara":
{ Args: { "p_metin": string }; Returns: {
              "ad_soyad": string,
"aski_gerekcesi": string | null,
"askiya_alinma": string | null,
"guncellenme": string,
"id": string,
"olusturulma": string,
"telefon": string | null
            }[]
                          SetofOptions: {
        from: "*"
        to: "profiller"
        isOneToOne: false
        isSetofReturn: true
      } },
"parca_kaydini_yaz":
{ Args: { "p_baslik": string,"p_parca": Omit<Database["public"]['Tables']["gonderi_parcalari"]['Row'], Database["public"]['Tables']["gonderi_parcalari"]['ComputedFields']> }; Returns: undefined
                           },
"rls_eksik_tablolar":
{ Args: Record<PropertyKey, never>; Returns: string[]
                           },
"rol_var_mi":
{ Args: { "p_rol": Database["public"]['Enums']["rol"] }; Returns: boolean
                           },
"sikayetleri_yersiz_bul":
{ Args: { "p_gerekce": string,"p_gonderi_id": string,"p_son": string }; Returns: undefined
                           },
"sohbet_ac":
{ Args: { "p_teklif_id": string }; Returns: string
                           },
"stok_urunu_kaydet":
{ Args: { "p_aciklama": string,"p_ad": string,"p_birim": string,"p_gorsel_yolu"?: string,"p_id"?: string,"p_kademeler": Json,"p_kategori_id": string,"p_stok_adedi": number }; Returns: string
                           },
"suresi_dolan_puanlari_ac":
{ Args: Record<PropertyKey, never>; Returns: number
                           },
"talep_onerileri":
{ Args: { "p_gonderi_id": string,"p_sinir"?: number }; Returns: {
              "benzerlik": number,"eslesen": string,"firma_id": string,"hazir": boolean,"kaynak": string,"metin_orani": number,"parca_id": string,"puan": number,"stok_urunu_id": string
            }[]
                           },
"teklif_iste":
{ Args: { "p_firma_id": string,"p_gonderi_id": string }; Returns: undefined
                           },
"teklif_kabul":
{ Args: { "p_surum": string,"p_teklif_id": string }; Returns: string
                           },
"teklif_kapsami_acik":
{ Args: { "p_gonderi_id": string,"p_parca_id": string }; Returns: boolean
                           },
"teklif_kilitli":
{ Args: { "p_gonderi_id": string,"p_parca_id": string }; Returns: boolean
                           },
"teklif_reddet":
{ Args: { "p_neden"?: string,"p_teklif_id": string }; Returns: undefined
                           },
"teklif_verdigim_ilanlar":
{ Args: Record<PropertyKey, never>; Returns: string[]
                           },
"urun_kaldir":
{ Args: { "p_gerekce": string,"p_urun_id": string }; Returns: undefined
                           },
"uygun_talepler":
{ Args: { "p_sinir"?: number }; Returns: {
              "benim": string,"benzerlik": number,"gonderi_id": string,"kaynak": string,"metin_orani": number,"parca_adi": string,"parca_id": string,"puan": number
            }[]
                           },
"vektor_bekleyenler":
{ Args: { "p_sinir": number }; Returns: {
              "id": string,"metin": string,"tur": string
            }[]
                           },
"vektorleri_yaz":
{ Args: { "p_kayitlar": Json }; Returns: number
                           },
"vergi_no_gecerli":
{ Args: { "p_no": string }; Returns: boolean
                           },
"yapan":
{ Args: { "": Database["public"]['Tables']["islem_kaydi"]['Row'] }; Returns: { error: true } & "the function public.yapan with parameter or with a single unnamed json/jsonb parameter, but no matches were found in the schema cache"
                          SetofOptions: {
        from: "islem_kaydi"
        to: "profiller"
        isOneToOne: true
        isSetofReturn: true
      } },
"yetenekler_gecerli":
{ Args: { "p_yetenekler": (string)[] }; Returns: boolean
                           },
"yonetici_gerekcesi":
{ Args: { "p_gerekce": string }; Returns: string
                           },
"yonetici_mi":
{ Args: Record<PropertyKey, never>; Returns: boolean
                           },
"yonetim_ozeti":
{ Args: Record<PropertyKey, never>; Returns: {
              "acik_itiraz": number,"bekleyen_basvuru": number,"yeni_sikayet": number
            }[]
                           },
"yukleme_hakki_var":
{ Args: Record<PropertyKey, never>; Returns: boolean
                           }
          }
          Enums: {
            "anlasma_durumu": "anlasildi"|"kapora_gonderildi"|"kapora_onaylandi"|"numune_gonderildi"|"numune_onaylandi"|"uretimde"|"teslim_edildi"|"tamamlandi"|"iptal"|"itirazda","basvuru_durumu": "beklemede"|"onaylandi"|"reddedildi","gonderi_durumu": "yayinda"|"kapandi"|"kaldirildi","gonderi_turu": "uretim_talebi"|"toptan_alim"|"stok_ilani","gorunurluk": "herkes"|"dogrulanmis","itiraz_durumu": "acik"|"yanitlandi"|"karara_baglandi","itiraz_nedeni": "kapora"|"gecikme"|"kalite"|"eksik_teslim"|"iletisim"|"diger","itiraz_sonucu": "surdur"|"iptal"|"tamamlandi","rol": "alici"|"uretici"|"toptanci"|"yonetici","sikayet_durumu": "yeni"|"hakli"|"yersiz","sikayet_nedeni": "yaniltici"|"yasak_urun"|"iletisim_bilgisi"|"mukerrer"|"diger","teklif_durumu": "beklemede"|"kabul"|"ret"|"geri_cekildi"|"suresi_doldu"
          }
          CompositeTypes: {
            [_ in never]: never
          }
        }
}

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
  ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
      Row: infer R
    }
    ? R
    : never
  : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
  ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
      Insert: infer I
    }
    ? I
    : never
  : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
  ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
      Update: infer U
    }
    ? U
    : never
  : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
  ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
  : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
  ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
  : never

export const Constants = {
  "public": {
          Enums: {
            "anlasma_durumu": ["anlasildi", "kapora_gonderildi", "kapora_onaylandi", "numune_gonderildi", "numune_onaylandi", "uretimde", "teslim_edildi", "tamamlandi", "iptal", "itirazda"],"basvuru_durumu": ["beklemede", "onaylandi", "reddedildi"],"gonderi_durumu": ["yayinda", "kapandi", "kaldirildi"],"gonderi_turu": ["uretim_talebi", "toptan_alim", "stok_ilani"],"gorunurluk": ["herkes", "dogrulanmis"],"itiraz_durumu": ["acik", "yanitlandi", "karara_baglandi"],"itiraz_nedeni": ["kapora", "gecikme", "kalite", "eksik_teslim", "iletisim", "diger"],"itiraz_sonucu": ["surdur", "iptal", "tamamlandi"],"rol": ["alici", "uretici", "toptanci", "yonetici"],"sikayet_durumu": ["yeni", "hakli", "yersiz"],"sikayet_nedeni": ["yaniltici", "yasak_urun", "iletisim_bilgisi", "mukerrer", "diger"],"teklif_durumu": ["beklemede", "kabul", "ret", "geri_cekildi", "suresi_doldu"]
          }
        }
} as const
