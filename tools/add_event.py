#!/usr/bin/env python3
"""Add a real event to content.json from a template in templates/events/.

Usage:
  python3 tools/add_event.py --list
  python3 tools/add_event.py food-distribution 2027-01-09 [09:00] [--hours 3]

The date is the church's real, confirmed date, so the event is saved with
"sample": false. Any sample entry with the same English name is replaced.
Then run python3 build.py as usual. Nothing is sent anywhere.
"""
import argparse, json, re, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
TPL = ROOT / "templates" / "events"
CONTENT = ROOT / "content.json"


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("template", nargs="?")
    ap.add_argument("date", nargs="?", help="YYYY-MM-DD")
    ap.add_argument("time", nargs="?", help="HH:MM, 24-hour, Eastern")
    ap.add_argument("--hours", type=float)
    ap.add_argument("--list", action="store_true")
    a = ap.parse_args()
    names = sorted(p.stem for p in TPL.glob("*.json"))
    if a.list or not a.template:
        print("Templates:", ", ".join(names))
        return 0
    if a.template not in names:
        print(f"No template named {a.template}. Templates: {', '.join(names)}")
        return 1
    if not a.date or not re.fullmatch(r"\d{4}-\d{2}-\d{2}", a.date):
        print("Give the date as YYYY-MM-DD, for example 2027-01-09")
        return 1
    t = json.loads((TPL / f"{a.template}.json").read_text())
    time = a.time or t.get("usual_time", "10:00")
    if not re.fullmatch(r"\d{2}:\d{2}", time):
        print("Give the time as HH:MM, for example 09:00 or 18:30")
        return 1
    ev = {"start": f"{a.date}T{time}", "hours": a.hours or t["hours"],
          "en": t["en"], "ht": t["ht"], "es": t["es"], "sample": False}
    d = json.loads(CONTENT.read_text())
    d["events"] = [e for e in d["events"]
                   if not (e.get("sample") and e.get("en", "").lower() == ev["en"].lower())]
    d["events"].append(ev)
    d["events"].sort(key=lambda e: e["start"])
    CONTENT.write_text(json.dumps(d, indent=2, ensure_ascii=False) + "\n")
    print(f"Added: {ev['en']} on {ev['start']} for {ev['hours']} hours. Now run: python3 build.py")
    return 0


if __name__ == "__main__":
    sys.exit(main())
