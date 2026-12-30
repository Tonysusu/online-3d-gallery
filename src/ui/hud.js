const MOUNT_BADGE = {
  vertical_scroll: '立軸',
  horizontal_scroll: '橫披',
  wood_frame: '畫框',
  gallery_panel: '展板',
};

/**
 * Builds the Exterior Landing Overlay, Interior Frosted HUD Bar,
 * Interactive 2D Architectural Floorplan Drawer, Filterable Catalog Drawer,
 * and Exhibition About Drawer.
 */
export function createGalleryHUD({
  exhibition,
  exhibits,
  navigation,
  lightbox,
  onToggleMovePanel,
}) {
  // 1. Exterior Landing Overlay (故宮入口進場卡片)
  const landing = document.createElement('div');
  landing.className = 'landing-overlay';
  landing.innerHTML = `
    <div class="landing-content">
      <div class="landing-eyebrow">NATIONAL PALACE STYLE · 線上 3D 藝廊</div>
      <h1 class="landing-title">${exhibition.title}</h1>
      <p class="landing-subtitle">${exhibition.subtitle}</p>
      <div class="landing-actions">
        <button type="button" class="btn-primary btn-enter-gallery">推門進館參觀</button>
        <button type="button" class="btn-ghost btn-landing-catalog">瀏覽 20 件展位總覽</button>
        <button type="button" class="btn-ghost btn-landing-about">關於本展</button>
      </div>
      <p class="landing-tip">拖曳可微調入口視角 · 點擊「推門進館」步入展廳</p>
    </div>
  `;
  document.body.appendChild(landing);

  // 2. Interior HUD Topbar & Bottom Control Hint
  const hud = document.createElement('div');
  hud.className = 'interior-hud hidden';
  hud.innerHTML = `
    <div class="hud-top">
      <div class="hud-hall-pill">
        <span class="hud-hall-dot"></span>
        <span class="hud-hall-name">廳一 · 翰墨軒</span>
      </div>
      <div class="hud-buttons">
        <button type="button" class="hud-btn" data-drawer="map">展廳地圖</button>
        <button type="button" class="hud-btn" data-drawer="catalog">作品總覽</button>
        <button type="button" class="hud-btn btn-move-settings">移動設定</button>
        <button type="button" class="hud-btn" data-drawer="about">關於本展</button>
        <button type="button" class="hud-btn hud-btn-outline btn-back-exterior">回到門口</button>
      </div>
    </div>
    <div class="hud-hint">
      拖曳環視 · 點擊地板／滾輪／方向鍵移動 · 可點「移動設定」微調步速
    </div>
  `;
  document.body.appendChild(hud);

  // 3. Slide-over Drawer Container
  const drawerBackdrop = document.createElement('div');
  drawerBackdrop.className = 'drawer-backdrop hidden';
  drawerBackdrop.innerHTML = `
    <aside class="drawer-panel" role="dialog" aria-modal="true">
      <div class="drawer-header">
        <h2 class="drawer-title"></h2>
        <button type="button" class="drawer-close" aria-label="關閉">✕</button>
      </div>
      <div class="drawer-body"></div>
    </aside>
  `;
  document.body.appendChild(drawerBackdrop);

  const hallNameEl = hud.querySelector('.hud-hall-name');
  const drawerTitleEl = drawerBackdrop.querySelector('.drawer-title');
  const drawerBodyEl = drawerBackdrop.querySelector('.drawer-body');
  const drawerCloseBtn = drawerBackdrop.querySelector('.drawer-close');
  let activeDrawer = null;
  let playerMarkerEl = null;

  function closeDrawer() {
    drawerBackdrop.classList.add('hidden');
    document.body.classList.remove('drawer-open');
    activeDrawer = null;
    playerMarkerEl = null;
  }

  // ---- RENDER 2D INTERACTIVE ARCHITECTURAL FLOORPLAN ----
  function renderMapDrawer() {
    drawerTitleEl.textContent = '展廳 2D 平面圖（點擊展位快速前往）';
    const currentHall = navigation.getState().hallId;

    // Map 3D world coords: X in [-7.5, +7.5] -> svgX in [30, 270], Z in [-29.2, 0] -> svgY in [26, 390]
    const mapX = (wx) => 150 + (wx / 7.5) * 116;
    const mapY = (wz) => 28 + ((wz + 29.2) / 29.2) * 356;

    const markersSvg = exhibits
      .map((ex) => {
        const cx = mapX(ex.position.x);
        const cy = mapY(ex.position.z);
        // Nudge dot slightly inside wall edge for legibility
        const nx = cx + Math.sin(ex.rotationY) * 10;
        const ny = cy + Math.cos(ex.rotationY) * 10;
        const fill = ex.category === '書法' ? '#8e241c' : '#1e5b4c';
        return `
          <g class="map-exhibit-node" data-id="${ex.id}" style="cursor:pointer">
            <circle cx="${nx.toFixed(1)}" cy="${ny.toFixed(1)}" r="8.5" fill="${fill}" stroke="#f5efe2" stroke-width="1.5"/>
            <text x="${nx.toFixed(1)}" y="${(ny + 3.2).toFixed(1)}" text-anchor="middle" fill="#fff8ea" font-size="8.5" font-weight="600">${String(ex.slot).padStart(2, '0')}</text>
          </g>
        `;
      })
      .join('');

    drawerBodyEl.innerHTML = `
      <div class="map-quick-halls">
        ${exhibition.halls
          .map(
            (h) => `
          <button type="button" class="map-hall-btn ${h.id === currentHall ? 'is-current' : ''}" data-hall-id="${h.id}">
            <strong>${h.name}${h.id === currentHall ? '（目前所在）' : ''}</strong>
            <span>${h.subtitle}</span>
          </button>`
          )
          .join('')}
      </div>
      <div class="map-legend">
        <span><i class="dot dot-calligraphy"></i>書法展位</span>
        <span><i class="dot dot-painting"></i>畫作展位</span>
        <span><i class="dot dot-you"></i>目前位置</span>
      </div>
      <div class="map-svg-wrap">
        <svg viewBox="0 0 300 416" class="floorplan-svg">
          <!-- Hall 2 (Top / North) -->
          <rect x="34" y="28" width="232" height="170" rx="4" fill="#2a3c38" stroke="#c8a45c" stroke-width="2"/>
          <text x="150" y="108" text-anchor="middle" fill="rgba(243,234,214,0.82)" font-size="13" font-weight="600">廳二 · 雅韻閣</text>
          <text x="150" y="126" text-anchor="middle" fill="rgba(218,204,178,0.65)" font-size="9.5">故宮青瓷特展廳</text>

          <!-- Connecting Portal -->
          <rect x="118" y="196" width="64" height="18" fill="#463022" stroke="#c8a45c" stroke-width="1.4"/>

          <!-- Hall 1 (Bottom / South) -->
          <rect x="34" y="212" width="232" height="172" rx="4" fill="#efe7d8" stroke="#8b6b43" stroke-width="2"/>
          <text x="150" y="294" text-anchor="middle" fill="#3a2a1d" font-size="13" font-weight="600">廳一 · 翰墨軒</text>
          <text x="150" y="312" text-anchor="middle" fill="#6f5a44" font-size="9.5">書畫主廳</text>

          <!-- Entrance indicator -->
          <rect x="128" y="380" width="44" height="8" fill="#8e241c"/>
          <text x="150" y="404" text-anchor="middle" fill="#5e4b39" font-size="10">▲ 故宮主入口（大門）</text>

          ${markersSvg}

          <!-- Live visitor marker -->
          <g id="map-player-marker">
            <circle cx="150" cy="350" r="6.5" fill="#e0a938" stroke="#1b1815" stroke-width="2"/>
          </g>
        </svg>
      </div>
      <div class="map-footer-actions">
        <button type="button" class="btn-secondary btn-map-exterior">返回故宮門口入口</button>
      </div>
    `;

    playerMarkerEl = drawerBodyEl.querySelector('#map-player-marker');
    updateMapMarker();

    drawerBodyEl.querySelectorAll('.map-hall-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const hall = exhibition.halls.find((h) => h.id === btn.dataset.hallId);
        if (hall) {
          navigation.teleportTo(hall.spawn.x, hall.spawn.z, hall.spawn.yaw, 0.02);
          closeDrawer();
        }
      });
    });

    drawerBodyEl.querySelectorAll('.map-exhibit-node').forEach((node) => {
      node.addEventListener('click', () => {
        const ex = exhibits.find((e) => e.id === node.dataset.id);
        if (ex) {
          navigation.teleportToExhibit(ex);
          closeDrawer();
        }
      });
    });

    drawerBodyEl.querySelector('.btn-map-exterior')?.addEventListener('click', () => {
      navigation.returnToExterior();
      closeDrawer();
    });
  }

  function updateMapMarker() {
    if (!playerMarkerEl) return;
    const st = navigation.getState();
    if (st.mode !== 'interior') {
      playerMarkerEl.style.opacity = '0.35';
      playerMarkerEl.setAttribute('transform', 'translate(0, 42)');
      return;
    }
    const cx = 150 + (st.x / 7.5) * 116;
    const cy = 28 + ((st.z + 29.2) / 29.2) * 356;
    playerMarkerEl.style.opacity = '1';
    const circle = playerMarkerEl.querySelector('circle');
    circle.setAttribute('cx', cx.toFixed(1));
    circle.setAttribute('cy', cy.toFixed(1));
  }

  // ---- RENDER FILTERABLE CATALOG DRAWER ----
  function renderCatalogDrawer(filter = 'all') {
    drawerTitleEl.textContent = `作品總覽（共 ${exhibits.length} 件展位）`;

    const filters = [
      { id: 'all', label: `全部 (${exhibits.length})` },
      { id: 'hall-1', label: '廳一 · 翰墨軒 (10)' },
      { id: 'hall-2', label: '廳二 · 雅韻閣 (10)' },
      { id: '書法', label: '書法' },
      { id: '畫作', label: '畫作' },
    ];

    const list = exhibits.filter((ex) => {
      if (filter === 'all') return true;
      if (filter === 'hall-1' || filter === 'hall-2') return ex.hallId === filter;
      return ex.category === filter;
    });

    drawerBodyEl.innerHTML = `
      <div class="catalog-filters">
        ${filters
          .map(
            (f) => `<button type="button" class="filter-pill ${f.id === filter ? 'active' : ''}" data-filter="${f.id}">${f.label}</button>`
          )
          .join('')}
      </div>
      <div class="catalog-grid">
        ${list
          .map(
            (ex) => `
          <article class="catalog-card">
            <div class="catalog-thumb-wrap" data-inspect="${ex.id}">
              <img src="${ex.wallImage}" crossorigin="anonymous" alt="${ex.title}" />
              <span class="catalog-slot-tag">${String(ex.slot).padStart(2, '0')} · ${MOUNT_BADGE[ex.mountType] || ''}</span>
            </div>
            <div class="catalog-card-body">
              <h4>${ex.title}</h4>
              <p>${ex.hallId === 'hall-1' ? '廳一 · 翰墨軒' : '廳二 · 雅韻閣'} · ${ex.category}</p>
              <div class="catalog-card-actions">
                <button type="button" class="card-btn" data-walk="${ex.id}">走近觀看</button>
                <button type="button" class="card-btn card-btn-accent" data-inspect="${ex.id}">放大檢視</button>
              </div>
            </div>
          </article>
        `
          )
          .join('')}
      </div>
    `;

    drawerBodyEl.querySelectorAll('.filter-pill').forEach((pill) => {
      pill.addEventListener('click', () => renderCatalogDrawer(pill.dataset.filter));
    });

    drawerBodyEl.querySelectorAll('[data-walk]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const ex = exhibits.find((e) => e.id === btn.dataset.walk);
        if (ex) {
          closeDrawer();
          navigation.teleportToExhibit(ex);
        }
      });
    });

    drawerBodyEl.querySelectorAll('[data-inspect]').forEach((el) => {
      el.addEventListener('click', () => {
        const ex = exhibits.find((e) => e.id === el.dataset.inspect);
        if (ex) {
          closeDrawer();
          lightbox.openByExhibit(ex);
        }
      });
    });
  }

  // ---- RENDER ABOUT DRAWER ----
  function renderAboutDrawer() {
    drawerTitleEl.textContent = '關於本展覽館';
    drawerBodyEl.innerHTML = `
      <div class="about-content">
        <h3>${exhibition.title}</h3>
        <p class="about-lead">${exhibition.curatorialNote}</p>

        <div class="about-section">
          <h4>空間配置</h4>
          <ul>
            <li><strong>故宮意象主入口</strong>：翠綠琉璃重簷、漢白玉石階欄杆、朱紅宮柱與可推開雕花木門。</li>
            <li><strong>廳一 · 翰墨軒（展位 01–10）</strong>：溫潤米灰石膏展牆搭配天窗柔光與軌道洗牆燈。</li>
            <li><strong>廳二 · 雅韻閣（展位 11–20）</strong>：深青瓷典藏特展牆色，襯托書法宣紙墨韻與大尺幅畫作。</li>
          </ul>
        </div>

        <div class="about-section">
          <h4>如何換上正式作品圖片與說明牌</h4>
          <p>將 20 張實際圖檔放入專案的 <code>raw_artworks/</code> 資料夾並執行 <code>npm run prepare-images</code>，即可自動轉為手機友善 WebP 貼圖並依比例更新裝裱；補齊 <code>src/data/exhibits.json</code> 中的作品名稱與說明文案後，牆面名牌與放大檢視窗會同步顯示。</p>
        </div>

        <div class="about-section">
          <h4>操作方式</h4>
          <ul>
            <li><strong>電腦版</strong>：按住滑鼠拖曳環視、點擊地板移動、WASD／方向鍵漫遊、點擊作品放大。</li>
            <li><strong>手機版</strong>：單指滑動環視、輕點地板移動、輕點作品進入全螢幕放大檢視。</li>
          </ul>
        </div>
      </div>
    `;
  }

  function openDrawer(type) {
    activeDrawer = type;
    if (type === 'map') renderMapDrawer();
    else if (type === 'catalog') renderCatalogDrawer('all');
    else if (type === 'about') renderAboutDrawer();
    document.body.classList.add('drawer-open');
    drawerBackdrop.classList.remove('hidden');
  }

  // Wire events
  landing.querySelector('.btn-enter-gallery').addEventListener('click', () => {
    navigation.enterGallery();
  });
  landing.querySelector('.btn-landing-catalog').addEventListener('click', () => openDrawer('catalog'));
  landing.querySelector('.btn-landing-about').addEventListener('click', () => openDrawer('about'));

  hud.querySelectorAll('[data-drawer]').forEach((btn) => {
    btn.addEventListener('click', () => openDrawer(btn.dataset.drawer));
  });
  hud.querySelector('.btn-move-settings')?.addEventListener('click', () => {
    onToggleMovePanel?.();
  });
  hud.querySelector('.btn-back-exterior').addEventListener('click', () => {
    closeDrawer();
    navigation.returnToExterior();
  });

  drawerCloseBtn.addEventListener('click', closeDrawer);
  drawerBackdrop.addEventListener('click', (e) => {
    if (e.target === drawerBackdrop) closeDrawer();
  });
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && activeDrawer) closeDrawer();
  });

  function setMode(nextMode) {
    if (nextMode === 'exterior') {
      landing.classList.remove('hidden');
      hud.classList.add('hidden');
    } else if (nextMode === 'entering') {
      landing.classList.add('hidden');
      hud.classList.add('hidden');
    } else {
      landing.classList.add('hidden');
      hud.classList.remove('hidden');
    }
  }

  function setHall(hallId) {
    const hall = exhibition.halls.find((h) => h.id === hallId);
    if (hall) {
      hallNameEl.textContent = hall.name;
    }
  }

  return {
    setMode,
    setHall,
    updateMapMarker,
    openDrawer,
    closeDrawer,
  };
}
