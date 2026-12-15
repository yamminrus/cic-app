# Security

## What protects the app today

Every commit runs `tools/gate_cycle.sh`, which checks all of these. Each check has been shown to fail when its protection is removed (`python3 tools/selftest_app_security.py --prove`).

- **Strict Content Security Policy.** The page may run only its own script, identified by its hash. It loads nothing from other sites, and it cannot be put inside another site's frame.
- **No inline event handlers.** Buttons work through one listener, and only the actions it names can run.
- **Text is shown as text.** Prayer requests, names and notices are escaped before they are displayed. A prayer containing code shows as words and runs nothing (tested).
- **Links must be https.** Livestream, giving and sermon links that do not start with `https://` are ignored.
- **The offline cache stores only good pages from this site.** It never caches error pages or other sites' responses.
- **Private by default.** The app is hidden from search engines and sends no referrer to the sites it links to.
- **No money and no personal data leave the phone.** The demo's giving and prayer screens keep everything on the device. Giving will open the church's own giving page, so the app never handles card details.

## Not done yet, before real use

1. **Give the app its own web address.** All GitHub Pages sites under one account share a single browser origin. Any other site published from that account could read what this app stores on a phone (prayer requests and notes). A custom domain such as `app.cicsfl.org` gives the app an origin of its own. It is free, needs only one DNS record at the church's domain, and HTTPS is automatic.
2. **Account security.** Turn on two-factor authentication for the GitHub account that publishes the app, and protect the `main` branch so it cannot be force-pushed.
3. **Before prayer requests are sent anywhere.** A server will be needed, plus a privacy notice the church agrees to, and a decision on who may read requests and how long they are kept. Until then, requests stay on the phone.

## App stores

- **The developer accounts should be in the church's name, not ours.** The church then owns its listing and its reviews. Zealous Mirror is added as a team member to do the work.
  - Apple Developer Program: yearly fee. An organization account needs a D-U-N-S number (free). Apple offers fee waivers to eligible nonprofits; check whether the church qualifies.
  - Google Play: one-time fee. An organization account also needs a D-U-N-S number.
- **Apple rejects apps that are only a website in a wrapper.** The store version should use real phone features, such as service-time notifications and an offline schedule.
- **Giving inside a store app follows each store's donation rules.** The safe pattern, which this app already uses, is to open the church's own giving page in the browser.
- **Signing keys.** The keys that sign store builds are kept off any shared machine, backed up, and never committed to this repository.

## Shared prayer wall (built 2026-12-15, OFF until the church agrees)

- Server: `server/prayer_server.py`, running as its own locked-down user on our server (cic-prayer.service), behind https://app.zealousmirror.com/cic-prayer/.
- Translation runs on that server with open models (Helsinki-NLP opus-mt, Apache 2.0). No request text is sent to any outside service.
- Stored per request: first name (optional), text, language, English translation, audience, status, prayed count, time. No email, phone or device details. Addresses are used in memory, hashed, only to slow down floods, and never written to disk. No request logs.
- Nothing reaches the wall until a leader approves it. Removed requests are deleted at once; everything is deleted after 60 days; the wall shows 30 days.
- The leader page flags requests that mention self-harm, with 988 and 911.
- Only the church app's own addresses may read the wall from a browser (CORS).
- Before turning it on: the church agrees, names who holds the leader code, and a privacy notice goes in the app. Change the demo banner, which says nothing is sent.
