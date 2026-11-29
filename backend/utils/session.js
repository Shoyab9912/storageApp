import crypto from "node:crypto";
import redis from "../config/redis.js";

export const TTL_SEC = 7 * 24 * 3600;
export const sha = (s) => crypto.createHash("sha256").update(s).digest("hex");
export const sessKey = (h) => `session:${h}`;
export const userKey = (id) => `usersessions:${id}`;

export async function createSession(user) {
 
  const token = crypto.randomBytes(32).toString("base64url");
  const h = sha(token);
  const userId = String(user._id);
 
 const results =   await redis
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
    .sadd(userKey(userId), h)
    .expire(userKey(userId), TTL_SEC)
    .exec();

  for (const [err] of results) if (err) throw err;
  return token;
}

export async function destroySession(token) {
  const h = sha(token);
  const raw = await redis.get(sessKey(h));
  const m = redis.multi().unlink(sessKey(h));
  if (raw) m.srem(userKey(JSON.parse(raw)._id), h);
  await m.exec();
}

export async function destroyAllSessions(userId) {
  const id = String(userId);
  const hashes = await redis.smembers(userKey(id));

  const m = redis.multi();
  hashes.forEach((h) => m.unlink(sessKey(h)));
  m.unlink(userKey(id));
  await m.exec();
}
