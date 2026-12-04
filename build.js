// node build.js        → dist/index.html (artifact Claude)
// node build.js gh     → docs/ (GitHub Pages: PWA con manifest e service worker)
const fs = require('fs'), path = require('path');
const src = f => fs.readFileSync(path.join(__dirname, 'app/src', f), 'utf8');
const gh = process.argv[2] === 'gh';
let html = src('index.html');
for (const [k, f] of [['DATA', 'data.js'], ['LOGIC', 'logic.js'], ['ANIMJS', 'anim.js'], ['ANIMDATA', 'anim-data.js'], ['APP', 'app.js']]) html = html.replace(`/*${k}*/`, () => src(f).replace(/<\/script/gi, '<\\/script'));
html = html.replace('<!--PWA-->', gh ? '<link rel="manifest" href="manifest.webmanifest">\n<link rel="apple-touch-icon" href="apple-touch-icon.png">\n<meta name="apple-mobile-web-app-title" content="Pista">\n<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">' : '');
const out = path.join(__dirname, gh ? 'docs' : 'dist');
fs.mkdirSync(out, { recursive: true });
fs.writeFileSync(path.join(out, 'index.html'), html);
if (gh) {
  const h = require('crypto').createHash('sha1').update(html);
  for (const f of fs.readdirSync(path.join(__dirname, 'app/pwa')).sort()) h.update(fs.readFileSync(path.join(__dirname, 'app/pwa', f)));
  const version = h.digest('hex').slice(0, 8);
  for (const f of fs.readdirSync(path.join(__dirname, 'app/pwa'))) {
    const p = path.join(__dirname, 'app/pwa', f);
    if (f === 'sw.js') fs.writeFileSync(path.join(out, f), fs.readFileSync(p, 'utf8').replace('__VERSION__', version));
    else fs.copyFileSync(p, path.join(out, f));
  }
  fs.writeFileSync(path.join(out, '.nojekyll'), '');
}
console.log(out, html.length, 'bytes');
