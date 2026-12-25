// Runs a drawing script in a browser and saves the picture: node draw.cjs demos.js out.png curl squat
const { chromium } = require('playwright');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');

const [script, out, ...ids] = process.argv.slice(2);
const root = path.resolve(__dirname, '../..');
const TYPES = { '.js': 'text/javascript', '.html': 'text/html', '.json': 'application/json' };

const server = http.createServer((req, res) => {
  const file = path.join(root, path.normalize(decodeURI(req.url.split('?')[0])));
  if (!fs.existsSync(file)) return res.writeHead(404).end();
  res.writeHead(200, { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream' });
  fs.createReadStream(file).pipe(res);
});

server.listen(0, '127.0.0.1', async () => {
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  try {
    const page = await browser.newPage();
    page.on('pageerror', (e) => console.error(e.message));
    await page.goto(`http://127.0.0.1:${server.address().port}/tools/figure/view.html`);
    await page.waitForFunction('window.ready', null, { timeout: 30000 });
    const code = fs.readFileSync(path.join(__dirname, script), 'utf8');
    const url = await page.evaluate(`(async (ids) => { const cv = document.getElementById('c'); ${code} })(${JSON.stringify(ids)})`);
    fs.writeFileSync(out, Buffer.from(url.split(',')[1], 'base64'));
  } finally {
    await browser.close();
    server.close();
  }
});
