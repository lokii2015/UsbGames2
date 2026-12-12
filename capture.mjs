import { chromium } from 'playwright';

const browser = await chromium.launch({ headless: true });
const page = await browser.newPage({ viewport: { width: 480, height: 600 } });

try {
  await page.goto('https://live-sub-counter.onrender.com', { timeout: 60000 });
  await page.fill('#search-input', '@ChrisesStories');
  await page.click('#search-btn');
  
  await page.waitForSelector('#confirm-screen.active', { timeout: 60000 });
  await page.click('#confirm-yes');
  
  await page.waitForSelector('#counter-screen.active', { timeout: 30000 });
  
  // Wait for count to be > 0
  await page.waitForFunction(() => {
    const el = document.getElementById('subscriber-count');
    return el && parseInt(el.textContent.replace(/,/g, '') || '0') > 0;
  }, { timeout: 30000 });
  
  await page.waitForTimeout(1500);
  
  await page.screenshot({ path: '/opt/cursor/artifacts/live-counter.png' });
  console.log('Screenshot saved');
} catch (e) {
  console.error('Error:', e.message);
  await page.screenshot({ path: '/opt/cursor/artifacts/live-counter-error.png' });
}
await browser.close();
