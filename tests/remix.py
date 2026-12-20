"""Remix checks including the sound actually scheduled for each game event."""
import os
from playwright.sync_api import sync_playwright
url = os.getenv('BASE_URL','http://127.0.0.1:8000/')
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.getenv("CHROMIUM","/usr/bin/chromium"),args=['--no-sandbox'])
    page=browser.new_page()
    page.set_default_timeout(6000)
    page.add_init_script("""
      localStorage.setItem('pages.analytics.disabled','1');
      localStorage.setItem('rush.v1.config', JSON.stringify({slug:'two-sum',language:'Python',duration:60,level:'Normal'}));
      localStorage.setItem('rush.v1.prefs', JSON.stringify({path:'Remix',soundPack:'classic'}));
      window.samples=[];
      const start=AudioBufferSourceNode.prototype.start;
      AudioBufferSourceNode.prototype.start=function(at,offset,length) {
        samples.push([Math.round(offset*24000),this.playbackRate.value,Math.round(length*24000)]);
        return start.apply(this,arguments);
      }
    """)
    errors=[]
    page.on('pageerror',lambda err:errors.append(str(err)))
    page.clock.install()
    page.goto(url)
    page.wait_for_selector('.preview')
    click=page.click
    samples=lambda:page.evaluate('samples')
    sprite=page.evaluate("async()=> (await import('./sprite.js')).sprite")
    error_offset=sprite['error_001'][0]
    button_offsets=[v[0] for v in list(sprite.values())[:26]]
    click('#start')
    page.wait_for_function('samples.length===1')
    assert page.locator('#arena').get_attribute('data-play')=='Pulse'
    initial=samples()[0]
    assert initial[0] in button_offsets
    page.keyboard.type('~')
    assert samples()[-1][0]==error_offset
    target=page.locator('.falling').text_content()
    page.keyboard.type(target)
    for key_sound in samples()[2:2+len(target)]:
        assert key_sound[0] in button_offsets and key_sound[1:]==initial[1:]
    assert len(samples())==len(target)+3
    assert page.locator('.falling').count()==3
    assert page.locator('#arena').get_attribute('data-play')=='Volley'
    click('.falling:last-child')
    assert page.locator('.falling:last-child').evaluate("el=>el.classList.contains('active')")
    for i in range(3):
        if i: page.locator('.falling').last.click()
        page.keyboard.type(page.locator('.falling').last.text_content())
    assert page.locator('#arena').get_attribute('data-play')=='Relay'
    text=page.locator('.upcoming code').text_content()
    page.keyboard.type(page.locator('.falling').text_content())
    assert page.locator('.falling').text_content()==text
    page.keyboard.press('Escape')
    click('#quit')
    click('#mode')
    click('[data-mode=Pulse]')
    click('#settings')
    click('#pref-keys')
    click('#done')
    click('#start')
    n=len(samples())
    page.keyboard.type(page.locator('.falling').text_content()[0])
    assert len(samples())==n
    page.keyboard.type('~')
    assert samples()[-1][0]==error_offset
    click('#sound')
    n=len(samples())
    page.keyboard.type('~')
    assert len(samples())==n
    assert not errors,errors
    print('Remix gameplay, click and bleep checks passed',url)
