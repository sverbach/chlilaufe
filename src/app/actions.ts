"use server";

import { getConfig } from "@/core/config";
import {
  checkInviteCode,
  checkSetupCode,
  createCouple,
  createPartnerInvite,
  type LoginResult,
  type PairingError,
  type Profile,
  redeemInviteCode,
} from "@/core/pairing";
import { hasSubscription, parseSubscription, pushTo, saveSubscription, webPushSender } from "@/core/push";
import { getDb } from "@/db";
import { clientIp, getViewer, setSessionCookie } from "./session";

// Anyone can call these functions, so each one checks its input and the session itself.

export type CodeKind = "setup" | "invite";
export type StepResult = { next: "profile" | "done" } | { error: PairingError };

async function logIn(result: LoginResult): Promise<StepResult> {
  if (!result.ok) return { error: result.error };
  await setSessionCookie(result.token);
  return { next: "done" };
}

export async function submitCode(kind: CodeKind, code: string): Promise<StepResult> {
  if (await getViewer()) return { next: "done" };
  const ip = await clientIp();
  const check =
    kind === "setup" ? checkSetupCode(getDb(), getConfig(), ip, code) : checkInviteCode(getDb(), getConfig(), ip, code);
  if (!check.ok) return { error: check.error };
  if ("needsProfile" in check && !check.needsProfile) {
    return logIn(redeemInviteCode(getDb(), getConfig(), ip, code, null));
  }
  return { next: "profile" };
}

export async function submitProfile(kind: CodeKind, code: string, profile: Profile): Promise<StepResult> {
  if (await getViewer()) return { next: "done" };
  const redeem = kind === "setup" ? createCouple : redeemInviteCode;
  return logIn(redeem(getDb(), getConfig(), await clientIp(), code, profile));
}

export async function createInvite() {
  const viewer = await getViewer();
  if (!viewer) return null;
  const invite = createPartnerInvite(getDb(), getConfig().appSecret, viewer);
  if (!invite) return null;
  // After the #, so the code never reaches the server or its logs when the link is opened.
  return { ...invite, link: `${getConfig().origin}/invite#${invite.code}` };
}

export async function subscribeToPush(input: unknown): Promise<boolean> {
  const viewer = await getViewer();
  const subscription = parseSubscription(input);
  if (!viewer || !subscription) return false;
  saveSubscription(getDb(), viewer, subscription);
  return true;
}

export async function isSubscribed(endpoint: string): Promise<boolean> {
  const viewer = await getViewer();
  return !!viewer && hasSubscription(getDb(), viewer, String(endpoint));
}

const TEST_DELAY = 10_000;

export async function sendTestPush(to: "me" | "partner"): Promise<boolean> {
  const viewer = await getViewer();
  const target = to === "me" ? viewer?.personId : viewer?.partner?.id;
  if (!viewer || !target) return false;
  const body = to === "me" ? "Notifications work on this phone." : `${viewer.name} sent you a test.`;
  // The delay leaves time to close the app.
  setTimeout(() => {
    void pushTo(getDb(), webPushSender(getConfig().vapid), target, { title: "ChliLaufe", body, url: "/" });
  }, TEST_DELAY);
  return true;
}
