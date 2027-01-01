'use strict';

// Single-engine adapter backed by calculator-kit (calc-kit.js + calc-descriptor.js).
const CK = (typeof module !== 'undefined' && module.exports)
  ? require('./calc-kit.js')
  : globalThis.CalculatorKit;
const DESC = (typeof module !== 'undefined' && module.exports)
  ? require('./calc-descriptor.js')
  : globalThis.CalculatorDescriptor;

if (!CK || !DESC) {
  throw new Error('uk-state-pension-ni: calc-kit.js and calc-descriptor.js must load before app.js');
}

const CALC_ENGINE = CK.createCalculatorEngine(DESC);

const LAW_META = Object.freeze({
  region: DESC.LAW_META.region,
  jurisdiction: DESC.LAW_META.jurisdiction,
  taxYear: DESC.LAW_META.taxYear,
  effectiveFrom: DESC.LAW_META.effectiveFrom,
  effectiveTo: DESC.LAW_META.effectiveTo,
  reviewDue: DESC.LAW_META.reviewDue,
  authority: DESC.LAW_META.authority,
  officialUrl: DESC.LAW_META.officialUrl,
  checkedAt: DESC.LAW_META.checkedAt,
  timeZone: DESC.LAW_META.timeZone,
  sources: DESC.LAW_META.sources
});

// GOV.UK new State Pension and Class 3 voluntary National Insurance rate presets.
const NI_RATES = Object.freeze({
  2026: Object.freeze({
    label: '2026/27',
    evaluationDate: '2026-04-06',
    fullWeeklyPension: Number(DESC.params.uk2026.fullWeeklyPence) / 100,
    class3Weekly: Number(DESC.params.uk2026.class3WeeklyPence) / 100,
    weeksPerYear: Number(DESC.params.uk2026.weeksPerYear)
  }),
  2025: Object.freeze({
    label: '2025/26',
    evaluationDate: '2025-04-06',
    fullWeeklyPension: Number(DESC.params.uk2025.fullWeeklyPence) / 100,
    class3Weekly: Number(DESC.params.uk2025.class3WeeklyPence) / 100,
    weeksPerYear: Number(DESC.params.uk2025.weeksPerYear)
  })
});

const FULL_YEARS = 35;
const MAX_QUALIFYING_YEARS = 50;
const MIN_QUALIFYING_YEARS = 10;
const MAX_CUSTOM_COST = 100000;
const HORIZONS = [5, 10, 15, 20];
const LEGACY_STORAGE_KEY = 'uk-state-pension-ni.state.v1';
const STORAGE_KEY_V2 = 'uk-state-pension-ni.state.v2';

const DEFAULT_STATE = Object.freeze({
  schemaVersion: 1,
  currentYears: 25,
  yearsToBuy: 3,
  taxRate: 0,
  taxYear: 2026,
  customCost: null
});

function clampInt(value, min, max, fallback) {
  const n = Number(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, Math.round(n)));
}

function sanitizeCost(value) {
  if (value === null || value === undefined || value === '') return null;
  const n = Number(value);
  if (!Number.isFinite(n) || n <= 0) return null;
  return Math.min(MAX_CUSTOM_COST, Math.round(n * 100) / 100);
}

function sanitizeState(raw, schemaVersion = 1) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return { ...DEFAULT_STATE, schemaVersion };
  }
  const taxYear = Number(raw.taxYear) === 2025 ? 2025 : 2026;
  const taxRate = [0, 20, 40].includes(Number(raw.taxRate)) ? Number(raw.taxRate) : 0;
  return {
    schemaVersion,
    currentYears: clampInt(raw.currentYears, 0, MAX_QUALIFYING_YEARS, DEFAULT_STATE.currentYears),
    yearsToBuy: clampInt(raw.yearsToBuy, 1, FULL_YEARS, DEFAULT_STATE.yearsToBuy),
    taxRate,
    taxYear,
    customCost: sanitizeCost(raw.customCost)
  };
}

function isValidPersistedState(raw, expectedVersion) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return false;
  if (raw.schemaVersion !== expectedVersion) return false;
  if (!Number.isInteger(raw.currentYears) || raw.currentYears < 0 || raw.currentYears > MAX_QUALIFYING_YEARS) return false;
  if (!Number.isInteger(raw.yearsToBuy) || raw.yearsToBuy < 1 || raw.yearsToBuy > FULL_YEARS) return false;
  if (![0, 20, 40].includes(raw.taxRate)) return false;
  if (![2025, 2026].includes(raw.taxYear)) return false;
  if (raw.customCost !== null) {
    if (typeof raw.customCost !== 'number' || !Number.isFinite(raw.customCost) || raw.customCost <= 0 || raw.customCost > MAX_CUSTOM_COST) return false;
  }
  return true;
}

function projectV2ToV1(v2State) {
  if (!isValidPersistedState(v2State, 2)) return { lossless: false, v1State: null };
  const allowed = new Set(['schemaVersion', 'currentYears', 'yearsToBuy', 'taxRate', 'taxYear', 'customCost']);
  if (Object.keys(v2State).some(k => !allowed.has(k))) return { lossless: false, v1State: null };
  return {
    lossless: true,
    v1State: {
      schemaVersion: 1,
      currentYears: v2State.currentYears,
      yearsToBuy: v2State.yearsToBuy,
      taxRate: v2State.taxRate,
      taxYear: v2State.taxYear,
      customCost: v2State.customCost
    }
  };
}

function transformV1ToV2(v1Raw) {
  if (!v1Raw || typeof v1Raw !== 'object' || Array.isArray(v1Raw)) {
    throw new Error('invalid-v1-object');
  }
  return sanitizeState(v1Raw, 2);
}

// Non-destructive v1 -> v2 migration that preserves corrupt or future-version v2 untouched.
function migrateStorageV1ToV2(storage) {
  let existingV2Raw = null;
  try { existingV2Raw = storage.getItem(STORAGE_KEY_V2); } catch { return { status: 'read-error', state: null }; }
  if (existingV2Raw !== null) {
    let parsedV2;
    try { parsedV2 = JSON.parse(existingV2Raw); } catch { return { status: 'corrupt-v2-preserved', state: null }; }
    if (typeof parsedV2?.schemaVersion === 'number' && parsedV2.schemaVersion > 2) {
      return { status: 'unsupported-future-schema-preserved', state: null };
    }
    if (isValidPersistedState(parsedV2, 2)) {
      return { status: 'already-v2', state: parsedV2 };
    }
    return { status: 'invalid-v2-preserved', state: null };
  }
  let rawV1 = null;
  try { rawV1 = storage.getItem(LEGACY_STORAGE_KEY); } catch { return { status: 'read-error', state: null }; }
  if (rawV1 === null) return { status: 'empty', state: null };
  let parsedV1;
  try { parsedV1 = JSON.parse(rawV1); } catch { return { status: 'invalid-v1-preserved', state: null }; }
  let candidate;
  try { candidate = transformV1ToV2(parsedV1); } catch { return { status: 'transform-failed-preserved', state: null }; }
  if (!isValidPersistedState(candidate, 2)) return { status: 'validation-failed-preserved', state: null };
  const serialized = JSON.stringify(candidate);
  try {
    if (storage.getItem(STORAGE_KEY_V2) !== null) return { status: 'concurrent-v2-preserved', state: null };
    storage.setItem(STORAGE_KEY_V2, serialized);
    const back = storage.getItem(STORAGE_KEY_V2);
    if (back !== serialized) return { status: 'readback-mismatch-preserved', state: null };
  } catch {
    return { status: 'write-error-preserved', state: null };
  }
  return { status: 'migrated', state: candidate };
}

function evalWithKit(rawInputs, taxYear, nowDate) {
  const rate = NI_RATES[taxYear === 2025 ? 2025 : 2026];
  return CALC_ENGINE.evaluate(
    {
      qualifyingYears: String(rawInputs.qualifyingYears ?? ''),
      yearsToBuy: String(rawInputs.yearsToBuy ?? ''),
      taxRate: String(rawInputs.taxRate ?? '0'),
      customCostPence: rawInputs.customCostPence === null || rawInputs.customCostPence === undefined ? '' : String(rawInputs.customCostPence)
    },
    { evaluationDate: rate.evaluationDate, now: nowDate || new Date() }
  );
}

function formatBreakdownFromKit(kitRes, s, rate) {
  const o = kitRes.snapshot.outputs;
  const fullWeeklyPence = BigInt(Math.round(rate.fullWeeklyPension * 100));
  const netPct = BigInt(100 - s.taxRate);
  const netAnnualNum = o.addedEffectiveYears * fullWeeklyPence * BigInt(rate.weeksPerYear) * netPct;
  const exactPaybackYears = o.hasPayback
    ? (Number(o.totalCostPence) * 3500) / Number(netAnnualNum)
    : Infinity;

  return {
    state: s,
    rate,
    ruleSetId: kitRes.snapshot.ruleSetId,
    evaluationDate: kitRes.snapshot.evaluationDate,
    reviewNotice: kitRes.snapshot.reviewNotice,
    costPerFullYear: Number(o.costPerFullYearPence) / 100,
    defaultCost: Number(o.defaultCostPence) / 100,
    totalCost: Number(o.totalCostPence) / 100,
    isCustomCost: Boolean(o.isCustomCost),
    effectiveBefore: Number(o.effectiveBefore),
    cappedAfter: Number(o.cappedAfter),
    effectiveAfter: Number(o.effectiveAfter),
    addedEffectiveYears: Number(o.addedEffectiveYears),
    wastedYears: Number(o.wastedYears),
    unlockedMinimum: Boolean(o.unlockedMinimum),
    belowMinimum: Boolean(o.belowMinimum),
    alreadyFull: Boolean(o.alreadyFull),
    weeklyBefore: Number(o.currentWeeklyPensionPence) / 100,
    annualBefore: Number(o.currentAnnualPensionPence) / 100,
    weeklyAfter: Number(o.weeklyPensionPence) / 100,
    annualAfter: Number(o.annualPensionPence) / 100,
    weeklyGrossGain: Number(o.weeklyGrossGainPence) / 100,
    annualGrossGain: Number(o.annualGrossGainPence) / 100,
    weeklyNetGain: Number(o.weeklyNetGainPence) / 100,
    annualNetGain: Number(o.annualNetGainPence) / 100,
    paybackYears: exactPaybackYears,
    paybackYearsRounded: o.hasPayback ? Number(o.paybackYearsHundredths) / 100 : Infinity,
    paybackMonths: o.hasPayback ? Number(o.paybackMonths) : Infinity,
    fullPct: Number(o.fullPensionBps) / 100,
    horizons: HORIZONS.map(years => ({
      years,
      netGain: Number(o[`horizon${years}NetPence`]) / 100
    })),
    penceOutputs: o
  };
}

function calculateBreakdown(input, options = {}) {
  const s = sanitizeState(input, 1);
  const rate = NI_RATES[s.taxYear] || NI_RATES[2026];
  const kitRes = evalWithKit(
    {
      qualifyingYears: s.currentYears,
      yearsToBuy: s.yearsToBuy,
      taxRate: s.taxRate,
      customCostPence: s.customCost !== null ? s.customCost.toFixed(2) : ''
    },
    s.taxYear,
    options.now
  );
  if (!kitRes.actionsAllowed) {
    throw new Error(`calculator-kit rejected sanitized state: ${kitRes.errorField}:${kitRes.reason}`);
  }
  return formatBreakdownFromKit(kitRes, s, rate);
}

function checkReviewDue(now = new Date()) {
  return CK.checkLawReviewDue(LAW_META, now);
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
  }, 1);
}

function buildHashState(state) {
  const s = sanitizeState(state, 1);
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
  if (!Number.isFinite(months) || months < 0) return 'No payback';
  if (months === 0) return 'Immediate';
  const yrs = Math.floor(months / 12);
  const mos = months % 12;
  if (yrs === 0) return mos + (mos === 1 ? ' mo' : ' mos');
  if (mos === 0) return yrs + (yrs === 1 ? ' yr' : ' yrs');
  return yrs + (yrs === 1 ? ' yr ' : ' yrs ') + mos + (mos === 1 ? ' mo' : ' mos');
}

async function copyWithSelection(text) {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return;
    }
  } catch { /* Fall back to hidden textarea copy below. */ }
  const field = document.createElement('textarea');
  const focus = document.activeElement;
  field.value = text;
  field.readOnly = true;
  field.style.cssText = 'position:fixed;top:0;left:0;opacity:0;pointer-events:none';
  try {
    (document.querySelector('dialog:modal') || document.body).append(field);
    field.focus({ preventScroll: true });
    field.select();
    if (!document.execCommand('copy')) throw new Error('Copy unavailable');
  } finally {
    field.remove();
    focus?.focus({ preventScroll: true });
  }
}

if (typeof document !== 'undefined') {
  const el = id => document.getElementById(id);
  const dialog = document.querySelector('dialog');
  const toast = el('toast');
  let toastTimer = 0;

  const FIELD_ERRORS = {
    qualifyingYears: {
      inputId: 'currentYears',
      errorId: 'currentYearsErr',
      message: 'Enter a whole number from 0 to 50 qualifying years.'
    },
    yearsToBuy: {
      inputId: 'yearsToBuy',
      errorId: 'yearsToBuyErr',
      message: 'Enter a whole number from 1 to 35 Class 3 years to buy.'
    },
    customCostPence: {
      inputId: 'customCost',
      errorId: 'customCostErr',
      message: 'Enter a valid amount between £0.00 and £100,000.00 (up to 2 decimal places).'
    }
  };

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

  const browserStorage = {
    getItem(k) { try { return localStorage.getItem(k); } catch { return null; } },
    setItem(k, v) { try { localStorage.setItem(k, v); } catch {} },
    removeItem(k) { try { localStorage.removeItem(k); } catch {} }
  };

  function loadSavedState() {
    const fromHash = parseHashState(location.hash);
    if (fromHash) return fromHash;
    const migrated = migrateStorageV1ToV2(browserStorage);
    if (migrated.state) return sanitizeState(migrated.state, 1);
    try {
      const rawV1 = localStorage.getItem(LEGACY_STORAGE_KEY);
      if (rawV1) return sanitizeState(JSON.parse(rawV1), 1);
    } catch {}
    return { ...DEFAULT_STATE };
  }

  function saveState(next) {
    const v2 = sanitizeState(next, 2);
    const proj = projectV2ToV1(v2);
    try { localStorage.setItem(STORAGE_KEY_V2, JSON.stringify(v2)); } catch {}
    if (proj.lossless && proj.v1State) {
      try { localStorage.setItem(LEGACY_STORAGE_KEY, JSON.stringify(proj.v1State)); } catch {}
    }
  }

  let state = loadSavedState();
  let drafts = { qualifyingYears: null, yearsToBuy: null, customCostPence: null };
  let activeErrorField = null;

  if (el('reloadApp')) {
    el('reloadApp').onclick = () => {
      try { localStorage.removeItem(STORAGE_KEY_V2); } catch {}
      try { localStorage.removeItem(LEGACY_STORAGE_KEY); } catch {}
      state = { ...DEFAULT_STATE };
      drafts = { qualifyingYears: null, yearsToBuy: null, customCostPence: null };
      const box = el('errorFallback');
      if (box) box.hidden = true;
      render();
      showToast('Inputs reset safely.');
    };
  }

  window.hasUnsavedEdits = () =>
    Boolean(activeErrorField) ||
    state.currentYears !== DEFAULT_STATE.currentYears ||
    state.yearsToBuy !== DEFAULT_STATE.yearsToBuy ||
    state.taxRate !== DEFAULT_STATE.taxRate ||
    state.taxYear !== DEFAULT_STATE.taxYear ||
    state.customCost !== null;

  function renderVersionAndText() {
    const verNode = el('version');
    if (verNode) {
      const rel = typeof RELEASE === 'string' ? RELEASE : 'v004';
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
    const review = checkReviewDue(new Date());
    const banner = el('lawReviewBanner');
    if (banner) banner.hidden = !review.due;
  }

  function clearFieldErrors() {
    for (const meta of Object.values(FIELD_ERRORS)) {
      const input = el(meta.inputId);
      const errNode = el(meta.errorId);
      if (input) {
        input.removeAttribute('aria-invalid');
        input.removeAttribute('aria-errormessage');
      }
      if (errNode) {
        errNode.hidden = true;
        errNode.textContent = '';
      }
    }
  }

  function syncControls(s, rate) {
    if (document.activeElement !== el('currentYears') && drafts.qualifyingYears === null) {
      el('currentYears').value = String(s.currentYears);
    }
    if (document.activeElement !== el('yearsToBuy') && drafts.yearsToBuy === null) {
      el('yearsToBuy').value = String(s.yearsToBuy);
    }
    el('yearsMinus').disabled = s.currentYears <= 0;
    el('yearsPlus').disabled = s.currentYears >= MAX_QUALIFYING_YEARS;
    el('buyMinus').disabled = s.yearsToBuy <= 1;
    el('buyPlus').disabled = s.yearsToBuy >= FULL_YEARS;

    el('tax0').setAttribute('aria-pressed', String(s.taxRate === 0));
    el('tax20').setAttribute('aria-pressed', String(s.taxRate === 20));
    el('tax40').setAttribute('aria-pressed', String(s.taxRate === 40));
    el('rate2026').setAttribute('aria-pressed', String(s.taxYear === 2026));
    el('rate2025').setAttribute('aria-pressed', String(s.taxYear === 2025));

    const stdCost = (s.yearsToBuy * rate.class3Weekly * rate.weeksPerYear);
    const costInput = el('customCost');
    costInput.placeholder = `Auto (${formatGBP(stdCost, 2)})`;
    if (document.activeElement !== costInput && drafts.customCostPence === null) {
      costInput.value = s.customCost !== null ? String(s.customCost) : '';
    }
  }

  function renderRetracted(errorField) {
    activeErrorField = errorField;
    clearFieldErrors();
    const meta = FIELD_ERRORS[errorField] || FIELD_ERRORS.yearsToBuy;
    const input = el(meta.inputId);
    const errNode = el(meta.errorId);
    if (input) {
      input.setAttribute('aria-invalid', 'true');
      input.setAttribute('aria-errormessage', meta.errorId);
    }
    if (errNode) {
      errNode.textContent = meta.message;
      errNode.hidden = false;
    }
    el('resultCard').classList.add('is-invalid');
    el('paybackOut').textContent = '—';
    el('paybackSub').textContent = 'Fix highlighted input to calculate';
    el('statusNote').hidden = true;
    el('statusNote').textContent = '';
    el('costOut').textContent = '—';
    el('costSub').textContent = 'Awaiting valid input';
    el('gainYearOut').textContent = '—';
    el('gainWeekOut').textContent = '—';
    el('profit20Out').textContent = '—';
    el('profit20Sub').textContent = '—';
    el('pensionOut').textContent = '—';
    el('meterBase').style.width = '0%';
    el('meterAdded').style.width = '0%';
    el('yearsProgress').textContent = '—';
    el('fullPensionPct').textContent = '—';
    el('horizonGrid').replaceChildren();
    el('share').disabled = true;
  }

  function render() {
    const rate = NI_RATES[state.taxYear] || NI_RATES[2026];
    const kitRes = evalWithKit(
      {
        qualifyingYears: drafts.qualifyingYears !== null ? drafts.qualifyingYears : state.currentYears,
        yearsToBuy: drafts.yearsToBuy !== null ? drafts.yearsToBuy : state.yearsToBuy,
        taxRate: state.taxRate,
        customCostPence: drafts.customCostPence !== null
          ? drafts.customCostPence
          : (state.customCost !== null ? state.customCost.toFixed(2) : '')
      },
      state.taxYear
    );

    syncControls(state, rate);

    if (!kitRes.actionsAllowed) {
      renderRetracted(kitRes.errorField || 'yearsToBuy');
      return;
    }

    activeErrorField = null;
    clearFieldErrors();
    el('resultCard').classList.remove('is-invalid');
    el('share').disabled = false;

    const calc = formatBreakdownFromKit(kitRes, state, rate);
    el('rateRuleBadge').textContent = `${calc.rate.label} Class 3 · 1/35th rule`;

    if (calc.annualNetGain <= 0) {
      el('paybackOut').textContent = calc.belowMinimum ? 'Under 10-yr min' : 'No gain (35 yrs)';
      el('paybackSub').textContent = calc.belowMinimum
        ? 'Needs at least 10 qualifying years to pay any new State Pension'
        : 'Already at the 35-year cap — extra years usually add £0';
    } else {
      el('paybackOut').textContent = formatPaybackDuration(calc.paybackMonths);
      const yrsExact = calc.paybackYearsRounded.toFixed(2);
      const taxText = calc.state.taxRate > 0 ? `after ${calc.state.taxRate}% tax` : 'gross (0% tax)';
      el('paybackSub').textContent = `${calc.paybackMonths} months (${yrsExact} yrs) ${taxText} to break even`;
    }

    const note = el('statusNote');
    if (calc.alreadyFull) {
      note.textContent = 'You already have 35 or more qualifying years. Buying extra years generally adds nothing unless you have pre-2016 contracting-out deductions (COPE).';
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
    const rawAfter = calc.state.currentYears + calc.state.yearsToBuy;
    el('yearsProgress').textContent = rawAfter > FULL_YEARS
      ? `${calc.state.currentYears} → ${rawAfter} yrs (capped at ${FULL_YEARS})`
      : `${calc.state.currentYears} → ${calc.cappedAfter} of ${FULL_YEARS} qualifying years`;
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
  }

  function commitState(next, syncHash = true) {
    state = sanitizeState(next, 1);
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
      ? `${formatPaybackDuration(calc.paybackMonths)} (${calc.paybackYearsRounded.toFixed(2)} yrs)`
      : (calc.belowMinimum ? 'no payout (<10 qualifying yrs)' : 'no added payout (at 35-yr cap)');
    const rawAfter = calc.state.currentYears + calc.state.yearsToBuy;
    const progressText = rawAfter > FULL_YEARS
      ? `${calc.state.currentYears}→${rawAfter} yrs (capped at ${FULL_YEARS})`
      : `${calc.state.currentYears}→${calc.cappedAfter}/${FULL_YEARS} yrs`;
    return `UK State Pension NI Top-Up (${calc.rate.label}): Buying ${calc.state.yearsToBuy} yr(s) from ${progressText} costs ${formatGBP(calc.totalCost, 2)}, adds +${formatGBP(calc.annualNetGain, 2)}/yr (${calc.state.taxRate}% tax) → breaks even in ${paybackText}. ${link}`;
  }

  function handleDraftInput(fieldKey, rawText, validCommitFn) {
    drafts[fieldKey] = rawText;
    const candidate = evalWithKit(
      {
        qualifyingYears: drafts.qualifyingYears !== null ? drafts.qualifyingYears : state.currentYears,
        yearsToBuy: drafts.yearsToBuy !== null ? drafts.yearsToBuy : state.yearsToBuy,
        taxRate: state.taxRate,
        customCostPence: drafts.customCostPence !== null
          ? drafts.customCostPence
          : (state.customCost !== null ? state.customCost.toFixed(2) : '')
      },
      state.taxYear
    );
    if (candidate.actionsAllowed) {
      validCommitFn(rawText);
    } else {
      render();
    }
  }

  el('yearsMinus').onclick = () => {
    drafts.qualifyingYears = null;
    commitState({ ...state, currentYears: state.currentYears - 1 });
  };
  el('yearsPlus').onclick = () => {
    drafts.qualifyingYears = null;
    commitState({ ...state, currentYears: state.currentYears + 1 });
  };
  el('buyMinus').onclick = () => {
    drafts.yearsToBuy = null;
    commitState({ ...state, yearsToBuy: state.yearsToBuy - 1 });
  };
  el('buyPlus').onclick = () => {
    drafts.yearsToBuy = null;
    commitState({ ...state, yearsToBuy: state.yearsToBuy + 1 });
  };

  el('currentYears').oninput = () => {
    const raw = el('currentYears').value.trim();
    handleDraftInput('qualifyingYears', raw, val => {
      drafts.qualifyingYears = null;
      commitState({ ...state, currentYears: Number(val) });
    });
  };
  el('currentYears').onblur = () => render();

  el('yearsToBuy').oninput = () => {
    const raw = el('yearsToBuy').value.trim();
    handleDraftInput('yearsToBuy', raw, val => {
      drafts.yearsToBuy = null;
      commitState({ ...state, yearsToBuy: Number(val) });
    });
  };
  el('yearsToBuy').onblur = () => render();

  el('tax0').onclick = () => commitState({ ...state, taxRate: 0 });
  el('tax20').onclick = () => commitState({ ...state, taxRate: 20 });
  el('tax40').onclick = () => commitState({ ...state, taxRate: 40 });
  el('rate2026').onclick = () => commitState({ ...state, taxYear: 2026 });
  el('rate2025').onclick = () => commitState({ ...state, taxYear: 2025 });

  el('customCost').oninput = () => {
    const raw = el('customCost').value.trim();
    handleDraftInput('customCostPence', raw, val => {
      drafts.customCostPence = null;
      const n = val === '' ? null : Number(val.replace(/,/g, ''));
      commitState({ ...state, customCost: n && n > 0 ? Math.round(n * 100) / 100 : null });
    });
  };
  el('customCost').onblur = () => render();

  el('share').onclick = async () => {
    if (activeErrorField) return;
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
    try {
      await copyWithSelection(text);
      showToast('Summary copied to clipboard.');
      return;
    } catch {}
    showToast('Summary ready in address bar link.');
  };

  el('reset').onclick = () => {
    const previous = { ...state };
    drafts = { qualifyingYears: null, yearsToBuy: null, customCostPence: null };
    commitState({ ...DEFAULT_STATE });
    showToast('Reset to defaults.', {
      durationMs: 4200,
      onUndo: () => {
        drafts = { qualifyingYears: null, yearsToBuy: null, customCostPence: null };
        commitState(previous);
      }
    });
  };

  el('help').onclick = () => dialog.showModal();

  const helpShareBtn = el('helpShareApp');
  if (helpShareBtn && !helpShareBtn.dataset.boundShareApp) {
    helpShareBtn.dataset.boundShareApp = '1';
    helpShareBtn.addEventListener('click', async () => {
      const u = (location.protocol === 'http:' || location.protocol === 'https:')
        ? (location.origin + location.pathname)
        : 'https://peterkuo.github.io/uk-state-pension-ni/';
      const title = document.title || 'UK State Pension NI Top-Up Calc';
      if (typeof navigator.share === 'function') {
        try {
          await navigator.share({ title, url: u });
          showToast('App link shared.');
          return;
        } catch (err) {
          if (err && err.name === 'AbortError') return;
        }
      }
      try {
        await copyWithSelection(u);
        showToast('App link copied.');
      } catch {
        showToast('App link ready.');
      }
    });
  }

  document.addEventListener('keydown', event => {
    if (event.key === '?' && !dialog.open && !['INPUT', 'TEXTAREA'].includes(document.activeElement?.tagName)) {
      dialog.showModal();
    }
  });
  window.addEventListener('hashchange', () => {
    const fromHash = parseHashState(location.hash);
    if (fromHash) {
      drafts = { qualifyingYears: null, yearsToBuy: null, customCostPence: null };
      commitState(fromHash, false);
    }
  });

  renderVersionAndText();
  render();
}

if (typeof module !== 'undefined') {
  module.exports = {
    LAW_META,
    NI_RATES,
    DEFAULT_STATE,
    LEGACY_STORAGE_KEY,
    STORAGE_KEY_V2,
    calculateBreakdown,
    checkReviewDue,
    parseHashState,
    buildHashState,
    formatPaybackDuration,
    isValidPersistedState,
    transformV1ToV2,
    projectV2ToV1,
    migrateStorageV1ToV2
  };
}
