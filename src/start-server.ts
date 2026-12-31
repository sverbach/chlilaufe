import { getDb } from "@/db";

// Runs once when the server starts, so a wrong setting stops it right away.
try {
  getDb();
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
}
