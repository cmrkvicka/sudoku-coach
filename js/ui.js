/**
 * Sudoku Coach — UI Controller & SVG Chain Renderer
 */
(function () {
  'use strict';

  const B = window.SudokuBoard;
  const S = window.SudokuSolver;
  const Scan = window.SudokuScanner;
  const G = window.SudokuGuide;
  const Gen = window.SudokuGenerator;

  const SETTINGS_KEY = 'sudoku-coach-settings-v1';

  const THEME_META = {
    dark:  { bg: '#14161a', surface: '#1d2026', given: '#e2e6ed', user: '#60a5fa', themeColor: '#1d2026' },
    oled:  { bg: '#000000', surface: '#0d0e11', given: '#e2e6ed', user: '#60a5fa', themeColor: '#0d0e11' },
    ocean: { bg: '#0b1320', surface: '#111d30', given: '#e2e6ed', user: '#38bdf8', themeColor: '#111d30' },
    light: { bg: '#f1f5f9', surface: '#ffffff', given: '#0f172a', user: '#2563eb', themeColor: '#ffffff' },
    sepia: { bg: '#efe8d8', surface: '#fbf7ee', given: '#2c241b', user: '#1d4ed8', themeColor: '#fbf7ee' },
  };

  const ACCENT_META = {
    emerald: { accent: '#10b981', hover: '#34d399', ink: '#06281e' },
    blue:    { accent: '#3b82f6', hover: '#60a5fa', ink: '#ffffff' },
    violet:  { accent: '#8b5cf6', hover: '#a78bfa', ink: '#ffffff' },
    amber:   { accent: '#f59e0b', hover: '#fbbf24', ink: '#291500' },
    rose:    { accent: '#f43f5e', hover: '#fb7185', ink: '#ffffff' },
    teal:    { accent: '#14b8a6', hover: '#2dd4bf', ink: '#042f2e' },
  };

  const DEFAULT_SETTINGS = {
    theme: 'dark',
    accent: 'emerald',
    customBg: '',
    customSurface: '',
    customUserDigit: '',
    customGivenDigit: '',

    mobileControlsPos: 'above', // 'above' | 'below'
    coordStyle: 'alpha',        // 'alpha' | 'rc'
    digitSize: 'standard',      // 'compact' | 'standard' | 'large'
    candSize: 'standard',       // 'compact' | 'standard' | 'large'
    gridContrast: 'standard',   // 'subtle' | 'standard' | 'bold'

    showCoords: true,
    highlightPeers: true,
    highlightSameDigit: true,

    showTopbarTools: true,
    showStatusPill: true,
    showScannerCard: true,
    showGraderCard: true,
    showStrategiesCard: true,
    showHintLegend: true,
  };

  function loadSettings() {
    try {
      const raw = localStorage.getItem(SETTINGS_KEY);
      if (!raw) return { ...DEFAULT_SETTINGS };
      return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
    } catch (_) {
      return { ...DEFAULT_SETTINGS };
    }
  }

  function saveSettings(settings) {
    try {
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
    } catch (_) {}
  }

  const initialSettings = loadSettings();

  // Application State
  const state = {
    activeView: 'solver', // 'solver' | 'practice' | 'guide' | 'settings'
    settings: initialSettings,
    guideTierFilter: 'All',
    guideSearch: '',
    guideSelectedId: S.STRATEGIES[0].id,
    guideMobileDetailOpen: false,

    // Practice Generator State
    practiceSelectedId: 'x-wing',
    practiceTierFilter: 'All',
    practiceMode: 'drill', // 'drill' (jump to technique) | 'full' (from start)
    practiceGenerating: false,
    practiceGenToken: 0,
    activePractice: null, // { result, mode }

    board: B.createBoard(B.SAMPLE_PUZZLES[0].grid),
    history: [],
    selectedCell: -1,
    inputMode: 'digit', // 'digit' | 'pencil' | 'given'
    coordStyle: initialSettings.coordStyle || 'alpha', // 'alpha' (A1-J9) | 'rc' (r1c1)
    showCandidates: true,
    enabledStrategies: S.getDefaultEnabledMap(),

    // Active Hint State
    activeHint: null,
    hintStage: 1, // 1: Strategy only | 2: Pattern | 3: Full explanation + eliminations

    // Scan State
    lastImage: null,
    baseRectNorm: null,
    lowConfidenceCells: new Set(),
    flaggedMistakes: new Set(),
  };

  // DOM References
  const el = {
    tabSolverBtn: document.getElementById('tabSolverBtn'),
    tabPracticeBtn: document.getElementById('tabPracticeBtn'),
    tabGuideBtn: document.getElementById('tabGuideBtn'),
    tabSettingsBtn: document.getElementById('tabSettingsBtn'),
    topbarSolverControls: document.getElementById('topbarSolverControls'),
    solverView: document.getElementById('solverView'),
    practiceView: document.getElementById('practiceView'),
    guideView: document.getElementById('guideView'),
    settingsView: document.getElementById('settingsView'),

    coachCard: document.getElementById('coachCard'),
    scannerCard: document.getElementById('scannerCard'),
    graderCard: document.getElementById('graderCard'),
    strategiesCard: document.getElementById('strategiesCard'),
    hintLegend: document.getElementById('hintLegend'),

    settingsBackToSolverBtn: document.getElementById('settingsBackToSolverBtn'),
    presetCleanUiBtn: document.getElementById('presetCleanUiBtn'),
    presetFullUiBtn: document.getElementById('presetFullUiBtn'),
    setShowTopbarTools: document.getElementById('setShowTopbarTools'),
    setShowStatusPill: document.getElementById('setShowStatusPill'),
    setShowScannerCard: document.getElementById('setShowScannerCard'),
    setShowGraderCard: document.getElementById('setShowGraderCard'),
    setShowStrategiesCard: document.getElementById('setShowStrategiesCard'),
    setShowHintLegend: document.getElementById('setShowHintLegend'),
    themeSwatches: document.getElementById('themeSwatches'),
    accentSwatches: document.getElementById('accentSwatches'),
    clearCustomColorsBtn: document.getElementById('clearCustomColorsBtn'),
    pickBgColor: document.getElementById('pickBgColor'),
    pickSurfaceColor: document.getElementById('pickSurfaceColor'),
    pickUserDigitColor: document.getElementById('pickUserDigitColor'),
    pickGivenDigitColor: document.getElementById('pickGivenDigitColor'),
    setMobileControlsPos: document.getElementById('setMobileControlsPos'),
    setCoordStyle: document.getElementById('setCoordStyle'),
    setDigitSize: document.getElementById('setDigitSize'),
    setCandSize: document.getElementById('setCandSize'),
    setGridContrast: document.getElementById('setGridContrast'),
    setShowCoords: document.getElementById('setShowCoords'),
    setHighlightPeers: document.getElementById('setHighlightPeers'),
    setHighlightSame: document.getElementById('setHighlightSame'),
    resetAllSettingsBtn: document.getElementById('resetAllSettingsBtn'),

    practiceBanner: document.getElementById('practiceBanner'),
    practiceBannerName: document.getElementById('practiceBannerName'),
    practiceBannerTier: document.getElementById('practiceBannerTier'),
    practiceBannerMeta: document.getElementById('practiceBannerMeta'),
    practiceBannerNewBtn: document.getElementById('practiceBannerNewBtn'),
    practiceBannerModeBtn: document.getElementById('practiceBannerModeBtn'),
    practiceBannerGuideBtn: document.getElementById('practiceBannerGuideBtn'),
    practiceBannerDismissBtn: document.getElementById('practiceBannerDismissBtn'),

    practiceBackToSolverBtn: document.getElementById('practiceBackToSolverBtn'),
    practiceModeDrillBtn: document.getElementById('practiceModeDrillBtn'),
    practiceModeFullBtn: document.getElementById('practiceModeFullBtn'),
    practiceModeDesc: document.getElementById('practiceModeDesc'),
    practiceSelectedName: document.getElementById('practiceSelectedName'),
    practiceSelectedTier: document.getElementById('practiceSelectedTier'),
    practiceGenStatus: document.getElementById('practiceGenStatus'),
    practiceGenerateBtn: document.getElementById('practiceGenerateBtn'),
    practiceTierFilters: document.getElementById('practiceTierFilters'),
    practiceGrid: document.getElementById('practiceGrid'),

    guideBackToSolverBtn: document.getElementById('guideBackToSolverBtn'),
    guideSearchInput: document.getElementById('guideSearchInput'),
    guideTierFilters: document.getElementById('guideTierFilters'),
    guideLayout: document.getElementById('guideLayout'),
    guideListPane: document.getElementById('guideListPane'),
    guideDetailPane: document.getElementById('guideDetailPane'),

    sampleSelect: document.getElementById('sampleSelect'),
    coordToggleBtn: document.getElementById('coordToggleBtn'),
    candToggleBtn: document.getElementById('candToggleBtn'),
    scanQuickBtn: document.getElementById('scanQuickBtn'),
    pasteBtn: document.getElementById('pasteBtn'),

    colLabels: document.getElementById('colLabels'),
    rowLabels: document.getElementById('rowLabels'),
    grid: document.getElementById('sudokuGrid'),
    chainOverlay: document.getElementById('chainOverlay'),

    modeDigitBtn: document.getElementById('modeDigitBtn'),
    modePencilBtn: document.getElementById('modePencilBtn'),
    modeGivenBtn: document.getElementById('modeGivenBtn'),
    undoBtn: document.getElementById('undoBtn'),
    recomputeCandsBtn: document.getElementById('recomputeCandsBtn'),
    checkBoardBtn: document.getElementById('checkBoardBtn'),
    numpad: document.getElementById('numpad'),

    boardStatus: document.getElementById('boardStatus'),
    boardStatusText: document.getElementById('boardStatusText'),

    nextHintBtn: document.getElementById('nextHintBtn'),
    applyStepBtn: document.getElementById('applyStepBtn'),
    clearHintBtn: document.getElementById('clearHintBtn'),
    hintEmptyState: document.getElementById('hintEmptyState'),
    hintBox: document.getElementById('hintBox'),
    hintStrategyName: document.getElementById('hintStrategyName'),
    hintTierBadge: document.getElementById('hintTierBadge'),
    hintOpenGuideBtn: document.getElementById('hintOpenGuideBtn'),
    hintWikiLink: document.getElementById('hintWikiLink'),
    hintText: document.getElementById('hintText'),
    hintStageBtns: document.querySelectorAll('.hint-stage-btn'),

    dropzone: document.getElementById('dropzone'),
    fileInput: document.getElementById('fileInput'),
    scanPreviewWrap: document.getElementById('scanPreviewWrap'),
    scanCanvas: document.getElementById('scanCanvas'),
    scanSummary: document.getElementById('scanSummary'),
    scanValidation: document.getElementById('scanValidation'),
    cropX: document.getElementById('cropX'),
    cropY: document.getElementById('cropY'),
    cropS: document.getElementById('cropS'),
    fixModeBtn: document.getElementById('fixModeBtn'),
    hideScanBtn: document.getElementById('hideScanBtn'),

    gradeBtn: document.getElementById('gradeBtn'),
    gradeOutput: document.getElementById('gradeOutput'),

    toggleStrategiesBtn: document.getElementById('toggleStrategiesBtn'),
    strategiesPanel: document.getElementById('strategiesPanel'),
    strategyGroups: document.getElementById('strategyGroups'),
  };

  // =========================================================================
  // INITIALIZATION
  // =========================================================================

  function init() {
    populateSamples();
    buildGridDOM();
    buildStrategyToggles();
    bindEvents();
    applySettings();
    renderAll();
    renderPracticeView();
    renderGuide();
  }

  function populateSamples() {
    el.sampleSelect.innerHTML = '';
    for (const p of B.SAMPLE_PUZZLES) {
      const opt = document.createElement('option');
      opt.value = p.id;
      opt.textContent = p.name;
      el.sampleSelect.appendChild(opt);
    }
    const blank = document.createElement('option');
    blank.value = 'blank';
    blank.textContent = 'Blank Board (Manual Entry)';
    el.sampleSelect.appendChild(blank);
  }

  function buildGridDOM() {
    el.grid.innerHTML = '';
    for (let i = 0; i < 81; i++) {
      const r = B.rowOf(i);
      const c = B.colOf(i);
      const cell = document.createElement('div');
      cell.className = 'cell';
      cell.dataset.index = String(i);
      cell.dataset.row = String(r);
      cell.dataset.col = String(c);
      cell.setAttribute('role', 'gridcell');
      cell.addEventListener('click', () => selectCell(i));
      el.grid.appendChild(cell);
    }
  }

  function buildStrategyToggles() {
    el.strategyGroups.innerHTML = '';
    for (const tier of ['Basic', 'Tough', 'Diabolical']) {
      const group = document.createElement('div');
      const title = document.createElement('div');
      title.className = 'strategy-group-title';
      title.textContent = `${tier} Strategies`;
      group.appendChild(title);

      const list = document.createElement('div');
      list.className = 'strategy-list';

      for (const strat of S.STRATEGIES.filter((s) => s.tier === tier)) {
        const label = document.createElement('label');
        label.className = 'strategy-item';
        const cb = document.createElement('input');
        cb.type = 'checkbox';
        cb.checked = !!state.enabledStrategies[strat.id];
        cb.dataset.stratId = strat.id;
        cb.addEventListener('change', () => {
          state.enabledStrategies[strat.id] = cb.checked;
        });
        const span = document.createElement('span');
        span.textContent = strat.name;
        label.appendChild(cb);
        label.appendChild(span);
        list.appendChild(label);
      }

      group.appendChild(list);
      el.strategyGroups.appendChild(group);
    }
  }

  function syncStrategyCheckboxes() {
    el.strategyGroups.querySelectorAll('input[type="checkbox"]').forEach((cb) => {
      cb.checked = !!state.enabledStrategies[cb.dataset.stratId];
    });
  }

  // =========================================================================
  // STATE MUTATIONS
  // =========================================================================

  function pushHistory() {
    state.history.push(B.cloneBoard(state.board));
    if (state.history.length > 100) state.history.shift();
    el.undoBtn.disabled = state.history.length === 0;
  }

  function clearHint() {
    state.activeHint = null;
    state.hintStage = 1;
  }

  function loadBoard(valuesOrStr, givensInput) {
    state.board = B.createBoard(valuesOrStr, givensInput);
    state.history = [];
    state.selectedCell = -1;
    state.flaggedMistakes.clear();
    state.activePractice = null;
    clearHint();
    el.gradeOutput.classList.add('hidden');
    el.undoBtn.disabled = true;
    renderPracticeBanner();
    renderAll();
  }

  function selectCell(idx) {
    state.selectedCell = idx;
    renderBoard();
  }

  function setInputMode(mode) {
    state.inputMode = mode;
    el.modeDigitBtn.classList.toggle('active', mode === 'digit');
    el.modePencilBtn.classList.toggle('active', mode === 'pencil');
    el.modeGivenBtn.classList.toggle('active', mode === 'given');
  }

  function handleNumberInput(num) {
    const idx = state.selectedCell;
    if (idx < 0 || idx > 80) return;

    const b = state.board;

    // In Edit Givens mode, allow modifying any cell (great for fixing scanned screenshots)
    if (state.inputMode === 'given') {
      pushHistory();
      b.values[idx] = num;
      b.givens[idx] = num ? 1 : 0;
      B.recomputeCandidates(b);
      state.lowConfidenceCells.delete(idx);
      state.flaggedMistakes.delete(idx);
      clearHint();
      renderAll();
      return;
    }

    // Protect givens during regular play
    if (b.givens[idx] && b.values[idx] !== 0) return;

    if (state.inputMode === 'digit') {
      pushHistory();
      if (num === 0) {
        b.values[idx] = 0;
        B.recomputeCandidates(b);
      } else {
        B.placeDigit(b, idx, num);
      }
      state.flaggedMistakes.delete(idx);
      clearHint();
      renderAll();
    } else if (state.inputMode === 'pencil') {
      if (b.values[idx] !== 0) return;
      pushHistory();
      if (num === 0) {
        b.candidates[idx] = 0;
      } else {
        b.candidates[idx] ^= 1 << num;
      }
      clearHint();
      renderAll();
    }
  }

  // =========================================================================
  // RENDERING
  // =========================================================================

  function renderAll() {
    renderCoords();
    renderBoard();
    renderStatus();
    renderHintPanel();
  }

  function renderCoords() {
    const cols = Array.from({ length: 9 }, (_, i) =>
      state.coordStyle === 'rc' ? `c${i + 1}` : String(i + 1)
    );
    const rows = Array.from({ length: 9 }, (_, i) =>
      state.coordStyle === 'rc' ? `r${i + 1}` : B.ROW_LETTERS[i]
    );
    el.colLabels.innerHTML = cols.map((t) => `<span>${t}</span>`).join('');
    el.rowLabels.innerHTML = rows.map((t) => `<span>${t}</span>`).join('');
    el.coordToggleBtn.textContent = state.coordStyle === 'rc' ? 'r1c1' : 'A1–J9';
  }

  function renderBoard() {
    const b = state.board;
    const conflicts = new Set(B.findConflicts(b));
    const sel = state.selectedCell;
    const selVal = sel >= 0 ? b.values[sel] : 0;

    // Gather active hint visual highlights according to hintStage
    const unitCells = new Set();
    const cellRoles = new Map();
    const candColors = new Map(); // `${cell}:${digit}` -> color
    let linksToDraw = [];

    if (state.activeHint && state.hintStage >= 2) {
      const hl = state.activeHint.highlights;

      for (const u of hl.units) {
        const arr = u.type === 'row' ? B.ROWS[u.index] : u.type === 'col' ? B.COLS[u.index] : B.BOXES[u.index];
        for (const c of arr) unitCells.add(c);
      }
      for (const cr of hl.cells) {
        cellRoles.set(cr.cell, cr.role);
      }
      for (const ch of hl.candidates) {
        // Stage 2 (Pattern only) hides red eliminations & placement targets so user can spot the conclusion!
        if (state.hintStage === 2 && ch.color === 'red') continue;
        if (state.hintStage === 2 && state.activeHint.action === 'place' && ch.color === 'green') {
          // For singles in Stage 2, highlight the cell/unit without spoiling the digit if Hidden Single
          if (state.activeHint.strategyId === 'hidden-single') continue;
        }
        candColors.set(`${ch.cell}:${ch.digit}`, ch.color);
      }
      linksToDraw = hl.links || [];
    }

    const children = el.grid.children;
    for (let i = 0; i < 81; i++) {
      const cellEl = children[i];
      const val = b.values[i];

      let cls = 'cell';
      if (val !== 0) {
        cls += b.givens[i] ? ' given' : ' user-entry';
      }
      if (i === sel) cls += ' selected';
      else if (sel >= 0 && state.settings.highlightPeers && B.sees(sel, i)) cls += ' peer';
      if (selVal && state.settings.highlightSameDigit && val === selVal && i !== sel) cls += ' same-digit';

      if (unitCells.has(i)) cls += ' hint-unit';
      if (cellRoles.has(i)) cls += ` hint-role-${cellRoles.get(i)}`;

      if (state.lowConfidenceCells.has(i)) cls += ' low-confidence';
      if (conflicts.has(i) || state.flaggedMistakes.has(i)) cls += ' conflict';

      cellEl.className = cls;

      if (val !== 0) {
        cellEl.innerHTML = `<span class="cell-value">${val}</span>`;
      } else {
        const mask = b.candidates[i];
        const hideClass = state.showCandidates ? '' : ' hidden-cands';
        let html = `<div class="cand-grid${hideClass}">`;
        for (let d = 1; d <= 9; d++) {
          const present = (mask & (1 << d)) !== 0;
          const hlColor = candColors.get(`${i}:${d}`);
          let cCls = 'cand';
          if (!present && !hlColor) cCls += ' cand-absent';
          if (hlColor) cCls += ` cand-hl cand-${hlColor}`;
          else if (selVal === d && present && state.settings.highlightSameDigit) cCls += ' cand-same';
          html += `<span class="${cCls}">${d}</span>`;
        }
        html += '</div>';
        cellEl.innerHTML = html;
      }
    }

    renderSVGLinks(linksToDraw);
  }

  /**
   * Compute exact center (x, y) in 900x900 SVG viewBox for sub-cell candidate (cell, digit)
   */
  function candidateCenter(cell, digit) {
    const r = B.rowOf(cell);
    const c = B.colOf(cell);
    const sr = Math.floor((digit - 1) / 3);
    const sc = (digit - 1) % 3;
    return {
      x: c * 100 + 18.5 + sc * 31.5,
      y: r * 100 + 18.5 + sr * 31.5,
    };
  }

  function renderSVGLinks(links) {
    if (!links || !links.length) {
      el.chainOverlay.innerHTML = '';
      return;
    }

    const svgParts = [
      `<defs>
        <marker id="arrowStrong" viewBox="0 0 10 10" refX="7.5" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
          <path d="M 0 1.5 L 8.5 5 L 0 8.5 z" fill="#34d399" />
        </marker>
        <marker id="arrowWeak" viewBox="0 0 10 10" refX="7.5" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
          <path d="M 0 1.5 L 8.5 5 L 0 8.5 z" fill="#fbbf24" />
        </marker>
      </defs>`,
    ];

    for (const lnk of links) {
      const p1 = candidateCenter(lnk.fromCell, lnk.fromDigit);
      const p2 = candidateCenter(lnk.toCell, lnk.toDigit);
      const dx = p2.x - p1.x;
      const dy = p2.y - p1.y;
      const dist = Math.hypot(dx, dy) || 1;

      // Shorten ends slightly so lines don't cover candidate digits
      const trim = lnk.fromCell === lnk.toCell ? 9 : 13;
      const x1 = p1.x + (dx / dist) * trim;
      const y1 = p1.y + (dy / dist) * trim;
      const x2 = p2.x - (dx / dist) * trim;
      const y2 = p2.y - (dy / dist) * trim;

      const isStrong = lnk.type === 'strong';
      const stroke = isStrong ? '#34d399' : '#fbbf24';
      const dash = isStrong ? '' : 'stroke-dasharray="7 5"';
      const width = isStrong ? 3.2 : 2.5;
      const marker = isStrong ? 'url(#arrowStrong)' : 'url(#arrowWeak)';

      // Gentle quadratic curve for long same-row/same-col links so collinear chains stay visible
      let pathD;
      if (dist > 140 && (Math.abs(dx) < 8 || Math.abs(dy) < 8)) {
        const mx = (x1 + x2) / 2;
        const my = (y1 + y2) / 2;
        const nx = (-dy / dist) * 18;
        const ny = (dx / dist) * 18;
        pathD = `M ${x1.toFixed(1)} ${y1.toFixed(1)} Q ${(mx + nx).toFixed(1)} ${(my + ny).toFixed(1)} ${x2.toFixed(1)} ${y2.toFixed(1)}`;
      } else {
        pathD = `M ${x1.toFixed(1)} ${y1.toFixed(1)} L ${x2.toFixed(1)} ${y2.toFixed(1)}`;
      }

      svgParts.push(
        `<path d="${pathD}" fill="none" stroke="rgba(0,0,0,0.55)" stroke-width="${width + 2.4}" stroke-linecap="round" ${dash} />`,
        `<path d="${pathD}" fill="none" stroke="${stroke}" stroke-width="${width}" stroke-linecap="round" ${dash} marker-end="${marker}" opacity="0.92" />`
      );
    }

    el.chainOverlay.innerHTML = svgParts.join('');
  }

  function renderStatus() {
    const b = state.board;
    const empty = Array.from(b.values).filter((v) => v === 0).length;
    const conflicts = B.findConflicts(b);

    if (conflicts.length > 0) {
      el.boardStatus.className = 'status-pill err';
      el.boardStatusText.textContent = `Conflict detected in ${B.formatCells(conflicts.slice(0, 4), state.coordStyle)}`;
      return;
    }

    if (empty === 0) {
      el.boardStatus.className = 'status-pill ok';
      el.boardStatusText.textContent = 'Puzzle Solved! Nice work.';
      return;
    }

    const check = B.solveExact(b.values, 2);
    if (check.count === 1) {
      el.boardStatus.className = 'status-pill ok';
      el.boardStatusText.textContent = `Valid · Unique solution · ${empty} cells left`;
    } else if (check.count === 0) {
      el.boardStatus.className = 'status-pill err';
      el.boardStatusText.textContent = `No valid solution from current entries — check for a mistake`;
    } else {
      el.boardStatus.className = 'status-pill warn';
      el.boardStatusText.textContent = `Multiple solutions (${empty} empty) — add clues or fix scanned digits`;
    }
  }

  function renderHintPanel() {
    const h = state.activeHint;
    if (!h) {
      el.hintBox.classList.add('hidden');
      el.hintEmptyState.classList.remove('hidden');
      el.applyStepBtn.classList.add('hidden');
      el.clearHintBtn.classList.add('hidden');
      return;
    }

    el.hintBox.classList.remove('hidden');
    el.hintEmptyState.classList.add('hidden');
    el.clearHintBtn.classList.remove('hidden');
    el.applyStepBtn.classList.toggle('hidden', state.hintStage < 3);

    el.hintStrategyName.textContent = h.strategyName;
    el.hintTierBadge.textContent = h.tier;
    el.hintTierBadge.className = `tier-badge tier-${h.tier}`;
    el.hintWikiLink.href = h.wikiUrl;

    el.hintStageBtns.forEach((btn) => {
      btn.classList.toggle('active', Number(btn.dataset.stage) === state.hintStage);
    });

    if (state.hintStage === 1) {
      el.hintText.textContent =
        `Try spotting a ${h.baseName} on the board yourself! Click "2. Pattern" to highlight where to look, or "3. Full Hint" for the exact step.`;
    } else if (state.hintStage === 2) {
      el.hintText.textContent = h.patternHint(state.coordStyle);
    } else {
      el.hintText.textContent = h.explanation(state.coordStyle);
    }
  }

  // =========================================================================
  // HINT ACTIONS
  // =========================================================================

  function requestNextHint() {
    if (B.isSolved(state.board)) {
      el.hintEmptyState.textContent = 'This puzzle is already completely solved!';
      return;
    }

    // If a hint is already showing at stage 1 or 2, advance the stage!
    if (state.activeHint && state.hintStage < 3) {
      state.hintStage++;
      renderBoard();
      renderHintPanel();
      return;
    }

    const step = S.findNextHint(state.board, state.enabledStrategies);
    if (!step) {
      clearHint();
      el.hintEmptyState.classList.remove('hidden');
      el.hintEmptyState.innerHTML =
        'No move found with the currently enabled strategies. Try enabling <strong>Tough</strong> or <strong>Diabolical</strong> strategies below, or click <strong>Check Board</strong> to verify your pencil marks.';
      renderBoard();
      return;
    }

    state.activeHint = step;
    state.hintStage = 1; // Always start with Strategy Only (SudokuWiki coach flow!)
    renderBoard();
    renderHintPanel();
  }

  function applyActiveHint() {
    if (!state.activeHint) return;
    pushHistory();
    S.applyStep(state.board, state.activeHint);
    clearHint();
    renderAll();
  }

  // =========================================================================
  // SCREENSHOT SCANNER FLOW
  // =========================================================================

  function handleImageFile(file) {
    if (!file || !file.type.startsWith('image/')) return;
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      state.lastImage = img;
      el.cropX.value = '0';
      el.cropY.value = '0';
      el.cropS.value = '0';
      runScan(null);
    };
    img.src = url;
  }

  function runScan(overrideRect) {
    if (!state.lastImage) return;
    const res = Scan.scanImage(state.lastImage, overrideRect);
    if (!overrideRect) state.baseRectNorm = res.rectNorm;

    // Draw preview with detected green 9x9 grid overlay
    const preview = el.scanCanvas;
    const pW = 220;
    const pH = Math.round((state.lastImage.naturalHeight / state.lastImage.naturalWidth) * pW);
    preview.width = pW;
    preview.height = pH;
    const ctx = preview.getContext('2d');
    ctx.drawImage(state.lastImage, 0, 0, pW, pH);

    const rx = res.rectNorm.x * pW;
    const ry = res.rectNorm.y * pH;
    const rw = res.rectNorm.w * pW;
    const rh = res.rectNorm.h * pH;

    ctx.strokeStyle = '#10b981';
    ctx.lineWidth = 2.5;
    ctx.strokeRect(rx, ry, rw, rh);

    ctx.strokeStyle = 'rgba(16, 185, 129, 0.45)';
    ctx.lineWidth = 1;
    for (let k = 1; k < 9; k++) {
      ctx.beginPath();
      ctx.moveTo(rx + (rw * k) / 9, ry);
      ctx.lineTo(rx + (rw * k) / 9, ry + rh);
      ctx.moveTo(rx, ry + (rh * k) / 9);
      ctx.lineTo(rx + rw, ry + (rh * k) / 9);
      ctx.stroke();
    }

    el.scanPreviewWrap.classList.remove('hidden');

    // Load scanned board (distinguishing givens vs user-placed entries)
    const givens = res.givens || new Uint8Array(81);
    state.lowConfidenceCells = new Set(res.lowConfidenceCells);
    loadBoard(res.values, givens);

    // If the screenshot contains pencil marks on the majority of empty cells, apply them directly
    const emptyCells = 81 - res.digitCount;
    let appliedNotes = false;
    if (res.scannedCandidates && res.pencilCellCount > 0 && res.pencilCellCount >= Math.max(1, emptyCells * 0.5)) {
      for (let i = 0; i < 81; i++) {
        if (state.board.values[i] === 0 && res.scannedCandidates[i] !== 0) {
          state.board.candidates[i] = res.scannedCandidates[i];
        }
      }
      appliedNotes = true;
      renderBoard();
    }

    const givenCount = res.digitCount - (res.userEntryCount || 0);
    const parts = [`${givenCount} givens`];
    if (res.userEntryCount > 0) parts.push(`${res.userEntryCount} placed`);
    if (appliedNotes) parts.push(`${res.pencilCellCount} pencil-mark cells`);
    else if (res.pencilCellCount > 0) parts.push(`${res.pencilCellCount} note cells detected`);
    el.scanSummary.textContent = `Scanned: ${parts.join(' · ')}`;

    const audit = B.auditAgainstSolution(state.board);
    if (audit.status === 'unique') {
      if (audit.wrongValues.length > 0) {
        for (const w of audit.wrongValues) state.flaggedMistakes.add(w.cell);
        el.scanValidation.style.color = '#f87171';
        el.scanValidation.textContent =
          `Heads up: ${audit.wrongValues.length} placed entry conflicts with the unique solution (${B.formatCells(audit.wrongValues.map((w) => w.cell), state.coordStyle)}).`;
        renderBoard();
      } else if (audit.missingCandidates.length > 0) {
        el.scanValidation.style.color = '#fbbf24';
        el.scanValidation.textContent =
          `Valid entries, but ${audit.missingCandidates.length} valid note(s) look missing (e.g. ${B.formatCell(audit.missingCandidates[0].cell, state.coordStyle)} missing ${audit.missingCandidates[0].digit}). Click "Reset Notes" to restore.`;
      } else {
        el.scanValidation.style.color = '#34d399';
        el.scanValidation.textContent = appliedNotes
          ? 'Unique solution verified — your entries & pencil marks are 100% consistent!'
          : 'Valid board with a unique solution! Ready for hints.';
      }
    } else if (audit.status === 'invalid') {
      el.scanValidation.style.color = '#fbbf24';
      el.scanValidation.textContent = 'Board has a conflict or misread digit — nudge crop or tap amber cells in Edit Givens mode.';
    } else {
      el.scanValidation.style.color = '#fbbf24';
      el.scanValidation.textContent = 'Multiple solutions — check if any faint digit was missed (tap board in Edit Givens mode).';
    }
  }

  function applyCropAdjust() {
    if (!state.lastImage || !state.baseRectNorm) return;
    const dx = parseFloat(el.cropX.value);
    const dy = parseFloat(el.cropY.value);
    const ds = parseFloat(el.cropS.value);
    const b = state.baseRectNorm;
    const nw = Math.max(0.2, Math.min(1, b.w + ds));
    const nh = Math.max(0.2, Math.min(1, b.h + ds));
    const nx = Math.max(0, Math.min(1 - nw, b.x + dx - ds / 2));
    const ny = Math.max(0, Math.min(1 - nh, b.y + dy - ds / 2));
    runScan({ x: nx, y: ny, w: nw, h: nh });
  }

  // =========================================================================
  // EVENTS
  // =========================================================================

  function bindEvents() {
    el.sampleSelect.addEventListener('change', () => {
      const id = el.sampleSelect.value;
      state.lowConfidenceCells.clear();
      if (id === 'blank') {
        loadBoard('0'.repeat(81));
        setInputMode('given');
      } else {
        const sample = B.SAMPLE_PUZZLES.find((p) => p.id === id);
        if (sample) {
          loadBoard(sample.grid);
          setInputMode('digit');
        }
      }
    });

    el.coordToggleBtn.addEventListener('click', () => {
      state.coordStyle = state.coordStyle === 'alpha' ? 'rc' : 'alpha';
      state.settings.coordStyle = state.coordStyle;
      saveSettings(state.settings);
      renderCoords();
      renderStatus();
      renderHintPanel();
      renderSettingsUI();
    });

    el.candToggleBtn.addEventListener('click', () => {
      state.showCandidates = !state.showCandidates;
      el.candToggleBtn.textContent = `Candidates: ${state.showCandidates ? 'On' : 'Off'}`;
      el.candToggleBtn.classList.toggle('btn-active', state.showCandidates);
      renderBoard();
    });

    el.scanQuickBtn.addEventListener('click', () => el.fileInput.click());

    el.pasteBtn.addEventListener('click', async () => {
      if (!navigator.clipboard || !navigator.clipboard.read) {
        el.boardStatus.className = 'status-pill warn';
        el.boardStatusText.textContent = 'Press ⌘V to paste, or tap Scan Screenshot to pick from Photos.';
        return;
      }
      try {
        const items = await navigator.clipboard.read();
        for (const item of items) {
          const imgType = item.types.find((t) => t.startsWith('image/'));
          if (imgType) {
            const blob = await item.getType(imgType);
            handleImageFile(new File([blob], 'clipboard.png', { type: imgType }));
            return;
          }
        }
        el.boardStatus.className = 'status-pill warn';
        el.boardStatusText.textContent = 'No image found on clipboard — copy a screenshot first or tap Scan Screenshot.';
      } catch (err) {
        el.boardStatus.className = 'status-pill warn';
        el.boardStatusText.textContent = 'Clipboard access declined — tap Scan Screenshot to pick from Photos instead.';
      }
    });

    el.modeDigitBtn.addEventListener('click', () => setInputMode('digit'));
    el.modePencilBtn.addEventListener('click', () => setInputMode('pencil'));
    el.modeGivenBtn.addEventListener('click', () => setInputMode('given'));

    el.numpad.querySelectorAll('.num-btn').forEach((btn) => {
      btn.addEventListener('click', () => handleNumberInput(Number(btn.dataset.num)));
    });

    el.undoBtn.addEventListener('click', () => {
      if (!state.history.length) return;
      state.board = state.history.pop();
      el.undoBtn.disabled = state.history.length === 0;
      state.flaggedMistakes.clear();
      clearHint();
      renderAll();
    });

    el.recomputeCandsBtn.addEventListener('click', () => {
      pushHistory();
      B.recomputeCandidates(state.board);
      clearHint();
      renderAll();
    });

    el.checkBoardBtn.addEventListener('click', () => {
      const audit = B.auditAgainstSolution(state.board);
      state.flaggedMistakes.clear();
      if (audit.status === 'unique') {
        for (const w of audit.wrongValues) state.flaggedMistakes.add(w.cell);
        if (audit.wrongValues.length > 0) {
          el.boardStatus.className = 'status-pill err';
          el.boardStatusText.textContent =
            `Found ${audit.wrongValues.length} wrong entry: ${B.formatCells(audit.wrongValues.map((w) => w.cell), state.coordStyle)}`;
        } else if (audit.missingCandidates.length > 0) {
          el.boardStatus.className = 'status-pill warn';
          el.boardStatusText.textContent =
            `No wrong digits, but ${audit.missingCandidates.length} valid pencil mark(s) were erased (${B.formatCell(audit.missingCandidates[0].cell, state.coordStyle)} is missing ${audit.missingCandidates[0].digit}).`;
        } else {
          el.boardStatus.className = 'status-pill ok';
          el.boardStatusText.textContent = 'All entries and pencil marks are 100% consistent with the solution!';
        }
      } else {
        el.boardStatus.className = 'status-pill warn';
        el.boardStatusText.textContent = audit.message;
      }
      renderBoard();
    });

    // Hint Controls
    el.nextHintBtn.addEventListener('click', requestNextHint);
    el.applyStepBtn.addEventListener('click', applyActiveHint);
    el.clearHintBtn.addEventListener('click', () => {
      clearHint();
      renderBoard();
      renderHintPanel();
    });

    el.hintOpenGuideBtn.addEventListener('click', () => {
      if (!state.activeHint) return;
      openGuideForStrategy(state.activeHint.strategyId);
    });

    // View Tabs (Solver <-> Practice <-> Guide <-> Settings)
    el.tabSolverBtn.addEventListener('click', () => setActiveView('solver'));
    el.tabPracticeBtn.addEventListener('click', () => setActiveView('practice'));
    el.tabGuideBtn.addEventListener('click', () => setActiveView('guide'));
    el.tabSettingsBtn.addEventListener('click', () => {
      setActiveView(state.activeView === 'settings' ? 'solver' : 'settings');
    });
    el.practiceBackToSolverBtn.addEventListener('click', () => setActiveView('solver'));
    el.guideBackToSolverBtn.addEventListener('click', () => setActiveView('solver'));
    el.settingsBackToSolverBtn.addEventListener('click', () => setActiveView('solver'));

    // Settings Controls
    const updateSetting = (patch) => {
      Object.assign(state.settings, patch);
      saveSettings(state.settings);
      applySettings();
      renderAll();
    };

    el.presetCleanUiBtn.addEventListener('click', () => {
      updateSetting({
        showTopbarTools: false,
        showStatusPill: false,
        showScannerCard: false,
        showGraderCard: false,
        showStrategiesCard: false,
        showHintLegend: false,
      });
    });

    el.presetFullUiBtn.addEventListener('click', () => {
      updateSetting({
        showTopbarTools: true,
        showStatusPill: true,
        showScannerCard: true,
        showGraderCard: true,
        showStrategiesCard: true,
        showHintLegend: true,
      });
    });

    el.setShowTopbarTools.addEventListener('change', (e) => updateSetting({ showTopbarTools: e.target.checked }));
    el.setShowStatusPill.addEventListener('change', (e) => updateSetting({ showStatusPill: e.target.checked }));
    el.setShowScannerCard.addEventListener('change', (e) => updateSetting({ showScannerCard: e.target.checked }));
    el.setShowGraderCard.addEventListener('change', (e) => updateSetting({ showGraderCard: e.target.checked }));
    el.setShowStrategiesCard.addEventListener('change', (e) => updateSetting({ showStrategiesCard: e.target.checked }));
    el.setShowHintLegend.addEventListener('change', (e) => updateSetting({ showHintLegend: e.target.checked }));
    el.setShowCoords.addEventListener('change', (e) => updateSetting({ showCoords: e.target.checked }));
    el.setHighlightPeers.addEventListener('change', (e) => updateSetting({ highlightPeers: e.target.checked }));
    el.setHighlightSame.addEventListener('change', (e) => updateSetting({ highlightSameDigit: e.target.checked }));

    el.themeSwatches.querySelectorAll('[data-theme-id]').forEach((btn) => {
      btn.addEventListener('click', () => {
        updateSetting({
          theme: btn.dataset.themeId,
          customBg: '',
          customSurface: '',
          customUserDigit: '',
          customGivenDigit: '',
        });
      });
    });

    el.accentSwatches.querySelectorAll('[data-accent-id]').forEach((btn) => {
      btn.addEventListener('click', () => updateSetting({ accent: btn.dataset.accentId }));
    });

    el.clearCustomColorsBtn.addEventListener('click', () => {
      updateSetting({
        customBg: '',
        customSurface: '',
        customUserDigit: '',
        customGivenDigit: '',
      });
    });

    el.pickBgColor.addEventListener('input', (e) => updateSetting({ customBg: e.target.value }));
    el.pickSurfaceColor.addEventListener('input', (e) => updateSetting({ customSurface: e.target.value }));
    el.pickUserDigitColor.addEventListener('input', (e) => updateSetting({ customUserDigit: e.target.value }));
    el.pickGivenDigitColor.addEventListener('input', (e) => updateSetting({ customGivenDigit: e.target.value }));

    const bindSegmentedSetting = (container, key) => {
      container.querySelectorAll('[data-val]').forEach((btn) => {
        btn.addEventListener('click', () => updateSetting({ [key]: btn.dataset.val }));
      });
    };
    bindSegmentedSetting(el.setMobileControlsPos, 'mobileControlsPos');
    bindSegmentedSetting(el.setCoordStyle, 'coordStyle');
    bindSegmentedSetting(el.setDigitSize, 'digitSize');
    bindSegmentedSetting(el.setCandSize, 'candSize');
    bindSegmentedSetting(el.setGridContrast, 'gridContrast');

    el.resetAllSettingsBtn.addEventListener('click', () => {
      state.settings = { ...DEFAULT_SETTINGS };
      saveSettings(state.settings);
      applySettings();
      renderAll();
    });

    // Practice Generator Controls
    el.practiceModeDrillBtn.addEventListener('click', () => {
      state.practiceMode = 'drill';
      renderPracticeView();
    });
    el.practiceModeFullBtn.addEventListener('click', () => {
      state.practiceMode = 'full';
      renderPracticeView();
    });

    el.practiceGenerateBtn.addEventListener('click', () => {
      startPracticeGeneration(state.practiceSelectedId);
    });

    el.practiceTierFilters.querySelectorAll('[data-tier]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.practiceTierFilter = btn.dataset.tier;
        el.practiceTierFilters.querySelectorAll('[data-tier]').forEach((b) => {
          b.classList.toggle('btn-active', b === btn);
        });
        renderPracticeView();
      });
    });

    // Active Practice Banner Controls (in Solver view)
    el.practiceBannerNewBtn.addEventListener('click', () => {
      if (!state.activePractice) return;
      startPracticeGeneration(state.activePractice.result.strategyId);
    });
    el.practiceBannerModeBtn.addEventListener('click', () => {
      if (!state.activePractice) return;
      const nextMode = state.activePractice.mode === 'drill' ? 'full' : 'drill';
      loadPracticeResult(state.activePractice.result, nextMode);
    });
    el.practiceBannerGuideBtn.addEventListener('click', () => {
      if (!state.activePractice) return;
      openGuideForStrategy(state.activePractice.result.strategyId);
    });
    el.practiceBannerDismissBtn.addEventListener('click', () => {
      state.activePractice = null;
      renderPracticeBanner();
    });

    el.guideSearchInput.addEventListener('input', (e) => {
      state.guideSearch = e.target.value.trim().toLowerCase();
      state.guideMobileDetailOpen = false;
      renderGuide();
    });

    el.guideTierFilters.querySelectorAll('[data-tier]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.guideTierFilter = btn.dataset.tier;
        state.guideMobileDetailOpen = false;
        el.guideTierFilters.querySelectorAll('[data-tier]').forEach((b) => {
          b.classList.toggle('btn-active', b === btn);
        });
        renderGuide();
      });
    });

    el.hintStageBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        if (!state.activeHint) return;
        state.hintStage = Number(btn.dataset.stage);
        renderBoard();
        renderHintPanel();
      });
    });

    // Screenshot Dropzone, File Input & Paste
    el.dropzone.addEventListener('click', () => el.fileInput.click());
    el.dropzone.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        el.fileInput.click();
      }
    });
    el.fileInput.addEventListener('change', (e) => {
      if (e.target.files && e.target.files[0]) handleImageFile(e.target.files[0]);
      e.target.value = '';
    });

    el.dropzone.addEventListener('dragover', (e) => {
      e.preventDefault();
      el.dropzone.classList.add('dragover');
    });
    el.dropzone.addEventListener('dragleave', () => el.dropzone.classList.remove('dragover'));
    el.dropzone.addEventListener('drop', (e) => {
      e.preventDefault();
      el.dropzone.classList.remove('dragover');
      if (e.dataTransfer.files && e.dataTransfer.files[0]) {
        handleImageFile(e.dataTransfer.files[0]);
      }
    });

    document.addEventListener('paste', (e) => {
      const items = (e.clipboardData && e.clipboardData.items) || [];
      for (const item of items) {
        if (item.type && item.type.startsWith('image/')) {
          handleImageFile(item.getAsFile());
          break;
        }
      }
    });

    el.cropX.addEventListener('input', applyCropAdjust);
    el.cropY.addEventListener('input', applyCropAdjust);
    el.cropS.addEventListener('input', applyCropAdjust);

    el.fixModeBtn.addEventListener('click', () => {
      setInputMode('given');
      el.fixModeBtn.textContent = 'Edit Givens Active ✓';
      setTimeout(() => { el.fixModeBtn.textContent = 'Tap Board to Fix Digits'; }, 1800);
    });
    el.hideScanBtn.addEventListener('click', () => el.scanPreviewWrap.classList.add('hidden'));

    // Grader
    el.gradeBtn.addEventListener('click', () => {
      const res = S.gradePuzzle(state.board, state.enabledStrategies);
      el.gradeOutput.classList.remove('hidden');
      const entries = Object.entries(res.breakdown);
      const tagsHtml = entries.length
        ? entries.map(([name, cnt]) => `<span class="grade-tag">${name} ×${cnt}</span>`).join('')
        : '<span class="grade-tag">Already solved</span>';
      const tierCls = ['Basic', 'Tough', 'Diabolical'].includes(res.grade) ? `tier-${res.grade}` : 'tier-Diabolical';
      el.gradeOutput.innerHTML = `
        <div style="display:flex; align-items:center; justify-content:space-between; gap:8px;">
          <span><strong>Grade:</strong> <span class="tier-badge ${tierCls}">${res.grade}</span></span>
          <span style="color:var(--text-muted); font-size:0.76rem;">${res.solved ? `Solved in ${res.steps} logical steps` : `Paused with ${res.remainingEmpty} cells left`}</span>
        </div>
        <div class="grade-tags">${tagsHtml}</div>
      `;
    });

    // Strategy Drawer & Presets
    el.toggleStrategiesBtn.addEventListener('click', () => {
      const hidden = el.strategiesPanel.classList.toggle('hidden');
      el.toggleStrategiesBtn.textContent = hidden ? 'Show' : 'Hide';
    });

    el.strategiesPanel.querySelectorAll('[data-preset]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const preset = btn.dataset.preset;
        for (const s of S.STRATEGIES) {
          if (preset === 'all') state.enabledStrategies[s.id] = true;
          else if (preset === 'tough') state.enabledStrategies[s.id] = s.tier === 'Basic' || s.tier === 'Tough';
          else if (preset === 'basic') state.enabledStrategies[s.id] = s.tier === 'Basic';
        }
        syncStrategyCheckboxes();
      });
    });

    // Keyboard navigation & shortcuts
    document.addEventListener('keydown', (e) => {
      if (state.activeView !== 'solver') return;
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT') return;
      if (e.metaKey || e.ctrlKey) return;

      if (e.key >= '1' && e.key <= '9') {
        handleNumberInput(Number(e.key));
      } else if (e.key === 'Backspace' || e.key === 'Delete' || e.key === '0') {
        handleNumberInput(0);
      } else if (e.key === 'p' || e.key === 'P') {
        setInputMode(state.inputMode === 'pencil' ? 'digit' : 'pencil');
      } else if (e.key === 'h' || e.key === 'H') {
        requestNextHint();
      } else if (e.key.startsWith('Arrow') && state.selectedCell >= 0) {
        e.preventDefault();
        let r = B.rowOf(state.selectedCell);
        let c = B.colOf(state.selectedCell);
        if (e.key === 'ArrowUp') r = (r + 8) % 9;
        if (e.key === 'ArrowDown') r = (r + 1) % 9;
        if (e.key === 'ArrowLeft') c = (c + 8) % 9;
        if (e.key === 'ArrowRight') c = (c + 1) % 9;
        selectCell(r * 9 + c);
      }
    });
  }

  // =========================================================================
  // VIEW SWITCHING & TECHNIQUE GUIDE
  // =========================================================================

  function setActiveView(view) {
    state.activeView = view;
    const isSolver = view === 'solver';
    const isPractice = view === 'practice';
    const isGuide = view === 'guide';
    const isSettings = view === 'settings';

    el.solverView.classList.toggle('hidden', !isSolver);
    el.practiceView.classList.toggle('hidden', !isPractice);
    el.guideView.classList.toggle('hidden', !isGuide);
    el.settingsView.classList.toggle('hidden', !isSettings);
    el.topbarSolverControls.classList.toggle('hidden', !isSolver || !state.settings.showTopbarTools);

    el.tabSolverBtn.classList.toggle('active', isSolver);
    el.tabSolverBtn.setAttribute('aria-selected', String(isSolver));
    el.tabPracticeBtn.classList.toggle('active', isPractice);
    el.tabPracticeBtn.setAttribute('aria-selected', String(isPractice));
    el.tabGuideBtn.classList.toggle('active', isGuide);
    el.tabGuideBtn.setAttribute('aria-selected', String(isGuide));
    el.tabSettingsBtn.classList.toggle('active', isSettings);
    el.tabSettingsBtn.setAttribute('aria-pressed', String(isSettings));

    if (isGuide) {
      renderGuide();
    } else if (isPractice) {
      renderPracticeView();
    } else if (isSettings) {
      renderSettingsUI();
    } else {
      renderBoard();
    }
    window.scrollTo({ top: 0, behavior: 'instant' });
  }

  // =========================================================================
  // SETTINGS APPLICATION & PERSISTENCE
  // =========================================================================

  function applySettings() {
    const cfg = state.settings;
    const themeDef = THEME_META[cfg.theme] || THEME_META.dark;
    const accentDef = ACCENT_META[cfg.accent] || ACCENT_META.emerald;
    const rootStyle = document.documentElement.style;

    // Theme, contrast, and typography attributes
    if (cfg.theme && cfg.theme !== 'dark') {
      document.body.dataset.theme = cfg.theme;
    } else {
      delete document.body.dataset.theme;
    }
    document.body.dataset.digitSize = cfg.digitSize || 'standard';
    document.body.dataset.candSize = cfg.candSize || 'standard';
    document.body.dataset.gridContrast = cfg.gridContrast || 'standard';

    // Layout classes
    document.body.classList.toggle('mobile-controls-below', cfg.mobileControlsPos === 'below');
    document.body.classList.toggle('hide-coords', !cfg.showCoords);

    // Accent CSS variables
    rootStyle.setProperty('--accent', accentDef.accent);
    rootStyle.setProperty('--accent-hover', accentDef.hover);
    rootStyle.setProperty('--accent-ink', accentDef.ink);

    // Custom color overrides (or revert to theme defaults)
    const setOrClear = (prop, val) => {
      if (val) rootStyle.setProperty(prop, val);
      else rootStyle.removeProperty(prop);
    };
    setOrClear('--bg', cfg.customBg);
    setOrClear('--surface', cfg.customSurface);
    setOrClear('--grid-bg', cfg.customSurface);
    setOrClear('--user', cfg.customUserDigit);
    setOrClear('--given', cfg.customGivenDigit);

    // Keep iPhone status bar / theme-color meta synced with active theme surface
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', cfg.customSurface || themeDef.themeColor);
    }

    // Sync coordinate style
    state.coordStyle = cfg.coordStyle || 'alpha';

    // Apply clean-UI visibility toggles
    el.topbarSolverControls.classList.toggle('hidden', state.activeView !== 'solver' || !cfg.showTopbarTools);
    el.boardStatus.classList.toggle('hidden', !cfg.showStatusPill);
    el.scannerCard.classList.toggle('hidden', !cfg.showScannerCard);
    el.graderCard.classList.toggle('hidden', !cfg.showGraderCard);
    el.strategiesCard.classList.toggle('hidden', !cfg.showStrategiesCard);
    el.hintLegend.classList.toggle('hidden', !cfg.showHintLegend);

    renderSettingsUI();
  }

  function renderSettingsUI() {
    const cfg = state.settings;
    const themeDef = THEME_META[cfg.theme] || THEME_META.dark;

    el.setShowTopbarTools.checked = !!cfg.showTopbarTools;
    el.setShowStatusPill.checked = !!cfg.showStatusPill;
    el.setShowScannerCard.checked = !!cfg.showScannerCard;
    el.setShowGraderCard.checked = !!cfg.showGraderCard;
    el.setShowStrategiesCard.checked = !!cfg.showStrategiesCard;
    el.setShowHintLegend.checked = !!cfg.showHintLegend;
    el.setShowCoords.checked = !!cfg.showCoords;
    el.setHighlightPeers.checked = !!cfg.highlightPeers;
    el.setHighlightSame.checked = !!cfg.highlightSameDigit;

    el.themeSwatches.querySelectorAll('[data-theme-id]').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.themeId === cfg.theme);
    });
    el.accentSwatches.querySelectorAll('[data-accent-id]').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.accentId === cfg.accent);
    });

    el.pickBgColor.value = cfg.customBg || themeDef.bg;
    el.pickSurfaceColor.value = cfg.customSurface || themeDef.surface;
    el.pickUserDigitColor.value = cfg.customUserDigit || themeDef.user;
    el.pickGivenDigitColor.value = cfg.customGivenDigit || themeDef.given;

    const syncSeg = (container, val) => {
      container.querySelectorAll('[data-val]').forEach((btn) => {
        btn.classList.toggle('active', btn.dataset.val === val);
      });
    };
    syncSeg(el.setMobileControlsPos, cfg.mobileControlsPos);
    syncSeg(el.setCoordStyle, cfg.coordStyle);
    syncSeg(el.setDigitSize, cfg.digitSize);
    syncSeg(el.setCandSize, cfg.candSize);
    syncSeg(el.setGridContrast, cfg.gridContrast);
  }

  // =========================================================================
  // PRACTICE PUZZLE GENERATOR UI
  // =========================================================================

  function renderPracticeView() {
    if (!Gen || !G) return;

    const isDrill = state.practiceMode === 'drill';
    el.practiceModeDrillBtn.classList.toggle('active', isDrill);
    el.practiceModeFullBtn.classList.toggle('active', !isDrill);
    el.practiceModeDesc.textContent = isDrill
      ? 'Starts right at the step where your chosen technique is the next move.'
      : 'Starts from the empty givens board so you solve the full puzzle from scratch.';

    const selStrat = S.STRATEGY_MAP[state.practiceSelectedId] || S.STRATEGIES[0];
    el.practiceSelectedName.textContent = selStrat.name;
    el.practiceSelectedTier.textContent = selStrat.tier;
    el.practiceSelectedTier.className = `tier-badge tier-${selStrat.tier}`;

    el.practiceGenerateBtn.disabled = state.practiceGenerating;
    el.practiceGenerateBtn.textContent = state.practiceGenerating
      ? 'Generating…'
      : `Generate ${selStrat.name} Puzzle`;

    const filtered = S.STRATEGIES.filter(
      (s) => state.practiceTierFilter === 'All' || s.tier === state.practiceTierFilter
    );

    let html = '';
    for (const tier of ['Basic', 'Tough', 'Diabolical']) {
      const group = filtered.filter((s) => s.tier === tier);
      if (!group.length) continue;

      html += `<div class="practice-tier-group"><div class="guide-tier-heading">${tier} Strategies (${group.length})</div><div class="practice-card-grid">`;
      for (const s of group) {
        const entry = G.GUIDE_MAP[s.id];
        const selCls = s.id === state.practiceSelectedId ? ' selected' : '';
        html += `
          <div class="practice-card${selCls}" data-practice-select="${s.id}" role="button" tabindex="0">
            <div class="practice-card-top">
              <div class="guide-item-head">
                <span class="guide-item-name">${escapeHtml(s.name)}</span>
                <span class="tier-badge tier-${s.tier}">${s.tier}</span>
              </div>
              <span class="guide-item-tagline">${escapeHtml(entry ? entry.tagline : '')}</span>
            </div>
            <div class="practice-card-actions">
              <button class="btn btn-sm btn-ghost" data-practice-guide="${s.id}" type="button">Guide</button>
              <button class="btn btn-sm btn-primary" data-practice-go="${s.id}" type="button" ${state.practiceGenerating ? 'disabled' : ''}>Practice →</button>
            </div>
          </div>
        `;
      }
      html += `</div></div>`;
    }
    el.practiceGrid.innerHTML = html;

    el.practiceGrid.querySelectorAll('[data-practice-select]').forEach((card) => {
      card.addEventListener('click', (e) => {
        if (e.target.closest('button')) return;
        state.practiceSelectedId = card.dataset.practiceSelect;
        renderPracticeView();
      });
    });

    el.practiceGrid.querySelectorAll('[data-practice-guide]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        openGuideForStrategy(btn.dataset.practiceGuide);
      });
    });

    el.practiceGrid.querySelectorAll('[data-practice-go]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        state.practiceSelectedId = btn.dataset.practiceGo;
        startPracticeGeneration(btn.dataset.practiceGo);
      });
    });
  }

  function renderPracticeBanner() {
    if (!state.activePractice) {
      el.practiceBanner.classList.add('hidden');
      return;
    }
    const { result, mode } = state.activePractice;
    el.practiceBanner.classList.remove('hidden');
    el.practiceBannerName.textContent = result.strategyName;
    el.practiceBannerTier.textContent = result.tier;
    el.practiceBannerTier.className = `tier-badge tier-${result.tier}`;

    const modeLabel = mode === 'drill'
      ? (result.stepsBeforeTarget > 0
          ? `Drill Mode (${result.stepsBeforeTarget} routine step${result.stepsBeforeTarget === 1 ? '' : 's'} skipped — ${result.strategyName} is ready now!)`
          : `Drill Mode (${result.strategyName} is ready right away!)`)
      : `Full Puzzle (${result.clueCount} clues · ${result.strategyName} appears at step ${result.stepsBeforeTarget + 1})`;

    el.practiceBannerMeta.textContent = `${modeLabel} · Verified unique solution ✓`;
    el.practiceBannerModeBtn.textContent = mode === 'drill' ? 'Reset to Start' : 'Jump to Technique';
    el.practiceBannerNewBtn.disabled = state.practiceGenerating;
    el.practiceBannerNewBtn.textContent = state.practiceGenerating ? 'Generating…' : 'New Puzzle';
  }

  function loadPracticeResult(result, mode) {
    // Ensure the practiced technique (and all strategies needed before it) are enabled
    if (!state.enabledStrategies[result.strategyId]) {
      state.enabledStrategies[result.strategyId] = true;
      syncStrategyCheckboxes();
    }

    const srcBoard = mode === 'drill' ? result.drillBoard : result.startBoard;
    state.board = B.cloneBoard(srcBoard);
    state.history = [];
    state.selectedCell = -1;
    state.lowConfidenceCells.clear();
    state.flaggedMistakes.clear();
    state.activePractice = { result, mode };
    clearHint();
    el.gradeOutput.classList.add('hidden');
    el.undoBtn.disabled = true;

    renderPracticeBanner();
    setActiveView('solver');
    renderAll();
  }

  function startPracticeGeneration(strategyId) {
    if (!Gen || !S.STRATEGY_MAP[strategyId]) return;
    const token = ++state.practiceGenToken;
    state.practiceSelectedId = strategyId;
    state.practiceGenerating = true;
    const stratName = S.STRATEGY_MAP[strategyId].name;

    el.practiceGenStatus.textContent = `Generating random ${stratName} puzzle…`;
    renderPracticeView();
    renderPracticeBanner();

    Gen.generatePracticePuzzle(strategyId, {
      maxOrganicMs: 420,
      isCancelled: () => token !== state.practiceGenToken,
      onProgress: ({ attempts }) => {
        if (token === state.practiceGenToken) {
          el.practiceGenStatus.textContent = `Testing random grids (${attempts})…`;
        }
      },
    }).then((result) => {
      if (token !== state.practiceGenToken) return;
      state.practiceGenerating = false;
      if (!result) {
        el.practiceGenStatus.textContent = 'Could not generate right now — tap to try again.';
        renderPracticeView();
        renderPracticeBanner();
        return;
      }
      el.practiceGenStatus.textContent = '';
      loadPracticeResult(result, state.practiceMode);
    });
  }

  function openGuideForStrategy(strategyId) {
    if (G.GUIDE_MAP[strategyId]) {
      state.guideSelectedId = strategyId;
      state.guideTierFilter = 'All';
      state.guideSearch = '';
      el.guideSearchInput.value = '';
      el.guideTierFilters.querySelectorAll('[data-tier]').forEach((b) => {
        b.classList.toggle('btn-active', b.dataset.tier === 'All');
      });
      state.guideMobileDetailOpen = true;
    }
    setActiveView('guide');
  }

  function getFilteredGuideStrategies() {
    const q = state.guideSearch;
    return S.STRATEGIES.filter((s) => {
      if (state.guideTierFilter !== 'All' && s.tier !== state.guideTierFilter) return false;
      if (!q) return true;
      const entry = G.GUIDE_MAP[s.id];
      const haystack = [
        s.name,
        s.tier,
        entry ? entry.tagline : '',
        entry ? entry.summary : '',
        entry ? entry.elimination : '',
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });
  }

  function renderGuide() {
    if (!G) return;
    const filtered = getFilteredGuideStrategies();

    // Ensure a valid selected strategy when filtering
    if (filtered.length && !filtered.some((s) => s.id === state.guideSelectedId)) {
      state.guideSelectedId = filtered[0].id;
    }

    el.guideLayout.classList.toggle('mobile-detail-open', state.guideMobileDetailOpen && filtered.length > 0);

    // 1. Render Left List Pane grouped by Tier
    if (!filtered.length) {
      el.guideListPane.innerHTML = `<div class="guide-empty">No techniques match "<strong>${escapeHtml(state.guideSearch)}</strong>". Try clearing the search or switching tiers.</div>`;
      el.guideDetailPane.innerHTML = `<div class="guide-empty">Select a technique to read its SudokuWiki-style guide and visual diagram.</div>`;
      return;
    }

    let listHtml = '';
    for (const tier of ['Basic', 'Tough', 'Diabolical']) {
      const group = filtered.filter((s) => s.tier === tier);
      if (!group.length) continue;
      listHtml += `<div class="guide-tier-section"><div class="guide-tier-heading">${tier} Strategies (${group.length})</div>`;
      for (const s of group) {
        const entry = G.GUIDE_MAP[s.id];
        const activeCls = s.id === state.guideSelectedId ? ' active' : '';
        listHtml += `
          <button class="guide-list-item${activeCls}" data-guide-id="${s.id}" type="button">
            <div class="guide-item-head">
              <span class="guide-item-name">${escapeHtml(s.name)}</span>
              <span class="tier-badge tier-${s.tier}">${s.tier}</span>
            </div>
            <span class="guide-item-tagline">${escapeHtml(entry ? entry.tagline : '')}</span>
          </button>
        `;
      }
      listHtml += `</div>`;
    }
    el.guideListPane.innerHTML = listHtml;

    el.guideListPane.querySelectorAll('[data-guide-id]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.guideSelectedId = btn.dataset.guideId;
        state.guideMobileDetailOpen = true;
        renderGuide();
        if (window.innerWidth <= 860) {
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }
      });
    });

    // 2. Render Detail Pane for selected strategy
    const idx = S.STRATEGIES.findIndex((s) => s.id === state.guideSelectedId);
    const strat = S.STRATEGIES[idx >= 0 ? idx : 0];
    const entry = G.GUIDE_MAP[strat.id];
    const prevStrat = idx > 0 ? S.STRATEGIES[idx - 1] : null;
    const nextStrat = idx >= 0 && idx < S.STRATEGIES.length - 1 ? S.STRATEGIES[idx + 1] : null;

    const rulesHtml = entry.rules && entry.rules.length
      ? `
        <div class="guide-section">
          <div class="guide-section-title">Rules &amp; Variants</div>
          <div class="guide-rules-list">
            ${entry.rules
              .map(
                (r) => `
                  <div class="guide-rule-card">
                    <div class="guide-rule-name">${escapeHtml(r.name)}</div>
                    <div>${escapeHtml(r.desc)}</div>
                  </div>
                `
              )
              .join('')}
          </div>
        </div>
      `
      : '';

    el.guideDetailPane.innerHTML = `
      <div class="guide-mobile-bar">
        <button id="guideMobileListBtn" class="btn btn-sm" type="button">← All Techniques</button>
        <button id="guideMobileBackSolverBtn" class="btn btn-sm btn-primary" type="button">Back to Puzzle</button>
      </div>

      <div class="guide-detail-header">
        <div class="guide-detail-title-row">
          <h3 class="guide-detail-title">${escapeHtml(strat.name)}</h3>
          <span class="tier-badge tier-${strat.tier}">${strat.tier}</span>
        </div>
        <div style="display:flex; align-items:center; gap:10px; flex-wrap:wrap;">
          <button id="guidePracticeThisBtn" class="btn btn-sm btn-primary" type="button">Practice This Technique</button>
          <a class="wiki-link" href="${strat.wikiUrl}" target="_blank" rel="noopener noreferrer">SudokuWiki.org ↗</a>
        </div>
      </div>

      <p class="guide-summary">${escapeHtml(entry.summary)}</p>

      ${G.renderDiagramHTML(entry.diagram)}

      <div class="guide-section">
        <div class="guide-section-title">Walkthrough Example</div>
        <p class="guide-summary">${escapeHtml(entry.example)}</p>
      </div>

      <div class="guide-section">
        <div class="guide-section-title">How to Spot It</div>
        <ul class="guide-bullets">
          ${entry.howToSpot.map((item) => `<li>${escapeHtml(item)}</li>`).join('')}
        </ul>
      </div>

      ${rulesHtml}

      <div class="guide-section">
        <div class="guide-section-title">Elimination / Placement Rule</div>
        <div class="guide-elim-box">${escapeHtml(entry.elimination)}</div>
      </div>

      <div class="guide-tip-box"><strong>Quick Tip:</strong> ${escapeHtml(entry.tip)}</div>

      <div class="guide-nav-footer">
        <button id="guidePrevBtn" class="btn btn-sm" type="button" ${prevStrat ? '' : 'disabled'}>
          ← ${prevStrat ? escapeHtml(prevStrat.name) : 'Start'}
        </button>
        <button id="guideNextBtn" class="btn btn-sm" type="button" ${nextStrat ? '' : 'disabled'}>
          ${nextStrat ? escapeHtml(nextStrat.name) : 'End'} →
        </button>
      </div>
    `;

    const practiceThisBtn = document.getElementById('guidePracticeThisBtn');
    if (practiceThisBtn) {
      practiceThisBtn.addEventListener('click', () => {
        startPracticeGeneration(strat.id);
      });
    }
    const mobileListBtn = document.getElementById('guideMobileListBtn');
    if (mobileListBtn) {
      mobileListBtn.addEventListener('click', () => {
        state.guideMobileDetailOpen = false;
        renderGuide();
        window.scrollTo({ top: 0, behavior: 'instant' });
      });
    }
    const mobileSolverBtn = document.getElementById('guideMobileBackSolverBtn');
    if (mobileSolverBtn) {
      mobileSolverBtn.addEventListener('click', () => setActiveView('solver'));
    }
    const prevBtn = document.getElementById('guidePrevBtn');
    if (prevBtn && prevStrat) {
      prevBtn.addEventListener('click', () => {
        state.guideSelectedId = prevStrat.id;
        renderGuide();
        window.scrollTo({ top: 0, behavior: 'smooth' });
      });
    }
    const nextBtn = document.getElementById('guideNextBtn');
    if (nextBtn && nextStrat) {
      nextBtn.addEventListener('click', () => {
        state.guideSelectedId = nextStrat.id;
        renderGuide();
        window.scrollTo({ top: 0, behavior: 'smooth' });
      });
    }
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  init();
})();
