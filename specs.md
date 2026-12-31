# ChliLaufe: spec

Status: draft 3, 2026-12-31. Ready for the POC.

Name: **ChliLaufe** in the app and on the Home Screen, `chlilaufe` for the repo and Docker image.

Address: `https://chlilaufe.nvier.ch`

Licence: AGPL-3.0

## 1. Idea

A small web app for a couple who don't live together and want to run more. Each person sets a weekly goal and logs runs with one tap. The partner gets notified, runs earn points, and points buy rewards that the *partner* delivers, such as a back massage.

Motivation comes from each other, not from badges.

It also works solo as a plain run tracker, without points or rewards, until a partner joins.

### Principles

- **Low effort:** logging a run takes one tap.
- **No guilt:** missing a goal has no penalty beyond losing the bonus.
- **Fair at any fitness level:** runs count, not distance or pace. Each person has their own goal.
- **Few notifications:** nudge only when it matters.
- **Private:** no public profiles or couple listings.

### Audience

Built for one couple first. The code will be public on GitHub so others can host it themselves.

## 2. Scope

### Version 1

- Pairing two phones without passwords
- Solo mode until the partner joins
- One-tap run log, optional distance with quick picks
- Run history
- Weekly goal per person, progress side by side
- Push when the partner runs, with a cheer back
- "Today's the day" nudge
- Points, editable reward menu, owed/paid list
- One joker week per month

### Version 2

- Virtual run to each other: combined km fill the distance between the two homes, and each arrival unlocks a big reward
- Team goal: a bigger reward when both hit their goal
- Strava sync through the server
- Deleting a couple in the app

### Not planned

- App store release
- Apple Health or Health Connect (a PWA can't read them)
- Email, password or social login
- Full offline mode
- Merging two solo histories

## 3. Runs and goals

### Logging

- Tapping "I ran!" saves a run for today immediately. A sheet then offers:
  - the person's own last three *different* distances, newest first; one tap saves it
  - a field for another distance
  - "It was yesterday"
  - "Undo"
- Nothing in the sheet is required or preselected. Ignoring it logs a run for today without a distance.
- Distances are 0.1 to 200 km. Both comma and dot work as decimal separator.
- Once today has a run, the button changes to "Ran today ✓", with "Log another run" as a smaller action.
- A run can be logged for today or yesterday, also across a week boundary. Sunday's run logged on Monday counts for last week and can still earn its bonus.
- Without a connection, the app shows "Not saved, try again". Nothing is queued. Retrying must never create a duplicate run.

### Editing and deleting

- The owner can change the distance of a run or delete it, only while it is dated today or yesterday. Older runs are locked.
- The date can only be changed with "It was yesterday" in the sheet right after logging. Otherwise, delete and log again.
- Editing sends no push.
- Points and bonuses that depended on a deleted run disappear with it. The balance may go negative.

### Weeks and goals

- The week runs from Monday to Sunday, in the couple's time zone (default `Europe/Zurich`). There is one time zone per couple, which also applies to nudge times.
- Each person sets their own goal, 1 to 7 runs per week.
- The goal counts **days with a run**. A second run on the same day doesn't count towards it.
- The first goal is chosen during setup (2 is prefilled) and applies immediately. Later changes take effect the following Monday.

### Solo mode

- Before a partner joins, a person has run logging, history, a weekly goal, progress and nudges.
- Points, rewards, the owed list, the joker and cheers are hidden. An "Invite your partner" card takes their place and creates a new code whenever needed.
- There is no time limit.

### Joker week

- Each person can use one joker per calendar month, for illness, holidays or stress.
- It covers the current week, turns off nudges for that person and gives no goal bonus. Runs still earn points.
- The month is the one in which the week's Monday falls.
- It can't be used once that week's goal is reached.
- It can be undone until the week ends. The month's joker is returned, bonus and nudges are active again, and runs already logged that week count.

## 4. Points

| Event | Points |
|---|---|
| First run of a day | +2 |
| Second run of the same day | +1 |
| Third and later runs of the same day | 0 |
| Weekly goal reached | +4, once per week |
| Reward redeemed | minus its price |
| Redemption cancelled | price returned |

- The bonus is given as soon as the goal is reached.
- Points never expire.
- Missing a goal costs nothing.
- Example: 3 runs on 3 days with a goal of 3 gives 10 points.

### When points start

- Points count for both people from the Monday of the week in which they pair.
- Runs already logged in that week earn points and count towards the bonus. Older solo runs never earn points.

### Calculation

- Run points and bonuses are calculated from runs, goals, jokers and the pairing date, never stored. Only redemptions are stored.
- Balance = run points + bonuses - prices of redemptions that aren't cancelled.
- If two runs share a day and one is deleted, the remaining one counts as the first.
- If the rules ever change, version them by date so old balances stay the same.

## 5. Rewards

The person who ran earns the points. The partner "pays" by delivering the reward.

### Starter menu

| Reward | Points |
|---|---|
| Pick the movie | 6 |
| Partner makes breakfast | 10 |
| Back massage, 20 min | 12 |
| Home-cooked dinner | 16 |
| Partner does your chore | 16 |
| Date night, you choose | 30 |

- Rewards can be added, edited and removed.
- Prices are whole numbers from 1 to 100.
- There is one shared menu per couple, and both can edit it. The last save wins. Edits send no push.
- Redeemed rewards keep the name and price they had at that moment, even if the menu changes.

### Flow

`owed -> paid`, or `owed -> cancelled`

1. A person redeems a reward. Points are deducted, and the partner gets a push.
2. It appears on the owed list straight away.
3. **Either** person can mark it as paid. The other one gets a push.
4. **Either** person can undo "paid" within 7 days, which returns it to owed. Undo sends no push.

- Redeeming needs enough points.
- While a reward is owed, the person who redeemed it can cancel it and gets the points back. No push is sent.
- The person who owes it can't decline it in the app. Talk about it, and the other one cancels.
- A person can owe at most 5 rewards. At the limit, the partner can't redeem another until one is paid or cancelled, and the app says why. No points are deducted.
- Undoing a "paid" always works, even if it briefly brings the list above 5.
- Paid rewards stay visible for 7 days, then move to a collapsed "History" section on the same screen.

## 6. Notifications

| Trigger | Sent to | Example |
|---|---|---|
| Partner logs a run | Partner | "Anna just ran 4 km" |
| Partner logs yesterday's run | Partner | "Anna ran yesterday (4 km)" |
| Cheer | The runner | "Ben cheers for you!" |
| Nudge | The person with runs left | "2 runs left, 2 days left. Today's the day!" |
| Reward redeemed | The one who owes it | "You owe Anna a back massage" |
| Marked as paid | The other person | "Back massage marked as paid. Not right? Undo" |

### Run push

- The push is sent about 60 seconds after the run is logged, so it can include the distance. A run undone in that time sends nothing.
- The run itself is visible to the partner in the app immediately.
- Pending pushes are stored in the database and survive a server restart.
- Every run sends a push, including those that earn no points.

### Cheers

- One cheer per run, from the partner only. The button then shows "Cheered ✓".

### Nudge rule

Checked once a day per person. Send only if all are true:

- runs left is at least 1
- no run today
- runs left = days left in the week, including today
- no joker this week

If runs left is higher than days left, the goal is out of reach, so send nothing.

- Default time is 16:00, adjustable per person.
- At most one nudge per person per day, even if the server restarts.
- If the server was down at the nudge time, send it late, but only before 20:00 the same day and if the rule still holds. With a nudge time of 20:00 or later, a missed nudge is skipped.

### Notifications off

If permission is declined or the subscription stops working, the app keeps working. Home shows a small "Notifications are off" card with an "Enable" button, or instructions for iPhone Settings if permission was denied. The partner isn't told.

### Platform limits

- iPhone needs iOS 16.4 or later **and** the app on the Home Screen. Both of our iPhones meet the version.
- Permission must be requested from a tap, so show an "Enable notifications" button.
- Every push must show a notification. Silent pushes are not an option on iPhone.
- Don't rely on buttons inside notifications. Tapping one opens the right screen, where cheer or undo is one tap.
- Remove subscriptions the push service reports as gone (HTTP 404 or 410).

## 7. Pairing and login

No passwords or emails. Each phone is paired once and then stays logged in.

### First setup

1. Person A installs the app on their Home Screen and opens it.
2. A enters the setup code from the server's `.env`, so a stranger can't claim a new server first.
3. A enters a name and a weekly goal. The app shows A's recovery code (from milestone 4).
4. A can use the app solo from here on.

### Partner joins

1. A taps "Invite your partner". The app says that the partner will see A's full run history, then shows an invite link and a short code.
2. B opens the link, which explains how to install the app and shows the code.
3. B installs the app, opens it and types the code.
4. B enters a name and a weekly goal, and gets their own recovery code to save (from milestone 4).

The typed code is essential: on iPhone, the Home Screen app doesn't share storage with Safari, so pairing in Safari would not carry over.

On a server with several couples, someone who already runs solo can join with a code but starts fresh. The app warns first that their solo history won't come along.

### New or lost phone

- **Re-invite:** the partner creates a new code. Using it logs out the old phone.
- **Recovery code:** each person has one, in case both lose access. It is replaced after use.
- **Command line:** the server admin can issue a new pairing code for a person. This is the only way back in during the POC, before milestone 4.

### Security rules

- Invite codes work once and expire after 24 hours.
- The invite link carries the code after a `#`, so opening it never sends the code to the server or its logs. The page can't name the person who sent the invite.
- Opening the invite link must not use up the code, because chat apps open links for previews. Only submitting it in the app does.
- Setup, invite and recovery codes: at most 10 wrong attempts per hour per IP address, and 100 per hour across the server. nginx must pass on the real client IP.
- Invite codes have at least 8 random characters, without lookalikes such as O and 0. Recovery codes are longer.
- Store only hashes of session tokens and codes. Short codes use a keyed hash (HMAC) with a server secret.
- Session cookie: `HttpOnly`, `Secure`, `SameSite=Lax`, valid for 1 year and renewed on use.
- Every query is limited to the couple of the logged-in person. The couple ID comes from the session, never from the request.
- One device per person. Pairing a new one logs out the old one.
- Default is one couple per server. A setting allows more.

Custom code rather than an auth library: Better Auth has related plugins but not this pairing flow. Use Node's built-in crypto. Reconsider if email or Google login is ever needed.

### Leaving

Version 1 has no delete function in the app. A documented command deletes a couple and all its data: `docker compose exec app npm run delete-couple`.

## 8. Screens

1. **Welcome:** enter setup code, enter invite code, or recover access. Install instructions if not yet installed.
2. **Home:** big "I ran!" button, both weekly progress bars, both point balances, latest partner run with a cheer button. Solo: own progress and the invite card.
3. **History:** runs grouped by week, with date and distance. Each person can see both histories in full, including runs from before pairing. Edit and delete for own runs from today or yesterday. No charts or statistics.
4. **Rewards:** menu with prices, redeem, edit.
5. **Owed list:** what I owe, what I'm owed, mark as paid, undo, cancel, collapsed history.
6. **Settings:** name, goal, nudge time, notifications, joker, re-invite partner, new recovery code.

Mobile first. English only at first.

## 9. Technology

| Part | Choice |
|---|---|
| Framework | Next.js (App Router), TypeScript |
| Styling | Tailwind |
| Database | SQLite with Drizzle |
| Push | `web-push` with VAPID keys |
| Service worker | Small and hand-written, push only |
| Scheduler | Starts with the server, in the same process |
| Deployment | Docker Compose, `output: "standalone"`, one container |
| HTTPS | Existing nginx as reverse proxy, with its Let's Encrypt certificate |

### Things to get right

- **Certificate:** nginx already uses a Let's Encrypt certificate, which iPhones trust. Make sure it covers `chlilaufe.nvier.ch` and renews automatically.
- **Network:** the server is reachable from the internet, so both phones work from anywhere. It also needs outgoing HTTPS access to Apple's push service (`web.push.apple.com`).
- **VAPID public key:** the browser fetches it from the server at runtime. Don't use a `NEXT_PUBLIC_` variable, because that is fixed at build time and would break a shared Docker image.
- **Database:** must live on a Docker volume, or updates delete all data.
- **Backup:** include a backup command. No automatic backups in the app; hosts take care of scheduling.
- **One instance only:** SQLite and the in-process scheduler both assume it.
- **Clock:** all code reads the current time through one replaceable clock, so time rules can be tested.
- **Nudge test trigger:** an endpoint runs the nudge check for a given date, to verify it on real phones. Off unless `ENABLE_DEV_TOOLS` is set.
- **Secrets:** only in `.env`, which is in `.gitignore`. Provide `.env.example`.

### Environment variables

| Name | Purpose |
|---|---|
| `APP_URL` | Public address, used in invite links. Ours: `https://chlilaufe.nvier.ch` |
| `APP_SECRET` | Key for hashing short codes |
| `SETUP_CODE` | Needed to create a couple |
| `ALLOW_MULTIPLE_COUPLES` | Default `false` |
| `VAPID_PUBLIC_KEY` | Sent to browsers |
| `VAPID_PRIVATE_KEY` | Secret, signs notifications |
| `VAPID_SUBJECT` | Contact address for push services, `mailto:` or URL |
| `DATABASE_PATH` | SQLite file on the volume |
| `DEFAULT_TIMEZONE` | Default `Europe/Zurich` |
| `ENABLE_DEV_TOOLS` | Default `false`. Turns on the nudge test trigger |

## 10. Data model (draft)

| Table | Main fields |
|---|---|
| `couples` | id, timezone, created_at, paired_at (empty while solo) |
| `people` | id, couple_id, name, nudge_time, recovery_code_hash |
| `goals` | id, person_id, runs_per_week, valid_from (a Monday) |
| `sessions` | id, person_id, token_hash, expires_at |
| `invites` | id, couple_id, person_id (set for a re-invite), code_hash, expires_at, used_at |
| `code_attempts` | id, ip, attempted_at |
| `push_subscriptions` | id, person_id, endpoint, keys |
| `runs` | id, person_id, request_id (unique, stops duplicates on retry), run_date, distance_km, created_at, notify_at, notified_at |
| `cheers` | id, run_id (unique), from_person_id, created_at |
| `jokers` | id, person_id, week_start |
| `rewards` | id, couple_id, title, price, archived |
| `redemptions` | id, couple_id, redeemed_by, title, price, status (owed, paid, cancelled), created_at, paid_at, paid_marked_by, cancelled_at |
| `nudges` | person_id, date (unique together) |

Points have no table of their own. See "Calculation" in section 4.

## 11. Build order

Riskiest part first. Milestones 1 to 3 make up the suggested POC.

1. **Pairing and push:** Docker setup, HTTPS, pairing, test notification, command to issue a new pairing code.
   Done when both real phones are paired and receive a push while the app is closed.
2. **Runs and goals:** log, quick-pick distances, history, progress, solo mode, partner push, cheer, nudge.
   Done when a run on one phone notifies the other, and the nudge fires on the right day only.
3. **Points and rewards:** points, starter menu, redeem, owed, cancel, paid, undo.
   Done when a massage can be earned, redeemed, paid and undone.
4. **Finish version 1:** menu editing, joker weeks, re-invite, recovery codes, backup and delete commands, README. The `LICENSE` file is already in the repo.

The README covers setup, the nginx setting for the client IP, backup and restore, and deleting a couple.

### Tests that matter

- Couple A can't read or change anything of couple B.
- Codes fail when used twice, expired or guessed too often.
- Nudge rule for every weekday, including unreachable goals, two runs on one day and a late server start.
- Week boundaries on Sunday/Monday and at clock changes.
- Redeeming is blocked at 5 owed rewards and works again after one is paid or cancelled.
- The goal bonus is given only once per week, also after deleting and re-adding a run.
- Points for one, two and three runs on a day, also after deleting the first.
- Points start on the Monday of the pairing week, and older solo runs earn nothing.
- Using and undoing a joker changes the bonus correctly.
- A run undone within 60 seconds sends no push, and a restart in that time doesn't lose or repeat one.
- Retrying a failed log creates only one run.

## 12. Open questions

None at the moment.
