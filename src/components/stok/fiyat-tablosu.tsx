import { paraYaz, sayiYaz } from "@/lib/bicim";
import { kademeAraliklari, type Kademe } from "@/lib/stok/kurallar";

/** Adet aralıkları ve birim fiyatları. */
export function FiyatTablosu({ kademeler, birim }: { kademeler: readonly Kademe[]; birim: string }) {
  return (
    <table className="w-full text-right tabular-nums">
      <caption className="sr-only">Adede göre birim fiyat</caption>
      <thead>
        <tr className="border-b text-sm text-muted-foreground">
          <th scope="col" className="py-2 pr-4 font-medium">
            Miktar ({birim})
          </th>
          <th scope="col" className="py-2 font-medium">
            Birim fiyat
          </th>
        </tr>
      </thead>
      <tbody className="divide-y">
        {kademeAraliklari(kademeler).map(({ enAz, enCok, birimFiyatKurus }) => (
          <tr key={enAz}>
            <th scope="row" className="py-2 pr-4 font-normal">
              {enCok === null
                ? `${sayiYaz(enAz)} ve üzeri`
                : enCok === enAz
                  ? sayiYaz(enAz)
                  : `${sayiYaz(enAz)} – ${sayiYaz(enCok)}`}
            </th>
            <td className="py-2 font-semibold whitespace-nowrap">{paraYaz(birimFiyatKurus)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
