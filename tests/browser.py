"""Playwright smoke test. Start the static file server at the project root first."""
import os
from playwright.sync_api import sync_playwright
url = os.getenv("BASE_URL", "http://127.0.0.1:8000/")
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.getenv("CHROMIUM","/usr/bin/chromium"), args=["--no-sandbox"])
    for width,height in [(1280,800),(375,780)]:
        page=browser.new_page(viewport={"width":width,"height":height})
        errors=[]
        page.on("pageerror",lambda err: errors.append(str(err)))
        page.add_init_script("localStorage.setItem('pages.analytics.disabled','1')")
        page.set_default_timeout(4000)
        page.clock.install()
        page.goto(url)
        page.wait_for_selector('.chip')
        page.evaluate('document.fonts.ready')
        click=page.click
        def fits():
            assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
        fits()
        click('#settings')
        click('#pref-motion')
        click('#done')
        click('#help')
        click('#gotIt')
        click('nav [data-page=challenges]')
        click("#listView")
        assert page.locator('.card').count()==1000
        fits()
        page.select_option('#language','C++')
        page.fill('#search','two sum')
        assert page.locator('.card').count()>=1
        click('[data-challenge=two-sum]')
        click('#drill')
        click('[data-seconds="30"]')
        click('#start')
        first=page.locator('.falling').first.text_content()
        page.keyboard.type('~'+first)
        assert page.inner_text('#score')==str(len(first)*10)
        page.keyboard.press('Escape')
        before=page.inner_text('#time')
        page.clock.fast_forward(3500)
        assert page.inner_text('#time')==before
        click('#resume')
        page.clock.fast_forward(4200)
        page.keyboard.press("Tab")
        assert page.locator('.active').count()==1
        fits()
        page.screenshot(path='/tmp/round%d.png'%width)
        for i in range(7):
            page.clock.fast_forward(4000)
        page.wait_for_selector('#again')
        fits()
        page.screenshot(path='/tmp/results%d.png'%width,full_page=True)
        stored=page.evaluate("JSON.parse(localStorage.getItem('rush.v1.rounds'))[0]")
        assert stored['cleared']==1 and stored['missed']>=1 and stored['errors']==1
        page.reload()
        click('nav [data-page=stats]')
        click('[data-index="0"]')
        click('#again')
        click('#pause')
        click('#restart')
        click('#pause')
        click('#quit')
        click('.dropdown:first-child .select')
        click('[data-value="Graphs"]')
        click('.dropdown:last-child .select')
        click('[data-value="Hard"]')
        page.keyboard.press("Enter")
        page.wait_for_selector('#input',state='attached')
        page.wait_for_selector('.falling')
        page.keyboard.insert_text('~')
        assert page.inner_text('#accuracy')=='0%'
        click('#pause')
        click('#quit')
        click('nav [data-page=stats]')
        click('#clear')
        click('#confirm')
        assert page.locator('.empty').is_visible()
        assert not errors,errors
        print(width,'passed',flush=True)
        page.close()
