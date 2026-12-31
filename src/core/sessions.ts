import { and, eq, gt, lte, ne } from "drizzle-orm";
import type { Db } from "@/db";
import { couples, people, pushSubscriptions, sessions } from "@/db/schema";
import { now } from "./clock";
import { hashToken, newSessionToken } from "./codes";
import { DAY } from "./dates";
import { SESSION_DAYS } from "./session-days";

const expiry = () => new Date(now().getTime() + SESSION_DAYS * DAY);

/** The logged-in person. Every query takes the couple from here, never from the request. */
export type Viewer = {
  personId: number;
  coupleId: number;
  name: string;
  timezone: string;
  partner: { id: number; name: string } | null;
};

/** Logs the person in on a new phone. The old phone is logged out and gets no more pushes. */
export function startSession(db: Db, personId: number): string {
  const token = newSessionToken();
  db.delete(sessions).where(lte(sessions.expiresAt, now())).run();
  db.delete(sessions).where(eq(sessions.personId, personId)).run();
  db.delete(pushSubscriptions).where(eq(pushSubscriptions.personId, personId)).run();
  db.insert(sessions).values({ personId, tokenHash: hashToken(token), expiresAt: expiry() }).run();
  return token;
}

export function findViewer(db: Db, token: string | undefined): Viewer | null {
  if (!token) return null;
  const row = db
    .select({
      sessionId: sessions.id,
      expiresAt: sessions.expiresAt,
      personId: people.id,
      name: people.name,
      coupleId: people.coupleId,
      timezone: couples.timezone,
    })
    .from(sessions)
    .innerJoin(people, eq(people.id, sessions.personId))
    .innerJoin(couples, eq(couples.id, people.coupleId))
    .where(and(eq(sessions.tokenHash, hashToken(token)), gt(sessions.expiresAt, now())))
    .get();
  if (!row) return null;

  // Renewed on use, but written at most once a day.
  if (expiry().getTime() - row.expiresAt.getTime() > DAY) {
    db.update(sessions).set({ expiresAt: expiry() }).where(eq(sessions.id, row.sessionId)).run();
  }

  const partner = db
    .select({ id: people.id, name: people.name })
    .from(people)
    .where(and(eq(people.coupleId, row.coupleId), ne(people.id, row.personId)))
    .get();
  return {
    personId: row.personId,
    coupleId: row.coupleId,
    name: row.name,
    timezone: row.timezone,
    partner: partner ?? null,
  };
}
