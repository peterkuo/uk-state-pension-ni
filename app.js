'use strict';

// GOV.UK new State Pension and Class 3 voluntary National Insurance rate presets.
const NI_RATES = {
  2026: { label: '2026/27', fullWeeklyPension: 241.30, class3Weekly: 18.40, weeksPerYear: 52 },
  2025: { label: '2025/26', fullWeeklyPension: 230.25, class3Weekly: 17.75, weeksPerYear: 52 }
};

const FULL_YEARS = 35;
const MIN_QUALIFYING_YEARS = 10;
const HORIZONS = [5, 10, 15, 20];
const DEFAULT_STATE = {
  schemaVersion: 1,
  currentYears: 25,
  yearsToBuy: 3,
  taxRate: 0,
  taxYear: 2026,
  customCost: null
};

function clampInt(value, min, max, fallback) {
  const n = Number(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, Math.round(n)));
}

function sanitizeCost(value) {
  if (value === null || value === undefined || value === '') return null;
  const n = Number(value);
  if (!Number.isFinite(n) || n <= 0) return null;
  return Math.min(100000, Math.round(n * 100) / 100);
}

function sanitizeState(raw) {
  if (!raw || typeof raw !== 'object') return { ...DEFAULT_STATE };
  const taxYear = Number(raw.taxYear) === 2025 ? 2025 : 2026;
  const taxRate = [0, 20, 40].includes(Number(raw.taxRate)) ? Number(raw.taxRate) : 0;
  return {
    schemaVersion: 1,
    currentYears: clampInt(raw.currentYears, 0, FULL_YEARS, DEFAULT_STATE.currentYears),
    yearsToBuy: clampInt(raw.yearsToBuy, 1, FULL_YEARS, DEFAULT_STATE.yearsToBuy),
    taxRate,
    taxYear,
    customCost: sanitizeCost(raw.customCost)
  };
}

function calculateBreakdown(input) {
  const s = sanitizeState(input);
  const rate = NI_RATES[s.taxYear] || NI_RATES[2026];
  const costPerFullYear = rate.class3Weekly * rate.weeksPerYear;
  const defaultCost = Math.round(s.yearsToBuy * costPerFullYear * 100) / 100;
  const totalCost = s.customCost !== null ? s.customCost : defaultCost;

  const effectiveBefore = s.currentYears >= MIN_QUALIFYING_YEARS ? Math.min(s.currentYears, FULL_YEARS) : 0;
  const rawAfter = s.currentYears + s.yearsToBuy;
  const cappedAfter = Math.min(rawAfter, FULL_YEARS);
  const effectiveAfter = cappedAfter >= MIN_QUALIFYING_YEARS ? cappedAfter : 0;
  const addedEffectiveYears = Math.max(0, effectiveAfter - effectiveBefore);
  const wastedYears = Math.max(0, rawAfter - FULL_YEARS);

  const weeklyBefore = (effectiveBefore / FULL_YEARS) * rate.fullWeeklyPension;
  const weeklyAfter = (effectiveAfter / FULL_YEARS) * rate.fullWeeklyPension;
  const annualAfter = weeklyAfter * rate.weeksPerYear;

  const weeklyGrossGain = weeklyAfter - weeklyBefore;
  const annualGrossGain = weeklyGrossGain * rate.weeksPerYear;
  const netFactor = 1 - s.taxRate / 100;
  const weeklyNetGain = weeklyGrossGain * netFactor;
  const annualNetGain = annualGrossGain * netFactor;

  const paybackYears = annualNetGain > 0 ? totalCost / annualNetGain : Infinity;
  const paybackMonths = Number.isFinite(paybackYears) ? Math.round(paybackYears * 12) : Infinity;

  const horizons = HORIZONS.map(years => ({
    years,
    netGain: annualNetGain * years - totalCost
  }));

  return {
    state: s,
    rate,
    costPerFullYear,
    defaultCost,
    totalCost,
    isCustomCost: s.customCost !== null,
    effectiveBefore,
    cappedAfter,
    effectiveAfter,
    addedEffectiveYears,
    wastedYears,
    unlockedMinimum: s.currentYears < MIN_QUALIFYING_YEARS && cappedAfter >= MIN_QUALIFYING_YEARS,
    belowMinimum: cappedAfter < MIN_QUALIFYING_YEARS,
    alreadyFull: s.currentYears >= FULL_YEARS,
    weeklyBefore,
    weeklyAfter,
    annualAfter,
    weeklyGrossGain,
    annualGrossGain,
    weeklyNetGain,
    annualNetGain,
    paybackYears,
    paybackMonths,
    fullPct: (effectiveAfter / FULL_YEARS) * 100,
    horizons
  };
}

function parseHashState(hashText) {
  const raw = String(hashText || '').replace(/^#/, '');
  if (!raw) return null;
  const params = new URLSearchParams(raw);
  if (!['years', 'buy', 'tax', 'ty', 'cost'].some(k => params.has(k))) return null;
  return sanitizeState({
    currentYears: params.get('years'),
    yearsToBuy: params.get('buy'),
    taxRate: params.get('tax'),
    taxYear: params.get('ty'),
    customCost: params.get('cost')
  });
}

function buildHashState(state) {
  const s = sanitizeState(state);
  const params = new URLSearchParams();
  params.set('years', String(s.currentYears));
  params.set('buy', String(s.yearsToBuy));
  params.set('tax', String(s.taxRate));
  params.set('ty', String(s.taxYear));
  if (s.customCost !== null) params.set('cost', String(s.customCost));
  return '#' + params.toString();
}

function formatGBP(amount, decimals = 2) {
  const abs = Math.abs(amount);
  const formatted = abs.toLocaleString('en-GB', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals
  });
  return (amount < 0 ? '-£' : '£') + formatted;
}

function formatPaybackDuration(months) {
  if (!Number.isFinite(months)) return 'No payback';
  if (months <= 0) return 'Immediate';
  const yrs = Math.floor(months / 12);
  const mos = months % 12;
  if (yrs === 0) return mos + (mos === 1 ? ' mo' : ' mos');
  if (mos === 0) return yrs + (yrs === 1 ? ' yr' : ' yrs');
  return yrs + (yrs === 1 ? ' yr ' : ' yrs ') + mos + (mos === 1 ? ' mo' : ' mos');
}

if (typeof document !== 'undefined') {
  const el = id => document.getElementById(id);
  const STORAGE_KEY = 'uk-state-pension-ni.state.v1';
  const dialog = document.querySelector('dialog');
  const toast = el('toast');
  let toastTimer = 0;

  function hideToast() {
    clearTimeout(toastTimer);
    if (!toast) return;
    toast.classList.remove('show');
    if (typeof toast.hidePopover === 'function') {
      try { if (toast.matches(':popover-open')) toast.hidePopover(); } catch {}
    }
  }

  function showToast(message, options = {}) {
    if (!toast) return;
    const durationMs = options.durationMs ?? 1800;
    clearTimeout(toastTimer);
    toast.replaceChildren();
    const span = document.createElement('span');
    span.textContent = String(message ?? '');
    toast.append(span);
    if (typeof options.onUndo === 'function') {
      const undoBtn = document.createElement('button');
      undoBtn.type = 'button';
      undoBtn.className = 'toast-undo';
      undoBtn.textContent = 'Undo';
      undoBtn.onclick = () => {
        hideToast();
        options.onUndo();
      };
      toast.append(undoBtn);
    }
    if (typeof toast.showPopover === 'function') {
      try { if (toast.matches(':popover-open')) toast.hidePopover(); } catch {}
      try { toast.showPopover(); } catch {}
    }
    toast.classList.add('show');
    toastTimer = setTimeout(hideToast, durationMs);
  }

  function showErrorRescue(msg) {
    const box = el('errorFallback');
    const txt = el('errorFallbackText');
    if (txt && msg) txt.textContent = msg;
    if (box) box.hidden = false;
  }

  window.addEventListener('error', () => {
    showErrorRescue('An unexpected display error occurred. You can safely reset and reload.');
  });
  window.addEventListener('unhandledrejection', () => {
    showErrorRescue('An unexpected operation failed. You can safely reset and reload.');
  });
  if (el('reloadApp')) {
    el('reloadApp').onclick = () => {
      try { localStorage.removeItem(STORAGE_KEY); } catch {}
      state = { ...DEFAULT_STATE };
      const box = el('errorFallback');
      if (box) box.hidden = true;
      render();
      showToast('Inputs reset safely.');
    };
  }

  function loadSavedState() {
    const fromHash = parseHashState(location.hash);
    if (fromHash) return fromHash;
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return { ...DEFAULT_STATE };
      const parsed = JSON.parse(raw);
      return sanitizeState(parsed);
    } catch {
      return { ...DEFAULT_STATE };
    }
  }

  function saveState(next) {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(next)); } catch {}
  }

  let state = loadSavedState();

  // Global hook used by site.js before applying an installed-mode reload.
  window.hasUnsavedEdits = () =>
    state.currentYears !== DEFAULT_STATE.currentYears ||
    state.yearsToBuy !== DEFAULT_STATE.yearsToBuy ||
    state.taxRate !== DEFAULT_STATE.taxRate ||
    state.taxYear !== DEFAULT_STATE.taxYear ||
    state.customCost !== null;

  function renderVersionAndText() {
    const verNode = el('version');
    if (verNode) {
      const rel = typeof RELEASE === 'string' ? RELEASE : 'v001';
      const by = document.createElement('span');
      by.className = 'byline';
      by.textContent = 'by TaiOne';
      verNode.replaceChildren(rel + ' · Beta ', by);
    }
    const t = messages.en;
    document.documentElement.lang = 'en';
    document.documentElement.dir = 'ltr';
    for (const id of ['help', 'close']) {
      if (el(id) && t[id]) el(id).setAttribute('aria-label', t[id]);
    }
    for (const node of document.querySelectorAll('[data-text]')) {
      if (t[node.dataset.text]) node.textContent = t[node.dataset.text];
    }
    const fb = el('feedback');
    if (fb) {
      const ver = typeof RELEASE === 'string' ? RELEASE : '';
      const params = new URLSearchParams({ app: 'uk-state-pension-ni', v: ver, lang: 'en' });
      fb.setAttribute('href', 'https://peterkuo.github.io/webApps/feedback/?' + params.toString());
    }
  }

  function render() {
    const calc = calculateBreakdown(state);
    state = calc.state;

    el('rateRuleBadge').textContent = `${calc.rate.label} Class 3 · 1/35th rule`;

    if (calc.annualNetGain <= 0) {
      el('paybackOut').textContent = calc.belowMinimum ? 'Under 10-yr min' : 'No gain (35 yrs)';
      el('paybackSub').textContent = calc.belowMinimum
        ? 'Needs at least 10 qualifying years to pay any new State Pension'
        : 'Already at the 35-year cap — extra years usually add £0';
    } else {
      el('paybackOut').textContent = formatPaybackDuration(calc.paybackMonths);
      const yrsExact = calc.paybackYears.toFixed(2);
      const taxText = calc.state.taxRate > 0 ? `after ${calc.state.taxRate}% tax` : 'gross (0% tax)';
      el('paybackSub').textContent = `${calc.paybackMonths} months (${yrsExact} yrs) ${taxText} to break even`;
    }

    const note = el('statusNote');
    if (calc.alreadyFull) {
      note.textContent = 'You already have 35 qualifying years. Buying extra years generally adds nothing unless you have pre-2016 contracting-out deductions (COPE).';
      note.hidden = false;
    } else if (calc.belowMinimum) {
      note.textContent = `This top-up reaches ${calc.cappedAfter} years. You need at least 10 qualifying years to receive any UK new State Pension.`;
      note.hidden = false;
    } else if (calc.wastedYears > 0) {
      note.textContent = `Buying ${calc.state.yearsToBuy} years exceeds the 35-year cap by ${calc.wastedYears} year${calc.wastedYears === 1 ? '' : 's'} — only ${calc.addedEffectiveYears} year${calc.addedEffectiveYears === 1 ? '' : 's'} add extra pension.`;
      note.hidden = false;
    } else if (calc.unlockedMinimum) {
      note.textContent = `Unlocks the 10-year minimum threshold: all ${calc.effectiveAfter} qualifying years start paying together.`;
      note.hidden = false;
    } else {
      note.hidden = true;
      note.textContent = '';
    }

    el('costOut').textContent = formatGBP(calc.totalCost, 2);
    el('costSub').textContent = calc.isCustomCost
      ? `Custom quote (std ${formatGBP(calc.defaultCost, 2)})`
      : `${calc.state.yearsToBuy} × ${formatGBP(calc.costPerFullYear, 2)}/yr`;

    el('gainYearOut').textContent = '+' + formatGBP(calc.annualNetGain, 2);
    el('gainWeekOut').textContent = '+' + formatGBP(calc.weeklyNetGain, 2) + '/wk' + (calc.state.taxRate > 0 ? ' net' : '');

    const h20 = calc.horizons[calc.horizons.length - 1];
    el('profit20Out').textContent = (h20.netGain >= 0 ? '+' : '') + formatGBP(h20.netGain, 0);
    el('profit20Sub').textContent = calc.annualNetGain > 0 ? 'After recouping cost' : 'No added payout';

    el('pensionOut').textContent = `${formatGBP(calc.weeklyAfter, 2)}/wk (${formatGBP(calc.annualAfter, 0)}/yr)`;
    const basePct = (calc.effectiveBefore / FULL_YEARS) * 100;
    const addedPct = (calc.addedEffectiveYears / FULL_YEARS) * 100;
    el('meterBase').style.width = `${basePct.toFixed(1)}%`;
    el('meterAdded').style.width = `${addedPct.toFixed(1)}%`;
    el('yearsProgress').textContent = `${calc.state.currentYears} → ${calc.cappedAfter} of ${FULL_YEARS} qualifying years`;
    el('fullPensionPct').textContent = `${calc.fullPct.toFixed(1)}% of full pension`;

    const horizonNodes = calc.horizons.map(item => {
      const box = document.createElement('div');
      box.className = 'horizon-item';
      const lbl = document.createElement('span');
      lbl.textContent = `${item.years} yrs`;
      const val = document.createElement('strong');
      val.textContent = (item.netGain >= 0 ? '+' : '') + formatGBP(item.netGain, 0);
      box.append(lbl, val);
      return box;
    });
    el('horizonGrid').replaceChildren(...horizonNodes);

    if (document.activeElement !== el('currentYears')) {
      el('currentYears').value = String(calc.state.currentYears);
    }
    if (document.activeElement !== el('yearsToBuy')) {
      el('yearsToBuy').value = String(calc.state.yearsToBuy);
    }
    el('yearsMinus').disabled = calc.state.currentYears <= 0;
    el('yearsPlus').disabled = calc.state.currentYears >= FULL_YEARS;
    el('buyMinus').disabled = calc.state.yearsToBuy <= 1;
    el('buyPlus').disabled = calc.state.yearsToBuy >= FULL_YEARS;

    el('tax0').setAttribute('aria-pressed', String(calc.state.taxRate === 0));
    el('tax20').setAttribute('aria-pressed', String(calc.state.taxRate === 20));
    el('tax40').setAttribute('aria-pressed', String(calc.state.taxRate === 40));
    el('rate2026').setAttribute('aria-pressed', String(calc.state.taxYear === 2026));
    el('rate2025').setAttribute('aria-pressed', String(calc.state.taxYear === 2025));

    const costInput = el('customCost');
    costInput.placeholder = `Auto (${formatGBP(calc.defaultCost, 2)})`;
    if (document.activeElement !== costInput) {
      costInput.value = calc.state.customCost !== null ? String(calc.state.customCost) : '';
    }
  }

  function commitState(next, syncHash = true) {
    state = sanitizeState(next);
    saveState(state);
    if (syncHash && location.protocol !== 'file:') {
      try { history.replaceState(null, '', buildHashState(state)); } catch {}
    }
    render();
  }

  function buildShareSummary() {
    const calc = calculateBreakdown(state);
    const link = location.protocol === 'file:'
      ? 'https://peterkuo.github.io/uk-state-pension-ni/' + buildHashState(calc.state)
      : location.origin + location.pathname + buildHashState(calc.state);
    const paybackText = calc.annualNetGain > 0
      ? `${formatPaybackDuration(calc.paybackMonths)} (${calc.paybackYears.toFixed(2)} yrs)`
      : (calc.belowMinimum ? 'no payout (<10 qualifying yrs)' : 'no added payout (at 35-yr cap)');
    return `UK State Pension NI Top-Up (${calc.rate.label}): Buying ${calc.state.yearsToBuy} yr(s) from ${calc.state.currentYears}→${calc.cappedAfter}/35 yrs costs ${formatGBP(calc.totalCost, 2)}, adds +${formatGBP(calc.annualNetGain, 2)}/yr (${calc.state.taxRate}% tax) → breaks even in ${paybackText}. ${link}`;
  }

  el('yearsMinus').onclick = () => commitState({ ...state, currentYears: state.currentYears - 1 });
  el('yearsPlus').onclick = () => commitState({ ...state, currentYears: state.currentYears + 1 });
  el('buyMinus').onclick = () => commitState({ ...state, yearsToBuy: state.yearsToBuy - 1 });
  el('buyPlus').onclick = () => commitState({ ...state, yearsToBuy: state.yearsToBuy + 1 });

  el('currentYears').oninput = () => {
    const raw = el('currentYears').value.trim();
    if (raw === '') return;
    commitState({ ...state, currentYears: clampInt(raw, 0, FULL_YEARS, state.currentYears) });
  };
  el('currentYears').onblur = () => render();

  el('yearsToBuy').oninput = () => {
    const raw = el('yearsToBuy').value.trim();
    if (raw === '') return;
    commitState({ ...state, yearsToBuy: clampInt(raw, 1, FULL_YEARS, state.yearsToBuy) });
  };
  el('yearsToBuy').onblur = () => render();

  el('tax0').onclick = () => commitState({ ...state, taxRate: 0 });
  el('tax20').onclick = () => commitState({ ...state, taxRate: 20 });
  el('tax40').onclick = () => commitState({ ...state, taxRate: 40 });
  el('rate2026').onclick = () => commitState({ ...state, taxYear: 2026 });
  el('rate2025').onclick = () => commitState({ ...state, taxYear: 2025 });

  el('customCost').oninput = () => {
    const raw = el('customCost').value.trim();
    commitState({ ...state, customCost: raw === '' ? null : sanitizeCost(raw) });
  };
  el('customCost').onblur = () => render();

  el('share').onclick = async () => {
    const text = buildShareSummary();
    if (typeof navigator.share === 'function') {
      try {
        await navigator.share({ title: 'UK State Pension NI Top-Up Calc', text });
        showToast('Summary shared.');
        return;
      } catch (err) {
        if (err && err.name === 'AbortError') return;
      }
    }
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      try {
        await navigator.clipboard.writeText(text);
        showToast('Summary copied to clipboard.');
        return;
      } catch {}
    }
    showToast('Summary ready in address bar link.');
  };

  el('reset').onclick = () => {
    const previous = { ...state };
    commitState({ ...DEFAULT_STATE });
    showToast('Reset to defaults.', {
      durationMs: 4200,
      onUndo: () => commitState(previous)
    });
  };

  el('help').onclick = () => dialog.showModal();
  document.addEventListener('keydown', event => {
    if (event.key === '?' && !dialog.open && !['INPUT', 'TEXTAREA'].includes(document.activeElement?.tagName)) {
      dialog.showModal();
    }
  });
  window.addEventListener('hashchange', () => {
    const fromHash = parseHashState(location.hash);
    if (fromHash) commitState(fromHash, false);
  });

  renderVersionAndText();
  render();
}

if (typeof module !== 'undefined') {
  module.exports = { NI_RATES, DEFAULT_STATE, calculateBreakdown, parseHashState, buildHashState, formatPaybackDuration };
}

;(() => {
  const b = typeof document !== 'undefined' && document.getElementById('helpShareApp');
  if (!b || b.dataset.boundShareApp) return;
  b.dataset.boundShareApp = '1';
  b.addEventListener('click', async () => {
    const u = (location.protocol === 'http:' || location.protocol === 'https:') ? (location.origin + location.pathname) : location.href;
    const title = document.title || '';
    try {
      if (navigator.share) { await navigator.share({ title, url: u }); return; }
    } catch (e) { if (e && e.name === 'AbortError') return; }
    try { await navigator.clipboard.writeText(u); } catch { window.prompt('URL', u); }
  });
})();
