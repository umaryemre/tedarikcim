import type { ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import type { LucideIcon } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

/** Listelerdeki kartların ortak ızgarası. */
export const IZGARA = "grid gap-4 sm:grid-cols-2 sm:gap-6 lg:grid-cols-3";

/**
 * İlan, ürün ve firma listelerinin ortak kartı. Fotoğraf kartın üstünü kaplar; `gorsel`
 * null ise aynı alanda simge durur, hiç verilmezse (firma kartı) fotoğraf alanı çizilmez.
 */
export function ListeKarti({
  gorsel,
  simge: Simge,
  rozetler,
  ust,
  baslik,
  yol,
  baslikEtiketi: Baslik = "h2",
  oncelikli = false,
  children,
}: {
  gorsel?: string | null;
  simge: LucideIcon;
  rozetler?: ReactNode;
  /** Başlığın üstündeki kısa bilgi: kategori. */
  ust?: string;
  baslik: string;
  yol: string;
  /** Kart bir bölümün içindeyse başlık sırası bozulmasın diye değişir. */
  baslikEtiketi?: "h2" | "h3" | "h4";
  /** Sayfa açılınca görünen ilk kart: fotoğrafı beklemeden yüklenir. */
  oncelikli?: boolean;
  children: ReactNode;
}) {
  const fotografli = gorsel !== undefined;
  return (
    <Card className="group relative h-full gap-0 overflow-hidden py-0 shadow-none transition-colors hover:border-primary has-[a:focus-visible]:ring-2 has-[a:focus-visible]:ring-ring">
      {fotografli && (
        <div className="relative flex aspect-3/2 items-center justify-center bg-secondary">
          {gorsel ? (
            <Image
              src={gorsel}
              alt=""
              fill
              preload={oncelikli}
              sizes="(min-width: 1152px) 352px, (min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
              className="object-cover"
            />
          ) : (
            <Simge aria-hidden className="size-12 text-muted-foreground" />
          )}
          {rozetler && (
            <div className="absolute inset-x-3 top-3 flex flex-wrap gap-2">{rozetler}</div>
          )}
        </div>
      )}
      <CardContent className="flex flex-1 flex-col gap-3 p-4">
        {!fotografli && (
          <div className="flex flex-wrap items-center gap-2">
            <span
              aria-hidden
              className="flex size-10 items-center justify-center rounded-md bg-primary-zemin"
            >
              <Simge className="size-5 text-primary" />
            </span>
            {rozetler}
          </div>
        )}
        <div className="flex flex-col gap-1">
          {ust && <p className="text-sm text-muted-foreground wrap-anywhere">{ust}</p>}
          <Baslik className="text-lg leading-snug font-semibold wrap-anywhere">
            {/* Kartın tamamı tıklanır; ekran okuyucu tek bağlantı görür. */}
            <Link
              href={yol}
              className="outline-none group-hover:text-primary after:absolute after:inset-0"
            >
              {baslik}
            </Link>
          </Baslik>
        </div>
        {children}
      </CardContent>
    </Card>
  );
}

/** Kartın altı: firma adı, doğrulama ve varsa tarih. Yan yana kartlarda aynı hizada durur. */
export function KartAltligi({ firma, children }: { firma?: string; children?: ReactNode }) {
  return (
    <div className="mt-auto flex flex-col gap-2 border-t pt-3">
      <p className="text-sm font-medium wrap-anywhere">{firma ?? "Firma bilgisi eklenmemiş"}</p>
      {children && (
        <div className="flex min-h-8 flex-wrap items-center justify-between gap-2 text-sm text-muted-foreground">
          {children}
        </div>
      )}
    </div>
  );
}

/** Kart yüklenirken yerini tutar; ölçüleri `ListeKarti` ile aynıdır. */
export function KartIskeleti() {
  return (
    <Card className="gap-0 overflow-hidden py-0 shadow-none">
      <Skeleton className="aspect-3/2 rounded-none" />
      <CardContent className="flex flex-col gap-3 p-4">
        <Skeleton className="h-5 w-1/2" />
        <Skeleton className="h-6 w-full" />
        <Skeleton className="h-7 w-2/3" />
        <Skeleton className="h-16 w-full" />
      </CardContent>
    </Card>
  );
}
