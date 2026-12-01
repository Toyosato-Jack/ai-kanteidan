import { chromium } from 'playwright-core';
const [,, query = 'fast&awaken&ending=shabby', tag = 'a', mobile = ''] = process.argv;
const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required', '--no-sandbox'] });
const ctx = await browser.newContext(mobile ? { viewport: { width: 390, height: 780 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true } : { viewport: { width: 1280, height: 720 } });
const page = await ctx.newPage();
const errors = [];
page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') errors.push(`[${m.type()}] ${m.text()}`); });
page.on('pageerror', (e) => errors.push('[pageerror] ' + e.message));
await page.goto(`http://localhost:8765/index.html?${query}`);
await page.waitForFunction(() => window.__game && window.__game.phase === 'title');
await page.waitForTimeout(800);
const shotDir = '/workspace/ai-kanteidan/shots/';
await page.screenshot({ path: `${shotDir}${tag}_00_title.png` });
if (mobile) await page.tap('#startBtn'); else await page.click('#startBtn');
const want = { intro: 1200, slots: 900, pick: 500, awaken: 500, expected: 1500, boardspin: 2600, whip: 2200, wallintro: 600, run: 700, jump: 500, stuck: 300, climb: 1200, wallresult: 1000, twist: 900, digits: 2600, punch: 2300, endtitle: 250, result: 800 };
let punchN = 0; const seen = new Set(); let n = 1; const t0 = Date.now();
while (Date.now() - t0 < 240000) {
  const g = await page.evaluate(() => ({ p: window.__game.phase, w: window.__game.waiting, j: window.__game.jumpReady, e: window.__game.errors }));
  if (g.e.length) { errors.push(...g.e); break; }
  if (want[g.p] !== undefined && !seen.has(g.p)) {
    seen.add(g.p);
    setTimeout(async () => { try { await page.screenshot({ path: `${shotDir}${tag}_${String(n++).padStart(2, '0')}_${g.p}.png` }); } catch {} }, want[g.p]);
  }
  if (g.p === "result") { await page.waitForTimeout(1200); break; }
  if (g.p === "punch") { punchN = (punchN||0)+1; if (punchN % 4 === 0 && punchN < 60) await page.screenshot({ path: `/tmp/punch_${String(punchN).padStart(3,"0")}.png` }); }
  if (g.w === 'pick') { await page.waitForTimeout(600); await page.keyboard.press('Digit1'); }
  else if (g.w === 'jump') { if (g.j) await page.keyboard.press('Space'); else { await page.waitForTimeout(5); continue; } }
  else if (g.w === 'mash') { await page.keyboard.press('Space'); await page.waitForTimeout(60); continue; }
  else if (g.w === 'stop') { await page.waitForTimeout(350); await page.keyboard.press('Space'); }
  else if (g.w) { await page.waitForTimeout(g.p === 'digits' ? 100 : 180); await page.keyboard.press('Space'); }
  await page.waitForTimeout(60);
}
const final = await page.evaluate(() => ({ phase: window.__game.phase, share: window.__game.shareText, links: window.__game.shareLinks }));
console.log(JSON.stringify(final, null, 1));
await page.click('#retryBtn'); await page.waitForTimeout(2500);
console.log('after retry phase:', await page.evaluate(() => window.__game.phase));
console.log('ERRORS:', errors.length ? errors.join('\n') : 'none');
await browser.close();
