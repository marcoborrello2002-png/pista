import sys, pathlib
from playwright.sync_api import sync_playwright
url = 'file://' + str(pathlib.Path(__file__).resolve().parent.parent / 'docs/index.html')
out = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else '/tmp/shots'); out.mkdir(exist_ok=True)
errs = []
with sync_playwright() as p:
    b = p.chromium.launch()
    ctx = b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, is_mobile=True, has_touch=True)
    pg = ctx.new_page()
    pg.on('pageerror', lambda e: errs.append('pageerror: ' + str(e)))
    pg.on('console', lambda m: m.type == 'error' and 'net::' not in m.text and 'Failed to load resource' not in m.text and errs.append('console: ' + m.text))
    pg.clock.install()
    pg.goto(url); pg.wait_for_timeout(300)
    pg.screenshot(path=str(out / '1-home.png'), full_page=True)
    pg.click('#bStart'); pg.click('[data-eq="0"]')
    assert pg.is_visible('#pl'), 'player non visibile'
    assert 'riscaldamento' in pg.inner_text('#pMid'), pg.inner_text('#pMid')
    pg.clock.run_for(60_000); 
    t1 = pg.inner_text('#pT'); print('dopo 60s timer =', t1); assert t1 == '4:00', t1
    # catch-up: salta 5 minuti di riscaldamento + 30s della prima corsa
    pg.clock.run_for(270_000)
    print('dopo 5:30 ->', pg.inner_text('.plLabel'), pg.inner_text('#pT'))
    assert pg.inner_text('.plLabel') == 'Corri' and pg.inner_text('#pT') == '0:30'
    pg.screenshot(path=str(out / '2-run.png'))
    # Reload: la seduta deve essere ripristinabile
    pg.reload(); pg.wait_for_timeout(300)
    assert 'in corso' in pg.inner_text('#next'), pg.inner_text('#next')
    pg.click('#bResume'); assert pg.inner_text('#pGo') == 'Riprendi'
    # salta fino al primo esercizio
    for _ in range(40):
        if pg.inner_text('#pGo') == 'Fatto': break
        pg.click('#pSkip')
    pg.click('#pGo')  # riprendi se in pausa
    print('esercizio:', pg.inner_text('.plLabel'))
    pg.screenshot(path=str(out / '3-ex.png'))
    # blocco
    pg.click('#pLock'); assert pg.is_visible('#lock')
    pg.screenshot(path=str(out / '4-lock.png'))
    box = pg.locator('#hold').bounding_box(); pg.mouse.move(box['x']+40, box['y']+40); pg.mouse.down(); pg.clock.run_for(1700); pg.wait_for_timeout(50); pg.mouse.up()
    assert not pg.is_visible('#lock'), 'lock non sbloccato'
    # fino alla fine
    for _ in range(80):
        if not pg.is_visible('#pl'): break
        pg.click('#pSkip')
    assert pg.is_visible('#sheet'), 'feedback non mostrato'
    pg.click('[data-m="gambe"] [data-v="facile"]'); pg.click('#fbSave')
    print('feedback:', pg.inner_text('#fbOut')[:120])
    pg.screenshot(path=str(out / '5-feedback.png'))
    pg.click('#fbClose')
    pg.click('#qWalk'); pg.click('[data-m="20"]')
    pg.click('#qBreath'); pg.click('[data-b="coerenza"]'); pg.clock.run_for(2500)
    pg.screenshot(path=str(out / '6-breath.png'))
    pg.click('#pClose')
    print('consiglio ora:', pg.inner_text('#next h2'), '|', pg.inner_text('.why'))
    # Cambia -> solo corsa
    pg.click('#bChange'); pg.screenshot(path=str(out / '9-change.png'))
    pg.click('[data-t="corsa"]')
    for _ in range(40):
        if not pg.is_visible('#pl'): break
        pg.click('#pSkip')
    print('dopo solo corsa:', pg.inner_text('#sheetIn h3'))
    pg.click('[data-m="__run"] [data-v="troppo"]'); pg.click('#fbSave'); print('esito corsa:', pg.inner_text('#fbOut')[:90]); pg.click('#fbClose')
    assert 'settimana 1, uscita 2' in pg.inner_text('#runTxt'), pg.inner_text('#runTxt')
    # Libreria
    pg.click('#qLib'); pg.click('[data-d="10"]'); pg.screenshot(path=str(out / '10-lib.png'))
    pg.click('[data-g="addome"]')
    print('libreria primo passo:', pg.inner_text('.plLabel'))
    for _ in range(60):
        if not pg.is_visible('#pl'): break
        pg.click('#pSkip')
    pg.click('#fbSave'); pg.click('#fbClose')
    pg.click('#bVoice'); print('voce:', pg.inner_text('#bVoice'))
    print('settimana:', pg.inner_text('#wkMin'))
    pg.screenshot(path=str(out / '7-home-after.png'), full_page=True)
    pg.emulate_media(color_scheme='dark'); pg.screenshot(path=str(out / '8-dark.png'), full_page=True)
    b.close()
print('ERRORS:', errs if errs else 'none')
