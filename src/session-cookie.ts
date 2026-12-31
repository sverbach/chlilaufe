import { SESSION_DAYS } from "@/core/session-days";

export const SESSION_COOKIE = "chlilaufe_session";

export const sessionCookieOptions = (secure: boolean) => ({
  httpOnly: true,
  secure,
  sameSite: "lax" as const,
  path: "/",
  maxAge: SESSION_DAYS * 24 * 60 * 60,
});
