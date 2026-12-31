import { describe, expect, it } from "vitest";
import { newInviteCode } from "@/core/codes";
import { loadConfig } from "@/core/config";
import { localDate, mondayOf } from "@/core/dates";

describe("dates", () => {
  it("uses the couple's time zone, also around clock changes", () => {
    expect(localDate(new Date("2026-12-31T22:59:59Z"), "Europe/Zurich")).toBe("2026-12-31");
    expect(localDate(new Date("2026-12-31T23:00:00Z"), "Europe/Zurich")).toBe("2027-01-01");
    // Clocks change on Sunday 28 March 2027. From then on, midnight is at 22:00 UTC.
    expect(localDate(new Date("2027-03-27T23:00:00Z"), "Europe/Zurich")).toBe("2027-03-28");
    expect(localDate(new Date("2027-03-28T22:00:00Z"), "Europe/Zurich")).toBe("2027-03-29");
  });

  it("finds the Monday of a week", () => {
    expect(mondayOf("2026-12-28")).toBe("2026-12-28");
    expect(mondayOf("2027-01-03")).toBe("2026-12-28");
    expect(mondayOf("2027-01-04")).toBe("2027-01-04");
  });
});

it("creates codes without lookalikes", () => {
  for (let i = 0; i < 200; i++) expect(newInviteCode()).toMatch(/^[2-9A-HJKMNP-Z]{4}-[2-9A-HJKMNP-Z]{4}$/);
});

describe("settings", () => {
  const env = {
    APP_URL: "https://run.example.com/",
    APP_SECRET: "x".repeat(32),
    SETUP_CODE: "12345678",
    VAPID_PUBLIC_KEY: "public",
    VAPID_PRIVATE_KEY: "private",
    VAPID_SUBJECT: "mailto:a@example.com",
  };

  it("have safe defaults", () => {
    expect(loadConfig(env)).toMatchObject({
      origin: "https://run.example.com",
      secureCookies: true,
      allowMultipleCouples: false,
      defaultTimezone: "Europe/Zurich",
    });
  });

  it("list every problem", () => {
    const broken = { ...env, APP_URL: "http://run.example.com", APP_SECRET: "short", SETUP_CODE: "", DEFAULT_TIMEZONE: "Bern" };
    expect(() => loadConfig(broken)).toThrow(/https[^]*APP_SECRET[^]*SETUP_CODE is missing[^]*DEFAULT_TIMEZONE/);
  });
});
