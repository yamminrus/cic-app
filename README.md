# cic-app

Celebration International Church app: installable, in English, Kreyol and Spanish, offline-ready

## What this is not

This repository contains no code from the Zealous Mirror ecosystem. That is not
an assurance, it is a gate: `tools/selftest_no_ecosystem_code.py` hashes every
file here against every text file in the private repositories with whitespace
normalised, so a reindented copy is still caught. It also refuses to pass
unless it can first prove it can see those repositories, because a search that
found nothing because it looked nowhere is the failure it exists to prevent.

Run it:

    bash tools/gate_cycle.sh

## Licence

All rights reserved. See `LICENSE`.

## Using the app

- Open `index.html`, or visit the published address.
- iPhone: Safari, Share, Add to Home Screen. Android: Chrome, Install.
- The church edits `content.json`, then runs `python3 build.py`. See `README_church_office.md`.

This is a demo for review. Giving takes no money and prayer requests are not sent anywhere until the church connects its own services.
