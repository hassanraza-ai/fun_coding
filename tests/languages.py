"""Check language coverage, complete Mosaic tiles and the actual audio events."""

import os

from playwright.sync_api import sync_playwright

url = os.getenv("BASE_URL", "http://127.0.0.1:8000/")
languages = {
    "Python": "py",
    "JavaScript": "js",
    "C++": "cpp",
    "TypeScript": "ts",
    "Java": "java",
    "C#": "cs",
    "C": "c",
    "Rust": "rs",
    "PHP": "php",
    "Go": "go",
}

with sync_playwright() as p:
    b = p.chromium.launch(
        executable_path=os.getenv("CHROMIUM", "/usr/bin/chromium"),
        args=["--no-sandbox"],
    )
    pg = b.new_page(viewport={"width": 1280, "height": 860})
    pg.set_default_timeout(10000)
    pg.add_init_script("""
      localStorage.setItem('pages.analytics.disabled','1');
      window.samples=[];
      const start=AudioBufferSourceNode.prototype.start;
      AudioBufferSourceNode.prototype.start=function(at,offset,length) {
        samples.push([Math.round(offset*24000),Math.round(length*24000)]);
        return start.apply(this,arguments);
      }
    """)
    errors = []
    pg.on("pageerror", lambda error: errors.append(str(error)))
    pg.goto(url)
    click = pg.click
    loc = pg.locator

    def fits():
        assert pg.evaluate("document.documentElement.scrollWidth<=innerWidth")

    def prefs():
        return pg.evaluate("JSON.parse(localStorage.getItem('rush.v1.prefs'))")

    def samples():
        return pg.evaluate("window.samples")

    pg.wait_for_selector(".preview")
    click("#keySounds")
    pg.wait_for_function("samples.length===1")
    assert prefs()["soundPack"] == "rain"
    for i, pack in enumerate(
        ["rain", "topre", "brown", "violet", "vintage", "spring", "classic"]
    ):
        n = len(samples())
        click(f'[data-listen="{pack}"]')
        pg.wait_for_function(f"samples.length==={n + 3}")
        if i < 6:
            assert samples()[-3:] == [[(i * 26 + j) * 2400, 2160] for j in range(3)], (
                pack
            )
        assert prefs()["soundPack"] == "rain"
    click('[data-pack="spring"]')
    assert prefs()["soundPack"] == "spring"
    click("#soundDone")
    click("#mode")
    click('[data-mode="Mosaic"]')
    pg.reload()
    pg.wait_for_selector(".demoMosaic")
    assert prefs()["soundPack"] == "spring"
    assert sorted(loc(".sampleTile").all_text_contents()) == ["1return·", "2mid"]
    click("#settings")
    click("#chooseSound")
    assert loc('[data-pack="spring"]').get_attribute("aria-pressed") == "true"
    click("#soundDone")
    click("#done")
    error_offset = pg.evaluate(
        "async()=> (await import('./sprite.js')).sprite.error_001[0]"
    )
    pg.evaluate(
        """localStorage.setItem('rush.v1.config',JSON.stringify({language:'Python',slug:'two-sum',duration:60,level:'Normal'}));"""
    )
    pg.reload()
    for i, (lang, ext) in enumerate(languages.items()):
        pg.set_viewport_size({"width": [1280, 360, 320][i % 3], "height": 800})
        click("[aria-controls=menu-language]")
        assert loc("#menu-language button").count() == 10
        click(f'[data-setting="language"][data-value="{lang}"]')
        fits()
        click("#start")
        pg.wait_for_selector(".tiles button")
        assert pg.text_content("#filename").endswith("two_sum." + ext), lang
        expected = pg.evaluate(
            """async lang=> (await import('./challenges.js')).bySlug.get('two-sum').program(lang).tasks[0].text""",
            lang,
        )
        assert pg.text_content(".falling") == expected, lang
        tiles = pg.evaluate(
            """()=>Array.from(document.querySelectorAll('[data-tile]')).sort((a,b)=>a.dataset.tile-b.dataset.tile).map(b=>b.querySelector('code').textContent.replaceAll('·',' '))"""
        )
        assert "".join(tiles) == expected and 1 <= len(tiles) <= 3, (tiles, expected)
        assert loc("[data-tile] code").evaluate_all(
            "items=>items.every(e=>e.scrollWidth<=e.clientWidth+1)"
        )
        fits()
        pg.wait_for_function("samples.length>0")
        pg.keyboard.type("~")
        assert samples()[-1][0] == error_offset, (lang, samples()[-3:])
        for j, tile in reversed(list(enumerate(tiles))):
            click(f'[data-tile="{j}"]')
            assert 5 * 26 * 2400 <= samples()[-1][0] < 6 * 26 * 2400
            pg.keyboard.type(tile)
        assert int(pg.text_content("#score")) == len(expected) * 10
        assert all(
            5 * 26 * 2400 <= offset < 6 * 26 * 2400 and length == 2160
            for offset, length in samples()[-len(tiles[0]) - 1 : -1]
        )
        pg.keyboard.press("Escape")
        click("#quit")
    click("nav [data-page=challenges]")
    pg.select_option("#language", "PHP")
    click("#listView")
    assert loc("[data-challenge]").count() == 162
    assert pg.text_content("#catalogSize") == "162"
    pg.select_option("#language", "Java")
    assert loc("[data-challenge]").count() == 1000
    slug = pg.evaluate(
        """async()=> (await import('./challenges.js')).challenges.find(c=>!c.available.includes('PHP')).slug"""
    )
    click(f'[data-challenge="{slug}"]')
    click("#saveProblem")
    click("#close")
    click("nav [data-page=train]")
    pg.select_option("#trainLanguage", "PHP")
    assert loc("#playSaved").is_disabled()
    click(f'[data-open="{slug}"]')
    click("[data-lang=Rust]" if loc("[data-lang=Rust]").count() else "[data-lang=Java]")
    click("#drill")
    click("#start")
    assert pg.text_content("#filename").endswith((".java", ".rs"))
    pg.keyboard.press("Escape")
    click("#quit")
    click("#sound")
    n = len(samples())
    click("#keySounds")
    assert loc('[data-listen="rain"]').is_disabled()
    click('[data-pack="rain"]')
    assert len(samples()) == n
    click("#enableAudio")
    pg.wait_for_function(f"samples.length==={n + 3}")
    assert not errors, errors
    print(
        "10 languages, Mosaic, saved filters, audio previews, selection, typing and error bleep passed",
        url,
    )
