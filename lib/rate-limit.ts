import { lt, sql } from "drizzle-orm";
import { db } from "../db";
import { rateLimits } from "../db/schema";
import { AppError } from "./errors";

const { count, resetAt } = rateLimits;
const inOneMinute = sql`now() + interval '1 minute'`;
const isOver = sql`${resetAt} < now()`;

/** Counts one use of the key and throws once it goes over the limit for the minute. */
export async function limit(key: string, perMinute: number) {
  const [used] = await db
    .insert(rateLimits)
    .values({ key, count: 1, resetAt: inOneMinute })
    .onConflictDoUpdate({
      target: rateLimits.key,
      set: {
        count: sql`case when ${isOver} then 1 else ${count} + 1 end`,
        resetAt: sql`case when ${isOver} then ${inOneMinute} else ${resetAt} end`,
      },
    })
    .returning({ count });
  if (used.count === 1) await db.delete(rateLimits).where(lt(resetAt, sql`now()`));
  if (used.count > perMinute) {
    throw new AppError(429, "Too many requests in a short time. Wait a minute, then try again.");
  }
}
