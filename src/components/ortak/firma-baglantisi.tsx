import Link from "next/link";

/** Firma adı; basınca puanları ve bilgileri olan firma sayfası açılır. */
export function FirmaBaglantisi({ firma }: { firma: { id: string; ad: string } }) {
  return (
    <Link
      href={`/firma/${firma.id}`}
      className="rounded-sm text-primary underline underline-offset-4 outline-none wrap-anywhere focus-visible:ring-2 focus-visible:ring-ring"
    >
      {firma.ad}
    </Link>
  );
}
