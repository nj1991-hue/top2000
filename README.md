# Top 2000 – now playing

A full-screen web app for an iPad in portrait mode. It shows the songs of the
current hour of the Top 2000 broadcast (25–31 December, Dutch time). The
previous and next hours are dimmed, and you can scroll through the whole list.

- Every hour the list scrolls to the new hour by itself.
- After a manual scroll, a **Terug naar nu** button appears. The view also goes
  back to the current hour after 2 minutes without touches.
- The screen stays awake: it uses the Wake Lock API where available, with a
  NoSleep.js video fallback. Tap **Tik om te starten** once to switch it on.

## Run it on the mini PC

No Docker Hub needed. Clone the repo and build locally:

```sh
git clone <this repo> top2000 && cd top2000
docker compose up -d --build
```

Then open `http://<mini-pc-ip>:2000` on the iPad.

To update later: `git pull && docker compose up -d --build`.

## iPad setup

1. Open `http://<mini-pc-ip>:2000` in Safari.
2. Tap Share → **Add to Home Screen**. Starting it from the home screen hides
   the browser chrome.
3. Open it and tap **Tik om te starten**.
4. Extra safety: set Settings → Display & Brightness → Auto-Lock → **Never**.
   You can also use Guided Access to lock the iPad to this app.

## Testing other moments

Add `?now=` to the URL to pretend it's a different time (the clock keeps
running from there):

```
http://localhost:2000/?now=2026-12-27T20:55:00%2B01:00
```

## Data

`public/playlist.json` is generated from the Excel file. It's committed, so the
mini PC doesn't need the spreadsheet. To regenerate it (Python stdlib only):

```sh
python3 scripts/convert.py data/top-2000-database2026.xlsx public/playlist.json
```

The script takes the 2026 ranking, the hour schedule from the
`Totaaloverzichtperuur` sheet, and last year's position from `Totaaloverzicht`.
It checks that the schedule is a clean 2000 → 1 countdown.
