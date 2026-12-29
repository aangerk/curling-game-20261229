#!/usr/bin/env python3
"""Render the four screenshot scenes in headless Firefox (real game code),
capturing only the 1280x720 canvas as JPEG."""
import json
import os
import sys

from playwright.sync_api import sync_playwright

HERE = os.path.dirname(os.path.abspath(__file__))
PORT = int(sys.argv[1]) if len(sys.argv) > 1 else 8123
shots = json.load(open(os.path.join(HERE, "shots.json")))

with sync_playwright() as p:
    browser = p.firefox.launch()
    page = browser.new_page(viewport={"width": 1320, "height": 860})
    page.on("console", lambda m: print("console:", m.type, m.text))
    page.on("pageerror", lambda e: print("PAGEERROR:", e))
    for shot in shots:
        url = f"http://127.0.0.1:{PORT}/{shot['query']}"
        page.goto(url, wait_until="networkidle")
        page.wait_for_timeout(1400)
        out = os.path.join(HERE, "screenshots", shot["name"])
        page.locator("#game").screenshot(path=out, type="jpeg", quality=88)
        print("saved", out, os.path.getsize(out))
    browser.close()
