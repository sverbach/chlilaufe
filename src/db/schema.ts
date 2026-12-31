import { index, integer, sqliteTable, text, uniqueIndex } from "drizzle-orm/sqlite-core";

const id = () => integer("id").primaryKey({ autoIncrement: true });
const timestamp = (name: string) => integer(name, { mode: "timestamp_ms" });

export const couples = sqliteTable("couples", {
  id: id(),
  timezone: text("timezone").notNull(),
  createdAt: timestamp("created_at").notNull(),
  /** Empty while the first person is still solo. */
  pairedAt: timestamp("paired_at"),
});

export const people = sqliteTable(
  "people",
  {
    id: id(),
    coupleId: integer("couple_id").notNull().references(() => couples.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
  },
  (t) => [index("people_couple").on(t.coupleId)],
);

export const goals = sqliteTable(
  "goals",
  {
    id: id(),
    personId: integer("person_id").notNull().references(() => people.id, { onDelete: "cascade" }),
    runsPerWeek: integer("runs_per_week").notNull(),
    /** Always a Monday, as YYYY-MM-DD in the couple's time zone. */
    validFrom: text("valid_from").notNull(),
  },
  (t) => [uniqueIndex("goals_person_valid_from").on(t.personId, t.validFrom)],
);

export const sessions = sqliteTable(
  "sessions",
  {
    id: id(),
    personId: integer("person_id").notNull().references(() => people.id, { onDelete: "cascade" }),
    tokenHash: text("token_hash").notNull().unique(),
    expiresAt: timestamp("expires_at").notNull(),
  },
  (t) => [index("sessions_person").on(t.personId)],
);

export const invites = sqliteTable("invites", {
  id: id(),
  coupleId: integer("couple_id").notNull().references(() => couples.id, { onDelete: "cascade" }),
  /** Set when the code gives an existing person a new phone. Empty for a new partner. */
  personId: integer("person_id").references(() => people.id, { onDelete: "cascade" }),
  codeHash: text("code_hash").notNull().unique(),
  expiresAt: timestamp("expires_at").notNull(),
  usedAt: timestamp("used_at"),
});

/** Wrong codes only. Used for rate limiting. */
export const codeAttempts = sqliteTable(
  "code_attempts",
  {
    id: id(),
    ip: text("ip").notNull(),
    attemptedAt: timestamp("attempted_at").notNull(),
  },
  (t) => [index("code_attempts_time").on(t.attemptedAt)],
);

export const pushSubscriptions = sqliteTable("push_subscriptions", {
  id: id(),
  /** Unique because each person has one device. */
  personId: integer("person_id").notNull().unique().references(() => people.id, { onDelete: "cascade" }),
  endpoint: text("endpoint").notNull().unique(),
  keys: text("keys", { mode: "json" }).$type<{ p256dh: string; auth: string }>().notNull(),
});
