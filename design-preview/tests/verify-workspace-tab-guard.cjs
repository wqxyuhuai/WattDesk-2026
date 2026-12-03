const assert = require('node:assert/strict');
const {chromium, launchOptions, previewURL} = require('./runtime.cjs');

(async () => {
  const browser = await chromium.launch({...launchOptions, headless: true});
  try {
    const page = await browser.newPage({viewport: {width: 1440, height: 900}});
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.goto(new URL('/plants/p02/site-v2', previewURL).href, {waitUntil: 'domcontentloaded'});
    await page.waitForFunction(() => document.documentElement.dataset.ready === 'true');
    await page.locator('.site-v2-grid').waitFor({state: 'visible'});

    const plantTab = page.locator('.workspace-tab.selected');
    const plantTabId = await plantTab.getAttribute('data-tab-id');
    const dirtyValue = '742 Evergreen Terrace, guarded draft';
    const startDraft = async () => {
      await page.locator('.site-v2-edit').click();
      await page.getByLabel('Address').fill(dirtyValue);
    };

    // Add is guarded before the Home tab is created.
    await startDraft();
    await page.getByRole('button', {name: 'Add tab'}).click();
    await page.getByRole('heading', {name: 'Discard unsaved changes?'}).waitFor({state: 'visible'});
    assert.equal(await page.locator('.workspace-tab').count(), 1);
    await page.getByRole('button', {name: 'Stay'}).click();
    await page.getByRole('heading', {name: 'Discard unsaved changes?'}).waitFor({state: 'hidden'});
    assert.equal(await page.locator('.workspace-tab.selected').getAttribute('data-tab-id'), plantTabId);
    assert.equal(await page.getByLabel('Address').inputValue(), dirtyValue);

    await page.getByRole('button', {name: 'Add tab'}).click();
    await page.getByRole('heading', {name: 'Discard unsaved changes?'}).waitFor({state: 'visible'});
    await page.getByRole('button', {name: 'Discard'}).click();
    await page.waitForFunction(() => document.querySelectorAll('.workspace-tab').length === 2);
    const homeTabId = await page.locator('.workspace-tab.selected').getAttribute('data-tab-id');
    assert.notEqual(homeTabId, plantTabId);
    assert.equal((await page.locator('.workspace-tab.selected .workspace-tab-label').textContent()).trim(), 'Home');

    // Direct tab selection is guarded and Stay keeps both tab and draft intact.
    await page.locator(`.workspace-tab[data-tab-id="${plantTabId}"]`).click();
    await page.waitForTimeout(320);
    await startDraft();
    await page.locator(`.workspace-tab[data-tab-id="${homeTabId}"]`).click();
    await page.getByRole('heading', {name: 'Discard unsaved changes?'}).waitFor({state: 'visible'});
    await page.getByRole('button', {name: 'Stay'}).click();
    assert.equal(await page.locator('.workspace-tab.selected').getAttribute('data-tab-id'), plantTabId);
    assert.equal(await page.getByLabel('Address').inputValue(), dirtyValue);

    await page.locator(`.workspace-tab[data-tab-id="${homeTabId}"]`).click();
    await page.getByRole('heading', {name: 'Discard unsaved changes?'}).waitFor({state: 'visible'});
    await page.getByRole('button', {name: 'Discard'}).click();
    await page.waitForTimeout(320);
    assert.equal(await page.locator('.workspace-tab.selected').getAttribute('data-tab-id'), homeTabId);

    // Closing the dirty tab is guarded through the close control as well.
    await page.locator(`.workspace-tab[data-tab-id="${plantTabId}"]`).click();
    await page.waitForTimeout(320);
    await startDraft();
    const close = page.locator(`.workspace-tab[data-tab-id="${plantTabId}"] .workspace-tab-close`);
    await page.locator(`.workspace-tab[data-tab-id="${plantTabId}"]`).hover();
    await close.evaluate(button => button.click());
    await page.getByRole('heading', {name: 'Discard unsaved changes?'}).waitFor({state: 'visible'});
    await page.getByRole('button', {name: 'Stay'}).click();
    assert.equal(await page.locator(`.workspace-tab[data-tab-id="${plantTabId}"]`).count(), 1);

    await close.evaluate(button => button.click());
    await page.getByRole('heading', {name: 'Discard unsaved changes?'}).waitFor({state: 'visible'});
    await page.getByRole('button', {name: 'Discard'}).click();
    await page.waitForFunction(() => document.querySelectorAll('.workspace-tab').length === 1);
    assert.equal(await page.locator(`.workspace-tab[data-tab-id="${plantTabId}"]`).count(), 0);
    assert.equal(await page.locator('.workspace-tab.selected').getAttribute('data-tab-id'), homeTabId);
    assert.deepEqual(errors, []);
    console.log(JSON.stringify({ok: true, plantTabId, homeTabId, errors}, null, 2));
  } finally {
    await browser.close();
  }
})().catch(error => {
  console.error(error);
  process.exit(1);
});
