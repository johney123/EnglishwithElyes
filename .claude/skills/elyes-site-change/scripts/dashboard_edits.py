#!/usr/bin/env python3
"""List the edits Elyes saved in the website dashboard (Supabase "content" table).

Usage: python3 dashboard_edits.py [path/to/index.html] [--full]

A saved edit replaces the matching item in index.html (same collection and id) field by field,
and the "site/settings" edit replaces DEFAULT_SETTINGS field by field. So if an item you are
about to change in index.html is listed here, the live site will keep showing the dashboard
version for every field listed. Read-only: it uses the site's public key and changes nothing.
"""
import json, re, sys, urllib.request

args = [a for a in sys.argv[1:] if not a.startswith("--")]
full = "--full" in sys.argv
html = open(args[0] if args else "index.html", encoding="utf-8").read()
url = re.search(r'supabaseUrl:\s*"([^"]*)"', html)
key = re.search(r'supabaseAnonKey:\s*"([^"]*)"', html)
if not (url and key and url.group(1) and key.group(1)):
    print("No database is configured in CONFIG, so index.html is the only source of content.")
    sys.exit(0)
req = urllib.request.Request(
    url.group(1).rstrip("/") + "/rest/v1/content?select=collection,id,data,updated_at&order=collection,id",
    headers={"apikey": key.group(1), "Authorization": "Bearer " + key.group(1)})
try:
    rows = json.load(urllib.request.urlopen(req, timeout=20))
except Exception as e:
    print(f"Could not reach the database ({e}). Treat dashboard edits as UNKNOWN: tell the user a change "
          "to courses, plans (prices), faqs, resources or site settings might be hidden by a dashboard edit.")
    sys.exit(2)
if not rows:
    print("No dashboard edits saved: index.html is what visitors see.")
    sys.exit(0)

def short(v):
    s = json.dumps(v, ensure_ascii=False)
    return s if full or len(s) <= 90 else s[:87] + "..."

print(f"{len(rows)} dashboard edit(s) saved. These win over index.html for the fields shown:\n")
for r in rows:
    d = r.get("data") or {}
    flag = " (DELETED in dashboard: hidden from the site)" if d.get("deleted") else ""
    flag += " (hidden)" if d.get("hidden") else ""
    print(f"- {r['collection']} / {r['id']}  saved {str(r.get('updated_at',''))[:10]}{flag}")
    for k in sorted(d):
        print(f"    {k}: {short(d[k])}")
