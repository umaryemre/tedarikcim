import { Info } from "lucide-react";
import { ornekVeriUyarisiAcik } from "@/lib/site";

/** Tanıtım sürümünde her sayfanın üstündeki şerit: verinin örnek olduğunu söyler. */
export function OrnekVeriUyarisi({ acik = ornekVeriUyarisiAcik() }: { acik?: boolean }) {
  if (!acik) return null;
  return (
    <div role="note" aria-label="Tanıtım sürümü" className="bg-vurgu-zemin text-sm">
      <p className="mx-auto flex w-full max-w-6xl items-start gap-2 px-4 py-2 sm:px-6">
        <Info aria-hidden className="mt-0.5 size-4 shrink-0 text-warning" />
        <span>
          <strong className="font-semibold">Tanıtım sürümü.</strong> Firmalar, ilanlar, teklifler ve siparişler örnek
          veridir; gerçek alışveriş ya da ödeme yapılmaz.
        </span>
      </p>
    </div>
  );
}
