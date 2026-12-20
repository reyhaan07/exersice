/* Shared helpers: DOM, escaping, dates, numbers, units, validation.
   Classic script (no modules) so the app also runs from file:// */
(function () {
  'use strict';
  const WT = (window.WT = window.WT || {});

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

  /** Escape any user/stored text before putting it in innerHTML. */
  function esc(value) {
    if (value === null || value === undefined) return '';
    return String(value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function uid(prefix = 'id') {
    return prefix + '_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  }

  const clone = (o) => JSON.parse(JSON.stringify(o));
  const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, n));
  const round1 = (n) => Math.round(n * 10) / 10;

  function debounce(fn, ms) {
    let t;
    return function (...args) {
      clearTimeout(t);
      t = setTimeout(() => fn.apply(this, args), ms);
    };
  }

  /* ---------- Dates (always local time, stored as YYYY-MM-DD) ---------- */
  const DAY_KEYS = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];
  const WEEK_ORDER = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'];
  const DAY_NAMES = {
    mon: 'Monday', tue: 'Tuesday', wed: 'Wednesday', thu: 'Thursday',
    fri: 'Friday', sat: 'Saturday', sun: 'Sunday'
  };

  function pad(n) { return String(n).padStart(2, '0'); }
  function toISO(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function isISODate(s) {
    if (typeof s !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
    const d = parseISO(s);
    return !isNaN(d) && toISO(d) === s;
  }
  function parseISO(s) {
    const [y, m, d] = String(s).split('-').map(Number);
    return new Date(y, m - 1, d, 12, 0, 0); // midday avoids DST edge cases
  }
  function today() { return toISO(new Date()); }
  function addDays(iso, n) { const d = parseISO(iso); d.setDate(d.getDate() + n); return toISO(d); }
  function daysBetween(a, b) { return Math.round((parseISO(b) - parseISO(a)) / 86400000); }
  function dayKeyOf(iso) { return DAY_KEYS[parseISO(iso).getDay()]; }
  function mondayOf(iso) {
    const d = parseISO(iso);
    const offset = (d.getDay() + 6) % 7; // Monday = 0
    d.setDate(d.getDate() - offset);
    return toISO(d);
  }
  function fmtDate(iso, opts) {
    if (!iso) return '';
    return parseISO(iso).toLocaleDateString(undefined, opts || { weekday: 'short', day: 'numeric', month: 'short' });
  }
  function fmtTime(ts) {
    if (!ts) return '';
    return new Date(ts).toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' });
  }
  function relTime(ts) {
    if (!ts) return '';
    const mins = Math.round((Date.now() - ts) / 60000);
    if (mins < 1) return 'just now';
    if (mins < 60) return mins + ' min ago';
    const h = Math.floor(mins / 60);
    if (h < 24) return h + ' h ' + (mins % 60) + ' min ago';
    return Math.floor(h / 24) + ' d ago';
  }
  function fmtSeconds(sec) {
    sec = Math.max(0, Math.round(sec));
    const m = Math.floor(sec / 60), s = sec % 60;
    return m + ':' + pad(s);
  }

  /* ---------- Ranges like "10–12" ---------- */
  const RANGE_RE = /^\s*(\d{1,4})\s*(?:[-–—]|to)\s*(\d{1,4})\s*$|^\s*(\d{1,4})\s*$/;
  function parseRange(text) {
    const m = RANGE_RE.exec(String(text || ''));
    if (!m) return null;
    if (m[3] !== undefined) { const n = +m[3]; return { lo: n, hi: n }; }
    const lo = +m[1], hi = +m[2];
    return lo <= hi ? { lo, hi } : null;
  }
  function normaliseRange(text) {
    const r = parseRange(text);
    if (!r) return null;
    return r.lo === r.hi ? String(r.lo) : r.lo + '–' + r.hi;
  }

  /* ---------- Number validation ---------- */
  /**
   * Validate a raw input string. Empty is allowed unless required.
   * Returns { ok, value (number|null), error }.
   */
  function validateNumber(raw, { min = -Infinity, max = Infinity, integer = false, required = false, label = 'Value' } = {}) {
    const s = String(raw === null || raw === undefined ? '' : raw).trim().replace(',', '.');
    if (s === '') return required ? { ok: false, value: null, error: label + ' is required.' } : { ok: true, value: null };
    if (!/^-?\d*(\.\d+)?$/.test(s) || s === '-' || s === '.') return { ok: false, value: null, error: label + ' must be a number.' };
    const n = Number(s);
    if (!isFinite(n)) return { ok: false, value: null, error: label + ' must be a number.' };
    if (integer && !Number.isInteger(n)) return { ok: false, value: null, error: label + ' must be a whole number.' };
    if (n < min || n > max) return { ok: false, value: null, error: label + ' must be between ' + min + ' and ' + max + '.' };
    return { ok: true, value: n };
  }

  function isHttpUrl(s) {
    try { const u = new URL(s); return u.protocol === 'https:' || u.protocol === 'http:'; } catch (e) { return false; }
  }

  /** Mark an input invalid/valid and show the message in its .field-error sibling. */
  function setFieldError(input, msg) {
    if (!input) return;
    const wrap = input.closest('.field') || input.parentElement;
    let err = wrap && wrap.querySelector('.field-error');
    if (msg) {
      input.classList.add('invalid');
      input.setAttribute('aria-invalid', 'true');
      if (wrap && !err) { err = document.createElement('div'); err.className = 'field-error'; wrap.appendChild(err); }
      if (err) err.textContent = msg;
    } else {
      input.classList.remove('invalid');
      input.removeAttribute('aria-invalid');
      if (err) err.textContent = '';
    }
  }

  /* ---------- Units (stored canonically: kg and cm) ---------- */
  const KG_PER_LB = 0.45359237, CM_PER_IN = 2.54;
  function weightUnit() { return (WT.store && WT.store.state.settings.weightUnit) || 'kg'; }
  function lengthUnit() { return (WT.store && WT.store.state.settings.lengthUnit) || 'cm'; }
  function kgToDisplay(kg) { if (kg === null || kg === undefined) return null; return round1(weightUnit() === 'lb' ? kg / KG_PER_LB : kg); }
  function displayToKg(v) { if (v === null || v === undefined) return null; return weightUnit() === 'lb' ? v * KG_PER_LB : v; }
  function cmToDisplay(cm) { if (cm === null || cm === undefined) return null; return round1(lengthUnit() === 'in' ? cm / CM_PER_IN : cm); }
  function displayToCm(v) { if (v === null || v === undefined) return null; return lengthUnit() === 'in' ? v * CM_PER_IN : v; }
  /** Range limits converted into the display unit, for validation messages. */
  function weightLimits(minKg, maxKg) { return weightUnit() === 'lb' ? { min: round1(minKg / KG_PER_LB), max: round1(maxKg / KG_PER_LB) } : { min: minKg, max: maxKg }; }
  function lengthLimits(minCm, maxCm) { return lengthUnit() === 'in' ? { min: round1(minCm / CM_PER_IN), max: round1(maxCm / CM_PER_IN) } : { min: minCm, max: maxCm }; }

  function plural(n, word, pluralWord) { return n + ' ' + (n === 1 ? word : (pluralWord || word + 's')); }

  Object.assign(WT, {
    $, $$, esc, uid, clone, clamp, round1, debounce, plural,
    DAY_KEYS, WEEK_ORDER, DAY_NAMES,
    toISO, isISODate, parseISO, today, addDays, daysBetween, dayKeyOf, mondayOf,
    fmtDate, fmtTime, relTime, fmtSeconds,
    parseRange, normaliseRange, validateNumber, isHttpUrl, setFieldError,
    weightUnit, lengthUnit, kgToDisplay, displayToKg, cmToDisplay, displayToCm, weightLimits, lengthLimits
  });
})();
