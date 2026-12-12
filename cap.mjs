import { chromium } from 'playwright';

const browser = await chromium.launch({ headless: true });
// Tablet-like viewport
const page = await browser.newPage({ viewport: { width: 800, height: 480 } });

try {
  await page.goto('https://live-sub-counter.onrender.com', { timeout: 60000 });
  await page.fill('#search-input', '@ChrisesStories');
  await page.click('#search-btn');
  
  await page.waitForSelector('#confirm-screen.active', { timeout: 60000 });
  await page.click('#confirm-yes');
  
  await page.waitForSelector('#counter-screen.active', { timeout: 30000 });
  await page.waitForTimeout(2000);
  
  await page.screenshot({ path: '/opt/cursor/artifacts/fullscreen-subs.png' });
  console.log('Subs screenshot saved');
  
  // Test swipe to views
  await page.click('.dot[data-index="2"]');
  await page.waitForTimeout(500);
  await page.screenshot({ path: '/opt/cursor/artifacts/fullscreen-views.png' });
  console.log('Views screenshot saved');
  
  // Test swipe to likes
  await page.click('.dot[data-index="0"]');
  await page.waitForTimeout(500);
  await page.screenshot({ path: '/opt/cursor/artifacts/fullscreen-likes.png' });
  console.log('Likes screenshot saved');
  
} catch (e) {
  console.error('Error:', e.message);
  await page.screenshot({ path: '/opt/cursor/artifacts/error.png' });
}
await browser.close();
