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
    <Card className="shadow-none">
      <CardHeader className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-lg font-semibold">{baslik}</h2>
        {ek}
      </CardHeader>
      <CardContent className="flex flex-col gap-4">{children}</CardContent>
    </Card>
  );
}
