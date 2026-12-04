import sys, json, pathlib
from playwright.sync_api import sync_playwright
root = pathlib.Path(__file__).resolve().parent.parent
url = 'file://' + str(root / 'docs/index.html')
out = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else '/tmp/v3'); out.mkdir(exist_ok=True)
errs = []
seed = {"v":1,"runIdx":7,"runEasy":0,"sessionsDone":5,"active":None,
 "moves":{"gambe":{"level":2,"score":1,"lastTroppo":False},"spinta":{"level":1,"score":0,"lastTroppo":False},"glutei":{"level":2,"score":0,"lastTroppo":False},"core":{"level":1,"score":1,"lastTroppo":False},"schiena":{"level":1,"score":0,"lastTroppo":False}},
 "log":[{"t":"seduta","d":"2026-11-24","min":33,"type":"A","moves":["gambe","glutei","core"],"runMax":90},
        {"t":"seduta","d":"2026-11-27","min":34,"type":"B","moves":["spinta","schiena","core"],"runMax":180},
        {"t":"cammino","d":"2026-11-28","min":30},
        {"t":"libreria","d":"2026-11-29","min":0,"dur":10,"name":"Cervicale · 10'","moves":[],"goal":"cervicale"},
        {"t":"seduta","d":"2026-12-01","min":36,"type":"C","moves":["gambe","spinta","glutei","core","schiena"],"runMax":300},
        {"t":"cammino","d":"2026-12-02","min":20}],
 "weights":[{"d":"2026-11-16","kg":92.4},{"d":"2026-11-23","kg":91.8},{"d":"2026-11-30","kg":91.5}],
 "forma":[{"w":"2026-11-02","score":4},{"w":"2026-11-09","score":8},{"w":"2026-11-16","score":13},{"w":"2026-11-23","score":18}],
 "steps":{}, "savedAt": 1}
with sync_playwright() as p:
    b = p.chromium.launch()
    ctx = b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, is_mobile=True, has_touch=True)
    pg = ctx.new_page()
    pg.on('pageerror', lambda e: errs.append('pageerror: ' + str(e)))
    pg.on('console', lambda m: m.type == 'error' and 'net::' not in m.text and 'Failed to load' not in m.text and errs.append('console: ' + m.text))
    pg.clock.install(time='2026-12-07T09:00:00')  # lunedì
    pg.add_init_script(f"localStorage.setItem('pista.v1', {json.dumps(json.dumps(seed))})")
    pg.goto(url); pg.wait_for_timeout(300)
    assert pg.is_visible('#recap'), 'riepilogo non visibile'
    print('riepilogo:', pg.inner_text('#recap').replace('\n', ' | ')[:200])
    # passi incollati
    pg.click('#bHow'); pg.fill('#hp', 'PISTA\n2026-12-01;8421\n2026-12-02;10234\n2026-12-03;6500\n2026-12-04;9100\n2026-12-05;12000\n2026-12-06;4300\n2026-12-07;2100'); pg.click('#hpOk'); pg.clock.run_for(1000)
    print('passi:', pg.inner_text('#passi').split('\n')[0])
    # peso
    pg.click('#bW'); pg.fill('#kg', '90,9'); pg.click('#kgOk')
    print('peso:', pg.inner_text('#peso').replace('\n', ' | ')[:160])
    print('forma:', pg.inner_text('#forma').split('\n')[0:3])
    pg.screenshot(path=str(out / 'home.png'), full_page=True)
    # energia: stanco
    pg.click('#bStart'); pg.click('[data-e="stanco"]'); pg.screenshot(path=str(out / 'energia.png'))
    pg.click('[data-eq="0"]'); assert pg.is_visible('#pl')
    print('player:', pg.inner_text('.plLabel')); pg.click('#pClose')
    pg.click('#bDrop'); pg.click('#bDrop')
    # cervicale dal riquadro "ogni giorno"
    pg.click('[data-dg="cervicale"]'); print('cervicale:', pg.inner_text('.plKind'), '/', pg.inner_text('.plLabel'))
    pg.screenshot(path=str(out / 'cervicale.png'))
    for _ in range(60):
        if not pg.is_visible('#pl'): break
        pg.click('#pSkip')
    if pg.is_visible('#fbClose'): pg.click('#fbClose')
    print('ogni giorno:', pg.inner_text('#daily').replace('\n', ' | '))
    pg.click('#rcOk'); assert not pg.is_visible('#recap')
    pg.emulate_media(color_scheme='dark'); pg.screenshot(path=str(out / 'home-dark.png'), full_page=True)
    b.close()
print('ERRORS:', errs if errs else 'none')
