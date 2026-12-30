import { DEFAULT_NAV_CONFIG } from '../scene/navigation.js';

const PRESETS = {
  relaxed: {
    label: '悠閒看展',
    walkSpeed: 2.5,
    clickWalkSpeed: 3.4,
    lookSensitivity: 0.85,
    wheelStepSpeed: 1.0,
    inertia: 0.78,
    headBob: true,
  },
  standard: {
    label: '標準步速',
    ...DEFAULT_NAV_CONFIG,
  },
  brisk: {
    label: '快速巡場',
    walkSpeed: 5.2,
    clickWalkSpeed: 6.4,
    lookSensitivity: 1.2,
    wheelStepSpeed: 2.0,
    inertia: 0.58,
    headBob: false,
  },
};

/**
 * Floating non-blocking Movement Tuning Panel (bottom-right) +
 * Touch Virtual Thumbstick (bottom-left) for testing walking speed & feel live.
 */
export function createMovementControls(navigation) {
  const isTouchDevice =
    'ontouchstart' in window || (navigator.maxTouchPoints || 0) > 0 || window.innerWidth <= 768;

  // 1. Virtual Joystick (bottom-left inside interior mode)
  const joyWrap = document.createElement('div');
  joyWrap.className = 'virtual-joystick hidden';
  joyWrap.innerHTML = `
    <div class="joystick-base" aria-label="虛擬移動搖桿">
      <div class="joystick-knob"></div>
      <span class="joy-dir joy-n">▲</span>
      <span class="joy-dir joy-s">▼</span>
      <span class="joy-dir joy-w">◀</span>
      <span class="joy-dir joy-e">▶</span>
    </div>
  `;
  document.body.appendChild(joyWrap);

  const joyBase = joyWrap.querySelector('.joystick-base');
  const joyKnob = joyWrap.querySelector('.joystick-knob');
  let joyPointerId = null;
  const maxRadius = 34;

  function updateJoyFromPointer(clientX, clientY) {
    const rect = joyBase.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > maxRadius) {
      dx = (dx / dist) * maxRadius;
      dy = (dy / dist) * maxRadius;
    }
    joyKnob.style.transform = `translate(${dx.toFixed(1)}px, ${dy.toFixed(1)}px)`;
    // Screen Y down is negative forward; right is positive strafe
    navigation.setJoystickVector(dx / maxRadius, -dy / maxRadius);
  }

  function resetJoy() {
    joyPointerId = null;
    joyKnob.style.transform = 'translate(0px, 0px)';
    navigation.setJoystickVector(0, 0);
  }

  joyBase.addEventListener('pointerdown', (e) => {
    e.stopPropagation();
    joyPointerId = e.pointerId;
    joyBase.setPointerCapture?.(e.pointerId);
    updateJoyFromPointer(e.clientX, e.clientY);
  });

  joyBase.addEventListener('pointermove', (e) => {
    if (e.pointerId !== joyPointerId) return;
    e.stopPropagation();
    updateJoyFromPointer(e.clientX, e.clientY);
  });

  joyBase.addEventListener('pointerup', (e) => {
    if (e.pointerId !== joyPointerId) return;
    e.stopPropagation();
    resetJoy();
  });

  joyBase.addEventListener('pointercancel', (e) => {
    if (e.pointerId !== joyPointerId) return;
    resetJoy();
  });

  // 2. Non-blocking Floating Movement Tuning Panel (bottom-right)
  const panel = document.createElement('section');
  panel.className = 'move-panel hidden';
  panel.setAttribute('aria-label', '移動手感測試面板');
  panel.innerHTML = `
    <div class="move-panel-header">
      <div>
        <h3>移動手感測試</h3>
        <span class="move-live-speed">目前步速 0.0 m/s</span>
      </div>
      <button type="button" class="move-close-btn" aria-label="關閉">✕</button>
    </div>

    <div class="move-presets">
      <button type="button" class="preset-btn" data-preset="relaxed">悠閒看展</button>
      <button type="button" class="preset-btn active" data-preset="standard">標準步速</button>
      <button type="button" class="preset-btn" data-preset="brisk">快速巡場</button>
    </div>

    <div class="move-controls-list">
      <label class="move-row">
        <div class="move-row-top"><span>鍵盤／搖桿步速</span><strong data-val="walkSpeed">3.6 m/s</strong></div>
        <input type="range" data-key="walkSpeed" min="1.5" max="7.0" step="0.1" value="3.6" />
      </label>

      <label class="move-row">
        <div class="move-row-top"><span>點地導航速度</span><strong data-val="clickWalkSpeed">4.5 m/s</strong></div>
        <input type="range" data-key="clickWalkSpeed" min="2.0" max="8.5" step="0.1" value="4.5" />
      </label>

      <label class="move-row">
        <div class="move-row-top"><span>轉頭靈敏度</span><strong data-val="lookSensitivity">1.0x</strong></div>
        <input type="range" data-key="lookSensitivity" min="0.4" max="2.2" step="0.05" value="1.0" />
      </label>

      <label class="move-row">
        <div class="move-row-top"><span>滑鼠滾輪前後步幅</span><strong data-val="wheelStepSpeed">1.4</strong></div>
        <input type="range" data-key="wheelStepSpeed" min="0" max="3.0" step="0.2" value="1.4" />
      </label>

      <label class="move-row">
        <div class="move-row-top"><span>滑行慣性平滑度</span><strong data-val="inertia">72%</strong></div>
        <input type="range" data-key="inertia" min="0" max="0.90" step="0.02" value="0.72" />
      </label>

      <div class="move-toggles">
        <label class="toggle-chip">
          <input type="checkbox" data-check="headBob" checked />
          <span>步行微晃感</span>
        </label>
        <label class="toggle-chip">
          <input type="checkbox" data-check="invertDrag" />
          <span>反轉拖曳轉頭</span>
        </label>
      </div>

      <div class="move-joy-select">
        <span>左下角虛擬搖桿</span>
        <select data-select="joystickMode">
          <option value="auto">自動（手機顯示）</option>
          <option value="on">永遠顯示</option>
          <option value="off">隱藏</option>
        </select>
      </div>
    </div>

    <div class="move-panel-footer">
      <button type="button" class="move-foot-btn btn-move-reset">重設預設</button>
      <button type="button" class="move-foot-btn move-foot-primary btn-move-copy">複製目前參數</button>
    </div>
  `;
  document.body.appendChild(panel);

  // Prevent drags/scrolls inside panel from leaking to Three.js canvas
  panel.addEventListener('pointerdown', (e) => e.stopPropagation());
  panel.addEventListener('wheel', (e) => e.stopPropagation());

  const liveSpeedEl = panel.querySelector('.move-live-speed');
  const closeBtn = panel.querySelector('.move-close-btn');
  const resetBtn = panel.querySelector('.btn-move-reset');
  const copyBtn = panel.querySelector('.btn-move-copy');
  const presetBtns = panel.querySelectorAll('.preset-btn');

  let currentMode = 'exterior';
  let panelOpen = false;

  function syncJoystickVisibility() {
    const cfg = navigation.getConfig();
    const shouldShow =
      currentMode === 'interior' &&
      (cfg.joystickMode === 'on' || (cfg.joystickMode === 'auto' && isTouchDevice));
    joyWrap.classList.toggle('hidden', !shouldShow);
    if (!shouldShow) resetJoy();
  }

  function formatVal(key, value) {
    if (key === 'walkSpeed' || key === 'clickWalkSpeed') return `${Number(value).toFixed(1)} m/s`;
    if (key === 'lookSensitivity') return `${Number(value).toFixed(2).replace(/0$/, '')}x`;
    if (key === 'wheelStepSpeed') return Number(value) === 0 ? '關閉' : Number(value).toFixed(1);
    if (key === 'inertia') return `${Math.round(Number(value) * 100)}%`;
    return String(value);
  }

  function syncInputsFromConfig() {
    const cfg = navigation.getConfig();
    panel.querySelectorAll('input[type="range"]').forEach((inp) => {
      const k = inp.dataset.key;
      inp.value = cfg[k];
      const out = panel.querySelector(`[data-val="${k}"]`);
      if (out) out.textContent = formatVal(k, cfg[k]);
    });
    panel.querySelectorAll('input[type="checkbox"]').forEach((chk) => {
      chk.checked = Boolean(cfg[chk.dataset.check]);
    });
    const sel = panel.querySelector('[data-select="joystickMode"]');
    if (sel) sel.value = cfg.joystickMode;
    syncJoystickVisibility();
  }

  panel.querySelectorAll('input[type="range"]').forEach((inp) => {
    inp.addEventListener('input', () => {
      const k = inp.dataset.key;
      const v = parseFloat(inp.value);
      navigation.setConfig({ [k]: v });
      const out = panel.querySelector(`[data-val="${k}"]`);
      if (out) out.textContent = formatVal(k, v);
      presetBtns.forEach((b) => b.classList.remove('active'));
    });
  });

  panel.querySelectorAll('input[type="checkbox"]').forEach((chk) => {
    chk.addEventListener('change', () => {
      navigation.setConfig({ [chk.dataset.check]: chk.checked });
      presetBtns.forEach((b) => b.classList.remove('active'));
    });
  });

  panel.querySelector('[data-select="joystickMode"]')?.addEventListener('change', (e) => {
    navigation.setConfig({ joystickMode: e.target.value });
    syncJoystickVisibility();
  });

  presetBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const preset = PRESETS[btn.dataset.preset];
      if (!preset) return;
      const { label, ...values } = preset;
      navigation.setConfig(values);
      syncInputsFromConfig();
      presetBtns.forEach((b) => b.classList.toggle('active', b === btn));
    });
  });

  resetBtn.addEventListener('click', () => {
    navigation.resetConfig();
    syncInputsFromConfig();
    presetBtns.forEach((b) => b.classList.toggle('active', b.dataset.preset === 'standard'));
  });

  copyBtn.addEventListener('click', async () => {
    const c = navigation.getConfig();
    const summary = `移動偏好設定：步速 ${c.walkSpeed} m/s、點地 ${c.clickWalkSpeed} m/s、轉頭 ${c.lookSensitivity}x、滾輪 ${c.wheelStepSpeed}、慣性 ${Math.round(c.inertia * 100)}%、微晃 ${c.headBob ? '開' : '關'}、反轉拖曳 ${c.invertDrag ? '開' : '關'}`;
    try {
      await navigator.clipboard.writeText(summary);
      copyBtn.textContent = '已複製設定 ✓';
    } catch {
      window.prompt('請複製以下移動參數：', summary);
      copyBtn.textContent = '已開啟複製視窗';
    }
    setTimeout(() => {
      copyBtn.textContent = '複製目前參數';
    }, 1800);
  });

  function setOpen(open) {
    panelOpen = open;
    panel.classList.toggle('hidden', !panelOpen || currentMode !== 'interior');
    if (panelOpen) syncInputsFromConfig();
  }

  closeBtn.addEventListener('click', () => setOpen(false));

  function setMode(nextMode) {
    currentMode = nextMode;
    if (nextMode !== 'interior') {
      panel.classList.add('hidden');
      resetJoy();
    } else if (panelOpen) {
      panel.classList.remove('hidden');
    }
    syncJoystickVisibility();
  }

  function updateTelemetry() {
    if (!panelOpen || currentMode !== 'interior') return;
    const st = navigation.getState();
    liveSpeedEl.textContent = `目前步速 ${(st.speed || 0).toFixed(1)} m/s`;
  }

  syncInputsFromConfig();

  return {
    toggle: () => setOpen(!panelOpen),
    setOpen,
    setMode,
    updateTelemetry,
  };
}
