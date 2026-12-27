// Renders the app icons from the knight piece. Needs Playwright; only rerun when the icon changes.
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const pub = path.join(__dirname, '../public');
const knight = fs.readFileSync(path.join(pub, 'pieces/wN.svg'), 'utf8');
(async () => {
  const b = await chromium.launch();
  for (const [name, size, scale] of [['icon-192', 192, .78], ['icon-512', 512, .78], ['icon-maskable', 512, .6], ['apple-touch-icon', 180, .72]]) {
    const p = await b.newPage({ viewport: { width: size, height: size } });
    await p.setContent(`<style>body{margin:0;height:100vh;display:grid;place-items:center;background:conic-gradient(#1d4f91 25%,#2a62ab 0 50%,#1d4f91 0 75%,#2a62ab 0)}svg{width:${scale * 100}vw;height:${scale * 100}vw}</style>${knight}`);
    await p.screenshot({ path: path.join(pub, name + '.png') });
    await p.close();
  }
  await b.close();
})();
