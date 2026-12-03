"""A1 isolated browser regression: no editor, production access or project mutation."""
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from threading import Thread
from pathlib import Path
from playwright.sync_api import sync_playwright, expect
ROOT = Path(__file__).resolve().parents[2]

class Quiet(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(ROOT), **kwargs)
    def log_message(self, *args):
        pass

server = ThreadingHTTPServer(("127.0.0.1", 0), Quiet)
Thread(target=server.serve_forever, daemon=True).start()
url = f"http://127.0.0.1:{server.server_port}/experiments/AI-BRIDGE01A/catalog-preview.html"
try:
    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True)
        for width, height in [(360, 800), (800, 360), (1280, 800)]:
            mobile = width != 1280
            ctx = browser.new_context(viewport={"width": width, "height": height}, has_touch=mobile, is_mobile=mobile)
            page = ctx.new_page()
            errors = []
            page.on("pageerror", lambda e: errors.append(str(e)))
            page.goto(url)
            expect(page.locator("#tools button")).to_have_count(50)
            expect(page.locator("#error")).to_be_empty()
            expect(page.locator("#create")).to_be_disabled()
            page.evaluate("localStorage.setItem('test-project','original');sessionStorage.setItem('test-session','original')")
            snapshot = "JSON.stringify([Object.entries(localStorage),Object.entries(sessionStorage)])"
            before = page.evaluate(snapshot)
            def press(locator):
                locator.tap() if mobile else locator.click()
            page.locator("#search").fill("KUMOA")
            expect(page.locator("#tools button")).to_have_count(1)
            press(page.locator("#tools button"))
            expect(page.locator("#details")).to_contain_text("edit.undo")
            press(page.locator("#favorite"))
            expect(page.locator("#favorites button")).to_have_count(1)
            page.locator("#lang").select_option("en")
            expect(page.locator("#title")).to_have_text("Tool catalog")
            expect(page.locator("#tools button")).to_have_text("Undo")
            expect(page.locator("#favorite")).to_have_text("Remove draft favorite")
            press(page.locator("#favorites button"))
            expect(page.locator("#favorites button")).to_have_count(0)
            page.locator("#search").fill("")
            press(page.get_by_role("button", name="Mechanics and structure", exact=True))
            expect(page.locator("#tools button")).to_have_count(11)
            press(page.get_by_role("button", name="Joints", exact=True))
            expect(page.locator("#details")).to_contain_text("edit.joints")
            press(page.get_by_role("button", name="Parameter drafts", exact=True))
            expect(page.locator("#tools button")).to_have_count(4)
            press(page.get_by_role("button", name="Group XYZ transform", exact=True))
            expect(page.locator("#details")).to_contain_text("not executable")
            expect(page.locator("#parameter-fields dt")).to_have_count(9)
            expect(page.locator('[data-field="scale"]')).to_have_text("0.25 … 2")
            expect(page.locator("#parameter-fields")).to_contain_text("Scale")
            page.locator("#lang").select_option("fi")
            expect(page.locator("#parameter-fields")).to_contain_text("Mittakaava")
            expect(page.locator("#details")).to_contain_text("ei suoritettavissa")
            page.locator("#lang").select_option("en")
            expect(page.locator("#parameter-fields")).to_contain_text("Scale")
            assert page.evaluate("document.documentElement.scrollWidth <= innerWidth"), "parameter details overflow"
            press(page.get_by_role("button", name="My tools", exact=True))
            expect(page.locator("#tools button")).to_have_count(0)
            expect(page.locator("#favorite")).to_be_hidden()
            expect(page.locator("#tools")).to_contain_text("A2")
            page.locator("#lang").select_option("fi")
            expect(page.locator("#title")).to_have_text("Työkalukatalogi")
            press(page.get_by_role("button", name="Kaikki", exact=True))
            expect(page.locator("#tools button")).to_have_count(50)
            page.locator("#search").fill("unknown-tool-xyz")
            expect(page.locator("#tools")).to_have_text("Ei hakutuloksia.")
            assert page.evaluate("document.documentElement.scrollWidth <= innerWidth"), "horizontal overflow"
            assert page.evaluate(snapshot) == before, "storage mutated"
            assert not errors, errors
            page.reload()
            expect(page.locator("#tools button")).to_have_count(50)
            expect(page.locator("#favorites button")).to_have_count(0)
            assert page.evaluate(snapshot) == before, "storage changed on reload"
            assert not errors, errors
            print(f"{width}x{height} PASS: catalog, search, selection, favorites, FI/EN, mechanics, shared parameter metadata, own tools, no results, width, storage and reload", flush=True)
            ctx.close()
        browser.close()
finally:
    server.shutdown()
