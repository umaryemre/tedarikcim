import { talepGorevi } from "@/lib/ai/gorevler";
import { oneriYaniti } from "@/lib/ai/oneri";

export const maxDuration = 60;

export function POST(istek: Request) {
  return oneriYaniti(talepGorevi, istek);
}
