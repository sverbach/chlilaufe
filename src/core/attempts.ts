import { and, count, eq, gt, lte } from "drizzle-orm";
import type { Db } from "@/db";
import { codeAttempts } from "@/db/schema";
import { now } from "./clock";
import { HOUR } from "./dates";

const MAX_PER_IP = 10;
const MAX_TOTAL = 100;

/** True once there were too many wrong codes in the last hour. */
export function isBlocked(db: Db, ip: string): boolean {
  const recent = gt(codeAttempts.attemptedAt, new Date(now().getTime() - HOUR));
  const total = db.select({ n: count() }).from(codeAttempts).where(recent).get()!.n;
  if (total >= MAX_TOTAL) return true;
  const own = db.select({ n: count() }).from(codeAttempts).where(and(recent, eq(codeAttempts.ip, ip))).get()!.n;
  return own >= MAX_PER_IP;
}

export function recordWrongCode(db: Db, ip: string) {
  const time = now();
  db.delete(codeAttempts).where(lte(codeAttempts.attemptedAt, new Date(time.getTime() - HOUR))).run();
  db.insert(codeAttempts).values({ ip, attemptedAt: time }).run();
}
