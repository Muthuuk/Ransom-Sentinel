"""Opens the app in a real browser and uses every screen. Run: python tests/test_browser.py
Needs: pip install playwright && playwright install chromium"""
import functools, http.server, os, pathlib, threading
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
SHOTS = os.environ.get("SHOTS")  # optional folder for screenshots


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


server = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Quiet, directory=str(ROOT)))
threading.Thread(target=server.serve_forever, daemon=True).start()
URL = f"http://127.0.0.1:{server.server_port}/"
BEST = ["a"] * 9

with sync_playwright() as pw:
    browser = pw.chromium.launch()
    for label, size in {"desktop": (1280, 900), "phone": (390, 844)}.items():
        page = browser.new_page(viewport={"width": size[0], "height": size[1]}, accept_downloads=True)
        errors, requests = [], []
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.on("console", lambda m: errors.append(m.text) if m.type == "error" and "ERR_" not in m.text else None)
        page.on("request", lambda r: requests.append(r.url + (r.post_data or "")))
        page.route("https://**", lambda r: r.abort())  # nothing outside is needed for the app to work
        page.goto(URL)
        assert page.locator("#consentGo").is_disabled()
        page.check("#consentOk")
        page.click("#consentGo")

        def shot(name):
            # Nothing may be wider than the screen.
            assert page.evaluate("document.documentElement.scrollWidth <= window.innerWidth + 1"), f"{label}: {name} is wider than the screen"
            if SHOTS:
                page.screenshot(path=f"{SHOTS}/{label}-{name}.png", full_page=True)

        # The red button is in the page header, so it is there on every screen.
        for tile in ["exercise", "debrief", "plan", "ready", "real", "feedback", "about"]:
            page.click(f'.tile[data-id="{tile}"]')
            assert page.locator("#btnReal").is_visible() and page.locator("#panel .card").count() >= 1, tile
            shot(tile)

        # Before any run, the debrief and the plan say what to do first instead of showing an empty result.
        page.click('.tile[data-id="debrief"]')
        assert "Finish the exercise first" in page.locator("#panel").inner_text()

        # 1. Run the exercise without the clock, choosing the recommended answer each time.
        page.click('.tile[data-id="exercise"]')
        page.check("#org_school")
        page.uncheck("#rs_clock")
        page.click("#btnStart")
        assert "Ashgrove Academy" in page.locator("#panel").inner_text() and page.locator("#clock").count() == 0
        for i, option in enumerate(BEST):
            assert f"decision {i + 1} of 9" in page.locator("#panel .when").inner_text().lower()
            # The answer is not shown before the choice is made.
            assert "Recommended" not in page.locator("#panel").inner_text() and page.locator("#panel .result").count() == 0
            if i == 3:
                shot("decision")
            page.click(f'.option[data-option="{option}"]')
            assert "recommended practice" in page.locator("#panel .result").inner_text()
            if i == 3:
                shot("outcome")
            page.click("#btnNext")
        # 2. Debrief: full marks, top result, and a chart with a table of the same numbers.
        text = page.locator("#panel").inner_text()
        assert "27 of 27 points (100%)" in text and page.locator("#panel .pill").first.inner_text() == "Well prepared in this exercise"
        assert page.locator("#panel figure.chart").count() == 1 and page.locator("#panel figure.chart details table").count() == 1
        assert "not an audit" in text
        shot("debrief-done")

        # A serious mistake caps the result even when everything else is right.
        page.click("text=Run it again")
        page.uncheck("#rs_clock")
        page.click("#btnStart")
        for i in range(9):
            page.click('.option[data-option="c"]' if i == 3 else '.option[data-option="a"]')
            page.click("#btnNext")
        text = page.locator("#panel").inner_text()
        assert page.locator("#panel .pill").first.inner_text() == "Needs work" and "paying the ransom in secret" in text and "fixed rules lowered it" in text

        # The clock: when it runs out, "no decision" is recorded and the exercise moves on.
        page.click("text=Run it again")
        page.evaluate("window.RSApp.setSeconds(2)")
        page.check("#rs_clock")
        page.click("#btnStart")
        assert page.locator("#clock").is_visible()
        page.wait_for_selector("#panel .result", timeout=6000)
        assert "The clock ran out" in page.locator("#panel .result").inner_text()
        page.evaluate("window.RSApp.setSeconds(60)")
        # Leaving the screen stops the clock, so it cannot answer a question the user is no longer looking at.
        page.click("#btnNext")
        page.click('.tile[data-id="about"]')
        page.wait_for_timeout(1500)
        assert "About Ransom-Sentinel" in page.locator("#panel").inner_text()

        # 3 and 4. Readiness check feeds the improvement plan; a missing backup is always a serious gap.
        page.click('.tile[data-id="exercise"]')
        page.click("button:text-is('Start again')") if page.locator("button:text-is('Start again')").count() else None
        page.click("#btnExample")
        assert page.locator("#panel .pill").first.inner_text() == "Getting there" and "72-hour" in page.locator("#panel").inner_text()
        page.click('.tile[data-id="ready"]')
        for q in ["backup", "plan", "leadname", "contacts", "disconnect", "manual", "twostep", "updates", "policy", "exercise"]:
            page.check(f"#ready_{q}_{'no' if q == 'backup' else 'yes'}")
        assert page.locator("#readyResult .pill").inner_text() == "Serious gaps" and "backup" in page.locator("#readyResult").inner_text()
        page.click("text=Add to the improvement plan")
        text = page.locator("#panel").inner_text()
        assert "From the exercise" in text and "From the readiness check" in text and "First" in text
        shot("plan-done")
        with page.expect_download() as d:
            page.click("#btnReport")
        report = pathlib.Path(d.value.path()).read_text(encoding="utf-8")
        assert "Improvement plan" in report and "Exercise debrief" in report and "Readiness check" in report

        # 5. The red button: first-hour steps and checked contacts.
        page.click("#btnReal")
        text = page.locator("#panel").inner_text()
        assert "Disconnect the affected computers" in text and "0300 123 2040" in text and "0303 123 1113" in text and "72 hours" in text

        # Guided tour runs to the end, and the exercise works by keyboard alone.
        page.click("#btnTour")
        for _ in range(6):
            page.click("#tour button:text-is(\"Next\")")
        assert "red button" in page.locator("#tour").inner_text().lower()
        page.click("#tour button:text-is(\"Close\")")
        page.click('.tile[data-id="exercise"]')
        if page.locator("button:text-is('Start again')").count():
            page.click("button:text-is('Start again')")
        page.uncheck("#rs_clock")
        page.focus("#btnStart")
        page.keyboard.press("Enter")
        page.focus('.option[data-option="a"]')
        page.keyboard.press("Enter")
        assert page.locator("#panel .result").count() == 1

        # The guide page opens, and its red button leads to the first-hour steps.
        page.goto(URL + "guide.html")
        page.click("text=This is really happening")
        page.wait_for_selector("ol.steps")

        assert not errors, errors
        outside = [r for r in requests if not r.startswith(URL)]
        assert all(r.startswith("https://gc.zgo.at/") or r.startswith("https://muthu-ai-apps.goatcounter.com/") for r in outside), outside
        page.close()
        print(f"{label}: all screens work")
    browser.close()
server.shutdown()
print("All browser tests passed.")
