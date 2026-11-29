# 4 C's Check-In

Players rate themselves and the team out of 10 on **Compete, Communicate, Care and Consistency** after a game or training session. Coaches add their own ratings and the app flags the gaps.

## How it works

**Player screen** (`#player`, the default)
- Tap your name, then rate **Me** and **Our team** from 1 to 10 for each C. Each number shows what it means (for example, 8–9 = "Nearly every moment").
- A 9 or 10 in any C means you must write down something you actually did. This is the main guard against "played badly, rated myself a 10".
- Every player writes one thing they'll do differently next time.

**Coach screen** (`#coach`, behind a PIN)
- **Session review:** players' self and team averages next to your team rating, a per-player card where you enter your own 1–10s, and private notes.
  - **Reality check** chip: self average is 2.5 or more above yours.
  - **Selling short** chip: 2.5 or more below yours.
  - **"You won, but…"** banner: the result was a W and players rated the team 2+ points higher than you did.
  - **Talking points:** who to talk to, and the team's weakest C as a focus for next session.
- **Players:** each player's self and coach averages and their "next time" goals across sessions.
- **Setup:** add/open/close sessions, roster, the player link and TeamSnap message, CSV export.

## Two ways to collect answers

1. **One phone (no setup).** Open the page and pass your phone around before training. Answers stay on that phone. A sample team loads the first time; clear it in Coach › Setup.
2. **Every player's own phone (Google Sheet, about 5 minutes):**
   1. Create a new Google Sheet. Go to **Extensions › Apps Script**, replace the code with `apps-script.gs`, and save.
   2. **Deploy › New deployment › Web app.** Set *Execute as: Me* and *Who has access: Anyone*. Deploy, approve, and copy the `/exec` URL.
   3. In the app go to **Coach › Setup › Google Sheet connection**, paste the URL, then tap **Connect**. (Or put it in `CONFIG.api` at the top of `index.html` so every link uses it.)
   4. Tap **Copy TeamSnap message** and post it. The link includes the sheet URL.

## Hosting

`index.html` is a single static file. Host it with GitHub Pages (Settings › Pages › deploy from this branch) at `…/four-cs/`, or with any static host.

## Privacy note

The coach PIN only keeps players out of the coach screens on a shared phone. Anyone with the Apps Script URL can read the answers, so share the link only with your team. Use first names or nicknames in the roster.
