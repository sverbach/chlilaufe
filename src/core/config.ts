export type Config = ReturnType<typeof loadConfig>;

/** Reads and checks the environment. Reports every problem at once. */
export function loadConfig(env: Record<string, string | undefined>) {
  const problems: string[] = [];

  const required = (name: string) => {
    const value = env[name]?.trim() ?? "";
    if (!value) problems.push(`${name} is missing`);
    return value;
  };
  const flag = (name: string) => {
    const value = env[name]?.trim() || "false";
    if (value !== "true" && value !== "false") problems.push(`${name} must be true or false`);
    return value === "true";
  };

  const appUrl = required("APP_URL");
  let origin = "";
  try {
    const url = new URL(appUrl);
    origin = url.origin;
    const local = url.hostname === "localhost" || url.hostname === "127.0.0.1";
    if (url.protocol !== "https:" && !local) problems.push("APP_URL must start with https://");
    if (url.pathname !== "/") problems.push("APP_URL can't contain a path");
  } catch {
    if (appUrl) problems.push("APP_URL is not a valid address");
  }

  const appSecret = required("APP_SECRET");
  if (appSecret && appSecret.length < 32) problems.push("APP_SECRET needs at least 32 characters");

  const setupCode = required("SETUP_CODE");
  if (setupCode && setupCode.length < 8) problems.push("SETUP_CODE needs at least 8 characters");

  const vapidSubject = required("VAPID_SUBJECT");
  if (vapidSubject && !/^(mailto:|https:\/\/)/.test(vapidSubject)) {
    problems.push("VAPID_SUBJECT must start with mailto: or https://");
  }

  const defaultTimezone = env.DEFAULT_TIMEZONE?.trim() || "Europe/Zurich";
  try {
    new Intl.DateTimeFormat("en", { timeZone: defaultTimezone });
  } catch {
    problems.push("DEFAULT_TIMEZONE is not a known time zone");
  }

  const config = {
    origin,
    secureCookies: origin.startsWith("https:"),
    appSecret,
    setupCode,
    allowMultipleCouples: flag("ALLOW_MULTIPLE_COUPLES"),
    vapid: {
      subject: vapidSubject,
      publicKey: required("VAPID_PUBLIC_KEY"),
      privateKey: required("VAPID_PRIVATE_KEY"),
    },
    databasePath: env.DATABASE_PATH?.trim() || "./data/chlilaufe.db",
    defaultTimezone,
  };

  if (problems.length) {
    throw new Error(`Check the settings in .env:\n${problems.map((p) => `- ${p}`).join("\n")}`);
  }
  return config;
}

let cached: Config | undefined;

export const getConfig = () => (cached ??= loadConfig(process.env));
