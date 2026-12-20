"""Play the new modes and follow misses into editor, report and unscored practice."""

from playwright.sync_api import sync_playwright
import os

url = os.getenv("BASE_URL", "http://127.0.0.1:8000/")
with sync_playwright() as p:
    browser = p.chromium.launch(
        executable_path=os.getenv("CHROMIUM", "/usr/bin/chromium"),
        args=["--no-sandbox"],
    )
    for width, height in [(1280, 800), (360, 780)]:
        page = browser.new_page(viewport={"width": width, "height": height})
        page.set_default_timeout(7000)
        page.add_init_script("""localStorage.setItem('pages.analytics.disabled','1');
          if(!localStorage.getItem('rush.v1.config')) {
            localStorage.setItem('rush.v1.config',JSON.stringify({language:'Python',slug:'two-sum',duration:30,level:'Normal'}));
          }""")
        page.clock.install()
        errors = []
        page.on("pageerror", lambda err: errors.append(str(err)))
        page.goto(url)
        click = page.click
        text = page.text_content
        loc = page.locator
        clock = page.clock.fast_forward

        def fits():
            assert page.evaluate("document.documentElement.scrollWidth<=innerWidth"), (
                width,
                page.title(),
            )

        def quit_round():
            page.keyboard.press("Escape")
            click("#quit")

        def profile():
            return page.evaluate("JSON.parse(localStorage.getItem('rush.v1.progress'))")

        click("#start")
        first = text(".falling")
        page.keyboard.type("~" + first[:2])
        clock(8100)
        assert text("#score") == "0"
        assert text("#liveCode .autoFill") == first
        assert text(".falling") != first
        click("#review")
        assert text("#fileView .autoFill") == first
        click("#jumpMiss")
        assert text("#fileView .atMiss") == first
        click("#backFromFiles")
        clock(24000)
        page.wait_for_selector("#reopen")
        fits()
        r = page.evaluate("JSON.parse(localStorage.getItem('rush.v1.rounds'))[0]")
        assert r["score"] == 0 and r["xp"] == 0 and r["correct"] == 2
        assert r["missed"] >= 1 and r["log"][0]["points"] == 0
        click("#reopen")
        assert loc("#fileView .autoFill").first.text_content() == first
        click("#backFromFiles")
        click("#retrySet")
        assert text("#exercise") == first
        page.keyboard.type(first)
        if loc("#exercise").count():
            assert text("#exercise") != first
        click("#close")
        assert profile()["score"] == 0
        click("nav [data-page=train]")
        fits()
        assert loc(".keyGrid button").count() >= 2
        click("#keyDrill")
        assert "d" in text("#exercise")
        click("#close")
        if loc("#dueNow").is_enabled():
            click("#dueNow")
            page.keyboard.type(text("#exercise"))
            click("#close")
        click("#goals")
        page.fill("#paceGoal", "32")
        page.fill("#dayGoal", "3")
        click("#goalForm button")
        assert "32 WPM" in text(".habit")
        click("#untimed")
        clock(90000)
        assert text("#exercise") == first
        click("#close")
        click("nav [data-page=challenges]")
        click("#listView")
        page.fill("#search", "two sum")
        click("[data-challenge=two-sum]")
        click("#saveProblem")
        click("#close")
        page.reload()
        click("nav [data-page=train]")
        click("#playSaved")
        assert text("#editorTitle") == "Two Sum"
        assert text("#paceValue") == "/32"
        quit_round()
        click("#daily")
        dailyTitle = text("#dialog h3")
        click("#runDaily")
        assert text("#editorTitle") == dailyTitle
        quit_round()
        for world, mode in [
            ("Summit", "Mosaic"),
            ("Terminal", "Race"),
            ("Reef", "Boss"),
            ("Sunset", "Memory"),
        ]:
            click("#chooseWorld")
            click("[data-scene=" + world + "]")
            assert loc("body").get_attribute("data-world") == world
            click("#mode")
            click("[data-mode=" + mode + "]")
            fits()
            assert loc(".demo" + mode).is_visible()
            click("#start")
            assert loc("#arena").get_attribute("data-play") == mode
            if mode == "Mosaic":
                for i in [2, 0, 1]:
                    selector = '[data-tile="' + str(i) + '"]'
                    click(selector)
                    page.keyboard.type(text(selector + " code").replace("·", " "))
                assert text("#score") == str(len(first) * 10)
            elif mode == "Race":
                assert "32 WPM" in text(".arcTitle")
                page.keyboard.type(first)
                assert text("#score") == str(len(first) * 10 + 30)
            elif mode == "Boss":
                assert "45 HP" in text(".arcTitle")
                page.keyboard.type(first)
                assert "45 HP" not in text(".arcTitle")
            else:
                clock(6000)
                assert first not in text(".falling")
                click(".peek")
                assert text(".falling") == first
                page.keyboard.type(first)
                assert text("#score") == str(len(first) * 10)
            assert text("#accuracy") == "100%"
            assert first in text("#liveCode")
            fits()
            quit_round()
        assert not errors, errors
        print(
            width,
            "arcade, themes, practice, missed blocks and saved playlists passed",
            url,
            flush=True,
        )
        page.close()
