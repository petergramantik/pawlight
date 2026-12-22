"""Run from repository root with Playwright and Chromium installed."""
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from tempfile import TemporaryDirectory
from threading import Thread
import shutil
import subprocess
from playwright.sync_api import sync_playwright


class Handler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(root), **kwargs)

    def log_message(self, *args):
        pass


def publish(version):
    for name in ("app.js", "index.html", "updates.js", "aktualizace.html", "guide.js", "handbook.js"):
        shutil.copy(name, root)
    (root / "sw.js").write_text(Path("sw.js").read_text().replace("pawlight-8", f"pawlight-{version}"))


with TemporaryDirectory() as tmp, sync_playwright() as pw:
    root = Path(tmp)
    subprocess.run(["git", "archive", "8c133b3", "-o", str(root / "old.tar")], check=True)
    subprocess.run(["tar", "-xf", str(root / "old.tar"), "-C", tmp], check=True)
    server = ThreadingHTTPServer(("127.0.0.1", 0), Handler)
    Thread(target=server.serve_forever, daemon=True).start()
    url = f"http://127.0.0.1:{server.server_port}/"
    browser = pw.chromium.launch(executable_path=shutil.which("chromium"))
    ctx = browser.new_context(viewport={"width":360,"height":800}, is_mobile=True, has_touch=True)
    page = ctx.new_page()
    page.set_default_timeout(10000)
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    def click(text):
        page.get_by_text(text, exact=True).first.click()
    def saved():
        page.wait_for_function('D?.recipes.some(r => r.title === "Levandule")')
    page.goto(url)
    page.wait_for_function("!!navigator.serviceWorker.controller")
    click("Vytvořit")
    page.get_by_label("Název", exact=True).first.fill("Levandule")
    click("Uložit recept")
    saved()
    publish(8)
    page.goto(url+"aktualizace.html")
    click("Aktualizovat nyní")
    page.wait_for_selector("#guide")
    saved()
    click("Rádce")
    page.wait_for_selector("#reader[open]")
    page.keyboard.press("Escape")
    print("2.0 → 2.2 OK")
    page.locator("#settings").click()
    click("Vyhledat aktualizace")
    page.get_by_text("Používáš nejnovější dostupnou verzi.").wait_for()
    page.keyboard.press("Escape")
    publish(9)
    page.reload()
    click("Později")
    page.locator("#settings").click()
    click("Vyhledat aktualizace")
    with page.expect_navigation():
        click("Aktualizovat nyní")
    saved()
    assert "pawlight-9" in page.evaluate("caches.keys()")
    print("Automatic, later and manual OK")
    click("Vytvořit")
    page.get_by_label("Název", exact=True).first.fill("Rozepsaná")
    publish(10)
    page.locator("#settings").click()
    click("Vyhledat aktualizace")
    page.get_by_text("Aktualizace je připravená. Nejdřív dokonči úpravu receptu.").wait_for()
    page.keyboard.press("Escape")
    assert page.get_by_label("Název", exact=True).first.input_value()=="Rozepsaná"
    click("Uložit recept")
    page.locator("#settings").click()
    click("Vyhledat aktualizace")
    with page.expect_navigation():
        click("Aktualizovat nyní")
    saved()
    ctx.set_offline(True)
    page.reload()
    saved()
    page.locator("#settings").click()
    click("Vyhledat aktualizace")
    page.get_by_text("Pro kontrolu aktualizací se připoj k internetu.").wait_for()
    assert not errors, errors
    print("Draft and offline OK")
    browser.close()
    server.shutdown()
