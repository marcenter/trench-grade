# 4 C's Check-In

After a game or training session, each player rates themselves and the team out of 10 on **Compete, Communicate, Care and Consistency**. Coaches add their own ratings, the app flags the gaps, and everything is saved to a Google Sheet that both coaches share.

## Recording (Coach › Record)

1. Start a session (Game or Training plus a name), or pick an existing one.
2. Call out the player's name on screen. Ask: "Out of 10, how did *you* do, and how did *the team* do?" Tap **Me** and **Team** for each C.
3. If a player gives themselves a 9 or 10, the app reminds you to ask what they did to earn it. Proof and "next time" notes are optional.
4. Tap **Save & next player**. It jumps to the next player who hasn't been recorded, and the chips at the top show who's done. Saving happens in the background, and if the signal drops, scores wait on the phone and send later.

## Reviewing (Coach › Review / Players)

- Enter your own 1–10s per player and for the team.
- **Reality check** (red): the player's self average is 2.5+ above yours. **Selling short** (green): 2.5+ below.
- **"You won, but…"**: the result was a W and players rated the team 2+ points higher than you did.
- **Talking points**: who to talk to, and the team's weakest C as a focus for next session.
- **Players**: each player's averages, self vs coach per session, and their "next time" goals.

## Setup: Google Sheet + shared link (about 5 minutes, easiest on a computer)

1. Open the Google Sheet **"4 C's Check-In Results"** in your Drive (or any new Sheet).
2. **Extensions › Apps Script**. Delete the starter code and paste all of [`Code.gs`](https://raw.githubusercontent.com/marcenter/trench-grade/claude/sharp-knuth-lie75n/four-cs/Code.gs). Click **Save**.
3. **Deploy › New deployment**. Click the gear and choose **Web app**. Set *Execute as:* **Me** and *Who has access:* **Anyone**. Click **Deploy**.
4. Google asks you to authorize. Choose your account. If you see "Google hasn't verified this app", click **Advanced › Go to … (unsafe)**. That's normal for your own script. Then **Allow**.
5. Copy the **Web app URL** (ends in `/exec`). That's the app. Open it on your phone, add it to your home screen, and text it to Nathaniel.
6. In the app: **Setup › Roster**, paste your players, one per line.

The Sheet gets a **Scores** tab with one readable row per player per session (Me, Team and Coach scores, averages, gap and notes), plus a **log** tab the app uses. Don't edit the log tab.

The app page loads from this GitHub branch (`APP_URL` in `Code.gs`), so changes pushed here reach both coaches within about 10 minutes without redeploying. If this branch is merged or renamed, update `APP_URL`.

## Other ways to run it

- **One phone, no Sheet:** open `index.html` from any static host. Scores stay on that phone. A sample team loads the first time; clear it in Setup.
- **Players answering on their own phones:** Setup › "Players filling it in themselves" has a link and a TeamSnap message.

## Privacy

Anyone with the web-app link can open the app and read the scores. Share it only with coaches. The optional coach PIN (Setup) keeps players out of the coach screens if they get hold of the phone. It is not a password for the data. Use first names or nicknames.
