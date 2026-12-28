import { z } from "zod";

export const firmaSohbetiSemasi = z.object({ firma_id: z.uuid() });
export const teklifIsteSemasi = z.object({ firma_id: z.uuid(), gonderi_id: z.uuid() });
