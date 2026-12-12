import { chromium } from 'playwright';

const browser = await chromium.launch({ headless: true });
const page = await browser.newPage({ viewport: { width: 480, height: 600 } });

await page.goto('https://live-sub-counter.onrender.com');
await page.waitForLoadState('networkidle');
await page.fill('#search-input', '@ChrisesStories');
await page.click('#search-btn');

await page.waitForSelector('#confirm-screen.active', { timeout: 30000 });
await page.waitForTimeout(500);
await page.click('#confirm-yes');

await page.waitForSelector('#counter-screen.active', { timeout: 10000 });
await page.waitForFunction(() => {
  const el = document.getElementById('subscriber-count');
  return el && parseInt(el.textContent.replace(/,/g, '') || '0') > 0;
}, { timeout: 30000 });
await page.waitForTimeout(1000);

await page.screenshot({ path: '/opt/cursor/artifacts/live-counter-round1.png' });
console.log('Screenshot saved');
await browser.close();
