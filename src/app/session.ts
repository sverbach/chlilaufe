import "server-only";
import { cookies, headers } from "next/headers";
import { cache } from "react";
import { getConfig } from "@/core/config";
import { findViewer } from "@/core/sessions";
import { getDb } from "@/db";
import { SESSION_COOKIE, sessionCookieOptions } from "@/session-cookie";

export const getViewer = cache(async () => {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  return findViewer(getDb(), token);
});

export async function setSessionCookie(token: string) {
  (await cookies()).set(SESSION_COOKIE, token, sessionCookieOptions(getConfig().secureCookies));
}

/** nginx sets this header. Without it, everyone shares one limit for wrong codes. */
export async function clientIp() {
  return (await headers()).get("x-real-ip") ?? "unknown";
}
