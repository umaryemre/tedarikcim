import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

// Yetki testleri gerçek yerel veritabanına karşı çalışır: `npm run test:yetki`.
export default defineConfig({
  resolve: {
    alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) },
  },
  test: {
    environment: "node",
    include: ["tests/yetki/**/*.test.ts"],
    testTimeout: 30_000,
    hookTimeout: 60_000,
    fileParallelism: false,
  },
});
