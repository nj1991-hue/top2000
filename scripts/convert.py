"""Convert the Top 2000 Excel database into public/playlist.json.

Stdlib only:  python3 scripts/convert.py data/top-2000-database2026.xlsx public/playlist.json
"""
import datetime as dt
import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
from xlsx_reader import open_book, rows  # noqa: E402

EXCEL_EPOCH = dt.date(1899, 12, 30)
TZ = "+01:00"  # Dutch broadcast, CET in late December


def main(src, dst):
    z, ss, sheets = open_book(src)

    ranking = {}
    for n, r in rows(z, ss, sheets["2026"]):
        if n > 1 and r.get(0, "").isdigit():
            ranking[(r[1], r[2])] = {"rank": int(r[0]), "artist": r[1], "title": r[2],
                                     "year": int(r[3]) if r.get(3, "").isdigit() else None}

    # Header row 4: col 5 = 2026, col 6 = 2025, col 7.. older years
    history = {}
    for n, r in rows(z, ss, sheets["Totaaloverzicht"]):
        if n > 4 and r.get(1):
            prev = r.get(6)
            older = any(r.get(c) for c in range(7, 33))
            history[(r[1], r[2])] = (int(prev) if prev and prev.isdigit() else None, older)

    hours = {}
    for n, r in rows(z, ss, sheets["Totaaloverzichtperuur"]):
        if n <= 4 or not r.get(4):
            continue
        day = EXCEL_EPOCH + dt.timedelta(days=int(r[4]))
        hour = int(r[5].split(":")[0])
        start = f"{day.isoformat()}T{hour:02d}:00:00{TZ}"
        song = dict(ranking[(r[1], r[2])])
        prev, older = history.get((r[1], r[2]), (None, False))
        song["prev"] = prev
        song["status"] = "prev" if prev else ("re-entry" if older else "new")
        hours.setdefault(start, []).append(song)

    out = []
    for start in sorted(hours):
        songs = sorted(hours[start], key=lambda s: -s["rank"])
        out.append({"start": start, "songs": songs})

    # sanity: ranks must be strictly descending across the whole broadcast
    flat = [s["rank"] for h in out for s in h["songs"]]
    assert flat == list(range(2000, 0, -1)), "schedule is not a clean 2000..1 countdown"

    Path(dst).write_text(json.dumps({"edition": 2026, "hours": out}, ensure_ascii=False, separators=(",", ":")))
    print(f"wrote {len(out)} hours, {len(flat)} songs -> {dst}")


if __name__ == "__main__":
    main(*sys.argv[1:3])
