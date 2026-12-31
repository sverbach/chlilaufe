import { and, eq, or } from "drizzle-orm";
import * as webPush from "web-push";
import type { Db } from "@/db";
import { pushSubscriptions } from "@/db/schema";
import type { Config } from "./config";
import type { Viewer } from "./sessions";

export type PushMessage = { title: string; body: string; url: string };
export type Subscription = { endpoint: string; keys: { p256dh: string; auth: string } };
export type PushResult = "sent" | "no-subscription" | "gone" | "failed";
type Send = (subscription: Subscription, payload: string) => Promise<unknown>;

/** The server posts to this address, so only real push services are accepted. */
const PUSH_HOSTS = [
  /^([a-z0-9-]+\.)*push\.apple\.com$/,
  /^fcm\.googleapis\.com$/,
  /^([a-z0-9-]+\.)*push\.services\.mozilla\.com$/,
  /^([a-z0-9-]+\.)*notify\.windows\.com$/,
];

export function parseSubscription(input: unknown): Subscription | null {
  const { endpoint, keys } = (input ?? {}) as Partial<Subscription>;
  if (typeof endpoint !== "string" || endpoint.length > 2000) return null;
  const { p256dh, auth } = keys ?? {};
  if (typeof p256dh !== "string" || typeof auth !== "string") return null;
  if (Buffer.from(p256dh, "base64url").length !== 65 || Buffer.from(auth, "base64url").length !== 16) return null;
  let url: URL;
  try {
    url = new URL(endpoint);
  } catch {
    return null;
  }
  if (url.protocol !== "https:" || url.port || !PUSH_HOSTS.some((host) => host.test(url.hostname))) return null;
  return { endpoint, keys: { p256dh, auth } };
}

/** Replaces the person's previous subscription. */
export function saveSubscription(db: Db, viewer: Viewer, { endpoint, keys }: Subscription) {
  db.transaction((tx) => {
    tx.delete(pushSubscriptions)
      .where(or(eq(pushSubscriptions.personId, viewer.personId), eq(pushSubscriptions.endpoint, endpoint)))
      .run();
    tx.insert(pushSubscriptions).values({ personId: viewer.personId, endpoint, keys }).run();
  });
}

export function hasSubscription(db: Db, viewer: Viewer, endpoint: string): boolean {
  const match = and(eq(pushSubscriptions.personId, viewer.personId), eq(pushSubscriptions.endpoint, endpoint));
  return !!db.select().from(pushSubscriptions).where(match).get();
}

export function webPushSender(vapidDetails: Config["vapid"]): Send {
  return (subscription, payload) =>
    webPush.sendNotification(subscription, payload, {
      vapidDetails,
      TTL: 24 * 60 * 60,
      urgency: "high",
      timeout: 10_000,
    });
}

export async function pushTo(db: Db, send: Send, personId: number, message: PushMessage): Promise<PushResult> {
  const subscription = db.select().from(pushSubscriptions).where(eq(pushSubscriptions.personId, personId)).get();
  if (!subscription) return "no-subscription";
  try {
    await send({ endpoint: subscription.endpoint, keys: subscription.keys }, JSON.stringify(message));
    return "sent";
  } catch (error) {
    const { statusCode, body } = error as { statusCode?: number; body?: string };
    if (statusCode === 404 || statusCode === 410) {
      // By endpoint, because a new subscription may have been saved in the meantime.
      db.delete(pushSubscriptions).where(eq(pushSubscriptions.endpoint, subscription.endpoint)).run();
      return "gone";
    }
    console.error(`Push failed (${statusCode ?? (error as Error).message}) ${body ?? ""}`.trim());
    return "failed";
  }
}
