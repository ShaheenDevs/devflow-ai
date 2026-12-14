import { createHash } from "node:crypto";
import { Op } from "sequelize";

const DEFAULT_MAX_KEYS = 10_000;
const clientKey = (req) => req.socket?.remoteAddress || "unknown";
const hashKey = (scope, value) =>
  createHash("sha256").update(scope + "\0" + value, "utf8").digest("hex");

export async function consumeSharedRateLimit({ models, key, windowMs, now = new Date() }) {
  const model = models?.RateLimitBucket;
  const sequelize = model?.sequelize;
  if (!model || typeof sequelize?.query !== "function") {
    throw new TypeError("A configured shared rate-limit model is required.");
  }

  const resetAt = new Date(now.getTime() + windowMs);
  // One atomic InnoDB upsert per request. The follow-up read may observe a
  // later concurrent count, which can only make enforcement more restrictive.
  await sequelize.query(
    "INSERT INTO rate_limit_buckets (bucket_key, reset_at, hit_count, created_at, updated_at) " +
      "VALUES (:key, :resetAt, 1, :now, :now) " +
      "ON DUPLICATE KEY UPDATE " +
      "hit_count = IF(reset_at <= :now, 1, hit_count + 1), " +
      "reset_at = IF(reset_at <= :now, :resetAt, reset_at), updated_at = :now",
    { replacements: { key, resetAt, now } },
  );
  const bucket = await model.findByPk(key, { attributes: ["hitCount", "resetAt"] });
  if (!bucket) throw new Error("Shared rate-limit bucket could not be read.");
  return { count: Number(bucket.hitCount), resetAt: new Date(bucket.resetAt) };
}

export function createRateLimiter({
  windowMs = 60_000,
  max = 60,
  now = () => Date.now(),
  keyGenerator = clientKey,
  maxKeys = DEFAULT_MAX_KEYS,
  models = null,
  scope = "default",
} = {}) {
  if (
    !Number.isSafeInteger(windowMs) || windowMs < 1000 ||
    !Number.isSafeInteger(max) || max < 1 ||
    !Number.isSafeInteger(maxKeys) || maxKeys < max ||
    typeof scope !== "string" || !/^[a-z0-9_.-]{1,80}$/i.test(scope)
  ) throw new TypeError("Invalid rate limiter configuration.");

  const buckets = new Map();
  let cleanupCounter = 0;

  return async function rateLimit(req, res, next) {
    const current = now();
    const rawKey = String(keyGenerator(req) || "unknown").slice(0, 200);
    let count;
    let resetAt;

    if (models?.RateLimitBucket) {
      try {
        const key = hashKey(scope, rawKey);
        ({ count, resetAt } = await consumeSharedRateLimit({
          models,
          key,
          windowMs,
          now: new Date(current),
        }));
        cleanupCounter += 1;
        if (cleanupCounter >= 1000) {
          cleanupCounter = 0;
          void models.RateLimitBucket.destroy({
            where: { resetAt: { [Op.lt]: new Date(current - 24 * 60 * 60 * 1000) } },
          }).catch(() => {});
        }
      } catch {
        return res.status(503).json({ error: "rate_limit_unavailable" });
      }
    } else {
      let bucket = buckets.get(rawKey);
      if (!bucket || bucket.resetAt <= current) {
        bucket = { count: 0, resetAt: current + windowMs };
        buckets.set(rawKey, bucket);
      }
      bucket.count += 1;
      if (buckets.size > maxKeys) {
        for (const [key, value] of buckets) {
          if (value.resetAt <= current) buckets.delete(key);
          if (buckets.size <= maxKeys) break;
        }
        if (buckets.size > maxKeys) buckets.delete(buckets.keys().next().value);
      }
      count = bucket.count;
      resetAt = new Date(bucket.resetAt);
    }

    const resetSeconds = Math.max(1, Math.ceil((resetAt.getTime() - current) / 1000));
    const remaining = Math.max(0, max - count);
    res.set({
      "RateLimit-Limit": String(max),
      "RateLimit-Remaining": String(remaining),
      "RateLimit-Reset": String(resetSeconds),
    });
    if (count > max) {
      res.set("Retry-After", String(resetSeconds));
      return res.status(429).json({ error: "rate_limit_exceeded", retryAfter: resetSeconds });
    }
    return next();
  };
}
