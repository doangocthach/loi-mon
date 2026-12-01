import { describe, expect, it } from "vitest";
import { ServiceError } from "@/lib/errors";
import { depositFor } from "@/lib/pricing";
import { int, phoneVN, text } from "@/lib/validate";

describe("depositFor", () => {
  it("is 30% of the total", () => {
    expect(depositFor(2_350_000)).toBe(705_000);
    expect(depositFor(4_700_000)).toBe(1_410_000);
    expect(depositFor(3_450_000 * 3)).toBe(3_105_000);
  });

  it("rounds up to the next 1.000 đ without float drift", () => {
    // 2.350.000 × 0.3 is 704999.9999… in floating point; integer maths keeps it exact.
    expect(depositFor(2_350_001)).toBe(706_000);
    expect(depositFor(1)).toBe(1_000);
    expect(depositFor(0)).toBe(0);
  });
});

describe("phoneVN", () => {
  it.each([
    ["0912 345 678", "0912345678"],
    ["0912.345.678", "0912345678"],
    ["+84 912 345 678", "0912345678"],
    ["84912345678", "0912345678"],
    ["(024) 3825-1234", "02438251234"],
  ])("normalises %s", (input, expected) => {
    expect(phoneVN(input)).toBe(expected);
  });

  it.each(["", "123", "912345678", "09123456789012", "abc"])("rejects %j", (input) => {
    expect(() => phoneVN(input)).toThrow(ServiceError);
  });
});

describe("text and int", () => {
  it("trims and checks length", () => {
    expect(text("  Lan  ", "họ tên", { min: 2, max: 80 })).toBe("Lan");
    expect(() => text("A", "họ tên", { min: 2, max: 80 })).toThrow("Họ tên cần ít nhất 2 ký tự.");
    expect(() => text("   ", "họ tên", { max: 80 })).toThrow("Vui lòng nhập họ tên.");
  });

  it("accepts integers in range only", () => {
    expect(int("3", "số người", { min: 1, max: 12 })).toBe(3);
    expect(() => int(1.5, "số người", { min: 1, max: 12 })).toThrow(ServiceError);
    expect(() => int(13, "số người", { min: 1, max: 12 })).toThrow("Số người tối đa là 12.");
  });
});
