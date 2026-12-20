/**
 * Rate limiter por janela deslizante em memória para proteção de rotas de autenticação.
 * Em ambientes distribuídos/multi-instância, pode ser substituído por Redis mantendo a mesma interface.
 */

export interface RateLimitConfig {
  bucket: string;
  limit: number;
  windowMs: number;
}

export interface RateLimitResult {
  allowed: boolean;
  limit: number;
  remaining: number;
  resetAt: number;
  retryAfterSeconds: number;
}

const store = new Map<string, number[]>();
const MAX_KEYS_BEFORE_PRUNE = 2000;

function pruneStore(now: number, maxWindowMs: number) {
  for (const [key, timestamps] of store.entries()) {
    const active = timestamps.filter((t) => now - t < maxWindowMs);
    if (active.length === 0) {
      store.delete(key);
    } else {
      store.set(key, active);
    }
  }
}

export function checkRateLimit(
  identifier: string,
  config: RateLimitConfig,
  now = Date.now()
): RateLimitResult {
  if (store.size > MAX_KEYS_BEFORE_PRUNE) {
    pruneStore(now, config.windowMs);
  }

  const key = `${config.bucket}:${identifier}`;
  const windowStart = now - config.windowMs;
  const recent = (store.get(key) ?? []).filter((ts) => ts > windowStart);

  if (recent.length >= config.limit) {
    const oldestInWindow = recent[0] ?? now;
    const resetAt = oldestInWindow + config.windowMs;
    const retryAfterSeconds = Math.max(1, Math.ceil((resetAt - now) / 1000));
    store.set(key, recent);

    return {
      allowed: false,
      limit: config.limit,
      remaining: 0,
      resetAt,
      retryAfterSeconds,
    };
  }

  recent.push(now);
  store.set(key, recent);

  const resetAt = (recent[0] ?? now) + config.windowMs;
  return {
    allowed: true,
    limit: config.limit,
    remaining: Math.max(0, config.limit - recent.length),
    resetAt,
    retryAfterSeconds: 0,
  };
}

export function resetRateLimitStore(): void {
  store.clear();
}

export function buildRateLimitHeaders(result: RateLimitResult): Record<string, string> {
  const headers: Record<string, string> = {
    "X-RateLimit-Limit": String(result.limit),
    "X-RateLimit-Remaining": String(result.remaining),
    "X-RateLimit-Reset": String(Math.ceil(result.resetAt / 1000)),
  };
  if (!result.allowed) {
    headers["Retry-After"] = String(result.retryAfterSeconds);
  }
  return headers;
}

export const AUTH_RATE_LIMITS = {
  login: { bucket: "auth:login", limit: 10, windowMs: 15 * 60 * 1000 },
  register: { bucket: "auth:register", limit: 5, windowMs: 15 * 60 * 1000 },
  demo: { bucket: "auth:demo", limit: 20, windowMs: 15 * 60 * 1000 },
  refresh: { bucket: "auth:refresh", limit: 30, windowMs: 15 * 60 * 1000 },
} as const;
