#!/usr/bin/env python3
"""Build the public demo page (opdmanager.in/demo/clothing.html) from the real app.
Usage: python3 tools/build_demo.py public/index.html OUT.html
Supabase is swapped for an in-browser stand-in with sample data: nothing is saved anywhere."""
import sys, os
src, out = sys.argv[1], sys.argv[2]
s = open(src).read()
mock = open(os.path.join(os.path.dirname(__file__), 'demo_mock.js')).read()
cdn = '<script src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/dist/umd/supabase.min.js"></script>'
assert s.count(cdn) == 1
s = s.replace(cdn, '<script>\n' + mock + '\n</script>')
s = s.replace('<link rel="manifest" href="/manifest.webmanifest">', '')
s = s.replace('<title>Garment POS - Retail Inventory & Analytics Dashboard</title>', '<title>Clothing Store POS — Live Demo | SOM Digital</title>')
strip = '<div style="position:fixed;top:0;left:0;right:0;z-index:70;background:#fef3c7;color:#92400e;font:600 12.5px system-ui,sans-serif;text-align:center;padding:5px 10px">🧪 Live demo with sample data — try anything. Nothing is saved; refresh to start again.</div><style>body{padding-top:28px}</style>'
i = s.find('<body'); j = s.find('>', i) + 1
s = s[:j] + strip + s[j:]
bar = '''<div id="sd-demo-bar" style="position:fixed;right:12px;bottom:calc(150px + env(safe-area-inset-bottom,0px));z-index:65;display:flex;gap:6px;font:600 13px system-ui,-apple-system,sans-serif">
<a href="/" style="background:#0f172a;color:#fff;text-decoration:none;padding:9px 12px;border-radius:999px;box-shadow:0 6px 18px rgba(0,0,0,.25)">← SOM Digital</a>
<a href="https://wa.me/918516844487?text=Hi%2C%20I%20saw%20the%20Clothing%20shop%20demo%20and%20want%20this%20software" target="_blank" rel="noopener" style="background:#16a34a;color:#fff;text-decoration:none;padding:9px 14px;border-radius:999px;box-shadow:0 6px 18px rgba(0,0,0,.25)">Get this software</a></div>
<style>@media(min-width:900px){#sd-demo-bar{bottom:16px!important}}</style>
'''
k = s.rfind('</body>'); s = s[:k] + bar + s[k:]
open(out, 'w').write(s); print('wrote', out, len(s))
