# Top 2000 – Now Playing

A full-screen web app that shows what is playing in the
[NPO Radio 2 Top 2000](https://www.nporadio2.nl/top2000) right now. It is
designed for an iPad in portrait mode, used as a wall or table display during
the broadcast (25–31 December, Dutch time).

## Features

- **Current hour first.** Shows the songs of the hour on air. The previous and
  next hours are dimmed, and the full countdown is one scroll away.
- **Follows the broadcast.** At the top of every hour the list scrolls to the
  new hour by itself.
- **Returns to now.** After a manual scroll, a **Terug naar nu** button
  appears. The view also goes back to the current hour after two minutes
  without touches.
- **Stays awake.** Uses the Screen Wake Lock API where available, with a
  NoSleep.js video fallback. Tap **Tik om te starten** once to switch it on.
- **Static and light.** Plain HTML, CSS and JavaScript served by nginx. No
  build step, no backend, no external requests at runtime.

## Quick start

Requires Docker with the Compose plugin.

```sh
git clone <repository-url> top2000
cd top2000
docker compose up -d --build
```

The app is then available at `http://localhost:2000`.

To update a running install:

```sh
git pull && docker compose up -d --build
```

nginx sends `Cache-Control: no-cache`, so clients pick up a new version on
their next load.

## Deployment

The app is a static site, so any web server or static host will do. The
reference setup is a small self-hosted server running the Docker container,
published through a [Cloudflare Tunnel](https://developers.cloudflare.com/cloudflare-one/connections/connect-networks/):

1. Run the container as described in [Quick start](#quick-start).
2. Install `cloudflared` on the same machine and create a tunnel.
3. Add a public hostname to the tunnel that routes to `http://localhost:2000`.

With a tunnel there is no need to open ports on your router, and Cloudflare
provides HTTPS. HTTPS also matters for the app itself: browsers only allow the
Screen Wake Lock API in a secure context.

## iPad setup

1. Open the app's URL in Safari.
2. Tap Share → **Add to Home Screen**. Launching from the home screen hides the
   browser UI.
3. Open it and tap **Tik om te starten**.
4. Recommended: set Settings → Display & Brightness → Auto-Lock → **Never**.
   Guided Access can lock the iPad to the app.

## Testing other moments

Add a `now` query parameter to simulate a different time. The clock keeps
running from that point.

```
http://localhost:2000/?now=2026-12-27T20:55:00%2B01:00
```

## Data

`public/playlist.json` is generated from the Top 2000 spreadsheet in `data/` and
committed to the repository, so the server does not need the spreadsheet. To
regenerate it (Python 3, standard library only):

```sh
python3 scripts/convert.py data/top-2000-database2026.xlsx public/playlist.json
```

The script reads the 2026 ranking, the hourly schedule from the
`Totaaloverzichtperuur` sheet, and last year's positions from
`Totaaloverzicht`. It checks that the schedule is a complete 2000 → 1
countdown.

## Project structure

```
public/          Static site served by nginx (HTML, CSS, JS, icons, playlist)
scripts/         Data conversion and icon generation (Python)
data/            Source spreadsheet
Dockerfile       nginx image with the site baked in
nginx.conf       Server config (no-cache headers, manifest MIME type)
```

## Acknowledgements

- Top 2000 is a production of NPO Radio 2. This project is an unofficial fan
  display and is not affiliated with NPO.
- [NoSleep.js](https://github.com/richtr/NoSleep.js) by Rich Tibbett (MIT).
