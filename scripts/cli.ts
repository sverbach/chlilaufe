import { randomBytes } from "node:crypto";
import fs from "node:fs";
import * as webPush from "web-push";
import { getConfig } from "@/core/config";
import { newInviteCode } from "@/core/codes";
import { createPhoneCode } from "@/core/pairing";
import { getDb } from "@/db";
import { people } from "@/db/schema";

function pairingCode(id: string | undefined) {
  const db = getDb();
  if (!id) {
    const everyone = db.select().from(people).all();
    if (!everyone.length) return console.log("Nobody has set up the app yet. Use the setup code from .env.");
    console.log("Who needs a new pairing code?\n");
    for (const person of everyone) console.log(`  ${person.id}  ${person.name} (couple ${person.coupleId})`);
    console.log("\nRun it again with the number at the end, for example: npm run pairing-code 1");
    return;
  }
  const result = /^\d+$/.test(id) ? createPhoneCode(db, getConfig().appSecret, Number(id)) : null;
  if (!result) throw new Error(`There is no person with number ${id}. Run it without a number to see the list.`);
  console.log(`Pairing code for ${result.name}: ${result.code}`);
  console.log("Open the app, tap “Join with an invite code” and type it in.");
  console.log("It works once, for 24 hours. The old phone stays logged in until it is used.");
}

function generateSecrets() {
  const vapid = webPush.generateVAPIDKeys();
  console.log(`APP_SECRET=${randomBytes(32).toString("base64url")}`);
  console.log(`SETUP_CODE=${newInviteCode()}-${newInviteCode()}`);
  console.log(`VAPID_PUBLIC_KEY=${vapid.publicKey}`);
  console.log(`VAPID_PRIVATE_KEY=${vapid.privateKey}`);
}

// In Docker, Compose has already set the variables and there is no file.
if (fs.existsSync(".env")) process.loadEnvFile();

const [command, argument] = process.argv.slice(2);
try {
  if (command === "pairing-code") pairingCode(argument);
  else if (command === "generate-secrets") generateSecrets();
  else throw new Error("Commands: pairing-code, generate-secrets");
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
}
