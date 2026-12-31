import { openDb } from "@/db";
import type { LoginResult } from "@/core/pairing";
import { createCouple, createPartnerInvite, redeemInviteCode } from "@/core/pairing";
import { findViewer } from "@/core/sessions";

export const settings = {
  appSecret: "test-secret-that-is-long-enough-1234",
  setupCode: "let-me-in",
  allowMultipleCouples: true,
  defaultTimezone: "Europe/Zurich",
};
export const IP = "10.0.0.1";

export const newDb = () => openDb(":memory:");
type TestDb = ReturnType<typeof newDb>;

export function logIn(db: TestDb, result: LoginResult) {
  if (!result.ok) throw new Error(result.error);
  return { token: result.token, viewer: () => findViewer(db, result.token)! };
}

export const setUp = (db: TestDb, name = "Anna", goal = 2) =>
  logIn(db, createCouple(db, settings, IP, settings.setupCode, { name, goal }));

export function setUpPair(db: TestDb, a = "Anna", b = "Ben") {
  const first = setUp(db, a);
  const { code } = createPartnerInvite(db, settings.appSecret, first.viewer())!;
  const second = logIn(db, redeemInviteCode(db, settings, IP, code, { name: b, goal: 3 }));
  return { first, second, code };
}
