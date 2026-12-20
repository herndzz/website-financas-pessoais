import { beforeEach, describe, expect, it } from "vitest";
import {
  buildRateLimitHeaders,
  checkRateLimit,
  resetRateLimitStore,
} from "@/server/auth/rate-limit";

describe("sliding-window rate limiter", () => {
  beforeEach(() => {
    resetRateLimitStore();
  });

  it("permite requisições até o limite e bloqueia excedentes com Retry-After", () => {
    const cfg = { bucket: "test:login", limit: 3, windowMs: 60_000 };
    const t0 = 1_700_000_000_000;

    expect(checkRateLimit("10.0.0.1", cfg, t0).allowed).toBe(true);
    expect(checkRateLimit("10.0.0.1", cfg, t0 + 1000).allowed).toBe(true);
    const third = checkRateLimit("10.0.0.1", cfg, t0 + 2000);
    expect(third.allowed).toBe(true);
    expect(third.remaining).toBe(0);

    const blocked = checkRateLimit("10.0.0.1", cfg, t0 + 3000);
    expect(blocked.allowed).toBe(false);
    expect(blocked.retryAfterSeconds).toBeGreaterThan(0);

    const headers = buildRateLimitHeaders(blocked);
    expect(headers["X-RateLimit-Limit"]).toBe("3");
    expect(headers["X-RateLimit-Remaining"]).toBe("0");
    expect(Number(headers["Retry-After"])).toBeGreaterThan(0);

    // Outro IP continua liberado
    expect(checkRateLimit("10.0.0.2", cfg, t0 + 3000).allowed).toBe(true);

    // Após expirar a janela, volta a permitir
    expect(checkRateLimit("10.0.0.1", cfg, t0 + 61_000).allowed).toBe(true);
  });
});
