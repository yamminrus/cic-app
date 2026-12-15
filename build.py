#!/usr/bin/env python3
"""Builds index.html from src/ and embeds content.json as the offline fallback.
Run after editing content.json or anything in src/:  python3 build.py"""
import json, pathlib, hashlib, base64
H = pathlib.Path(__file__).resolve().parent
src = H / 'src'
content = json.loads((H / 'content.json').read_text())
embedded = json.dumps(content, ensure_ascii=False).replace('<', '\\u003c')
FRAME_GUARD = "if (window.top !== window.self) document.documentElement.style.display = 'none';\n"
script = FRAME_GUARD + (src/'strings.js').read_text() + "\n" + (src/'app.js').read_text()
from urllib.parse import urlparse
_api = content.get('links', {}).get('prayer_api', '')
_u = urlparse(_api)
API_ORIGIN = f'{_u.scheme}://{_u.netloc}' if _u.scheme == 'https' and _u.netloc else ''
script_hash = base64.b64encode(hashlib.sha256(script.encode()).digest()).decode()
CSP = ("default-src 'none'; script-src 'sha256-" + script_hash + "'; style-src 'self' 'unsafe-inline'; "
       "img-src 'self' data: blob:; connect-src 'self'" + (' ' + API_ORIGIN if API_ORIGIN else '') + "; manifest-src 'self'; worker-src 'self'; "
       "font-src 'self'; base-uri 'none'; form-action 'none'; object-src 'none'")
page = f"""<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="{CSP}">
<meta name="referrer" content="no-referrer">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="theme-color" content="#00263F">
<meta name="robots" content="noindex, nofollow">
<meta name="description" content="The Celebration International Church app: service times, livestream, giving, prayer, events and food distribution, in English, Kreyòl and Spanish.">
<link rel="manifest" href="manifest.webmanifest">
<link rel="icon" href="icons/icon-192.png">
<link rel="apple-touch-icon" href="icons/apple-touch-icon.png">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-title" content="CIC">
<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">
<title>{content['church']['name']}</title>
<style>{(src/'style.css').read_text()}</style>
</head>
<body>
{(src/'body.html').read_text()}
<script id="content-fallback" type="application/json">{embedded}</script>
<script>{script}</script>
</body>
</html>
"""
(H / 'index.html').write_text(page)
# bump the service worker cache name so phones pick up the new version
ver = hashlib.sha256(page.encode() + (H/'content.json').read_bytes()).hexdigest()[:10]
sw = (src / 'sw.js').read_text().replace('__VERSION__', ver)
(H / 'sw.js').write_text(sw)
print('built index.html', len(page), 'bytes, version', ver)
