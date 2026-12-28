(() => {
  'use strict';
  const collections = {
    cove: {
      name: 'Cove', label: '环湾', primary: 1,
      colours: [
        ['沙丘米', 'dune', '#c8b9a4', '#948370'],
        ['松针绿', 'pine', '#414a39', '#89896c'],
        ['岩湾蓝', 'slate', '#334852', '#647b89']
      ]
    },
    fold: {
      name: 'Fold', label: '折翼', primary: 0,
      colours: [
        ['越橘红', 'berry', '#93484d', '#f0e1d1'],
        ['苔藓绿', 'moss', '#6e7454', '#e6dcc2'],
        ['峡湾蓝', 'fjord', '#4c6777', '#d2e0e6']
      ]
    },
    tide: {name: 'Tide', label: '潮汐', primary: 0, edition: 'cove-edition'},
    ember: {name: 'Ember', label: '赤弦', primary: 0, edition: 'fold-edition'}
  };
  const icon = paths => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths}</svg>`;
  const lights = [
    ['cloud', '阴天', '<path d="M6 18a4.5 4.5 0 0 1-.1-9A6.6 6.6 0 0 1 18.5 10a4 4 0 0 1 0 8Z"/>'],
    ['sun', '阳光', '<circle cx="12" cy="12" r="4.5"/><path d="M12 1v3m0 16v3M1 12h3m16 0h3M4.2 4.2l2.2 2.2m11.2 11.2 2.2 2.2m0-15.6-2.2 2.2M6.4 17.6l-2.2 2.2"/>'],
    ['dim', '暗光', '<path d="M20.6 14.5A9 9 0 0 1 9.5 3.4a9 9 0 1 0 11.1 11.1Z"/>'],
    ['lamp', '落地灯', '<path d="M8 3h8l3 8H5ZM12 11v10m-4 0h8M16 11v3"/>']
  ];

  const studio = document.createElement('dialog');
  studio.id = 'af3-studio';
  studio.className = 'af3-shell';
  studio.setAttribute('aria-labelledby', 'af3-caption');
  studio.innerHTML = `
    <div class="af3-header">
      <span class="af3-brand">ArtFurniture Test</span>
      <span id="af3-caption">三维展厅</span>
      <button type="button" class="af3-close" aria-label="关闭三维展厅">关闭 ${icon('<path d="M4 4l16 16M20 4 4 20"/>')}</button>
    </div>
    <div class="af3-layout">
      <div class="af3-scene">
        <canvas class="af3-canvas" tabindex="0" aria-describedby="af3-guide"></canvas>
        <img class="af3-still" hidden alt="">
        <div class="af3-heading" aria-live="polite" aria-atomic="true"></div>
        <button type="button" class="af3-reset">${icon('<path d="M4 10a8.3 8.3 0 1 1 1.5 7M4 4v6h6"/>')}复位</button>
        <div class="af3-bottom">
          <span id="af3-guide"><span class="af3-mouse">拖动旋转 · 滚轮缩放</span><span class="af3-touch">单指旋转 · 双指缩放</span><span class="af3-keys">方向键旋转 · ± 缩放 · Home 复位</span></span>
          <span class="af3-status" role="status" hidden></span>
          <span class="af3-mark" aria-hidden="true">DemoTest</span>
        </div>
      </div>
      <div class="af3-panel">
        <div class="af3-group af3-series" role="group" aria-label="系列">
          <span>系列</span>
          <div class="af3-row af3-text">
            <button type="button" data-af3-series="cove">环湾</button>
            <button type="button" data-af3-series="fold">折翼</button>
            <button type="button" data-af3-series="tide">潮汐</button>
            <button type="button" data-af3-series="ember">赤弦</button>
          </div>
        </div>
        <div class="af3-group af3-pieces" role="group" aria-label="品类">
          <span>品类</span>
          <div class="af3-row af3-text">
            <button type="button" data-af3-suite="false">餐椅</button>
            <button type="button" data-af3-suite="true">四件套</button>
          </div>
        </div>
        <div class="af3-group af3-wide af3-finishes" role="group" aria-label="配色">
          <span>配色</span>
          <div class="af3-row af3-colours">
            ${[0,1,2].map(i => `<button type="button" data-af3-palette="${i}"><i aria-hidden="true"></i><span></span></button>`).join('')}
          </div>
        </div>
        <div class="af3-group af3-wide" role="group" aria-label="光线">
          <span>光线</span>
          <div class="af3-row af3-lights">
            ${lights.map(([value, label, svg]) => `<button type="button" data-af3-light="${value}">${icon(svg)}${label}</button>`).join('')}
          </div>
        </div>
        <p class="af3-note">三维模型供比较比例与光影，材质以实样为准。</p>
      </div>
    </div>`;
  document.body.append(studio);
  const find = selector => studio.querySelector(selector);
  const canvas = find('canvas');
  const still = find('.af3-still');
  const reset = find('.af3-reset');
  const close = find('.af3-close');
  const status = find('.af3-status');
  const heading = find('.af3-heading');
  const guide = find('#af3-guide');
  const paletteButtons = studio.querySelectorAll('[data-af3-palette]');
  let preview, state, unavailable;

  function present() {
    const collection = collections[state.series];
    const edition = Boolean(collection.edition);
    studio.dataset.af3Edition = String(edition);
    find('.af3-pieces').hidden = find('.af3-finishes').hidden = edition;
    if (edition) {
      state.suite = false;
      state.paletteIndex = 0;
    }
    if (unavailable && state.suite) state.paletteIndex = collection.primary;
    const [name, variant] = edition ? ['实验款', collection.edition] : collection.colours[state.paletteIndex];
    const piece = state.suite ? '四件套' : '餐椅';
    const sceneName = `${collection.label} · ${name} · ${piece}`;
    heading.innerHTML = `<span>${collection.name}</span>${sceneName}`;
    canvas.setAttribute('aria-label', sceneName + '，可旋转缩放');
    studio.dataset.af3Mode = unavailable ? 'still' : state.light;
    if (!edition) paletteButtons.forEach((button, index) => {
      const [label, , main, trim] = collection.colours[index];
      button.style.setProperty('--af3-main', main);
      button.style.setProperty('--af3-trim', trim);
      button.querySelector('span').textContent = label;
      button.disabled = Boolean(unavailable && state.suite);
    });
    for (const [field,value] of Object.entries({
      series: state.series, suite: state.suite, palette: state.paletteIndex, light: state.light
    })) {
      const attr = 'data-af3-' + field;
      for (const button of studio.querySelectorAll('[' + attr + ']')) {
        button.setAttribute('aria-pressed', String(button.getAttribute(attr) === String(value) && !(unavailable && field === 'light')));
        if (field === 'light') button.disabled = Boolean(unavailable);
      }
    }
    canvas.hidden = guide.hidden = reset.hidden = Boolean(unavailable);
    still.hidden = status.hidden = !unavailable;
    if (unavailable) {
      still.alt = sceneName + '，静态产品图';
      const file = edition ? variant : `${state.series}-${state.suite ? 'suite' : variant}`;
      still.src = `media/${file}.webp`;
      status.textContent = unavailable + (state.suite ? '，仅展示主推色静态图。' : '，当前为静态图。');
    }
  }

  function start() {
    unavailable = '';
    present();
    try {
      preview = window.createPreview(canvas, state);
      canvas.focus({preventScroll: true});
    } catch (error) {
      if (!/creating WebGL context/i.test(error.message)) {
        studio.close();
        throw error;
      }
      console.warn('三维展厅无法创建 WebGL 上下文', error);
      unavailable = '当前浏览器无法启动 WebGL';
      present();
      close.focus();
    }
  }

  window.openStudio = function openStudio(series, paletteIndex, suite) {
    state = {series, paletteIndex, suite, light: 'sun'};
    if (!studio.open) studio.showModal();
    document.documentElement.classList.add('af3-open');
    if (preview) {
      present();
      preview.update(state);
      preview.reset();
    } else {
      start();
    }
  };

  find('.af3-panel').addEventListener('click', event => {
    const button = event.target.closest('button');
    if (!button || button.getAttribute('aria-pressed') === 'true') return;
    const {af3Series, af3Suite, af3Palette, af3Light} = button.dataset;
    if (af3Series) {
      state.series = af3Series;
      state.paletteIndex = collections[af3Series].primary;
    }
    if (af3Suite) state.suite = af3Suite === 'true';
    if (af3Palette) state.paletteIndex = Number(af3Palette);
    if (af3Light) state.light = af3Light;
    present();
    preview?.update(state);
  });
  reset.addEventListener('click', () => preview.reset());
  close.addEventListener('click', () => studio.close());
  studio.addEventListener('keydown', event => {
    event.stopPropagation();
    if (!preview || event.target === canvas || event.altKey || event.ctrlKey || event.metaKey) return;
    if (['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Home','+','=','-','_'].includes(event.key)) {
      event.preventDefault();
      canvas.dispatchEvent(new KeyboardEvent('keydown', { key: event.key }));
    }
  });
  studio.addEventListener('close', () => {
    if (studio.open) return;
    document.documentElement.classList.remove('af3-open');
    preview?.destroy();
    preview = null;
  });
  canvas.addEventListener('webglcontextlost', event => {
    if (!studio.open) return;
    event.preventDefault();
    unavailable = 'WebGL 显示中断';
    present();
  });
  canvas.addEventListener('webglcontextrestored', () => {
    if (!studio.open) return;
    unavailable = '';
    present();
    if (preview) preview.update(state);
    else start();
  });
})();
