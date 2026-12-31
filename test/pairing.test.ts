import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { setClock } from "@/core/clock";
import { DAY, HOUR } from "@/core/dates";
import {
  checkInviteCode,
  checkSetupCode,
  createCouple,
  createPartnerInvite,
  createPhoneCode,
  redeemInviteCode,
} from "@/core/pairing";
import { findViewer } from "@/core/sessions";
import { couples, goals, invites, people, sessions } from "@/db/schema";
import { IP, logIn, newDb, settings, setUp, setUpPair } from "./helpers";

let db: ReturnType<typeof newDb>;
let time: number;
const ben = { name: "Ben", goal: 3 };
const redeem = (code: string, ip = IP, profile: typeof ben | null = ben) =>
  redeemInviteCode(db, settings, ip, code, profile);

beforeEach(() => {
  db = newDb();
  time = Date.parse("2026-12-31T15:00:00Z");
  setClock(() => new Date(time));
});
afterEach(() => setClock(null));

describe("setup", () => {
  it("creates a couple with a goal from this week's Monday", () => {
    const viewer = setUp(db, "  Anna   Maria ").viewer();
    expect(viewer).toMatchObject({ name: "Anna Maria", timezone: "Europe/Zurich", partner: null });
    expect(db.select().from(goals).get()).toMatchObject({ runsPerWeek: 2, validFrom: "2026-12-28" });
    expect(db.select().from(couples).get()!.pairedAt).toBeNull();
  });

  it("rejects a wrong code and allows only one couple by default", () => {
    const single = { ...settings, allowMultipleCouples: false };
    expect(createCouple(db, single, IP, "nope", ben)).toEqual({ ok: false, error: "wrong-code" });
    setUp(db);
    expect(createCouple(db, single, IP, settings.setupCode, ben)).toEqual({ ok: false, error: "already-set-up" });
    expect(db.select().from(couples).all()).toHaveLength(1);
  });

  it.each([
    { name: " ", goal: 2 },
    { name: "x".repeat(31), goal: 2 },
    { name: "Anna", goal: 0 },
    { name: "Anna", goal: 8 },
    { name: "Anna", goal: 2.5 },
  ])("rejects the profile %j", (profile) => {
    expect(createCouple(db, settings, IP, settings.setupCode, profile)).toEqual({ ok: false, error: "invalid-profile" });
    expect(db.select().from(couples).all()).toHaveLength(0);
  });
});

describe("invite codes", () => {
  it("pair the partner", () => {
    const { first, second } = setUpPair(db);
    expect(first.viewer().partner!.name).toBe("Ben");
    expect(second.viewer().partner!.name).toBe("Anna");
    expect(db.select().from(couples).get()!.pairedAt).toEqual(new Date(time));
  });

  it("accept lower case and a missing dash", () => {
    const { code } = createPartnerInvite(db, settings.appSecret, setUp(db).viewer())!;
    expect(redeem(` ${code.toLowerCase().replace("-", " ")}`).ok).toBe(true);
  });

  it("are not used up by checking them", () => {
    const { code } = createPartnerInvite(db, settings.appSecret, setUp(db).viewer())!;
    expect(checkInviteCode(db, settings, IP, code)).toEqual({ ok: true, needsProfile: true });
    expect(redeem(code).ok).toBe(true);
  });

  it("work once", () => {
    const { code } = setUpPair(db);
    expect(redeem(code)).toEqual({ ok: false, error: "wrong-code" });
    expect(db.select().from(people).all()).toHaveLength(2);
  });

  it("expire after 24 hours", () => {
    const { code } = createPartnerInvite(db, settings.appSecret, setUp(db).viewer())!;
    time += DAY - 1;
    expect(checkInviteCode(db, settings, IP, code).ok).toBe(true);
    time += 1;
    expect(redeem(code)).toEqual({ ok: false, error: "wrong-code" });
  });

  it("are replaced by a new one, and stop once the couple is complete", () => {
    const { first } = setUpPair(db);
    expect(createPartnerInvite(db, settings.appSecret, first.viewer())).toBeNull();

    const solo = setUp(db, "Cleo").viewer();
    const old = createPartnerInvite(db, settings.appSecret, solo)!;
    createPartnerInvite(db, settings.appSecret, solo);
    expect(redeem(old.code)).toEqual({ ok: false, error: "wrong-code" });
  });

  it("are stored only as hashes, like session tokens", () => {
    const { first, code } = setUpPair(db);
    const stored = JSON.stringify([db.select().from(invites).all(), db.select().from(sessions).all()]);
    expect(stored).not.toContain(code);
    expect(stored).not.toContain(code.replace("-", ""));
    expect(stored).not.toContain(first.token);
  });
});

describe("a new phone", () => {
  it("logs out the old phone only once the code is used", () => {
    const { first, second } = setUpPair(db);
    const { personId } = first.viewer();
    const { code, name } = createPhoneCode(db, settings.appSecret, personId)!;
    expect(name).toBe("Anna");
    expect(first.viewer()).not.toBeNull();

    expect(checkInviteCode(db, settings, IP, code)).toEqual({ ok: true, needsProfile: false });
    const phone = logIn(db, redeem(code, IP, null));
    expect(phone.viewer()).toMatchObject({ personId, name: "Anna", partner: { name: "Ben" } });
    expect(first.viewer()).toBeNull();
    expect(second.viewer()).not.toBeNull();
    expect(redeem(code, IP, null).ok).toBe(false);
  });

  it("needs an existing person", () => {
    expect(createPhoneCode(db, settings.appSecret, 99)).toBeNull();
  });
});

describe("guessing codes", () => {
  it("is blocked after 10 wrong codes per address, even for the right code", () => {
    const { code } = createPartnerInvite(db, settings.appSecret, setUp(db).viewer())!;
    for (let i = 0; i < 10; i++) {
      const guess = i % 2 ? redeem("AAAA-AAAA") : checkSetupCode(db, settings, IP, "nope");
      expect(guess).toEqual({ ok: false, error: "wrong-code" });
    }
    expect(redeem(code)).toEqual({ ok: false, error: "too-many-attempts" });
    expect(checkSetupCode(db, settings, IP, settings.setupCode).ok).toBe(false);
    expect(checkInviteCode(db, settings, "10.0.0.2", code).ok).toBe(true);
    time += HOUR;
    expect(redeem(code).ok).toBe(true);
  });

  it("is blocked for everyone after 100 wrong codes", () => {
    for (let i = 0; i < 100; i++) redeem("AAAA-AAAA", `10.0.1.${i}`);
    expect(redeem("AAAA-AAAA", "10.0.2.1")).toEqual({ ok: false, error: "too-many-attempts" });
  });
});

describe("sessions", () => {
  it("last a year from the last use", () => {
    const { token } = setUp(db);
    time += 300 * DAY;
    expect(findViewer(db, token)).not.toBeNull();
    time += 300 * DAY;
    expect(findViewer(db, token)).not.toBeNull();
    time += 365 * DAY;
    expect(findViewer(db, token)).toBeNull();
  });

  it("don't exist for unknown tokens", () => {
    setUp(db);
    expect(findViewer(db, undefined)).toBeNull();
    expect(findViewer(db, "x")).toBeNull();
  });
});

it("keeps couples apart", () => {
  const one = setUpPair(db);
  const two = setUpPair(db, "Cleo", "Dan");
  expect(one.first.viewer().coupleId).not.toBe(two.first.viewer().coupleId);
  expect(two.first.viewer().partner!.name).toBe("Dan");
  expect(one.second.viewer().partner!.name).toBe("Anna");
});
