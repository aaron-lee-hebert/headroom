import { describe, it, expect } from "vitest";
import { getGaugeColor, formatTimeUntilReset } from "../src/stores/usage";
import { isCommandError, extractToken } from "../src/composables/useAnthropicApi";

// 1. Gauge color tiers
describe("getGaugeColor", () => {
  it("returns green below 50%", () => {
    expect(getGaugeColor(0)).toBe("#4ade80");
    expect(getGaugeColor(49)).toBe("#4ade80");
  });

  it("returns yellow between 50-80%", () => {
    expect(getGaugeColor(50)).toBe("#facc15");
    expect(getGaugeColor(80)).toBe("#facc15");
  });

  it("returns red above 80%", () => {
    expect(getGaugeColor(81)).toBe("#ef4444");
    expect(getGaugeColor(100)).toBe("#ef4444");
  });
});

// 2. Time-until-reset formatting
describe("formatTimeUntilReset", () => {
  it("returns empty string for null", () => {
    expect(formatTimeUntilReset(null)).toBe("");
  });

  it("formats days and hours", () => {
    // Add a buffer to avoid floor rounding across the boundary
    const future = new Date(Date.now() + 3 * 86_400_000 + 5 * 3_600_000 + 30_000).toISOString();
    const result = formatTimeUntilReset(future);
    expect(result).toMatch(/3d 5h/);
  });

  it("formats hours and minutes when less than a day", () => {
    const future = new Date(Date.now() + 2 * 3_600_000 + 30 * 60_000).toISOString();
    const result = formatTimeUntilReset(future);
    expect(result).toMatch(/2h 30m/);
  });

  it("formats minutes only when less than an hour", () => {
    const future = new Date(Date.now() + 15 * 60_000).toISOString();
    const result = formatTimeUntilReset(future);
    expect(result).toMatch(/15m/);
  });

  it('returns "Resetting soon" for past timestamps', () => {
    const past = new Date(Date.now() - 60_000).toISOString();
    expect(formatTimeUntilReset(past)).toBe("Resetting soon");
  });
});

// 3. isCommandError type guard
describe("isCommandError", () => {
  it("recognizes a valid structured error", () => {
    const err = { kind: "unauthorized", message: "Token expired" };
    expect(isCommandError(err)).toBe(true);
  });

  it("recognizes all error kinds", () => {
    for (const kind of ["network", "unauthorized", "rate_limited", "unknown"]) {
      expect(isCommandError({ kind, message: "test" })).toBe(true);
    }
  });

  it("rejects null", () => {
    expect(isCommandError(null)).toBe(false);
  });

  it("rejects plain strings", () => {
    expect(isCommandError("some error string")).toBe(false);
  });

  it("rejects objects missing kind", () => {
    expect(isCommandError({ message: "no kind" })).toBe(false);
  });

  it("rejects objects missing message", () => {
    expect(isCommandError({ kind: "network" })).toBe(false);
  });

  it("rejects objects with non-string fields", () => {
    expect(isCommandError({ kind: 123, message: "test" })).toBe(false);
    expect(isCommandError({ kind: "network", message: 456 })).toBe(false);
  });
});

// 4. extractToken — credential file parsing
describe("extractToken", () => {
  it("extracts token from nested claudeAiOauth structure", () => {
    const parsed = { claudeAiOauth: { accessToken: "sk-ant-oat01-test" } };
    expect(extractToken(parsed)).toBe("sk-ant-oat01-test");
  });

  it("extracts token from flat accessToken field", () => {
    const parsed = { accessToken: "sk-ant-oat01-flat" };
    expect(extractToken(parsed)).toBe("sk-ant-oat01-flat");
  });

  it("returns null when no token found", () => {
    expect(extractToken({})).toBeNull();
  });

  it("prefers nested claudeAiOauth over flat accessToken", () => {
    const parsed = {
      claudeAiOauth: { accessToken: "nested-token" },
      accessToken: "flat-token",
    };
    expect(extractToken(parsed)).toBe("nested-token");
  });

  it("returns null when claudeAiOauth exists but has no accessToken", () => {
    const parsed = { claudeAiOauth: {} };
    expect(extractToken(parsed)).toBeNull();
  });
});
