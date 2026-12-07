"""What the app's screens say, as text: python tests/words.py [folder of the app]   (Indonesian).

A /hone round is judged on this text and on the bot's made-up week (bot/tools/week.mjs). It walks the way a new
person walks: first open, Today, the record, Triggers, Care. It works on Reda 1.0 too (the baseline).
"""
import functools
import http.server
import socketserver
import sys
import threading
from pathlib import Path

from playwright.sync_api import sync_playwright

ROOT = Path(sys.argv[1]).resolve() if len(sys.argv) > 1 else Path(__file__).resolve().parent.parent


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def main():
    server = socketserver.ThreadingTCPServer(("127.0.0.1", 0), functools.partial(Quiet, directory=str(ROOT)))
    threading.Thread(target=server.serve_forever, daemon=True).start()
    base = f"http://127.0.0.1:{server.server_address[1]}"
    out = []

    def dump(page, title, limit=1800):
        page.wait_for_timeout(250)
        text = page.inner_text("#main").strip()
        out.append(f"=== SCREEN: {title} ===\n{text[:limit]}{' ...(cut)' if len(text) > limit else ''}\n")

    with sync_playwright() as p:
        browser = p.chromium.launch()
        page = browser.new_context(viewport={"width": 390, "height": 844}, locale="id-ID").new_page()
        page.goto(base + "/index.html?lang=id")
        dump(page, "first open")
        page.click("#ob-start")
        page.wait_for_selector(".checkin")
        out.append("BOTTOM TABS: " + " | ".join(page.locator("#tabbar a").all_inner_texts()) + "\n")
        dump(page, "Today, nothing recorded yet")
        page.click(".checkin a.btn.primary")
        page.wait_for_timeout(400)
        if page.locator("[data-wheals]").count():
            dump(page, "the record, tap 1")
            page.click("[data-wheals='2']")
            dump(page, "the record, tap 2")
            page.click("[data-itch='3']")
            dump(page, "the record, saved")
        else:
            page.wait_for_selector("#log-form")
            dump(page, "the record: one form, everything on it; Save is at the bottom", 2600)
        page.evaluate("location.hash = '#/pattern'")
        dump(page, "tab 2", 900)
        if page.locator(".sorter-card").count():
            page.click(".sorter-card a.btn")
            page.wait_for_timeout(300)
            dump(page, "allergy or not: first question")
            page.click("[data-chronic='1']")
            dump(page, "allergy or not: question 1 of 7")
            for index in range(7):
                page.wait_for_selector(f"text=/Langkah {index + 1} /")
                page.click("[data-answer='y']" if index == 1 else "[data-answer='n']")
            dump(page, "allergy or not: the result")
        page.evaluate("location.hash = '#/care'")
        dump(page, "tab 4", 1500)
        if page.locator(".faq").count():
            out.append("=== SCREEN: tab 4, further down ===\n" + page.inner_text(".faq")[:900] + "\n")
            page.click(".faq details >> nth=3 >> summary")
            out.append("(one question opened)\n" + page.inner_text(".faq details[open]")[:700] + "\n")
        browser.close()
    server.shutdown()
    print("\n".join(out))


if __name__ == "__main__":
    main()
