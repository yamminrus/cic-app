#!/usr/bin/env python3
"""Security invariants for the church app. Runs in tools/gate_cycle.sh.

    python3 tools/selftest_app_security.py           check the built app
    python3 tools/selftest_app_security.py --prove   plant each defect, confirm it goes RED

Each check reads the built index.html (what phones actually get) or the source.
A check that has never gone red has not been shown to work, so --prove plants
every defect in memory and requires the matching check to fail.
"""
import base64, hashlib, re, sys, pathlib

H = pathlib.Path(__file__).resolve().parent.parent


def load():
    return {
        'index': (H / 'index.html').read_text(),
        'app': (H / 'src' / 'app.js').read_text(),
        'sw': (H / 'src' / 'sw.js').read_text(),
    }


def csp_of(index):
    m = re.search(r'http-equiv="Content-Security-Policy" content="([^"]*)"', index)
    return m.group(1) if m else ''


def directive(csp, name):
    for part in csp.split(';'):
        bits = part.strip().split()
        if bits and bits[0] == name:
            return bits[1:]
    return None


def exec_scripts(index):
    """Inline scripts the browser will execute (JSON data blocks are not executed)."""
    out = []
    for attrs, body in re.findall(r'<script([^>]*)>(.*?)</script>', index, re.S):
        if 'application/json' in attrs:
            continue
        out.append((attrs, body))
    return out


def c_csp_present(f):
    csp = csp_of(f['index'])
    return bool(csp) and directive(csp, 'default-src') == ["'none'"], 'CSP missing or default-src is not none'


def c_script_src_strict(f):
    s = directive(csp_of(f['index']), 'script-src') or []
    bad = [x for x in s if not x.startswith("'sha256-")]
    return bool(s) and not bad, f'script-src allows more than hashes: {bad or "missing"}'


def c_hash_matches(f):
    allowed = {x[len("'sha256-"):-1] for x in (directive(csp_of(f['index']), 'script-src') or [])}
    scripts = exec_scripts(f['index'])
    for attrs, body in scripts:
        if 'src=' in attrs:
            return False, 'a script loads from a file or another site'
        h = base64.b64encode(hashlib.sha256(body.encode()).digest()).decode()
        if h not in allowed:
            return False, 'an inline script is not covered by the CSP hash (it would be blocked, or the CSP was hand-edited)'
    return bool(scripts), 'no executable script found'


def c_no_inline_handlers(f):
    hits = re.findall(r'\son[a-z]+\s*=\s*["\']', f['index'])
    return not hits, f'{len(hits)} inline event handler(s) in the built page'


def c_no_eval(f):
    hits = re.findall(r'\beval\s*\(|new\s+Function\s*\(|document\.write\s*\(|setTimeout\s*\(\s*["\']', f['app'])
    return not hits, f'string-to-code call in app.js: {hits}'


def c_no_insecure_urls(f):
    hits = re.findall(r'http://[^\s"\'<>]+', f['index'])
    return not hits, f'insecure http:// in the page: {hits[:3]}'


def c_toast_text_only(f):
    return "t.textContent=h" in f['app'] and "t.innerHTML=h" not in f['app'], 'toast writes HTML instead of text'


def c_safeurl_https(f):
    m = re.search(r'const safeUrl=u=>(.*)', f['app'])
    return bool(m) and "/^https:\\/\\//" in m.group(1), 'safeUrl no longer requires https://'


def c_sw_caches_good_only(f):
    return "r.ok && r.type === 'basic'" in f['sw'], 'service worker caches error or cross-site responses'


def c_privacy_meta(f):
    i = f['index']
    return ('name="robots" content="noindex, nofollow"' in i and
            'name="referrer" content="no-referrer"' in i), 'noindex or no-referrer missing'


def c_frame_guard(f):
    return any('window.top !== window.self' in b for _, b in exec_scripts(f['index'])), 'frame guard missing'


AGE_GATES = [
    ("give", "if(u){needAge('give',"),
    ("prayer wall post", "if(shareOn()) return needAge('prayer_send',"),
    ("prayer wall reply", "function sendReply(id){needAge('prayer_reply',"),
    ("outside links", "needAge(key,()=>window.open(u"),
    ("Read link", "needAge('read',()=>window.open("),
]


def c_age_gates(f):
    missing = [name for name, anchor in AGE_GATES if anchor not in f['app']]
    return not missing, f'age limit removed from: {missing}'


def c_age_stays_on_phone(f):
    # The birth month and year must never leave the phone: no request body may carry them.
    bodies = __import__('re').findall(r"post\([^;]*", f['app'])
    leak = [b for b in bodies if 'st.by' in b or 'st.bm' in b or 'myAge' in b]
    return not leak and "save('by',y)" in f['app'], f'birth date sent off the phone: {leak[:1]}'


CHECKS = [c_csp_present, c_script_src_strict, c_hash_matches, c_no_inline_handlers, c_no_eval,
          c_no_insecure_urls, c_toast_text_only, c_safeurl_https, c_sw_caches_good_only,
          c_privacy_meta, c_frame_guard, c_age_gates, c_age_stays_on_phone]

# Each plant: (check it must turn red, file key, old text, new text)
PLANTS = [
    (c_csp_present, 'index', "default-src 'none'", "default-src *"),
    (c_script_src_strict, 'index', "script-src 'sha256-", "script-src 'unsafe-inline' 'sha256-"),
    (c_hash_matches, 'index', 'const ACTIONS=', 'window.x=1;const ACTIONS='),
    (c_hash_matches, 'index', '</body>', '<script src="https://cdn.example.com/x.js"></script></body>'),
    (c_no_inline_handlers, 'index', '<nav', '<nav onclick="go(1)"'),
    (c_no_eval, 'app', 'function go(v){', 'function go(v){eval(v);'),
    (c_no_insecure_urls, 'index', '</body>', '<a href="http://example.com">x</a></body>'),
    (c_toast_text_only, 'app', 't.textContent=h', 't.innerHTML=h'),
    (c_safeurl_https, 'app', "/^https:\\/\\//", "/^https?:\\/\\//"),
    (c_sw_caches_good_only, 'sw', "r.ok && r.type === 'basic'", "true"),
    (c_privacy_meta, 'index', 'content="no-referrer"', 'content="unsafe-url"'),
    (c_frame_guard, 'index', 'window.top !== window.self', 'false'),
    (c_age_gates, 'app', "if(u){needAge('give',", "if(u){(('give'),"),
    (c_age_gates, 'app', "if(shareOn()) return needAge('prayer_send',", "if(shareOn()) return (('prayer_send',"),
    (c_age_gates, 'app', "needAge(key,()=>window.open(u", "((key,()=>window.open(u"),
    (c_age_stays_on_phone, 'app', "post('/api/request',{name:n,", "post('/api/request',{by:st.by,name:n,"),
]


def run(files):
    fails = []
    for c in CHECKS:
        ok, why = c(files)
        print(f"  {'ok  ' if ok else 'FAIL'} {c.__name__[2:]}" + ('' if ok else f'  -- {why}'))
        if not ok:
            fails.append(c.__name__)
    return fails


def prove():
    base = load()
    if run(base):
        print('\n  cannot prove: the real app is already red'); return 1
    bad = 0
    for check, key, old, new in PLANTS:
        if base[key].count(old) < 1:
            print(f'  ROT  {check.__name__}: anchor {old!r} not found, plant cannot run'); bad += 1; continue
        planted = dict(base); planted[key] = base[key].replace(old, new, 1)
        ok, _ = check(planted)
        print(f"  {'RED ' if not ok else 'MISS'} plant for {check.__name__[2:]}")
        bad += ok
    print(f"\n  {'PROVEN' if not bad else 'NOT PROVEN'}: {len(PLANTS) - bad}/{len(PLANTS)} plants caught")
    return 1 if bad else 0


if __name__ == '__main__':
    print('\n  CHURCH APP SECURITY\n  ' + '-' * 40)
    if '--prove' in sys.argv:
        sys.exit(prove())
    fails = run(load())
    print(f"\n  app security {'GREEN' if not fails else 'RED - ' + str(len(fails)) + ' failing'}")
    sys.exit(1 if fails else 0)
