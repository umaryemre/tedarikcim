import type { ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import type { LucideIcon } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";

/** Listelerdeki kartların ortak ızgarası. */
export const IZGARA = "grid gap-4 lg:grid-cols-2";

/** İlan, ürün ve firma listelerinin ortak kartı. Görsel yoksa aynı alanda simge durur. */
export function ListeKarti({
  gorsel,
  simge: Simge,
  rozetler,
  baslik,
  yol,
  baslikEtiketi: Baslik = "h2",
  children,
}: {
  gorsel?: string | null;
  simge: LucideIcon;
  rozetler?: ReactNode;
  baslik: string;
  yol: string;
  /** Kart bir bölümün içindeyse başlık sırası bozulmasın diye değişir. */
  baslikEtiketi?: "h2" | "h3" | "h4";
  children: ReactNode;
}) {
  return (
    <Card className="relative h-full py-4 shadow-none has-[a:focus-visible]:ring-2 has-[a:focus-visible]:ring-ring">
      <CardContent className="flex gap-4 px-4">
        <div className="relative flex size-20 shrink-0 items-center justify-center overflow-hidden rounded-md border bg-muted sm:size-32">
          {gorsel ? (
            <Image
              src={gorsel}
              alt=""
              fill
              sizes="(min-width: 640px) 128px, 80px"
              className="object-cover"
            />
          ) : (
            <Simge aria-hidden className="size-8 text-muted-foreground" />
          )}
        </div>
        <div className="flex min-w-0 flex-1 flex-col gap-2">
          {rozetler && <div className="flex flex-wrap gap-2">{rozetler}</div>}
          <Baslik className="text-lg font-semibold wrap-anywhere">
            {/* Kartın tamamı tıklanır; ekran okuyucu tek bağlantı görür. */}
            <Link href={yol} className="outline-none after:absolute after:inset-0 hover:underline">
              {baslik}
            </Link>
          </Baslik>
          {children}
        </div>
      </CardContent>
    </Card>
  );
}
