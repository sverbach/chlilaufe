import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { createPhoneCode, redeemInviteCode } from "@/core/pairing";
import { hasSubscription, parseSubscription, pushTo, saveSubscription } from "@/core/push";
import { IP, logIn, newDb, settings, setUpPair } from "./helpers";

const keys = { p256dh: Buffer.alloc(65, 4).toString("base64url"), auth: Buffer.alloc(16, 1).toString("base64url") };
const sub = (id: string) => ({ endpoint: `https://web.push.apple.com/${id}`, keys });
const message = { title: "ChliLaufe", body: "Hi", url: "/" };

let db: ReturnType<typeof newDb>;
beforeEach(() => {
  db = newDb();
});
afterEach(() => vi.restoreAllMocks());

it("sends to the right person", async () => {
  const { first, second } = setUpPair(db);
  saveSubscription(db, first.viewer(), sub("anna"));
  saveSubscription(db, second.viewer(), sub("ben"));
  const send = vi.fn().mockResolvedValue({});
  expect(await pushTo(db, send, second.viewer().personId, message)).toBe("sent");
  expect(send).toHaveBeenCalledExactlyOnceWith(sub("ben"), JSON.stringify(message));
});

it("keeps one subscription per person, and one person per phone", () => {
  const { first, second } = setUpPair(db);
  saveSubscription(db, first.viewer(), sub("old"));
  saveSubscription(db, first.viewer(), sub("new"));
  expect(hasSubscription(db, first.viewer(), sub("old").endpoint)).toBe(false);
  expect(hasSubscription(db, first.viewer(), sub("new").endpoint)).toBe(true);
  expect(hasSubscription(db, second.viewer(), sub("new").endpoint)).toBe(false);
  saveSubscription(db, second.viewer(), sub("new"));
  expect(hasSubscription(db, first.viewer(), sub("new").endpoint)).toBe(false);
});

it.each([404, 410])("removes a subscription after HTTP %i", async (statusCode) => {
  const { personId } = setUpPair(db).first.viewer();
  saveSubscription(db, { personId } as never, sub("anna"));
  const send = vi.fn().mockRejectedValue({ statusCode });
  expect(await pushTo(db, send, personId, message)).toBe("gone");
  expect(await pushTo(db, send, personId, message)).toBe("no-subscription");
});

it("keeps the subscription after other errors", async () => {
  vi.spyOn(console, "error").mockImplementation(() => {});
  const { first } = setUpPair(db);
  saveSubscription(db, first.viewer(), sub("anna"));
  const send = vi.fn().mockRejectedValue({ statusCode: 500 });
  expect(await pushTo(db, send, first.viewer().personId, message)).toBe("failed");
  expect(hasSubscription(db, first.viewer(), sub("anna").endpoint)).toBe(true);
});

it("stops pushes to the old phone when a new one is paired", async () => {
  const { personId } = (() => {
    const viewer = setUpPair(db).first.viewer();
    saveSubscription(db, viewer, sub("old-phone"));
    return viewer;
  })();
  const { code } = createPhoneCode(db, settings.appSecret, personId)!;
  logIn(db, redeemInviteCode(db, settings, IP, code, null));
  expect(await pushTo(db, vi.fn(), personId, message)).toBe("no-subscription");
});

it("accepts only real push services", () => {
  expect(parseSubscription(sub("x"))).toEqual(sub("x"));
  expect(parseSubscription({ endpoint: "https://fcm.googleapis.com/fcm/send/x", keys })).not.toBeNull();
  for (const endpoint of [
    "http://web.push.apple.com/x",
    "https://web.push.apple.com:8443/x",
    "https://web.push.apple.com.evil.example/x",
    "https://evilpush.apple.com/x",
    "https://127.0.0.1/x",
    "nonsense",
  ]) {
    expect(parseSubscription({ endpoint, keys }), endpoint).toBeNull();
  }
  expect(parseSubscription({ endpoint: sub("x").endpoint })).toBeNull();
  expect(parseSubscription({ endpoint: sub("x").endpoint, keys: { ...keys, auth: "x" } })).toBeNull();
  expect(parseSubscription(null)).toBeNull();
});
