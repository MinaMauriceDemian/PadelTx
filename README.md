# Padel Tour

Tournament manager for padel: groups + knockout or Americano, live scores, roles (admin / editor / viewer), WhatsApp sharing, and a community marketplace.
Live site: https://minamauricedemian.github.io/PadelTx/ (GitHub Pages; use this address. The old padeltx.netlify.app address is unreachable from Egypt since June 2026.)

## Files

| File | What it does |
|---|---|
| `index.html` | Page layout only (no logic) |
| `css/styles.css` | All styling: Sporty Bold theme (day + night colors are variables at the end of the file), phone layout |
| `js/theme.js` | Day / night mode switch (remembers each person's choice) |
| `js/config.js` | Firebase settings |
| `js/app.js` | App shell: state, roles, home page (start page for everyone), optional login, account, access requests |
| `js/engine.js` | Tournament rules: groups, round robin, courts & hours, schedule, knockout, best-of, standings, final ranking |
| `js/setup.js` | Setup card: settings, courts editor, teams, team count, style, visibility |
| `js/schedule.js` | Schedule & scores: table (computer), swipeable time slots (phone), +/− buttons, live bar, printing |
| `js/results.js` | Standings, knockout bracket, final ranking |
| `js/share.js` | Share dialog and WhatsApp messages |
| `js/resultcard.js` | Match result image (Feed 1080×1350 / Story 1080×1920) for Instagram and WhatsApp: drawn on a canvas with the Barlow Condensed fonts in `fonts/`, a QR code to the tournament (qrcode-generator 1.4.4 from jsDelivr, checked by hash), an optional winners' photo that stays in the browser (otherwise the two players high-fiving, `img/result-players.jpg`); the share buttons on finished matches and the final |
| `js/dashboard.js` | Organiser overview at the top of Setup, finishing a tournament, the final-ranking image |
| `js/chat.js` | Tournament chat |
| `js/market.js` | Marketplace: partner search, used gear, coaches & lessons, donation gifts |
| `js/americano.js` | Americano style: rotating partners (no repeats), points-per-match scoring, leaderboard; takes over the shared screens only for Americano and Mexicano tournaments. Mexicano: each round after the first is drawn from the leaderboard (1st & 3rd vs 2nd & 4th per court) |
| `js/players.js` | Players on teams: up to two per team, a linked profile or a guest name |
| `js/register.js` | Registration: players sign up themselves (a whole team, or one player for Americano), invite links for partners, the organiser's Registrations tab |
| `js/friendly.js` | Friendly matches outside tournaments: logged by one player, confirmed by an opponent, then counted on all four profiles |
| `js/gym.js` | Training: gym plans, workouts, exercise library and progress |
| `js/matchcard.js` | "Share a result" page: anyone types a match and gets the result image (uses `js/resultcard.js`) |
| `js/profile.js` | Player profile (created automatically at sign-in): level (self-reported, 0–7 with a level guide), progression, matches, statistics, preferences, partners & opponents, clubs |
| `js/follow.js` | Follow a team or player: highlights their matches and shows their next match |
| `js/info.js` | About & contact and Privacy texts (contact details come from `SITE_CONTACT` in `js/config.js`) |
| `js/main.js` | Starts the app |
| `js/cloud.js` | Firebase login and live database sync |
| `firestore.rules` | Database security rules (paste into Firebase → Firestore → Rules) |
| `fonts/` | Barlow Condensed (SIL Open Font License, see `fonts/OFL.txt`) for the result image |
| `tests/run.js` | Automated tests |
| `tests/vendor/` | Copy of qrcode-generator 1.4.4 (MIT), the same file the site loads, so the QR test runs offline |

The scripts are loaded in the order listed in `index.html`; they share functions with each other, so keep that order.

## Run the tests

Needs Node.js 18 or newer.

```
npm install
npm test
```

The tests load the site in a simulated browser (Local mode, no Firebase) and play complete tournaments for 4–16 teams,
check courts and hours, best-of settings, the phone view, the live marker and WhatsApp messages.

## Deploy

GitHub Pages publishes the repository as it is (no build step). Every commit to `main` updates the live site within about a minute. Browsers keep the CSS and JavaScript files for up to 10 minutes, so `index.html` loads them with a version number (`?v=20261105`): change it (for example to today's date) whenever you deploy changed CSS or JavaScript, so every visitor gets the new files together. The repository must stay public for GitHub Pages on the free plan.


## License

Copyright © 2026 Mina Maurice Demian. All rights reserved. This is proprietary software: no part of it may be copied, modified or reused without written permission. See [LICENSE](LICENSE).
