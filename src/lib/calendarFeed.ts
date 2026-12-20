// Private calendar feed links. A link names the account and a random key kept
// on the server; resetting the key turns every earlier link off.
import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";

export const calendarFeedStoreKey = "elevateu:calendar-feed-key";

function secret() {
  return process.env.CALENDAR_FEED_SECRET || process.env.CLERK_SECRET_KEY || "";
}

const b64 = (value: Buffer | string) => Buffer.from(value).toString("base64url");

export function newFeedKey() { return randomBytes(12).toString("base64url"); }

function signature(userId: string, key: string) {
  return b64(createHmac("sha256", secret()).update(`calendar-feed:${userId}:${key}`).digest()).slice(0, 32);
}

export function feedToken(userId: string, key: string) {
  if (!secret()) return;
  return `${b64(userId)}.${key}.${signature(userId, key)}`;
}

/** The account a token belongs to and the key it was made with, if it is genuine. */
export function readFeedToken(token: string): { userId: string; key: string } | undefined {
  if (!secret() || token.length > 300) return;
  const [user, key, sig] = token.split(".");
  if (!user || !key || !sig || !/^[A-Za-z0-9_-]{8,40}$/.test(key)) return;
  const userId = Buffer.from(user, "base64url").toString();
  if (!/^user_[A-Za-z0-9]{1,64}$/.test(userId)) return;
  const expected = Buffer.from(signature(userId, key));
  const given = Buffer.from(sig);
  return expected.length === given.length && timingSafeEqual(expected, given) ? { userId, key } : undefined;
}

export function validTimeZone(zone: string | null) {
  if (!zone || zone.length > 64) return "Europe/London";
  try { new Intl.DateTimeFormat("en-GB", { timeZone: zone }); return zone; } catch { return "Europe/London"; }
}
