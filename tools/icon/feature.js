// Renders feature.html to docs/store/feature-graphic-1024x500.png (24-bit, no alpha, as Play requires).
const { chromium } = require('playwright');
const path = require('path');
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1024, height: 500 } });
  await p.goto('file://' + path.join(__dirname, 'feature.html'));
  await p.waitForTimeout(400);
  await p.screenshot({ path: process.argv[2] || path.join(__dirname, '..', '..', 'docs', 'store', 'feature-graphic-1024x500.png'), omitBackground: false });
  await b.close();
})();
