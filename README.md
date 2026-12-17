# Catch 40

A phone-first darts checkout trainer. Finish every number from 61 to 100 with six darts each:

| Darts to check out | Points |
|---|---|
| 2 | 3 |
| 3 | 2 |
| 4–6 | 1 |
| Not finished | 0 |

The maximum is 120. Tap how many darts each finish took. The game saves itself as you go, and at the end you choose whether to save the score, and whether to post it to the world leaderboard.

In Safari, tap Share → **Add to Home Screen** to play full-screen. It also works offline.

Plain HTML, CSS and JavaScript with no build step, hosted on GitHub Pages.

## World leaderboard

`worker/` is a Cloudflare Worker with a D1 database (`catch40-scores`). The server recalculates every score from the 40 results, ignores repeat posts of the same game and limits how often one address can post. Deploy with `npx wrangler deploy` from `worker/`.
