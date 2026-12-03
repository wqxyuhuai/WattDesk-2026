const assert = require('node:assert/strict');
const path = require('node:path');
const {chromium, launchOptions, previewURL} = require('./runtime.cjs');

const origin = new URL(previewURL).origin;

(async () => {
  const browser = await chromium.launch({...launchOptions, headless: true});
  const page = await browser.newPage({viewport: {width: 1440, height: 1000}});
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', message => {
    if (message.type() === 'error') {
      const location = message.location().url || 'unknown';
      if (
        (location.includes('api.mapbox.com') || location.endsWith('/favicon.ico')) &&
        message.text().includes('Failed to load resource')
      ) {
        return;
      }
      errors.push(`${message.text()} @ ${location}`);
    }
  });

  try {
    await page.goto(`${origin}/templates/page.html`, {waitUntil: 'domcontentloaded'});
    await page.addStyleTag({url: `${origin}/src/pages/plants/site-details-v2.css`});
    await page.evaluate(() => document.documentElement.setAttribute('data-theme', 'light'));
    await page.evaluate(async () => {
      const [{createGlassMaterial}, {defaultSiteDetails}, {createPlantSiteDetailsV2}] = await Promise.all([
        import('/src/components/glass-material.js'),
        import('/src/pages/plants/site-details.js'),
        import('/src/pages/plants/site-details-v2.js'),
      ]);
      const plant = {
        id: 'owner-dialog-test',
        name: 'Owner Dialog Test',
        companyName: 'WattDesk',
        sn: 'OWNER-TEST',
        location: 'China',
        devices: ['inverter'],
      };
      const details = defaultSiteDetails(plant);
      details.owners = [{
        id: 'current-owner',
        name: 'Current Owner',
        email: 'current.owner@example.com',
        phone: '13800000000',
        primary: true,
      }];
      details.visitors = [];
      let owners = details.owners.slice();
      const glass = createGlassMaterial({surfaces: []});
      const controller = createPlantSiteDetailsV2({
        plant,
        details,
        glass,
        live: true,
        readOnly: false,
        canEditDetails: true,
        registerPanel(panel) {
          document.body.append(panel);
          return panel;
        },
        close() {
          document.querySelectorAll('.popover').forEach(panel => panel.remove());
        },
        toggle(_anchor, open) {
          document.querySelectorAll('.popover').forEach(panel => panel.remove());
          open();
        },
        toast(message) {
          const node = document.querySelector('#toast');
          node.textContent = message;
          node.hidden = false;
        },
        onCheckOwnerEmail: async email => {
          if (email === '555@1.聪明,') throw new Error('Email format error');
          return {
            ownerType: 0,
            sex: null,
            name: null,
            mobile: null,
            email,
          };
        },
        onAddOwner: async owner => {
          window.__boundOwner = owner;
          const added = {
            id: 'brand-new-owner',
            name: owner.ownerName,
            email: owner.email,
            phone: owner.mobile || null,
            primary: false,
          };
          owners = [...owners, added];
          return {owners, owner: added};
        },
        onResetOwnerPassword: async userId => {
          window.__resetOwnerId = userId;
          return true;
        },
        onLoadOwnerPermissions: async () => [
          {
            permitGroupId: 'plant-management',
            permitGroupName: 'Plant management',
            icon: 'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 18 18"%3E%3Ccircle cx="9" cy="9" r="8" fill="%23ef7f1a"/%3E%3C/svg%3E',
            displayStatus: 1,
          },
          {
            permitGroupId: 'device-management',
            permitGroupName: 'Device management',
            icon: 'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 18 18"%3E%3Crect x="2" y="2" width="14" height="14" rx="3" fill="%23308cf3"/%3E%3C/svg%3E',
            displayStatus: 0,
          },
        ],
        onSaveOwnerPermissions: async rows => {
          window.__savedOwnerPermissions = rows;
          return true;
        },
        onUpdateOwner: async () => true,
        onUnbindOwner: async ownerId => {
          window.__removedOwnerIds = window.__removedOwnerIds || [];
          window.__removedOwnerIds.push(ownerId);
          return true;
        },
        onAddVisitor: async () => true,
        onUnbindVisitor: async () => true,
        onAddPicture: async () => true,
        onRemovePicture: async () => true,
      });
      document.querySelector('#page').append(controller.element);
      window.__ownerDialogController = controller;
      window.__ownerDialogGlass = glass;
    });

    await page.getByRole('button', {name: 'Add account'}).click();
    const addOwner = page.getByRole('dialog', {name: 'Add owner'});
    await addOwner.waitFor({state: 'visible'});
    await page.waitForTimeout(650);
    assert.deepEqual(
      await addOwner.locator('.plants-device-dialog-title-glyph').evaluate(node => [
        getComputedStyle(node).width,
        getComputedStyle(node).height,
      ]),
      ['22px', '22px'],
      'dialog title icons use the enlarged shared 22px glyph box',
    );
    assert.match(
      await addOwner.locator('.plants-device-dialog-title-glyph').evaluate(node => getComputedStyle(node).getPropertyValue('--icon-mask')),
      /icons\/account\/add-user\.svg/,
      'Add owner uses the add-user avatar icon',
    );
    const mobileField = addOwner.locator('.site-v2-account-field').nth(2);
    const mobileHeight = (await mobileField.boundingBox()).height;
    await addOwner.getByLabel('Email', {exact: true}).fill('current.owner@example.com');
    await addOwner.locator('.site-v2-account-field-error:not([hidden])').waitFor({state: 'visible'});
    await page.screenshot({path: path.join(__dirname, 'output', 'site-owner-error-layout.png')});
    const mobileHeightWithError = (await mobileField.boundingBox()).height;
    assert.ok(
      Math.abs(mobileHeightWithError - mobileHeight) < 1,
      `an Email error does not vertically stretch the adjacent Mobile field (${mobileHeight} -> ${mobileHeightWithError})`,
    );
    await addOwner.getByLabel('Email', {exact: true}).fill('555@1.聪明,');
    await addOwner.getByLabel('Email', {exact: true}).blur();
    await addOwner.locator('.site-v2-account-field-error:not([hidden])').getByText('Email format error', {exact: true}).waitFor();
    assert.equal(await addOwner.locator('.site-v2-account-form-feedback:not([hidden])').count(), 0, 'field-level email errors are not repeated in the form status banner');
    await addOwner.getByLabel('Name', {exact: true}).fill('Brand New Owner');
    await addOwner.getByLabel('Email', {exact: true}).fill('brand.new.owner@example.com');
    await addOwner.getByLabel('Email', {exact: true}).blur();
    await addOwner.locator('.site-v2-account-form-feedback').waitFor({state: 'visible'});
    await addOwner.getByRole('button', {name: 'Add owner', exact: true}).click();

    const createdDialog = page.getByRole('dialog', {name: 'New owner added'});
    await createdDialog.waitFor({state: 'visible'});
    await page.waitForTimeout(650);
    assert.deepEqual(await page.evaluate(() => window.__boundOwner), {
      email: 'brand.new.owner@example.com',
      ownerName: 'Brand New Owner',
      mobile: '',
      sex: 1,
      ownerType: 0,
      password: 'Watt4freedom!',
    });
    assert.match(await createdDialog.innerText(), /Brand New Owner/);
    assert.match(await createdDialog.innerText(), /brand\.new\.owner@example\.com/);
    assert.match(await createdDialog.innerText(), /Watt4freedom!/);
    assert.equal(await createdDialog.getByRole('button', {name: 'Copy all', exact: true}).isVisible(), true);
    await page.locator('.site-v2-owner-meta [data-copy-value="brand.new.owner@example.com"]').waitFor();
    const credentialsGeometry = await createdDialog.evaluate(dialog => {
      const actions = dialog.querySelector('.wd-dialog-actions').getBoundingClientRect();
      const done = dialog.querySelector('.wd-dialog-actions .wd-button--primary').getBoundingClientRect();
      const panel = dialog.getBoundingClientRect();
      return {
        actionWidth: actions.width,
        panelWidth: panel.width,
        buttonBottomGap: panel.bottom - done.bottom,
      };
    });
    assert.ok(
      Math.abs(credentialsGeometry.actionWidth - credentialsGeometry.panelWidth) < 1,
      'credential actions span the full dialog width',
    );
    assert.ok(
      credentialsGeometry.buttonBottomGap >= 14 && credentialsGeometry.buttonBottomGap <= 18,
      `credential actions keep only the shared standard bottom inset (${credentialsGeometry.buttonBottomGap})`,
    );
    await page.screenshot({path: path.join(__dirname, 'output', 'site-owner-created.png')});
    await createdDialog.getByRole('button', {name: 'Done', exact: true}).click();
    await createdDialog.waitFor({state: 'hidden'});

    await page.locator('.site-v2-owner-options').last().click();
    await page.getByText('Remove owner', {exact: true}).click();
    const removeConfirm = page.getByRole('dialog', {name: 'Remove owner?'});
    await removeConfirm.waitFor({state: 'visible'});
    assert.deepEqual(await page.evaluate(() => window.__removedOwnerIds || []), []);
    await page.waitForTimeout(650);
    await page.screenshot({path: path.join(__dirname, 'output', 'site-owner-remove-confirm.png')});
    await removeConfirm.getByRole('button', {name: 'Cancel', exact: true}).click();
    await removeConfirm.waitFor({state: 'hidden'});
    assert.deepEqual(await page.evaluate(() => window.__removedOwnerIds || []), []);
    await page.locator('.site-v2-owner-options').last().click();
    await page.getByText('Remove owner', {exact: true}).click();
    await removeConfirm.waitFor({state: 'visible'});
    await removeConfirm.getByRole('button', {name: 'Remove owner', exact: true}).click();
    const removedSuccess = page.getByRole('dialog', {name: 'Owner removed'});
    await removedSuccess.waitFor({state: 'visible'});
    assert.deepEqual(await page.evaluate(() => window.__removedOwnerIds), ['brand-new-owner']);
    await removedSuccess.getByRole('button', {name: 'OK', exact: true}).click();
    await removedSuccess.waitFor({state: 'hidden'});

    await page.locator('.site-v2-owner-options').first().click();
    await page.getByText('Manage access', {exact: true}).click();
    const accessDialog = page.getByRole('dialog', {name: 'Manage access'});
    await accessDialog.waitFor({state: 'visible'});
    await page.waitForTimeout(650);
    const permissionRows = accessDialog.locator('.site-v2-account-permission-row');
    assert.equal(await permissionRows.count(), 2, 'all permission groups are rendered');
    assert.deepEqual(
      await permissionRows.first().evaluate(row => {
        const main = row.querySelector('.site-v2-account-permission-main');
        const icon = main?.querySelector('.site-v2-account-permission-icon');
        return {
          rowOwnsMain: main?.parentElement === row,
          mainChildTags: [...(main?.children || [])].map(child => child.tagName),
          iconAlt: icon?.getAttribute('alt'),
          iconAriaHidden: icon?.getAttribute('aria-hidden'),
          iconSize: icon ? [getComputedStyle(icon).width, getComputedStyle(icon).height] : null,
        };
      }),
      {
        rowOwnsMain: true,
        mainChildTags: ['IMG', 'SPAN'],
        iconAlt: '',
        iconAriaHidden: 'true',
        iconSize: ['18px', '18px'],
      },
      'permission icons sit inside the rounded row before the permission name',
    );
    const firstPermissionIcon = permissionRows.first().locator('.site-v2-account-permission-icon');
    await firstPermissionIcon.evaluate(image => {
      window.__permissionIconNode = image;
    });
    await permissionRows.first().click();
    assert.equal(
      await firstPermissionIcon.evaluate(image => image === window.__permissionIconNode),
      true,
      'toggling permission keeps the same icon node',
    );
    await page.screenshot({path: path.join(__dirname, 'output', 'site-owner-permissions-icons.png')});
    await accessDialog.getByRole('button', {name: 'Save permissions', exact: true}).click();
    const permissionsUpdated = page.getByRole('dialog', {name: 'Permissions updated'});
    await permissionsUpdated.waitFor({state: 'visible'});
    assert.deepEqual(await page.evaluate(() => window.__savedOwnerPermissions), [
      {userId: 'current-owner', permitGroupId: 'plant-management', displayStatus: 0},
      {userId: 'current-owner', permitGroupId: 'device-management', displayStatus: 0},
    ]);
    await permissionsUpdated.getByRole('button', {name: 'OK', exact: true}).click();
    await permissionsUpdated.waitFor({state: 'hidden'});

    await page.locator('.site-v2-owner-options').first().click();
    const resetRow = page.locator('.site-v2-account-menu .wd-menu-row').filter({hasText: 'Reset password'});
    assert.match(
      await resetRow.locator('.site-v2-account-menu-mask').evaluate(node => getComputedStyle(node).getPropertyValue('--icon-mask')),
      /icons\/account\/modify-password\.svg/,
      'Reset password reuses the account-menu password-reset glyph',
    );
    await page.getByText('Reset password', {exact: true}).click();
    const resetConfirm = page.getByRole('dialog', {name: 'Reset password?'});
    await resetConfirm.waitFor({state: 'visible'});
    assert.equal(
      await resetConfirm.getByRole('button', {name: 'Reset password', exact: true}).evaluate(button => button.classList.contains('wd-button--danger-solid')),
      true,
      'Reset password confirmation uses the shared danger button'
    );
    await resetConfirm.getByRole('button', {name: 'Reset password', exact: true}).click();
    const resetSuccess = page.getByRole('dialog', {name: 'Password reset successful'});
    await resetSuccess.waitFor({state: 'visible'});
    assert.equal(await page.evaluate(() => window.__resetOwnerId), 'current-owner');
    assert.match(await resetSuccess.innerText(), /Watt4freedom!/);
    await resetSuccess.getByRole('button', {name: 'Done', exact: true}).click();
    await resetSuccess.waitFor({state: 'hidden'});

    assert.deepEqual(errors, []);
    console.log(JSON.stringify({
      ownerAppearsImmediately: true,
      addOwnerSuccessDialog: true,
      credentialsCopy: true,
      removeOwnerConfirmation: true,
      permissionIcons: true,
      resetPasswordSuccessDialog: true,
      errors,
    }, null, 2));
  } finally {
    await page.evaluate(() => {
      window.__ownerDialogController?.destroy?.();
      window.__ownerDialogGlass?.destroy?.();
    }).catch(() => {});
    await browser.close();
  }
})().catch(error => {
  console.error(error);
  process.exit(1);
});
