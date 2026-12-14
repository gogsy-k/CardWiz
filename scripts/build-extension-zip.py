#!/usr/bin/env python3
"""Build the Chrome Web Store zip from the files the extension actually uses.

Follows manifest.json (popup, background, content scripts, icons, web resources)
and every <script src>, <link href>, <img src> and url(...) in the HTML pages, so a
new file such as theme.js or icon.svg is never left out.
Usage: python3 scripts/build-extension-zip.py [out.zip]
"""
import json, os, re, sys, zipfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
os.chdir(ROOT)
m = json.load(open('manifest.json'))
files = {'manifest.json'}

def add(p):
    p = p.split('?')[0].split('#')[0].lstrip('./')
    if p and not p.startswith(('http:', 'https:', 'data:', 'chrome')) and os.path.isfile(p):
        files.add(p)

for v in (m.get('icons') or {}).values(): add(v)
a = m.get('action') or {}
add(a.get('default_popup', ''))
for v in (a.get('default_icon') or {}).values() if isinstance(a.get('default_icon'), dict) else []: add(v)
bg = m.get('background') or {}
add(bg.get('service_worker', ''))
for cs in m.get('content_scripts', []):
    for f in cs.get('js', []) + cs.get('css', []): add(f)
for w in m.get('web_accessible_resources', []):
    for f in w.get('resources', []):
        if '*' in f:
            d = os.path.dirname(f)
            for x in os.listdir(d or '.'):
                add(os.path.join(d, x))
        else: add(f)
add(m.get('options_page', ''))

# Follow references inside HTML/CSS/JS pages we ship.
seen = set()
while True:
    todo = [f for f in files if f not in seen and f.endswith(('.html', '.js', '.css'))]
    if not todo: break
    for f in todo:
        seen.add(f)
        s = open(f, encoding='utf-8', errors='ignore').read()
        if f.endswith('.html'):
            for r in re.findall(r'(?:src|href)\s*=\s*["\']([^"\']+)["\']', s): add(r)
        for r in re.findall(r'url\(["\']?([^"\')]+)["\']?\)', s): add(r)
        if f.endswith('.js'):
            for r in re.findall(r'["\'`]((?:data|fonts|icons?)/[\w./-]+|[\w-]+\.(?:svg|png|json|html|woff2))["\'`]', s): add(r)
        if f == bg.get('service_worker'):
            for r in re.findall(r'importScripts\(([^)]*)\)', s):
                for q in re.findall(r'["\']([^"\']+)["\']', r): add(q)

out = sys.argv[1] if len(sys.argv) > 1 else f"cardwiz-extension-{m['version']}.zip"
with zipfile.ZipFile(out, 'w', zipfile.ZIP_DEFLATED) as z:
    for f in sorted(files):
        z.write(f, f)
print(out, len(files), 'files')
for f in sorted(files): print(' ', f)
