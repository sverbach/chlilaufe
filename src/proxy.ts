import { type NextRequest, NextResponse } from "next/server";
import { SESSION_COOKIE, sessionCookieOptions } from "@/session-cookie";

/**
 * Extends the cookie each time the app is opened. Pages can't set cookies.
 * Only for full page loads: a background request that started before a login
 * could otherwise put the old cookie back.
 */
export function proxy(request: NextRequest) {
  const response = NextResponse.next();
  const token = request.cookies.get(SESSION_COOKIE)?.value;
  if (token && request.method === "GET" && request.headers.get("sec-fetch-dest") === "document") {
    response.cookies.set(SESSION_COOKIE, token, sessionCookieOptions(!!process.env.APP_URL?.startsWith("https:")));
  }
  return response;
}

export const config = { matcher: ["/((?!_next/|.*\\.).*)"] };
