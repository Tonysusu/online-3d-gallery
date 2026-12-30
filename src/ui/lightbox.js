const MOUNT_TEXT = {
  vertical_scroll: '書法立軸裝裱',
  horizontal_scroll: '橫披裝裱',
  wood_frame: '實木畫框裝裱',
  gallery_panel: '現代留白展板',
};

/**
 * Full-screen high-resolution artwork inspection Lightbox with zoom toggle,
 * Prev/Next keyboard & button navigation, and reserved plaque metadata display.
 */
export function createLightbox(exhibits, { onWalkToExhibit }) {
  let currentIndex = -1;
  let zoomed = false;

  const overlay = document.createElement('div');
  overlay.className = 'lightbox-overlay hidden';
  overlay.setAttribute('role', 'dialog');
  overlay.setAttribute('aria-modal', 'true');
  overlay.innerHTML = `
    <div class="lightbox-topbar">
      <div class="lightbox-counter">1 / ${exhibits.length}</div>
      <div class="lightbox-top-actions">
        <button type="button" class="lb-btn lb-zoom-btn">放大細節</button>
        <button type="button" class="lb-btn lb-walk-btn">走近此展位</button>
        <button type="button" class="lb-btn lb-close-btn" aria-label="關閉">關閉 ✕</button>
      </div>
    </div>
    <div class="lightbox-stage">
      <img class="lightbox-img" crossorigin="anonymous" alt="" />
    </div>
    <div class="lightbox-footer">
      <button type="button" class="lb-nav-btn lb-prev-btn">← 上一件</button>
      <div class="lightbox-meta">
        <div class="lb-title-row">
          <h3 class="lb-title"></h3>
          <span class="lb-badge"></span>
        </div>
        <p class="lb-details"></p>
      </div>
      <button type="button" class="lb-nav-btn lb-next-btn">下一件 →</button>
    </div>
  `;
  document.body.appendChild(overlay);

  const counterEl = overlay.querySelector('.lightbox-counter');
  const imgEl = overlay.querySelector('.lightbox-img');
  const stageEl = overlay.querySelector('.lightbox-stage');
  const titleEl = overlay.querySelector('.lb-title');
  const badgeEl = overlay.querySelector('.lb-badge');
  const detailsEl = overlay.querySelector('.lb-details');
  const zoomBtn = overlay.querySelector('.lb-zoom-btn');
  const walkBtn = overlay.querySelector('.lb-walk-btn');
  const closeBtn = overlay.querySelector('.lb-close-btn');
  const prevBtn = overlay.querySelector('.lb-prev-btn');
  const nextBtn = overlay.querySelector('.lb-next-btn');

  function setZoom(nextZoom) {
    zoomed = nextZoom;
    imgEl.classList.toggle('is-zoomed', zoomed);
    stageEl.classList.toggle('is-zoomed', zoomed);
    zoomBtn.textContent = zoomed ? '還原全圖' : '放大細節';
  }

  function renderCurrent() {
    const ex = exhibits[currentIndex];
    if (!ex) return;
    setZoom(false);

    counterEl.textContent = `第 ${ex.slot} 件 · 共 ${exhibits.length} 件`;
    imgEl.onerror = () => {
      if (imgEl.dataset.fallbackUsed === '1') return;
      imgEl.dataset.fallbackUsed = '1';
      imgEl.src = ex.wallImage;
    };
    imgEl.dataset.fallbackUsed = '0';
    imgEl.src = ex.fullImage;
    imgEl.alt = ex.title;
    titleEl.textContent = ex.title;
    badgeEl.textContent = `${ex.category} · ${MOUNT_TEXT[ex.mountType] || ex.mountType}`;

    const parts = [];
    if (ex.artist) parts.push(`作者：${ex.artist}`);
    if (ex.year) parts.push(`年份：${ex.year}`);
    if (ex.medium) parts.push(ex.medium);
    if (ex.dimensions) parts.push(`尺寸：${ex.dimensions}`);
    const desc = ex.description || '（說明牌文案候補 — 未來填入 exhibits.json 即可自動顯示於牆面與此處）';
    detailsEl.textContent = `${parts.join(' · ')} ｜ ${desc}`;
  }

  function openByExhibit(exhibit) {
    const idx = exhibits.findIndex((e) => e.id === exhibit.id);
    if (idx === -1) return;
    currentIndex = idx;
    renderCurrent();
    document.body.classList.add('lightbox-open');
    overlay.classList.remove('hidden');
  }

  function close() {
    overlay.classList.add('hidden');
    document.body.classList.remove('lightbox-open');
    currentIndex = -1;
    setZoom(false);
  }

  function step(delta) {
    if (currentIndex === -1) return;
    currentIndex = (currentIndex + delta + exhibits.length) % exhibits.length;
    renderCurrent();
  }

  closeBtn.addEventListener('click', close);
  prevBtn.addEventListener('click', () => step(-1));
  nextBtn.addEventListener('click', () => step(1));
  zoomBtn.addEventListener('click', () => setZoom(!zoomed));
  imgEl.addEventListener('click', () => setZoom(!zoomed));
  walkBtn.addEventListener('click', () => {
    const ex = exhibits[currentIndex];
    close();
    if (ex) onWalkToExhibit?.(ex);
  });
  overlay.addEventListener('click', (e) => {
    if (e.target === stageEl) close();
  });

  window.addEventListener('keydown', (e) => {
    if (overlay.classList.contains('hidden')) return;
    if (e.key === 'Escape') close();
    if (e.key === 'ArrowLeft') step(-1);
    if (e.key === 'ArrowRight') step(1);
  });

  return {
    openByExhibit,
    close,
    isOpen: () => !overlay.classList.contains('hidden'),
  };
}
