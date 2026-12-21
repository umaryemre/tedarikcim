// Tarayıcıda her şeyden önce çalışır. Zod, hızlı yol için `new Function` dener; içerik
// güvenlik kuralı bunu engeller ve her sayfada ihlal kaydı düşer. Deneme kapatılır.
import { config } from "zod/v4/core";

config({ jitless: true });
