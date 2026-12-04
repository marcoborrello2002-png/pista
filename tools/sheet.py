# Fogli di controllo: ogni animazione mostrata in 4 pose chiave
import sys, json, pathlib
from playwright.sync_api import sync_playwright
out = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else '/tmp/sheets'); out.mkdir(exist_ok=True)
only = sys.argv[2].split(',') if len(sys.argv) > 2 else None
html = '''<html><body style="margin:0;background:#1c1f24;color:#fff;font:12px Helvetica"><div id="g" style="display:grid;grid-template-columns:repeat(3,604px);gap:4px"></div>
<script src="file:///home/claude/pista/app/src/anim.js"></script><script src="file:///home/claude/pista/app/src/anim-data.js"></script>
<script>
const col={body:'#fff',bg:'#1c1f24',ground:'rgba(255,255,255,.35)',prop:'rgba(255,255,255,.28)',acc:'#ffb199'};
window.render=(ids)=>{g.innerHTML='';for(const id of ids){const a=ANIM.A[id];const d=document.createElement('div');d.style.cssText='border:1px solid #333;padding:2px';
 const fr=a.frames;let t=0;const times=[];fr.forEach(f=>{times.push(t+(f.hold||0)*.5);t+=(f.hold||0)+(f.d??1);});while(times.length<4)times.push(times[times.length-1]+(t/8));
 d.innerHTML='<div>'+id+'</div>'+times.slice(0,4).map(tt=>'<svg width="148" height="138" viewBox="'+Fig.fit(a)+'">'+Fig.draw(a,tt,col)+'</svg>').join('');g.appendChild(d);}};
</script></body></html>'''
pathlib.Path('/tmp/sheet.html').write_text(html)
with sync_playwright() as p:
    b = p.chromium.launch(); pg = b.new_page(viewport={'width': 1820, 'height': 1300})
    pg.goto('file:///tmp/sheet.html')
    ids = only or pg.evaluate('Object.keys(ANIM.A)')
    for i in range(0, len(ids), 21):
        pg.evaluate(f'render({json.dumps(ids[i:i+21])})'); pg.wait_for_timeout(100)
        pg.screenshot(path=str(out / f'sheet{i // 21}.png'), full_page=True)
    b.close()
print(len(ids), 'animazioni')
