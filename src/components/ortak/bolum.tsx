import type { ReactNode } from "react";
import { Card, CardContent, CardHeader } from "@/components/ui/card";

/** Başlıklı sayfa bölümü: profil ve doğrulama gibi form sayfalarında kullanılır. */
export function Bolum({
  baslik,
  ek,
  children,
}: {
  baslik: string;
  /** Başlığın yanındaki rozet gibi ek bilgi. */
  ek?: ReactNode;
  children: ReactNode;
}) {
  return (
    <Card className="gap-4 py-5 shadow-none">
      <CardHeader className="flex flex-wrap items-center justify-between gap-2 px-5">
        <h2 className="text-lg font-bold">{baslik}</h2>
        {ek}
      </CardHeader>
      <CardContent className="flex flex-col gap-4 px-5">{children}</CardContent>
    </Card>
  );
}
