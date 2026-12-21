import { z } from "zod";

export const bildirimSemasi = z.object({ bildirim_id: z.uuid() });
/** "Tümünü okundu yap" düğmesinin alanı yoktur. */
export const bosSema = z.object({});
