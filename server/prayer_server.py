"""Shared prayer wall for the Celebration International Church app.

Runs on our own server. Standard library plus two small translation libraries.
Nothing is sent to any outside service: translation runs here, on open models
(Helsinki-NLP opus-mt, Apache 2.0), converted to run on a CPU.

What it keeps, and for how long
- One row per request: first name (optional), the text, the language it was
  written in, the English translation, who may see it, its status, a prayed
  count, and the time. No email, no phone, no address, no device details.
- The client address is used only in memory, hashed, to limit how fast one
  phone can post. It is never written to disk.
- Requests a leader removes are deleted at once. Everything else is deleted
  60 days after it was written. The wall shows the last 30 days.

Who sees what
- "Prayer wall" requests are seen by nobody until a leader approves them.
- "Pastors only" requests are seen only on the leader page, never on the wall.
- The leader page needs the leader code. Only its hash is stored here.
"""
from __future__ import annotations

import hashlib
import hmac
import html
import json
import os
import re
import sqlite3
import threading
import time
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import parse_qs, urlparse

HERE = os.path.dirname(os.path.abspath(__file__))
DB = os.environ.get("CIC_PRAYER_DB", os.path.join(HERE, "prayer.db"))
MODELS = os.environ.get("CIC_PRAYER_MODELS", os.path.join(HERE, "models"))
PORT = int(os.environ.get("CIC_PRAYER_PORT", "8020"))
LEADER_HASH = os.environ.get("CIC_LEADER_HASH", "")  # sha256 hex of the leader code
ORIGINS = {o.strip() for o in os.environ.get(
    "CIC_ORIGINS", "https://yamminrus.github.io,https://app.cicsfl.org").split(",") if o.strip()}

LANGS = {"en", "ht", "es", "fr"}
SHOW_DAYS = 30
KEEP_DAYS = 60
MAX_TEXT = 500
MAX_NAME = 40
MAX_REPLY = 200
REPLIES_PER_HOUR = 20
HIDE_AT_REPORTS = 2  # community moderation: two reports hide a reply
POSTS_PER_HOUR = 5

# Words that mean a leader should reach this person today, not just pray.
CRISIS = re.compile(r"suicid|kill myself|end my life|want to die|hurt myself|self.?harm|"
                    r"touye tèt|touye tet|vle mouri|matarme|quitarme la vida|quiero morir|me tuer",
                    re.I)

_lock = threading.Lock()
_rate: dict[str, list[float]] = {}
_prayed_seen: dict[tuple[str, int], float] = {}
_reported: set[tuple[str, int]] = set()


def db():
    c = sqlite3.connect(DB, timeout=10)
    c.row_factory = sqlite3.Row
    c.execute("""CREATE TABLE IF NOT EXISTS requests(
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL, text TEXT NOT NULL, lang TEXT NOT NULL,
        en TEXT NOT NULL DEFAULT '', audience TEXT NOT NULL,
        status TEXT NOT NULL, prayed INTEGER NOT NULL DEFAULT 0,
        created INTEGER NOT NULL, approved INTEGER)""")
    c.execute("""CREATE TABLE IF NOT EXISTS replies(
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        request_id INTEGER NOT NULL, name TEXT NOT NULL, text TEXT NOT NULL,
        lang TEXT NOT NULL, en TEXT NOT NULL DEFAULT '', reports INTEGER NOT NULL DEFAULT 0,
        hidden INTEGER NOT NULL DEFAULT 0, created INTEGER NOT NULL)""")
    return c


def purge(c):
    cut = int(time.time()) - KEEP_DAYS * 86400
    c.execute("DELETE FROM requests WHERE created < ?", (cut,))
    c.execute("DELETE FROM replies WHERE created < ? OR request_id NOT IN (SELECT id FROM requests)", (cut,))


# ── translation ────────────────────────────────────────────────────────────
_tr: dict[str, tuple] = {}
_tr_lock = threading.Lock()


def _translator(lang):
    path = os.path.join(MODELS, f"{lang}-en")
    if not os.path.isdir(path):
        return None
    with _tr_lock:
        if lang not in _tr:
            import ctranslate2
            import sentencepiece as spm
            _tr[lang] = (ctranslate2.Translator(path, device="cpu", compute_type="int8",
                                                inter_threads=1, intra_threads=2),
                         spm.SentencePieceProcessor(model_file=os.path.join(path, "source.spm")),
                         spm.SentencePieceProcessor(model_file=os.path.join(path, "target.spm")))
        return _tr[lang]


def to_english(text, lang):
    """English text, or '' when there is nothing to translate or it failed.
    A failure shows the original alone, never an invented line."""
    if lang == "en":
        return ""
    t = _translator(lang)
    if not t:
        return ""
    model, src, tgt = t
    try:
        parts = [p for p in re.split(r"(?<=[.!?])\s+", text.strip()) if p]
        toks = [src.encode(p, out_type=str) + ["</s>"] for p in parts]
        with _tr_lock:
            res = model.translate_batch(toks, beam_size=4, max_decoding_length=256)
        out = " ".join(tgt.decode(r.hypotheses[0]) for r in res).strip()
        # Guard against invented text: a faithful translation is about as long as
        # its source. Far longer means the model added words, so show none.
        if len(out.split()) > 1.6 * len(text.split()) + 3 or (out.count('"') and not text.count('"')):
            return ""
        return out[:MAX_TEXT * 2]
    except Exception:
        return ""


# ── helpers ────────────────────────────────────────────────────────────────
def client_key(h):
    ip = h.headers.get("X-Real-IP") or h.client_address[0]
    return hashlib.sha256(("cic:" + ip).encode()).hexdigest()[:16]


def allowed(key, limit=POSTS_PER_HOUR, window=3600):
    now = time.time()
    with _lock:
        hits = [t for t in _rate.get(key, []) if now - t < window]
        if len(hits) >= limit:
            _rate[key] = hits
            return False
        hits.append(now)
        _rate[key] = hits
        return True


def leader_ok(code):
    if not LEADER_HASH or not code:
        return False
    return hmac.compare_digest(hashlib.sha256(code.encode()).hexdigest(), LEADER_HASH)


def clean(s, n):
    s = re.sub(r"[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]", "", str(s or "")).strip()
    return s[:n]


# ── HTTP ───────────────────────────────────────────────────────────────────
class H(BaseHTTPRequestHandler):
    server_version = "cic-prayer"
    sys_version = ""

    def log_message(self, *a):  # no request logs: they would hold addresses
        pass

    def _cors(self):
        o = self.headers.get("Origin", "")
        if o in ORIGINS:
            self.send_header("Access-Control-Allow-Origin", o)
            self.send_header("Vary", "Origin")
            self.send_header("Access-Control-Allow-Methods", "GET, POST")
            self.send_header("Access-Control-Allow-Headers", "Content-Type")
            self.send_header("Access-Control-Max-Age", "600")

    def _send(self, code, body, ctype="application/json"):
        data = body if isinstance(body, bytes) else (
            json.dumps(body, ensure_ascii=False) if ctype == "application/json" else body).encode()
        self.send_response(code)
        self.send_header("Content-Type", ctype + "; charset=utf-8")
        self.send_header("Content-Length", str(len(data)))
        self.send_header("Cache-Control", "no-store")
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("Referrer-Policy", "no-referrer")
        if ctype == "text/html":
            self.send_header("Content-Security-Policy",
                             "default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; frame-ancestors 'none'; base-uri 'none'")
            self.send_header("X-Frame-Options", "DENY")
        self._cors()
        self.end_headers()
        self.wfile.write(data)

    def _body(self, limit=4096):
        n = int(self.headers.get("Content-Length") or 0)
        if n > limit:
            return None
        return self.rfile.read(n)

    def do_OPTIONS(self):
        self.send_response(204)
        self._cors()
        self.end_headers()

    def do_GET(self):
        p = urlparse(self.path).path
        if p == "/health":
            return self._send(200, {"ok": True})
        if p == "/api/wall":
            since = int(time.time()) - SHOW_DAYS * 86400
            with db() as c:
                purge(c)
                rows = c.execute("""SELECT id,name,text,lang,en,prayed,approved FROM requests
                    WHERE status='approved' AND audience='wall' AND approved>=?
                    ORDER BY approved DESC LIMIT 100""", (since,)).fetchall()
                items = [dict(r) for r in rows]
                ids = [i["id"] for i in items]
                reps = {}
                if ids:
                    q = ",".join("?" * len(ids))
                    for r in c.execute(f"""SELECT id,request_id,name,text,lang,en,created FROM replies
                            WHERE hidden=0 AND request_id IN ({q}) ORDER BY created""", ids):
                        reps.setdefault(r["request_id"], []).append(
                            {k: r[k] for k in ("id", "name", "text", "lang", "en", "created")})
                for i in items:
                    i["replies"] = reps.get(i["id"], [])[-50:]
            return self._send(200, {"items": items})
        if p == "/leader":
            return self._send(200, leader_page(None), "text/html")
        return self._send(404, {"error": "not found"})

    def do_POST(self):
        p = urlparse(self.path).path
        if p == "/api/request":
            raw = self._body()
            try:
                d = json.loads(raw or b"{}")
            except Exception:
                return self._send(400, {"ok": False, "why": "bad_json"})
            text = clean(d.get("text"), MAX_TEXT)
            name = clean(d.get("name"), MAX_NAME) or "Guest"
            lang = d.get("lang") if d.get("lang") in LANGS else "en"
            audience = "wall" if d.get("audience") == "wall" else "pastors"
            if len(text) < 3:
                return self._send(400, {"ok": False, "why": "empty"})
            if not allowed(client_key(self)):
                return self._send(429, {"ok": False, "why": "slow_down"})
            en = to_english(text, lang)
            with db() as c:
                c.execute("""INSERT INTO requests(name,text,lang,en,audience,status,created)
                    VALUES(?,?,?,?,?,'pending',?)""", (name, text, lang, en, audience, int(time.time())))
            return self._send(200, {"ok": True})
        if p == "/api/reply":
            try:
                d = json.loads(self._body() or b"{}")
                rid = int(d.get("request_id"))
            except Exception:
                return self._send(400, {"ok": False, "why": "bad_json"})
            text = clean(d.get("text"), MAX_REPLY)
            name = clean(d.get("name"), MAX_NAME) or "Guest"
            lang = d.get("lang") if d.get("lang") in LANGS else "en"
            if len(text) < 2:
                return self._send(400, {"ok": False, "why": "empty"})
            if not allowed("reply:" + client_key(self), limit=REPLIES_PER_HOUR):
                return self._send(429, {"ok": False, "why": "slow_down"})
            with db() as c:
                ok = c.execute("SELECT 1 FROM requests WHERE id=? AND status='approved' AND audience='wall'", (rid,)).fetchone()
            if not ok:
                return self._send(404, {"ok": False, "why": "no_request"})
            en = to_english(text, lang)
            with db() as c:
                cur = c.execute("INSERT INTO replies(request_id,name,text,lang,en,created) VALUES(?,?,?,?,?,?)",
                                (rid, name, text, lang, en, int(time.time())))
            return self._send(200, {"ok": True, "reply": {"id": cur.lastrowid, "name": name, "text": text,
                                                          "lang": lang, "en": en, "created": int(time.time())}})
        if p == "/api/report":
            try:
                rid = int(json.loads(self._body(256) or b"{}").get("reply_id"))
            except Exception:
                return self._send(400, {"ok": False})
            k = (client_key(self), rid)
            with _lock:
                if k in _reported:
                    return self._send(200, {"ok": True})
                _reported.add(k)
            with db() as c:
                c.execute("UPDATE replies SET reports=reports+1, hidden=CASE WHEN reports+1>=? THEN 1 ELSE hidden END WHERE id=?",
                          (HIDE_AT_REPORTS, rid))
            return self._send(200, {"ok": True})
        if p == "/api/prayed":
            raw = self._body(256)
            try:
                rid = int(json.loads(raw or b"{}").get("id"))
            except Exception:
                return self._send(400, {"ok": False})
            k = (client_key(self), rid)
            now = time.time()
            with _lock:
                if now - _prayed_seen.get(k, 0) < 6 * 3600:
                    return self._send(200, {"ok": True, "counted": False})
                _prayed_seen[k] = now
            with db() as c:
                c.execute("UPDATE requests SET prayed=prayed+1 WHERE id=? AND status='approved' AND audience='wall'", (rid,))
            return self._send(200, {"ok": True, "counted": True})
        if p == "/leader":
            raw = self._body(8192) or b""
            f = {k: v[0] for k, v in parse_qs(raw.decode("utf-8", "replace")).items()}
            code = f.get("code", "")
            if not allowed("leader:" + client_key(self), limit=30, window=600):
                return self._send(429, leader_page(None, "Too many tries. Wait ten minutes."), "text/html")
            if not leader_ok(code):
                return self._send(403, leader_page(None, "That code is not right."), "text/html")
            act, rid = f.get("act"), f.get("id")
            if act in ("reply_remove", "reply_restore") and rid and rid.isdigit():
                with db() as c:
                    if act == "reply_remove":
                        c.execute("DELETE FROM replies WHERE id=?", (int(rid),))
                    else:
                        c.execute("UPDATE replies SET hidden=0, reports=0 WHERE id=?", (int(rid),))
            if act in ("approve", "remove", "done") and rid and rid.isdigit():
                with db() as c:
                    if act == "approve":
                        c.execute("UPDATE requests SET status='approved', approved=? WHERE id=? AND audience='wall'",
                                  (int(time.time()), int(rid)))
                    else:
                        c.execute("DELETE FROM requests WHERE id=?", (int(rid),))
            return self._send(200, leader_page(code), "text/html")
        return self._send(404, {"error": "not found"})


LABEL = {"en": "English", "ht": "Kreyòl", "es": "Español", "fr": "Français"}


def leader_page(code, msg=""):
    e = html.escape
    head = ("<!doctype html><meta charset=utf-8><meta name=viewport content='width=device-width,initial-scale=1'>"
            "<meta name=robots content=noindex><title>Prayer requests: leaders</title>"
            "<style>body{font:17px system-ui,sans-serif;max-width:680px;margin:0 auto;padding:18px;color:#13202b;background:#f4f6f8}"
            "h1{font-size:24px}.c{background:#fff;border-radius:14px;padding:14px 16px;margin:12px 0;box-shadow:0 1px 3px #0001}"
            ".tr{font-size:15px;color:#5a6773;margin-top:6px}.m{font-size:14px;color:#5a6773}"
            ".alert{background:#fde8e8;border-left:5px solid #c0392b;padding:10px 12px;border-radius:8px;margin:8px 0}"
            "button{font:16px system-ui;padding:10px 16px;border-radius:10px;border:0;margin:6px 6px 0 0;cursor:pointer}"
            ".ok{background:#123a5a;color:#fff}.no{background:#e4e8ec}input{font:17px system-ui;padding:10px;width:100%;box-sizing:border-box}"
            "form{display:inline}</style>")
    if not code:
        return (head + "<h1>Prayer requests: leaders</h1>"
                + (f"<p class=alert>{e(msg)}</p>" if msg else "")
                + "<form method=post action='/cic-prayer/leader' style='display:block'><p>Leader code</p>"
                  "<input name=code type=password autocomplete=current-password required>"
                  "<button class=ok>Open</button></form>")
    with db() as c:
        purge(c)
        rows = c.execute("""SELECT * FROM requests WHERE status='pending' OR audience='pastors'
            ORDER BY created DESC LIMIT 200""").fetchall()
        live = c.execute("""SELECT * FROM requests WHERE status='approved' AND audience='wall'
            ORDER BY approved DESC LIMIT 100""").fetchall()
        flagged = c.execute("""SELECT * FROM replies WHERE reports>0 ORDER BY hidden DESC, created DESC LIMIT 100""").fetchall()

    def card(r, buttons):
        when = time.strftime("%b %d, %I:%M %p", time.localtime(r["created"]))
        crisis = CRISIS.search(r["text"] + " " + r["en"])
        out = "<div class=c>"
        if crisis:
            out += ("<div class=alert><b>This person may be in danger.</b> Reach them today. "
                    "In the US they can call or text 988, any hour. If life is at risk now, call 911.</div>")
        out += (f"<div class=m>{e(r['name'])} · {LABEL.get(r['lang'], r['lang'])} · {when}"
                f" · {'Pastors only' if r['audience'] == 'pastors' else 'For the wall'}</div>"
                f"<p>{e(r['text'])}</p>")
        if r["en"]:
            out += f"<div class=tr>English (automatic): {e(r['en'])}</div>"
        for act, label, cls in buttons:
            out += (f"<form method=post action='/cic-prayer/leader'><input type=hidden name=code value='{e(code)}'>"
                    f"<input type=hidden name=id value='{r['id']}'><input type=hidden name=act value='{act}'>"
                    f"<button class={cls}>{label}</button></form>")
        return out + "</div>"

    body = "<h1>Prayer requests: leaders</h1>"
    body += "<p class=m>Read each request before it is shared. Nothing on the wall shows until you approve it.</p>"
    pend = [r for r in rows if r["status"] == "pending" and r["audience"] == "wall"]
    pastors = [r for r in rows if r["audience"] == "pastors"]
    body += f"<h2>Waiting for approval ({len(pend)})</h2>"
    body += "".join(card(r, [("approve", "Share on the wall", "ok"), ("remove", "Remove", "no")]) for r in pend) or "<p class=m>None.</p>"
    body += f"<h2>For pastors only ({len(pastors)})</h2>"
    body += "".join(card(r, [("done", "Prayed, remove", "no")]) for r in pastors) or "<p class=m>None.</p>"
    body += f"<h2>Reported replies ({len(flagged)})</h2>"
    body += "<p class=m>Members moderate replies: two reports hide a reply until you look at it.</p>"
    for r in flagged:
        body += (f"<div class=c><div class=m>{e(r['name'])} · {r['reports']} report(s) · {'hidden' if r['hidden'] else 'still showing'}</div>"
                 f"<p>{e(r['text'])}</p>" + (f"<div class=tr>English (automatic): {e(r['en'])}</div>" if r['en'] else ""))
        for act, label, cls in (("reply_remove", "Delete reply", "no"), ("reply_restore", "It is fine, show it", "ok")):
            body += (f"<form method=post action='/cic-prayer/leader'><input type=hidden name=code value='{e(code)}'>"
                     f"<input type=hidden name=id value='{r['id']}'><input type=hidden name=act value='{act}'>"
                     f"<button class={cls}>{label}</button></form>")
        body += "</div>"
    if not flagged:
        body += "<p class=m>None.</p>"
    body += f"<h2>On the wall now ({len(live)})</h2>"
    body += "".join(card(r, [("remove", "Take down", "no")]) for r in live) or "<p class=m>None.</p>"
    body += ("<form method=post action='/cic-prayer/leader' style='display:block'>"
             f"<input type=hidden name=code value='{e(code)}'><button class=no>Refresh</button></form>")
    return head + body


if __name__ == "__main__":
    with db() as c:
        purge(c)
    ThreadingHTTPServer.allow_reuse_address = True
    ThreadingHTTPServer.daemon_threads = True
    ThreadingHTTPServer(("127.0.0.1", PORT), H).serve_forever()
