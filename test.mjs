import assert from 'node:assert/strict';
import { env } from 'node:process';
import { chromium } from 'playwright';
import { preview } from 'vite';
const url = env.DEMO_URL || 'http://127.0.0.1:4186/relay-demo/';
const server = env.DEMO_URL ? null : await preview({ base: '/relay-demo/', preview: { host: '127.0.0.1', port: 4186, strictPort: true } });
const browser = await chromium.launch({ executablePath: env.BROWSER_PATH, args: ['--no-sandbox'] });
try {
    for (const width of [1440, 375]) {
        const p = await browser.newPage({ viewport: { width, height: 950 } });
        p.setDefaultTimeout(15000);
        const errors = [];
        p.on('pageerror', (e) => errors.push(e.message));
        p.on('request', (r) => {
            if (!r.url().startsWith(url)) errors.push(r.url());
        });
        const click = (name) => p.getByRole('button', { name, exact: true }).click();
        assert.equal((await p.goto(url)).status(), 200);
        await p.locator('h1').waitFor();
        await p.screenshot({ path: '/tmp/relay-preview-' + width + '.png', fullPage: true });
        for (const name of ['Overview', 'Call analytics', 'Appointments', 'AI receptionist', 'CRM', 'Voice simulator', 'Billing']) {
            await click(name);
            assert(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), name);
        }
        await p.getByLabel('Plan').selectOption('1');
        await click('AI receptionist');
        await p.getByLabel('Receptionist name').fill('June');
        await click('Save receptionist');
        await p.reload();
        await click('Try voice demo');
        await p.getByText(/June · Simulated/).waitFor();
        await click('Start simulation');
        await click('Do you cover North Hill?');
        await p.getByText(/Yes, our team/).waitFor();
        await click('End call');
        await click('Appointments');
        await click('Book consultation');
        await click('Book consultation');
        await p.getByText(/overlaps/).waitFor();
        await click('CRM');
        await p.locator('summary').first().click();
        await p.locator('textarea, input').first().fill('Garden design');
        await p.getByText('Save contact').first().click();
        await click('Overview');
        await p.locator('.activity button').first().click();
        assert.equal(await p.locator('details').count(), 8);
        await click('Billing');
        await p.getByText(/total · \$129/).waitFor();
        assert.deepEqual(errors, []);
        console.log(width, 'passed');
    }
} finally {
    await browser.close();
    server?.httpServer.close();
}
