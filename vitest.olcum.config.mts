import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

// Büyük veride sorgu süresi ölçümü: `npm run olc:sorgu` (bkz. scripts/buyuk-veri.sql).
export default defineConfig({
  resolve: {
    alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) },
  },
  test: {
    environment: "node",
    include: ["tests/olcum/**/*.test.ts"],
    fileParallelism: false,
  },
});
