# ChliLaufe wireframes

Low-fidelity screens for version 1, and the starting point for the high-fidelity design. Open `index.html` in a browser to see all of them, or `overview.png` for a picture. Start at `Home.html` to click through.

`specs.md` in the repo root is the source of truth. If a wireframe disagrees with it, the spec wins.

## Screens

| File | Screen | Spec section |
|---|---|---|
| `Welcome.html` | First start | 7, 8 |
| `EnterCode.html` | Setup code; invite and recovery codes use the same screen | 7 |
| `Profile.html` | Name and weekly goal | 3, 7 |
| `Finish.html` | Recovery code, enable notifications | 6, 7 |
| `HomeSolo.html` | Home before a partner joins, with the "Notifications are off" card | 3, 6 |
| `Invite.html` | Invite code and link | 7 |
| `InvitePage.html` | What the partner sees when opening the link in Safari | 7 |
| `Home.html` | Home for a couple | 8 |
| `LogSheet.html` | Sheet after tapping "I ran!" | 3 |
| `HomeLogged.html` | Home once today has a run | 3 |
| `History.html` | Runs by week, for either person | 3, 8 |
| `Rewards.html` | Reward menu | 5 |
| `EditMenu.html` | Editing the reward menu | 5 |
| `Owed.html` | Owed, recently paid, history | 5 |
| `Settings.html` | Settings | 8 |

## Brief for the high-fidelity design

### Keep

- What each screen contains, and the flows between screens.
- Logging a run takes one tap. "I ran!" is the most prominent thing on Home.
- No guilt: a missed or unreachable goal is never shown as a failure, so no red bars or broken streaks.
- iPhone first, 390 x 844. The app runs from the Home Screen, so leave room for the safe areas at the top and bottom.
- Touch targets of at least 44 px and text contrast of at least 4.5:1.
- English copy.

### Open to change

- Colours, typography, icons, spacing, layout and illustration. The grey, blue and Inter are placeholders, not a brand.
- Navigation. Four bottom tabs plus a Settings link is only a proposal.
- Wording, as long as the meaning stays the same.

### States without a wireframe

- "Cheered ✓" after cheering
- No connection: "Not saved, try again"
- Editing or deleting a run
- Joker week active, and undoing it
- Redeeming blocked because the partner already owes 5 rewards
- Negative point balance
- Empty states: no runs, no partner run yet, nothing owed
- Notifications denied, with instructions for iPhone Settings
- Wrong, expired or used code, and too many attempts
- App icon

### Undecided

- Whether redeeming asks for confirmation. It notifies the partner immediately but can be cancelled.

### Output

- Put the results in `docs/design/` and leave this folder and the app code alone, so design and coding can happen in parallel.
- The app uses Next.js and Tailwind. Include the colours, type sizes, spacing and radii as a list of named tokens, so they can go into the Tailwind theme.

Names, runs and points in the wireframes are sample data. The pages load the Inter font from Google Fonts; the app itself doesn't have to.
