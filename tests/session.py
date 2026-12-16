"""End-to-end coverage for the session timer, roadmaps, live code and file history."""

import os
from playwright.sync_api import sync_playwright

url = os.getenv("BASE_URL", "http://127.0.0.1:8000/")

with sync_playwright() as p:
    browser = p.chromium.launch(
        executable_path=os.getenv("CHROMIUM", "/usr/bin/chromium"),
        args=["--no-sandbox"],
    )
    for width, height in [(1360, 845), (375, 780)]:
        page = browser.new_page(viewport={"width": width, "height": height})
        errors = []
        page.on("pageerror", lambda err: errors.append(str(err)))
        page.add_init_script("localStorage.setItem('pages.analytics.disabled','1')")
        page.set_default_timeout(6500)
        page.clock.install()
        page.goto(url)
        page.wait_for_selector(".preview")
        click = page.click
        text = page.inner_text
        click("#mode")
        click("[data-mode=Shield]")
        click("#roadmaps")
        assert page.locator("[data-route]").count() == 6
        click("[data-route=starter]")
        assert page.locator("[data-preset]").count() == 8
        click('[data-preset="3600"]')
        assert page.input_value("#minutes") == "60"
        page.fill("#seconds", "1")
        click("#setTimer [value=play]")
        assert page.locator("#timeNote.bad").is_visible()
        page.fill("#minutes", "0")
        page.fill("#seconds", "47")
        click("#setTimer [value=play]")
        assert text("#time") == "00:47"
        assert page.locator("#reset").is_visible()
        assert page.locator("#editor").is_visible()
        assert page.locator("#arena").get_attribute("data-play") == "Shield"
        assert "1/2" in text("#ringStat")
        name = text("#editorTitle")
        first = text(".falling")
        page.keyboard.type(first)
        assert first in page.locator("#liveCode").text_content()
        assert "2/2" in text("#ringStat")
        page.clock.fast_forward(2500)
        click("#reset")
        assert text("#time") == "00:47" and text("#score") == "0"
        assert name == text("#editorTitle") and first == text(".falling")
        assert first not in page.locator("#liveCode").text_content()
        assert page.evaluate("localStorage.getItem('rush.v1.rounds')") is None
        files = page.evaluate("""async () => {
          const {templates} = await import('./program.js');
          const {bySlug} = await import('./challenges.js');
          return templates[0].slugs.slice(0,3).map(s=>{
            const c = bySlug.get(s);
            const p = c.program('Python');
            return {name:c.title,slug:s,source:p.lines.map(l=>l.raw),tasks:p.tasks.map(t=>t.text)};
          });
        }""")
        for target in files[0]["tasks"]:
            assert page.locator(".falling").text_content() == target
            page.keyboard.type(target)
        assert page.locator("#liveCode code").all_text_contents() == files[0]["source"]
        page.clock.fast_forward(2000)
        assert text("#editorTitle") == files[1]["name"]
        assert text("#time") != "00:47"
        click("#skip")
        assert text("#editorTitle") == files[2]["name"]
        click("#review")
        assert page.locator("#filePicker option").count() == 3
        before = text("#time")
        page.clock.fast_forward(12000)
        assert before == text("#time")
        page.select_option("#filePicker", "0")
        assert page.locator("#fileView code").all_text_contents() == files[0]["source"]
        click("#backFromFiles")
        page.clock.fast_forward(48000)
        page.wait_for_selector("#reopen")
        assert "1 program completed" in text(".programResults")
        assert "1 skipped" in text(".programResults")
        click("#reopen")
        assert page.locator("#fileView code").all_text_contents() == files[0]["source"]
        click("#backFromFiles")
        click("#again")
        assert text("#editorTitle") == files[1]["name"]
        click("#pause")
        click("#quit")
        page.reload()
        click("#start")
        assert text("#editorTitle") == files[1]["name"]
        click("#pause")
        click("#quit")
        click("#random")
        click("#mode")
        click("[data-mode=Surge]")
        click("#timerOptions")
        click('[data-preset="300"]')
        click("#setTimer button[type=submit]:not([value])")
        assert text("#time") == "05:00"
        click("#start")
        assert text("#ringStat") == "×2"
        first = page.locator(".falling").text_content()
        page.keyboard.type(first)
        assert int(text("#score")) == len(first) * 20
        page.clock.fast_forward(6000)
        assert text("#ringStat") == "×1"
        previous = text("#editorTitle")
        click("#skip")
        assert text("#editorTitle") != previous
        assert text("#time") < "05:00"
        if width == 375:
            page.set_viewport_size({"width": 320, "height": 369})
            page.wait_for_function("document.body.classList.contains('compact')")
            for control in ["#reset", "#typing", "#editor", ".falling"]:
                rect = page.locator(control).bounding_box()
                assert rect["y"] >= 0 and rect["y"] + rect["height"] <= 370, (
                    control,
                    rect,
                )

        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
        assert not errors, errors
        print(width, "session passed", url, flush=True)
        page.close()
