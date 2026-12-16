"""Verify audio playback, motion, customization, fullscreen, roadmap and the statistics dashboard."""
from playwright.sync_api import sync_playwright
import os
url=os.getenv("BASE_URL","http://127.0.0.1:8000/")
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=os.getenv("CHROMIUM","/usr/bin/chromium"),args=["--no-sandbox"])
    pg=b.new_page(viewport={"width":1300,"height":900})
    pg.set_default_timeout(6000)
    errors=[]
    pg.on("pageerror",lambda e:errors.append(str(e)))
    pg.add_init_script("""
      localStorage.setItem('pages.analytics.disabled','1');
      window.samples=[];
      const start=AudioBufferSourceNode.prototype.start;
      AudioBufferSourceNode.prototype.start=function(...args){
        samples.push(args[1]);return start.apply(this,args)
      }
    """)
    pg.goto(url)
    click=pg.click
    click('#fullscreen')
    pg.wait_for_function("document.fullscreenElement || document.body.classList.contains('expanded')")
    pg.wait_for_function("samples.length===1")
    click('#fullscreen')
    pg.wait_for_function("!document.fullscreenElement && !document.body.classList.contains('expanded')")
    for i in range(24):
        click('[data-seconds="60"]')
    assert pg.evaluate("new Set(samples).size")==26
    click('#sound')
    click('#settings')
    pg.select_option('#pref-world','Jade')
    pg.select_option('#pref-size','Large')
    pg.select_option('#pref-path','Drift')
    click('#done')
    assert pg.evaluate("samples.length")==26
    pg.reload()
    assert pg.evaluate('document.body.dataset.world')=='Jade'
    pg.clock.install()
    for style in ['Drift','Rain','Rise','Portals']:
        click('#settings')
        pg.select_option('#pref-path',style)
        click('#done')
        click('#start')
        box=pg.locator('.falling').first
        pg.clock.fast_forward(600)
        before=box.evaluate('el=>({x:el.offsetLeft,y:el.offsetTop})')
        pg.clock.fast_forward(1400)
        after=box.evaluate('el=>({x:el.offsetLeft,y:el.offsetTop})')
        if style=='Rise': assert after['y']<before['y']
        if style=='Portals': assert abs(after['y']-before['y'])<1
        if style=='Drift': assert abs(after['x']-before['x'])>3
        if style=='Rain': assert after['y']>before['y']
        pg.keyboard.press('Escape')
        click('#quit')
    click('nav [data-page=challenges]')
    assert pg.locator('.node').count()==16
    click('[data-topic="Advanced graphs"]')
    assert pg.locator('.card').count()==7
    pg.select_option('#tier','Advanced')
    assert pg.locator('.card').count()==3
    click('[data-challenge="word-ladder"]')
    click('#drill')
    click('[data-seconds="30"]')
    for i in range(2):
        click('#start' if i==0 else '#again')
        for j in range(3):
            pg.clock.fast_forward(600)
            first=pg.locator('.falling').first.text_content()
            pg.keyboard.type(('~' if j==0 else '')+first)
        for j in range(8):pg.clock.fast_forward(4000)
        pg.wait_for_selector('#again')
        assert pg.locator('.recap .earned').inner_text().find('XP')>=0
        if i: assert 'Compared with' in pg.locator('.recap').inner_text()
    click('nav [data-page=stats]')
    assert pg.locator('.topicStats').count()==1
    click('.topicStats summary')
    assert 'Word Ladder' in pg.locator('.inside').inner_text()
    pg.select_option('#trendField','accuracy')
    assert pg.locator('#trend button').count()==2
    for width in [1300,390,320]:
        pg.set_viewport_size({'width':width,'height':850})
        pg.wait_for_timeout(200)
        pg.screenshot(path='/tmp/stats%d.png'%width,full_page=True)
        assert pg.evaluate('document.documentElement.scrollWidth <= innerWidth'), width
    click('[data-trend="0"]')
    click('nav [data-page=challenges]')
    pg.select_option('#statusFilter',pg.evaluate("JSON.parse(localStorage.getItem('rush.v1.progress')).problems['word-ladder'].lines.Python.length===6?'Mastered':'In progress'"))
    assert pg.locator('.card').count()==1
    pg.evaluate("localStorage.removeItem('rush.v1.progress')")
    pg.reload()
    click('nav [data-page=stats]')
    assert pg.locator('.topicStats').count()==1
    assert not errors,errors
    print('Upgrade tests passed',url)
