import crypto from "node:crypto";
import redis from "../config/redis.js";

export const TTL_SEC = 7 * 24 * 3600;
export const sha = (s) => crypto.createHash("sha256").update(s).digest("hex");
export const sessKey = (h) => `session:${h}`;
export const userKey = (id) => `usersessions:${id}`;
const MAX_ACTIVE_SESSIONS = 3;

export async function createSession(user) {
  const token = crypto.randomBytes(32).toString("base64url");
  const h = sha(token);
  const userId = String(user._id);
  const now = Date.now();
  const expiresAt = now + TTL_SEC * 1000;

  const results = await redis
    .multi()
    .set(
      sessKey(h),
      JSON.stringify({
        _id: userId,
        rootDirId: String(user.rootDirId),
        role: user.role,
      }),
      "EX",
      TTL_SEC,
    )
    .zremrangebyscore(userKey(userId), "-inf", now)
    .zadd(userKey(userId), expiresAt, h)
    .expire(userKey(userId), TTL_SEC)
    .zrange(userKey(userId), 0, -(MAX_ACTIVE_SESSIONS + 1))
    .exec();

  for (const [err] of results) if (err) throw err;

  const excessHashes = results[4][1];

  if (excessHashes.length > 0) {
    const evict = redis.multi();
    excessHashes.forEach((oldHash) => evict.unlink(sessKey(oldHash)));
    evict.zrem(userKey(userId), ...excessHashes);
    await evict.exec();
  }

  return token;
}

export async function destroySession(token) {
  const h = sha(token);
  const raw = await redis.get(sessKey(h));
  const m = redis.multi().unlink(sessKey(h));
  if (raw) m.zrem(userKey(JSON.parse(raw)._id), h);
  await m.exec();
}

export async function destroyAllSessions(userId) {
  const id = String(userId);
  const now = Date.now();
  const hashes = await redis.zrangebyscore(userKey(id), now, "+inf");

  const m = redis.multi();
  hashes.forEach((h) => m.unlink(sessKey(h)));
  m.unlink(userKey(id));
  await m.exec();
}
