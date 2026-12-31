import { and, count, eq, gt, isNull } from "drizzle-orm";
import type { Db } from "@/db";
import { couples, goals, invites, people } from "@/db/schema";
import { isBlocked, recordWrongCode } from "./attempts";
import { now } from "./clock";
import { hashInviteCode, newInviteCode, sameText } from "./codes";
import type { Config } from "./config";
import { DAY, localDate, mondayOf } from "./dates";
import { startSession, type Viewer } from "./sessions";

export type Profile = { name: string; goal: number };
export type PairingError = "wrong-code" | "too-many-attempts" | "already-set-up" | "invalid-profile";
type Failure = { ok: false; error: PairingError };
export type LoginResult = { ok: true; token: string } | Failure;
type Settings = Pick<Config, "appSecret" | "setupCode" | "allowMultipleCouples" | "defaultTimezone">;

const fail = (error: PairingError): Failure => ({ ok: false, error });

export function parseProfile(profile: Profile): Profile | null {
  if (typeof profile?.name !== "string") return null;
  const name = profile.name.trim().replace(/\s+/g, " ");
  const { goal } = profile;
  if (!name || name.length > 30) return null;
  if (!Number.isInteger(goal) || goal < 1 || goal > 7) return null;
  return { name, goal };
}

function addPerson(db: Db, coupleId: number, timezone: string, { name, goal }: Profile): number {
  const { id } = db.insert(people).values({ coupleId, name }).returning({ id: people.id }).get();
  // The first goal applies immediately, so it starts on this week's Monday.
  const validFrom = mondayOf(localDate(now(), timezone));
  db.insert(goals).values({ personId: id, runsPerWeek: goal, validFrom }).run();
  return id;
}

/** Checks the setup code without using it. */
export function checkSetupCode(db: Db, settings: Settings, ip: string, code: string): { ok: true } | Failure {
  if (isBlocked(db, ip)) return fail("too-many-attempts");
  if (!sameText(String(code).trim(), settings.setupCode)) {
    recordWrongCode(db, ip);
    return fail("wrong-code");
  }
  const hasCouple = db.select({ n: count() }).from(couples).get()!.n > 0;
  if (hasCouple && !settings.allowMultipleCouples) return fail("already-set-up");
  return { ok: true };
}

export function createCouple(db: Db, settings: Settings, ip: string, code: string, input: Profile): LoginResult {
  return db.transaction((tx) => {
    const check = checkSetupCode(tx as Db, settings, ip, code);
    if (!check.ok) return check;
    const profile = parseProfile(input);
    if (!profile) return fail("invalid-profile");
    const timezone = settings.defaultTimezone;
    const couple = tx.insert(couples).values({ timezone, createdAt: now() }).returning({ id: couples.id }).get();
    const personId = addPerson(tx as Db, couple.id, timezone, profile);
    return { ok: true, token: startSession(tx as Db, personId) };
  });
}

function issueCode(db: Db, secret: string, coupleId: number, personId: number | null) {
  const code = newInviteCode();
  const expiresAt = new Date(now().getTime() + DAY);
  db.transaction((tx) => {
    // Only the newest code of each kind works.
    const sameKind = personId === null ? isNull(invites.personId) : eq(invites.personId, personId);
    tx.delete(invites).where(and(eq(invites.coupleId, coupleId), sameKind, isNull(invites.usedAt))).run();
    tx.insert(invites).values({ coupleId, personId, codeHash: hashInviteCode(code, secret), expiresAt }).run();
  });
  return { code, expiresAt };
}

/** A code for a new partner. Null if the couple is already complete. */
export function createPartnerInvite(db: Db, secret: string, viewer: Viewer) {
  if (viewer.partner) return null;
  return issueCode(db, secret, viewer.coupleId, null);
}

/** A code that moves an existing person to a new phone. Null if there is no such person. */
export function createPhoneCode(db: Db, secret: string, personId: number) {
  const person = db.select().from(people).where(eq(people.id, personId)).get();
  if (!person) return null;
  return { ...issueCode(db, secret, person.coupleId, person.id), name: person.name };
}

function findInvite(db: Db, secret: string, code: string) {
  const invite = db
    .select()
    .from(invites)
    .where(
      and(
        eq(invites.codeHash, hashInviteCode(String(code), secret)),
        isNull(invites.usedAt),
        gt(invites.expiresAt, now()),
      ),
    )
    .get();
  if (!invite || invite.personId !== null) return invite;
  // A partner code is worthless once the couple is complete.
  const members = db.select({ n: count() }).from(people).where(eq(people.coupleId, invite.coupleId)).get()!.n;
  return members === 1 ? invite : undefined;
}

/** Checks an invite code without using it. An existing person doesn't need to enter a profile. */
export function checkInviteCode(
  db: Db,
  settings: Settings,
  ip: string,
  code: string,
): { ok: true; needsProfile: boolean } | Failure {
  if (isBlocked(db, ip)) return fail("too-many-attempts");
  const invite = findInvite(db, settings.appSecret, code);
  if (!invite) {
    recordWrongCode(db, ip);
    return fail("wrong-code");
  }
  return { ok: true, needsProfile: invite.personId === null };
}

export function redeemInviteCode(
  db: Db,
  settings: Settings,
  ip: string,
  code: string,
  input: Profile | null,
): LoginResult {
  return db.transaction((tx) => {
    const check = checkInviteCode(tx as Db, settings, ip, code);
    if (!check.ok) return check;
    const invite = findInvite(tx as Db, settings.appSecret, code)!;

    let personId = invite.personId;
    if (personId === null) {
      const profile = input && parseProfile(input);
      if (!profile) return fail("invalid-profile");
      const couple = tx.select().from(couples).where(eq(couples.id, invite.coupleId)).get()!;
      personId = addPerson(tx as Db, couple.id, couple.timezone, profile);
      tx.update(couples).set({ pairedAt: now() }).where(eq(couples.id, couple.id)).run();
    }
    tx.update(invites).set({ usedAt: now() }).where(eq(invites.id, invite.id)).run();
    return { ok: true, token: startSession(tx as Db, personId) };
  });
}
