import { expect, it } from "vitest";
import { paraYaz, tutarYaz } from "./bicim";

it("kuruş, Türkçe tutar biçiminde yazılır", () => {
  expect(paraYaz(125000)).toBe("1.250,00\u00a0₺");
  expect(paraYaz(5)).toBe("0,05\u00a0₺");
  expect(tutarYaz(4250)).toBe("42,50");
});
