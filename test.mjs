import assert from 'node:assert/strict';
import { env } from 'node:process';
import { chromium } from 'playwright';
import { preview } from 'vite';
const url = env.DEMO_URL || 'http://127.0.0.1:4186/relay-demo/';
const server = env.DEMO_URL
  ? null
  : await preview({ base: '/relay-demo/', preview: { host: '127.0.0.1', port: 4186, strictPort: true } });
const browser = await chromium.launch({ executablePath: env.BROWSER_PATH, args: ['--no-sandbox'] });
try {
  for (const width of [375, 1440]) {
    const p = await browser.newPage({ viewport: { width, height: 950 } });
    p.setDefaultTimeout(env.DEMO_URL ? 12000 : 3500);
    const errors = [];
    p.on('pageerror', (e) => (console.error(e), errors.push(e.message)));
    p.on('request', (r) => {
      if (!r.url().startsWith(url)) errors.push(r.url());
    });
    const click = (name) => p.getByRole('button', { name, exact: true }).click();
    assert.equal((await p.goto(url)).status(), 200);
    await p.locator('h1').waitFor();
    await p.screenshot({ path: '/tmp/relay-preview-' + width + '.png', fullPage: true });
    p.on('dialog', (d) => d.accept());
    const role = (name) => p.getByLabel('Demo access').selectOption(name);
    const nav = p.locator('nav[aria-label=Workspace]');
    const go = async (k) => {
      await nav.locator('[title="' + k + '"]').click();
      await p.locator('h1').waitFor();
      assert(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), k + ' overflow ' + width);
    };
    const modal = p.locator('dialog[open]');
    const fill = async (values) => {
      for (const [name, v] of Object.entries(values)) {
        const field = modal.locator('[name=' + name + ']');
        if (await field.evaluate((x) => x.tagName === 'SELECT')) await field.selectOption(v);
        else await field.fill(v);
      }
    };
    const save = async (label = 'Save') => {
      await click(label);
      await modal.waitFor({ state: 'hidden' });
    };
    const visitAll = async (count) => {
      const keys = await nav.locator('button').evaluateAll((bs) => bs.map((b) => b.title));
      assert.equal(keys.length, count, keys.join(','));
      for (const k of keys) await go(k);
    };
    await visitAll(21);
    await go('overview');
    await click('Test voice');
    await click('Play greeting');
    await click('Save test call');
    await click('Mute');
    await click('Opening hours');
    await modal.getByText(/Monday to Saturday/).waitFor();
    await click('Close');
    await p.locator('.activity button').first().click();
    await p.getByRole('button', { name: 'Review', exact: true }).first().click();
    await click('Close');
    await go('agents');
    await click('Create agent');
    await fill({ name: 'Hazel', industry: 'Design', language: 'en-US' });
    await click('Continue');
    await fill({ greeting: 'Hello there', instructions: 'Answer FAQs', hours: '9–5' });
    await click('Continue');
    await fill({ transfer: 'Studio', fallback: 'Callback', max_seconds: '180', status: 'Published' });
    await save();
    await p.getByText('Hazel', { exact: true }).waitFor();
    await p.locator('article').filter({ hasText: 'Hazel' }).getByText('Edit', { exact: true }).click();
    await fill({ name: 'Hazel II' });
    await click('Continue');
    await click('Continue');
    await save();
    await go('versions');
    await p.getByText('Restore', { exact: true }).first().click();
    await go('customers');
    await click('New customer');
    await fill({ name: 'Ella Wood', phone: '+12025550185' });
    await save('Save customer');
    await p.getByLabel('Move Ella Wood').selectOption('Qualified');
    await p.locator('article button').filter({ hasText: 'Ella Wood' }).first().click();
    await fill({ body: 'Send design quote' });
    await click('Add note');
    await modal.getByText(/Send design quote/).waitFor();
    await p.keyboard.press('Escape');
    await go('executions');
    await p
      .getByText(/Welcome qualified leads/)
      .first()
      .waitFor();
    await go('appointments');
    await click('Month');
    await click('Day');
    await click('Week');
    await click('New booking');
    await fill({ customer_id: '1' });
    const date = new Date();
    date.setUTCDate(date.getUTCDate() + 2);
    if (!date.getUTCDay()) date.setUTCDate(date.getUTCDate() + 1);
    await modal.locator('[type=date]').fill(date.toISOString().slice(0, 10));
    await click('Find available times');
    await click('09:00');
    await save('Save booking');
    await click('New booking');
    await fill({ customer_id: '1' });
    await modal.locator('[type=date]').fill(date.toISOString().slice(0, 10));
    await modal.locator('[type=time]').fill('09:00');
    await click('Save booking');
    await modal.getByText(/Slot unavailable/).waitFor();
    await p.keyboard.press('Escape');
    await p.locator('summary').filter({ hasText: 'All matching appointments' }).click();
    await p
      .locator('details button')
      .filter({ hasText: /09:00.*Mira Bell/ })
      .first()
      .click();
    await modal.locator('[type=time]').fill('09:15');
    await save('Save booking');
    if (width === 375) await click('Filters & tools');
    const download = p.waitForEvent('download');
    await click('Export view · ICS');
    assert.match((await download).suggestedFilename(), /ics$/);
    await go('knowledge');
    await click('Add source');
    await fill({ name: 'Patios', content: 'We design patios.' });
    await save('Approve source');
    await p.getByText('Patios', { exact: true }).waitFor();
    await go('numbers');
    await click('Sync Vapi numbers');
    await p.getByText('Review routing').first().waitFor();
    await click('Edit routing');
    await modal.locator('[name=confirm]').check();
    await save('Apply demo routing');
    await click('Test routing');
    await click('Pause');
    await click('Resume');
    await go('team');
    await click('Invite member');
    await fill({ email: 'demo@example.test', role: 'Receptionist' });
    await modal.locator('[value=CRM]').check();
    await save();
    await role('member-5');
    await go('customers');
    await click('New customer');
    await fill({ name: 'Blocked', phone: '+12025550186' });
    await click('Save customer');
    await modal.getByText(/cannot change CRM/).waitFor();
    await p.keyboard.press('Escape');
    await role('Owner');
    await go('services');
    await click('Create service');
    await fill({ name: 'Pruning', minutes: '45' });
    await save();
    await p.locator('tr').filter({ hasText: 'Pruning' }).getByText('Delete').click();
    await go('workflows');
    await click('Create automation');
    await fill({ name: 'New leads', trigger_table: 'customers', condition: 'New', action: 'Create task', status: 'Enabled' });
    await save();
    await go('tickets');
    await click('Open ticket');
    await fill({ name: 'Visit report', description: 'Review entries', status: 'Open' });
    await save();
    await p.locator('[title=Notifications]').click();
    await p.keyboard.press('Escape');
    await p.locator('[title="Search workspace"]').click();
    await modal.locator('input').fill('Ella Wood');
    await modal.getByText(/Ella Wood/).click();
    await p.getByLabel('Move Ella Wood').waitFor();
    await go('billing');
    await click('annual');
    await click('Simulate Scale');
    await p.getByText('Current plan').waitFor();
    await go('settings');
    await click('Test connection');
    await p.getByText('Simulated connection healthy').waitFor();
    await p.locator('[title=Theme]').click();
    await p.reload();
    await p.locator('html.dark').waitFor();
    await go('agents');
    await p.getByText('Hazel', { exact: true }).waitFor();
    await role('Super admin');
    await visitAll(10);
    await p.locator('.workspace-name').click();
    await modal.locator('select').selectOption('2');
    await go('reports');
    await p.getByText('Cedar House Hotel', { exact: true }).first().waitFor();
    await go('businesses');
    await p.getByText('Restore', { exact: true }).first().click();
    await go('plans');
    await p.getByText('Edit', { exact: true }).first().click();
    await fill({ price: '55' });
    await save();
    await go('invoices');
    await p.getByText('Manual · paid').first().click();
    for (const [name, n] of Object.entries({
      Administrator: 19,
      Receptionist: 10,
      'Support Agent': 2,
      Accountant: 2,
      'Sales Manager': 5,
    })) {
      await role(name);
      await visitAll(n);
    }
    await role('Owner');
    await click('Reset demo');
    await p.locator('h1').waitFor();
    await p.getByText('Product tour').click();
    await click('Annual');
    await p.locator('a[href="#desk"]').first().click();
    await p.locator('h1').waitFor();
    assert.deepEqual(errors, []);
    console.log(width, 'passed');
  }
} finally {
  await browser.close();
  server?.httpServer.close();
}
