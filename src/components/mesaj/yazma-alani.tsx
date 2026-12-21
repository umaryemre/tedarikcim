"use client";

import { useId, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { SendHorizontal } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { cokSatir } from "@/lib/gonderi/sema";
import { EN_COK_MESAJ } from "@/lib/mesaj/kurallar";

/** Sayfanın altına yapışır; telefonda klavye açılınca klavyenin üstünde kalır. */
export function YazmaAlani({
  numaraGizli,
  gonder,
}: {
  numaraGizli: boolean;
  gonder: (icerik: string) => void;
}) {
  const id = useId();
  const [metin, setMetin] = useState("");
  const alan = useRef<HTMLTextAreaElement>(null);
  const bos = cokSatir(metin) === "";
  const dolu = metin.length >= EN_COK_MESAJ;

  function gonderildi(olay?: FormEvent) {
    olay?.preventDefault();
    if (bos) return;
    gonder(cokSatir(metin));
    setMetin("");
    alan.current?.focus();
  }

  function tusaBasildi(olay: KeyboardEvent) {
    // Dokunmatik klavyede Enter satır atlar; düğmeyle gönderilir.
    if (olay.key !== "Enter" || olay.shiftKey || olay.nativeEvent.isComposing) return;
    if (window.matchMedia("(pointer: coarse)").matches) return;
    olay.preventDefault();
    gonderildi();
  }

  return (
    <form
      onSubmit={gonderildi}
      className="sticky bottom-0 -mx-4 flex flex-col gap-2 border-t bg-background px-4 py-3 sm:mx-0 sm:px-0"
    >
      <Label htmlFor={id} className="sr-only">
        Mesajınız
      </Label>
      <div className="flex items-end gap-2">
        <Textarea
          ref={alan}
          id={id}
          value={metin}
          onChange={(olay) => setMetin(olay.target.value)}
          onKeyDown={tusaBasildi}
          maxLength={EN_COK_MESAJ}
          rows={1}
          placeholder="Mesaj yazın"
          enterKeyHint="enter"
          aria-describedby={dolu || numaraGizli ? `${id}-not` : undefined}
          className="max-h-32 min-h-11 resize-none"
        />
        <Button type="submit" disabled={bos}>
          <SendHorizontal aria-hidden />
          Gönder
        </Button>
      </div>
      {(dolu || numaraGizli) && (
        <p id={`${id}-not`} role={dolu ? "status" : undefined} className="text-sm text-muted-foreground">
          {dolu
            ? `Mesaj en fazla ${EN_COK_MESAJ} karakter olabilir.`
            : "Anlaşma yapılana kadar telefon ve IBAN gizlenir."}
        </p>
      )}
    </form>
  );
}
