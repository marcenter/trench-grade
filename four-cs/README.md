# 4 C's Check-In

After a game or training session, each player rates themselves and the team out of 10 on **Compete, Communicate, Care and Consistency**. Coaches add their own ratings, the app flags the gaps, and everything is saved to a Google Sheet.

## Three kinds of link

| Link | Who gets it | What it opens |
|---|---|---|
| **Coach link** (`…/exec?k=…`) | You and the other coach | Everything: Record, Review, Report, Players, Setup |
| **Personal link** (`…/exec?p=…`), one per player | That player's family only | Only that player's check-in and progress report |
| Bare link (`…/exec`) | Nobody | A "this link isn't complete" message |

The Google Sheet's script checks the key on every read and save. A personal link can only read that player's data and can only save that player's answers to an open session. It never gets other players' names, scores, coach notes or the coach screens, even if someone edits the page.

All links are in the Sheet's **Links** tab and in the app under **Setup**, where there are copy buttons with a ready-made message for each family. If a link gets passed around, use **Reset** in Setup and send new ones.

## Coach screens

- **Record:** call out each player and tap their Me and Team scores, then Save & next.
- **Review:** enter your own 1–10s and add two kinds of note per player:
  - **Message for the family:** shown on the player's page.
  - **Coach note (private):** coaches only.
  - Flags: Reality check, Selling short, "You won, but…".
- **Report:** a coach report for the season to date or one session:
  - team averages and trends;
  - who's rating themselves too high or too low;
  - most improved, standouts, who to check in with;
  - missed check-ins and latest goals;
  - **Copy report as text** to share with the other coach or the club.
- **Players:** each player's history. **See their page** shows exactly what the family sees, and **Copy family report** gives the report as text.
- **Setup:** sessions, roster, team name, links, and whether families see your coach scores (on by default).

## What families see (personal link)

- **Check-in:** when a session is open, the player rates themselves and the team. A 9 or 10 needs a real example. They can change answers until you close the session.
- **Progress report:**
  - their averages, your averages (if shared) and a trend for each C;
  - strongest C and the one they're working on;
  - your messages and their goals;
  - two questions to talk about at home.

## Setup: Google Sheet (about 5 minutes, easiest on a computer)

1. Open the Google Sheet **"4 C's Check-In Results"** in your Drive (or any new Sheet).
2. **Extensions › Apps Script**. Delete the starter code, paste all of [`Code.gs`](https://raw.githubusercontent.com/marcenter/trench-grade/claude/sharp-knuth-lie75n/four-cs/Code.gs) (or the copy with your roster in your Drive), and **Save**.
3. **Deploy › New deployment**. Click the gear, choose **Web app**, set *Execute as:* **Me** and *Who has access:* **Anyone**, then **Deploy**.
4. Authorize. If Google says it hasn't verified the app, click **Advanced › Go to … (unsafe)**. That's normal for your own script.
5. Open the web-app URL once. It will say the link isn't complete, which is expected. Then open the Sheet's **Links** tab.
6. Send the **COACHES** link to the other coach, and send each family their own player link.

**Updating the script:** after pasting a new `Code.gs`, use **Deploy › Manage deployments › Edit (pencil) › Version: New version › Deploy**. This keeps the same URL and links. The app page itself loads from this GitHub branch (`APP_URL`) and updates within about 10 minutes without redeploying.

The Sheet's **Scores** tab has one readable row per player per session. The **log** tab is the app's data, so don't edit it. The **Links** tab is rebuilt when the roster changes.

## Without the Sheet

Open `index.html` from any static host and everything stays on that phone. Use the Player screen to pass the phone around. A sample team loads the first time; clear it in Setup.

## Privacy

Personal links and the coach link work like passwords: anyone holding one gets that access, with no sign-in. Send them privately. Anyone you share the Google Sheet with can see everything, including the links.
