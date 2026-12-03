const assert = require('node:assert/strict');
const path = require('node:path');
const {chromium, launchOptions, previewURL} = require('./runtime.cjs');

const origin = new URL(previewURL).origin;

async function mountFixture(page, pictures) {
  return page.evaluate(async pictures => {
    const [{createGlassMaterial}, {defaultSiteDetails}, {createPlantSiteDetailsV2}] = await Promise.all([
      import('/src/components/glass-material.js'),
      import('/src/pages/plants/site-details.js'),
      import('/src/pages/plants/site-details-v2.js')
    ]);
    document.querySelector('#gallery-fixture')?.remove();
    const host = document.createElement('div');
    host.id = 'gallery-fixture';
    host.style.cssText = 'width:1000px;margin:0 auto;padding:24px';
    document.body.append(host);
    const plant = {
      id: 'picture-gallery-test',
      name: 'Picture Gallery Test',
      companyName: 'WattDesk',
      sn: 'PICTURE-TEST',
      location: 'China',
      devices: ['inverter']
    };
    const details = defaultSiteDetails(plant);
    details.pictures = pictures;
    details.picture = pictures[0]?.url || null;
    const glass = createGlassMaterial({surfaces: []});
    window.__pictureCalls = {removed: [], added: [], uploaded: []};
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
        window.__pictureToast = message;
      },
      onUploadPictures: async files => {
        window.__pictureCalls.uploaded.push(...files.map(file => file.name));
        return files.map(file => URL.createObjectURL(file));
      },
      onAddPicture: async url => {
        window.__pictureCalls.added.push(...(Array.isArray(url) ? url : [url]));
      },
      onRemovePicture: async id => {
        window.__pictureCalls.removed.push(id);
      }
    });
    host.append(controller.element);
    window.__pictureFixture = {controller, glass};
    await document.fonts.ready;
  }, pictures);
}

function svgPicture(height, color) {
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="${height}" viewBox="0 0 640 ${height}"><rect width="640" height="${height}" fill="${color}"/><path d="M40 ${Math.round(height * .7)}L220 ${Math.round(height * .28)}L390 ${Math.round(height * .62)}L600 ${Math.round(height * .2)}V${height}H40Z" fill="rgba(255,255,255,.42)"/></svg>`
  )}`;
}

(async () => {
  const browser = await chromium.launch({...launchOptions, headless: true});
  const page = await browser.newPage({viewport: {width: 1440, height: 1100}});
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('response', response => {
    if (response.status() < 400) return;
    const url = response.url();
    if (url.endsWith('/favicon.ico') || url.includes('api.mapbox.com')) return;
    errors.push(`${response.status()} ${url}`);
  });
  page.on('console', message => {
    if (message.type() !== 'error') return;
    const location = message.location().url || '';
    if (message.text().includes('Failed to load resource') && (!location || location.endsWith('/favicon.ico'))) return;
    errors.push(`${message.text()} @ ${location || 'unknown'}`);
  });

  try {
    await page.goto(`${origin}/templates/page.html`, {waitUntil: 'domcontentloaded'});
    await page.addStyleTag({url: `${origin}/src/pages/plants/site-details-v2.css`});
    await page.evaluate(() => document.documentElement.setAttribute('data-theme', 'light'));

    const multiple = [
      {id: 'picture-1', url: svgPicture(900, '#d9a7a0')},
      {id: 'picture-2', url: svgPicture(460, '#96b8b1')},
      {id: 'picture-3', url: svgPicture(720, '#aab9d7')},
      {id: 'picture-4', url: svgPicture(520, '#d6c390')},
      {id: 'picture-5', url: svgPicture(640, '#b9a8cc')}
    ];
    await mountFixture(page, multiple);
    await page.waitForFunction(() => [...document.querySelectorAll('.site-v2-picture-image')].every(image => image.complete && image.naturalWidth > 0));
    await page.waitForFunction(() => document.querySelector('.site-v2-picture-scroll-host .wd-scroll-feedback'));

    assert.equal(await page.locator('.site-v2-panel--media.is-multiple-pictures').count(), 1, 'multiple pictures select the gallery layout');
    assert.equal(await page.locator('.site-v2-picture-masonry-column').count(), 2, 'multiple pictures use exactly two masonry columns');
    assert.equal(await page.locator('.site-v2-picture-item').count(), 5, 'every picture renders one gallery item');
    assert.equal(await page.locator('.site-v2-picture-delete').count(), 5, 'every deletable picture exposes its own hover delete control');
    assert.equal(await page.getByRole('button', {name: 'Add picture', exact: true}).count(), 1, 'the header keeps one add-picture action');
    assert.equal(await page.getByRole('button', {name: 'Remove picture', exact: true}).count(), 0, 'the old header-wide remove action is gone');

    const galleryGeometry = await page.evaluate(() => {
      const viewport = document.querySelector('.site-v2-picture-scroll-viewport');
      const track = document.querySelector('.site-v2-picture-scroll-host .wd-scroll-feedback');
      const items = [...document.querySelectorAll('.site-v2-picture-item')].map(item => {
        const rect = item.getBoundingClientRect();
        return {left: rect.left, top: rect.top, width: rect.width, height: rect.height};
      });
      const viewportRect = viewport.getBoundingClientRect();
      const trackRect = track.getBoundingClientRect();
      return {
        columns: getComputedStyle(document.querySelector('.site-v2-picture-gallery')).gridTemplateColumns.split(' ').length,
        itemLefts: [...new Set(items.map(item => Math.round(item.left)))],
        maxHeight: getComputedStyle(viewport).maxHeight,
        overflowY: getComputedStyle(viewport).overflowY,
        scrollable: viewport.scrollHeight > viewport.clientHeight,
        paddingRight: getComputedStyle(viewport).paddingRight,
        contentRight: viewportRect.left + viewport.clientWidth - parseFloat(getComputedStyle(viewport).paddingRight),
        trackOpacity: getComputedStyle(track).opacity,
        trackHoverMode: track.classList.contains('wd-scroll-feedback--hover'),
        lazy: [...document.querySelectorAll('.site-v2-picture-image')].every(image => image.loading === 'lazy'),
        alts: [...document.querySelectorAll('.site-v2-picture-image')]
          .map(image => image.alt)
          .sort((a, b) => Number(a.match(/\d+/)?.[0]) - Number(b.match(/\d+/)?.[0]))
      };
    });
    assert.equal(galleryGeometry.columns, 2, 'the gallery keeps two explicit visual columns');
    assert.equal(galleryGeometry.itemLefts.length, 2, 'masonry items occupy both columns');
    assert.equal(galleryGeometry.maxHeight, '440px', 'the picture card caps its internal gallery height');
    assert.equal(galleryGeometry.overflowY, 'auto', 'overflowing pictures scroll inside the card');
    assert.equal(galleryGeometry.scrollable, true, 'five tall pictures activate internal scrolling');
    assert.equal(galleryGeometry.paddingRight, '0px', 'the scrollbar never consumes picture content width');
    assert.equal(galleryGeometry.trackHoverMode, true, 'the gallery scrollbar uses the shared hover-only mode');
    assert.equal(galleryGeometry.trackOpacity, '0', 'the gallery scrollbar is hidden by default');
    assert.equal(galleryGeometry.lazy, true, 'gallery images load lazily');
    assert.deepEqual(galleryGeometry.alts, ['Plant picture 1','Plant picture 2','Plant picture 3','Plant picture 4','Plant picture 5'], 'gallery images expose ordered alternative text');
    const galleryBottom = await page.evaluate(() => {
      const viewport = document.querySelector('.site-v2-picture-scroll-viewport');
      const panel = document.querySelector('.site-v2-panel--media');
      viewport.scrollTop = viewport.scrollHeight;
      const gap = panel.getBoundingClientRect().bottom - viewport.getBoundingClientRect().bottom;
      viewport.scrollTop = 0;
      return {gap, paddingBottom: getComputedStyle(panel).paddingBottom};
    });
    assert.ok(Math.abs(galleryBottom.gap) <= 1, 'the scrolled gallery reaches the media card bottom without a white strip');
    assert.equal(galleryBottom.paddingBottom, '0px', 'a populated picture card removes its bottom padding');

    await page.locator('.site-v2-picture-scroll-host').hover();
    await page.waitForTimeout(260);
    assert.ok(
      Number(await page.locator('.site-v2-picture-scroll-host .wd-scroll-feedback').evaluate(track => getComputedStyle(track).opacity)) > .9,
      'the shared scroll rail appears when the gallery is hovered'
    );
    const railGeometry = await page.evaluate(() => {
      const viewport = document.querySelector('.site-v2-picture-scroll-viewport').getBoundingClientRect();
      const track = document.querySelector('.site-v2-picture-scroll-host .wd-scroll-feedback').getBoundingClientRect();
      const panel = document.querySelector('.site-v2-panel--media').getBoundingClientRect();
      return {viewportRight: viewport.right, trackLeft: track.left, trackRight: track.right, panelRight: panel.right};
    });
    assert.ok(railGeometry.trackLeft >= railGeometry.viewportRight, 'the visible scroll rail sits beyond the picture content');
    assert.ok(railGeometry.trackRight <= railGeometry.panelRight, 'the visible scroll rail stays inside the card right gutter');

    const firstItem = page.locator('.site-v2-picture-item').first();
    const firstDelete = firstItem.locator('.site-v2-picture-delete');
    await firstItem.hover();
    await page.waitForTimeout(320);
    assert.equal(await firstDelete.evaluate(button => getComputedStyle(button).opacity), '1', 'hover reveals the glass delete action');
    assert.equal(await firstDelete.evaluate(button => button.classList.contains('wd-glass')), true, 'the delete action uses the shared glass button material');
    const deleteStyle = await firstDelete.evaluate(button => {
      const icon = button.querySelector('.site-v2-picture-delete-icon');
      const probe = document.createElement('span');
      probe.style.color = 'var(--wd-accent-red)';
      document.body.append(probe);
      const red = getComputedStyle(probe).color;
      probe.remove();
      return {
        dangerVariant: button.classList.contains('wd-button--danger'),
        iconWidth: getComputedStyle(icon).width,
        iconColor: getComputedStyle(icon).backgroundColor,
        red
      };
    });
    assert.equal(deleteStyle.dangerVariant, false, 'the delete action returns to the standard shared glass shell');
    assert.equal(deleteStyle.iconWidth, '20px', 'the delete glyph remains large enough to read');
    assert.equal(deleteStyle.iconColor, deleteStyle.red, 'the delete glyph keeps the red destructive semantic color');
    await page.screenshot({path: path.join(__dirname, 'output', 'site-picture-delete-neutral.png')});

    await page.locator('.site-v2-picture-open').first().click();
    const preview = page.getByRole('dialog', {name: 'Plant picture'});
    await preview.waitFor({state: 'visible'});
    await page.waitForTimeout(700);
    assert.equal(await preview.locator('.plants-device-dialog-head').count(), 0, 'fullscreen preview has no dialog header or card');
    assert.equal(await preview.locator('.plants-device-dialog-title-icon').count(), 0, 'fullscreen preview has no title icon');
    assert.equal(await preview.locator('.wd-glass--surface').count(), 0, 'the fullscreen preview surface is transparent');
    assert.equal(await preview.locator('.wd-dialog-actions').count(), 0, 'fullscreen preview has no dialog footer');
    assert.equal(await preview.locator('.site-v2-picture-preview-caption').count(), 0, 'fullscreen preview has no picture counter');
    assert.equal(await preview.getByRole('button', {name: 'Close', exact: true}).count(), 0, 'fullscreen preview has no close button');
    assert.equal(await preview.locator('.site-v2-picture-preview-slide').count(), 2, 'preview keeps two image layers for a stable crossfade');
    assert.equal(await preview.locator('.site-v2-picture-preview-slide').first().evaluate(slide => getComputedStyle(slide).transitionProperty), 'opacity');
    const previewSurface = await preview.evaluate(dialog => {
      const stage = dialog.querySelector('.site-v2-picture-preview-stage');
      const image = dialog.querySelector('.site-v2-picture-preview-slide.is-active img');
      return {
        outlineStyle: getComputedStyle(stage).outlineStyle,
        translate: getComputedStyle(dialog).translate,
        imageRadius: getComputedStyle(image).borderRadius,
        imageShadow: getComputedStyle(image).boxShadow,
        imageBackground: getComputedStyle(image).backgroundColor
      };
    });
    assert.equal(previewSurface.outlineStyle, 'none', 'the fullscreen preview has no black focus frame');
    assert.notEqual(previewSurface.translate, 'none', 'the preview content is shifted slightly down');
    assert.equal(previewSurface.imageRadius, '30px', 'the picture uses the shared dialog radius');
    assert.equal(previewSurface.imageShadow, 'none', 'the picture does not render a gray shadow band');
    assert.equal(previewSurface.imageBackground, 'rgba(0, 0, 0, 0)', 'the picture has no gray background');
    assert.equal(await preview.locator('.site-v2-picture-preview-slide.is-active img').getAttribute('data-picture-index'), '0');
    await page.screenshot({path: path.join(__dirname, 'output', 'site-picture-preview-fullscreen.png')});
    const previewGeometry = await preview.evaluate(dialog => {
      const previewContent = dialog.querySelector('.site-v2-picture-preview');
      const stage = dialog.querySelector('.site-v2-picture-preview-stage').getBoundingClientRect();
      const actionNode = dialog.querySelector('.site-v2-picture-preview-actions');
      const actions = actionNode.getBoundingClientRect();
      const image = dialog.querySelector('.site-v2-picture-preview-slide.is-active img').getBoundingClientRect();
      return {
        dialogTop: dialog.getBoundingClientRect().top,
        dialogHeight: dialog.getBoundingClientRect().height,
        previewTop: previewContent.getBoundingClientRect().top,
        previewHeight: previewContent.getBoundingClientRect().height,
        stageBottom: stage.bottom,
        actionsTop: actions.top,
        actionsPosition: getComputedStyle(actionNode).position,
        imageBottom: image.bottom
      };
    });
    assert.ok(previewGeometry.actionsTop >= previewGeometry.stageBottom, 'previous and next controls sit below the single large picture');
    assert.equal(previewGeometry.actionsPosition, 'absolute', 'the lower action row is anchored independently of image height');
    assert.ok(
      previewGeometry.imageBottom <= previewGeometry.stageBottom + 1,
      `the active picture stays inside its fixed preview stage ${JSON.stringify(previewGeometry)}`,
    );
    await preview.getByRole('button', {name: 'Next picture'}).click();
    await page.waitForTimeout(70);
    const crossfade = await preview.locator('.site-v2-picture-preview-slide').evaluateAll(slides => slides.map(slide => Number(getComputedStyle(slide).opacity)));
    assert.ok(crossfade.some(opacity => opacity > .01 && opacity < .99), 'the outgoing and incoming pictures share a visible opacity transition');
    await page.waitForTimeout(380);
    assert.equal(await preview.locator('.site-v2-picture-preview-slide.is-active img').getAttribute('data-picture-index'), '1');
    const nextMetrics = await preview.evaluate(dialog => ({
      dialogTop: dialog.getBoundingClientRect().top,
      dialogHeight: dialog.getBoundingClientRect().height,
      previewTop: dialog.querySelector('.site-v2-picture-preview').getBoundingClientRect().top,
      previewHeight: dialog.querySelector('.site-v2-picture-preview').getBoundingClientRect().height,
      actionsTop: dialog.querySelector('.site-v2-picture-preview-actions').getBoundingClientRect().top
    }));
    assert.ok(
      Math.abs(nextMetrics.actionsTop - previewGeometry.actionsTop) <= 1,
      `the previous and next controls stay fixed while image height changes ${JSON.stringify({before: previewGeometry, after: nextMetrics})}`,
    );
    await page.keyboard.press('ArrowRight');
    await page.waitForTimeout(380);
    assert.equal(await preview.locator('.site-v2-picture-preview-slide.is-active img').getAttribute('data-picture-index'), '2');
    await page.keyboard.press('ArrowDown');
    await page.waitForTimeout(380);
    assert.equal(await preview.locator('.site-v2-picture-preview-slide.is-active img').getAttribute('data-picture-index'), '3', 'ArrowDown advances to the next picture');
    await page.keyboard.press('ArrowUp');
    await page.waitForTimeout(380);
    assert.equal(await preview.locator('.site-v2-picture-preview-slide.is-active img').getAttribute('data-picture-index'), '2', 'ArrowUp returns to the previous picture');
    await page.keyboard.press('ArrowLeft');
    await page.waitForTimeout(380);
    assert.equal(await preview.locator('.site-v2-picture-preview-slide.is-active img').getAttribute('data-picture-index'), '1', 'ArrowLeft returns to the previous picture');
    await preview.locator('.site-v2-picture-preview-slide.is-active img').click();
    assert.equal(await preview.isVisible(), true, 'clicking the picture itself does not close the preview');
    await preview.locator('.site-v2-picture-preview-dismiss').click({position: {x: 8, y: 8}});
    await preview.waitFor({state: 'hidden'});
    await page.locator('.site-v2-picture-open').first().click();
    const previewAgain = page.getByRole('dialog', {name: 'Plant picture'});
    await previewAgain.waitFor({state: 'visible'});
    await previewAgain.locator('.site-v2-picture-preview-dismiss').click({position: {x: 8, y: 8}});
    await previewAgain.waitFor({state: 'hidden'});

    await firstItem.hover();
    await firstDelete.click();
    const confirm = page.getByRole('dialog', {name: 'Delete this picture?'});
    await confirm.waitFor({state: 'visible'});
    assert.equal(await confirm.getByRole('button', {name: 'Delete picture', exact: true}).count(), 1);
    await confirm.getByRole('button', {name: 'Cancel', exact: true}).click();
    await confirm.waitFor({state: 'hidden'});
    assert.deepEqual(await page.evaluate(() => window.__pictureCalls.removed), [], 'cancelling deletion keeps the picture');

    await firstItem.hover();
    await firstDelete.click();
    const confirmAgain = page.getByRole('dialog', {name: 'Delete this picture?'});
    await confirmAgain.waitFor({state: 'visible'});
    await confirmAgain.getByRole('button', {name: 'Delete picture', exact: true}).click();
    await page.waitForFunction(() => window.__pictureCalls.removed.length === 1);
    assert.deepEqual(await page.evaluate(() => window.__pictureCalls.removed), ['picture-1'], 'confirming deletion sends the selected picture id');
    await page.waitForFunction(() => window.__pictureToast === 'Plant picture removed');
    assert.equal(await page.getByRole('dialog', {name: 'Plant picture removed'}).count(), 0, 'picture deletion success uses a toast instead of a modal');

    await page.evaluate(() => {
      window.__pictureFixture.controller.destroy();
      window.__pictureFixture.glass.destroy();
      document.querySelector('#gallery-fixture')?.remove();
    });
    await mountFixture(page, [
      {id: 'short-1', url: svgPicture(180, '#9eb7a3')},
      {id: 'short-2', url: svgPicture(180, '#b9a8cc')}
    ]);
    await page.waitForFunction(() => [...document.querySelectorAll('.site-v2-picture-image')].every(image => image.complete && image.naturalWidth > 0));
    const compactGallery = await page.evaluate(() => {
      const viewport = document.querySelector('.site-v2-picture-scroll-viewport');
      return {
        scrollable: viewport.scrollHeight > viewport.clientHeight + 3,
        paddingRight: getComputedStyle(viewport).paddingRight,
        trackHidden: document.querySelector('.site-v2-picture-scroll-host .wd-scroll-feedback').hidden
      };
    });
    assert.equal(compactGallery.scrollable, false, 'short galleries do not need an internal scrollbar');
    assert.equal(compactGallery.paddingRight, '0px', 'a non-overflowing gallery uses the full card width');
    assert.equal(compactGallery.trackHidden, true, 'a non-overflowing gallery hides the hover scrollbar entirely');
    await page.screenshot({path: path.join(__dirname, 'output', 'site-picture-gallery-compact.png')});

    await page.evaluate(() => {
      window.__pictureFixture.controller.destroy();
      window.__pictureFixture.glass.destroy();
      document.querySelector('#gallery-fixture')?.remove();
    });
    await mountFixture(page, [
      {id: 'balanced-tall', url: svgPicture(900, '#d9a7a0')},
      {id: 'balanced-short', url: svgPicture(180, '#96b8b1')},
      {id: 'balanced-new', url: svgPicture(720, '#aab9d7')}
    ]);
    await page.waitForFunction(() => [...document.querySelectorAll('.site-v2-picture-image')].every(image => image.complete && image.naturalWidth > 0));
    await page.waitForTimeout(180);
    const balancedColumns = await page.evaluate(() => [...document.querySelectorAll('.site-v2-picture-masonry-column')].map(column => [...column.children].map(item => item.dataset.pictureId)));
    assert.deepEqual(balancedColumns, [['balanced-tall'], ['balanced-short', 'balanced-new']], 'the next picture fills the shorter masonry column');

    const fileInput = page.locator('.site-v2-panel--media input[type="file"]');
    assert.equal(await fileInput.count(), 1, 'Add picture owns one direct file input');
    assert.equal(await fileInput.getAttribute('accept'), 'image/jpeg,image/png', 'the picker only accepts JPEG and PNG pictures');
    assert.equal(await fileInput.evaluate(input => input.multiple), true, 'the picker supports multiple pictures');
    assert.equal(await page.getByRole('dialog', {name: 'Add picture'}).count(), 0, 'Add picture no longer opens a URL form');

    await fileInput.setInputFiles({
      name: 'not-an-image.gif',
      mimeType: 'image/gif',
      buffer: Buffer.from('GIF89a')
    });
    await page.waitForFunction(() => /JPEG and PNG/.test(window.__pictureToast || ''));
    assert.equal((await page.evaluate(() => window.__pictureCalls.added)).length, 0, 'invalid file types do not reach the add callback');

    await fileInput.setInputFiles({
      name: 'too-large.png',
      mimeType: 'image/png',
      buffer: Buffer.alloc(10 * 1024 * 1024 + 1)
    });
    await page.waitForFunction(() => /smaller than 10MB/.test(window.__pictureToast || ''));
    assert.equal((await page.evaluate(() => window.__pictureCalls.added)).length, 0, 'oversized files do not reach the add callback');

    await fileInput.setInputFiles([
      {name: 'plant-a.jpg', mimeType: 'image/jpeg', buffer: Buffer.from('jpeg')},
      {name: 'plant-b.png', mimeType: 'image/png', buffer: Buffer.from('png')}
    ]);
    await page.waitForFunction(() => window.__pictureCalls.added.length === 2);
    assert.deepEqual(
      await page.evaluate(() => window.__pictureCalls.uploaded),
      ['plant-a.jpg', 'plant-b.png'],
      'the direct picker uploads every valid selected picture'
    );
    assert.deepEqual(
      await page.evaluate(() => window.__pictureCalls.added.map(url => url.startsWith('blob:'))),
      [true, true],
      'uploaded picture URLs are sent to the add callback as one batch'
    );
    await page.waitForFunction(() => window.__pictureToast === 'Plant pictures added');
    assert.equal(await page.getByRole('dialog', {name: 'Plant picture updated'}).count(), 0, 'picture upload success uses a toast instead of a modal');

    await page.evaluate(() => {
      window.__pictureFixture.controller.destroy();
      window.__pictureFixture.glass.destroy();
      document.querySelector('#gallery-fixture')?.remove();
    });
    await mountFixture(page, [{id: 'single-picture', url: svgPicture(520, '#9eb7a3')}]);
    await page.waitForFunction(() => [...document.querySelectorAll('.site-v2-picture-image')].every(image => image.complete && image.naturalWidth > 0));
    const singleGeometry = await page.evaluate(() => {
      const media = document.querySelector('.site-v2-media');
      const image = document.querySelector('.site-v2-picture-image');
      return {
        gallery: document.querySelectorAll('.site-v2-picture-gallery').length,
        scrollHost: document.querySelectorAll('.site-v2-picture-scroll-host').length,
        imageWidth: image.getBoundingClientRect().width,
        mediaWidth: media.getBoundingClientRect().width,
        imageFit: getComputedStyle(image).objectFit
      };
    });
    assert.equal(singleGeometry.gallery, 0, 'one picture does not create a masonry gallery');
    assert.equal(singleGeometry.scrollHost, 0, 'one picture does not create an internal scroll viewport');
    assert.ok(Math.abs(singleGeometry.imageWidth - singleGeometry.mediaWidth) <= 1, 'the single picture keeps the full-width treatment');
    assert.equal(singleGeometry.imageFit, 'cover', 'the single picture keeps its wide cover treatment');

    assert.deepEqual(errors, [], 'picture gallery has no runtime errors');
    await browser.close();
    console.log('Site picture gallery: passed');
  } catch (error) {
    console.error(error);
    process.exitCode = 1;
  }
})();
