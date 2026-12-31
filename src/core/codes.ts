import { createHash, createHmac, randomBytes, randomInt, timingSafeEqual } from "node:crypto";

/** No 0/O, 1/I/L, so that a code can be read out and typed without mistakes. */
const ALPHABET = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";

export function newInviteCode(): string {
  const chars = Array.from({ length: 8 }, () => ALPHABET[randomInt(ALPHABET.length)]).join("");
  return `${chars.slice(0, 4)}-${chars.slice(4)}`;
}

/** Short codes could be guessed from a plain hash, so they use a server secret. */
export function hashInviteCode(code: string, secret: string): string {
  const normalized = code.toUpperCase().replace(/[^A-Z0-9]/g, "");
  return createHmac("sha256", secret).update(`invite:${normalized}`).digest("hex");
}

export const newSessionToken = () => randomBytes(32).toString("base64url");

/** Session tokens are long and random, so a plain hash is enough. */
export const hashToken = (token: string) => createHash("sha256").update(token).digest("hex");

export function sameText(a: string, b: string): boolean {
  const digest = (text: string) => createHash("sha256").update(text).digest();
  return timingSafeEqual(digest(a), digest(b));
}
