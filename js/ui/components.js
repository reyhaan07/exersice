/* Reusable UI building blocks: toast, modal, confirm, progress ring, icons, empty states. */
(function () {
  'use strict';
  const WT = (window.WT = window.WT || {});
  const esc = WT.esc;

  /* ---------- Icons (inline SVG, stroke = currentColor) ---------- */
  const P = {
    home: '<path d="M3 11l9-7 9 7"/><path d="M5 10v10h14V10"/>',
    today: '<path d="M6.5 6.5l11 11"/><path d="M3 9l3-3"/><path d="M18 21l3-3"/><path d="M4.5 10.5l6-6"/><path d="M13.5 19.5l6-6"/>',
    plan: '<rect x="3" y="4" width="18" height="17" rx="2"/><path d="M3 9h18M8 2v4M16 2v4"/>',
    progress: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
    library: '<path d="M4 4h5v16H4zM10 4h5v16h-5z"/><path d="M16 5l4-1 2 15-4 1z"/>',
    flex: '<circle cx="12" cy="4.5" r="2"/><path d="M12 7v6l-4 7M12 13l4 7M5 10l7-2 7 2"/>',
    settings: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 00.3 1.8l.1.1a2 2 0 11-2.8 2.8l-.1-.1a1.7 1.7 0 00-1.8-.3 1.7 1.7 0 00-1 1.5V21a2 2 0 01-4 0v-.1a1.7 1.7 0 00-1.1-1.5 1.7 1.7 0 00-1.8.3l-.1.1a2 2 0 11-2.8-2.8l.1-.1a1.7 1.7 0 00.3-1.8 1.7 1.7 0 00-1.5-1H3a2 2 0 010-4h.1a1.7 1.7 0 001.5-1.1 1.7 1.7 0 00-.3-1.8l-.1-.1a2 2 0 112.8-2.8l.1.1a1.7 1.7 0 001.8.3H9a1.7 1.7 0 001-1.5V3a2 2 0 014 0v.1a1.7 1.7 0 001 1.5 1.7 1.7 0 001.8-.3l.1-.1a2 2 0 112.8 2.8l-.1.1a1.7 1.7 0 00-.3 1.8V9a1.7 1.7 0 001.5 1H21a2 2 0 010 4h-.1a1.7 1.7 0 00-1.5 1z"/>',
    timer: '<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2 2M9 2h6"/>',
    play: '<path d="M7 4l13 8-13 8z"/>',
    pause: '<path d="M7 4h3v16H7zM14 4h3v16h-3z"/>',
    reset: '<path d="M3 12a9 9 0 109-9 9.7 9.7 0 00-6.7 2.8L3 8"/><path d="M3 3v5h5"/>',
    check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
    x: '<path d="M6 6l12 12M18 6L6 18"/>',
    chevL: '<path d="M15 5l-7 7 7 7"/>',
    chevR: '<path d="M9 5l7 7-7 7"/>',
    chevD: '<path d="M5 9l7 7 7-7"/>',
    up: '<path d="M12 19V5M5 12l7-7 7 7"/>',
    down: '<path d="M12 5v14M5 12l7 7 7-7"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    minus: '<path d="M5 12h14"/>',
    edit: '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13 7l4 4"/>',
    trash: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>',
    alert: '<path d="M12 3l10 18H2z"/><path d="M12 10v5M12 18v.5"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/>',
    flame: '<path d="M12 22c4 0 7-3 7-7 0-5-5-7-5-12-3 2-5 5-5 8-1-1-2-2-2-4-2 2-2 5-2 8 0 4 3 7 7 7z"/>',
    heart: '<path d="M12 20s-7-4.4-7-10a4 4 0 017-2.6A4 4 0 0119 10c0 5.6-7 10-7 10z"/>',
    download: '<path d="M12 4v12M6 10l6 6 6-6M4 20h16"/>',
    upload: '<path d="M12 20V8M6 14l6-6 6 6M4 4h16"/>',
    share: '<path d="M12 3v13M7 8l5-5 5 5M5 13v7h14v-7"/>',
    image: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="M21 17l-5-5-9 8"/>',
    glove: '<path d="M7 10V7a5 5 0 0110 0v6a6 6 0 01-6 6H9a4 4 0 01-4-4v-2a3 3 0 013-3h4"/>',
    ruler: '<path d="M3 17L17 3l4 4L7 21z"/><path d="M7 13l2 2M10 10l2 2M13 7l2 2"/>',
    link: '<path d="M10 14a4 4 0 005.7 0l3-3a4 4 0 00-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 00-5.7 0l-3 3a4 4 0 005.7 5.7l1-1"/>'
  };
  function icon(name, cls) {
    return '<svg class="ic ' + (cls || '') + '" viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' + (P[name] || '') + '</svg>';
  }

  /* ---------- Toast ---------- */
  function toast(message, type) {
    let host = document.getElementById('toasts');
    if (!host) { host = document.createElement('div'); host.id = 'toasts'; host.setAttribute('role', 'status'); host.setAttribute('aria-live', 'polite'); document.body.appendChild(host); }
    // Keep at most two toasts on screen so they never cover the page.
    const live = host.querySelectorAll('.toast:not(.leaving)');
    for (let i = 0; i < live.length - 1; i++) { live[i].classList.add('leaving'); live[i].remove(); }
    const el = document.createElement('div');
    el.className = 'toast ' + (type || '');
    el.textContent = message;
    host.appendChild(el);
    requestAnimationFrame(() => el.classList.add('show'));
    setTimeout(() => { el.classList.add('leaving'); el.classList.remove('show'); setTimeout(() => el.remove(), 300); }, type === 'error' ? 5000 : 2600);
  }

  /* ---------- Modal ---------- */
  let openModalEl = null, lastFocus = null;
  /**
   * Open a modal. `content` is an HTML string (caller escapes data).
   * onMount(root, close) lets the caller wire events. Returns close().
   */
  function modal({ title, content, onMount, wide, onClose }) {
    closeModal();
    lastFocus = document.activeElement;
    const wrap = document.createElement('div');
    wrap.className = 'modal-backdrop';
    wrap.innerHTML =
      '<div class="modal ' + (wide ? 'wide' : '') + '" role="dialog" aria-modal="true" aria-labelledby="modal-title">' +
        '<div class="modal-head"><h2 id="modal-title">' + esc(title) + '</h2>' +
        '<button class="icon-btn" data-close aria-label="Close">' + icon('x') + '</button></div>' +
        '<div class="modal-body">' + content + '</div>' +
      '</div>';
    document.body.appendChild(wrap);
    document.body.classList.add('no-scroll');
    openModalEl = wrap;
    const close = () => {
      if (openModalEl !== wrap) return;
      wrap.classList.remove('show');
      openModalEl = null;
      document.body.classList.remove('no-scroll');
      setTimeout(() => wrap.remove(), 200);
      if (lastFocus && lastFocus.focus) try { lastFocus.focus(); } catch (e) { /* ignore */ }
      if (onClose) onClose();
    };
    wrap._close = close;
    wrap.addEventListener('click', (e) => { if (e.target === wrap || e.target.closest('[data-close]')) close(); });
    requestAnimationFrame(() => wrap.classList.add('show'));
    if (onMount) onMount(wrap.querySelector('.modal'), close);
    const first = wrap.querySelector('input, select, textarea, button:not([data-close])');
    if (first && window.matchMedia('(pointer: fine)').matches) first.focus();
    return close;
  }
  function closeModal() { if (openModalEl && openModalEl._close) openModalEl._close(); }
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && openModalEl) closeModal(); });

  /**
   * Confirmation dialog. With requireText the user must type that word.
   * Resolves true/false.
   */
  function confirmDialog({ title, message, confirmText, danger, requireText }) {
    return new Promise((resolve) => {
      let answered = false;
      const done = (v) => { if (!answered) { answered = true; resolve(v); } };
      modal({
        title: title || 'Are you sure?',
        content:
          '<p class="muted">' + esc(message || '') + '</p>' +
          (requireText ? '<div class="field"><label for="confirm-text">Type <b>' + esc(requireText) + '</b> to confirm</label><input id="confirm-text" autocomplete="off" autocapitalize="characters"></div>' : '') +
          '<div class="modal-actions"><button class="btn ghost" data-close>Cancel</button>' +
          '<button class="btn ' + (danger ? 'danger' : 'primary') + '" data-ok ' + (requireText ? 'disabled' : '') + '>' + esc(confirmText || 'Confirm') + '</button></div>',
        onMount(root, close) {
          const ok = root.querySelector('[data-ok]');
          const input = root.querySelector('#confirm-text');
          if (input) input.addEventListener('input', () => { ok.disabled = input.value.trim().toUpperCase() !== requireText.toUpperCase(); });
          ok.addEventListener('click', () => { done(true); close(); });
        },
        onClose() { done(false); }
      });
    });
  }

  /* ---------- Progress ring ---------- */
  function ring(pct, size, label, sub) {
    size = size || 120;
    const stroke = size > 90 ? 10 : 7;
    const r = (size - stroke) / 2, c = 2 * Math.PI * r;
    const off = c * (1 - Math.max(0, Math.min(100, pct)) / 100);
    return '<div class="ring" style="width:' + size + 'px;height:' + size + 'px" role="img" aria-label="' + esc((label || pct + '%') + (sub ? ' ' + sub : '')) + '">' +
      '<svg viewBox="0 0 ' + size + ' ' + size + '"><circle class="ring-track" cx="' + size / 2 + '" cy="' + size / 2 + '" r="' + r + '" stroke-width="' + stroke + '"/>' +
      '<circle class="ring-fill" cx="' + size / 2 + '" cy="' + size / 2 + '" r="' + r + '" stroke-width="' + stroke + '" stroke-dasharray="' + c + '" stroke-dashoffset="' + off + '" transform="rotate(-90 ' + size / 2 + ' ' + size / 2 + ')"/></svg>' +
      '<div class="ring-label"><b>' + esc(label === undefined ? pct + '%' : label) + '</b>' + (sub ? '<span>' + esc(sub) + '</span>' : '') + '</div></div>';
  }

  function bar(pct) {
    return '<div class="bar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + pct + '"><span style="width:' + Math.max(0, Math.min(100, pct)) + '%"></span></div>';
  }

  function emptyState(text, actionHtml) {
    return '<div class="empty">' + icon('info') + '<p>' + esc(text) + '</p>' + (actionHtml || '') + '</div>';
  }

  function statusChip(status) {
    const label = WT.model.STATUS_LABEL[status] || status;
    return '<span class="chip st-' + esc(status) + '">' + esc(label) + '</span>';
  }

  /** Segmented tabs: [{id,label}], returns HTML; selection handled by caller via data-tab. */
  function tabs(items, active, name) {
    return '<div class="tabs" role="tablist" aria-label="' + esc(name || 'Sections') + '">' + items.map((t) =>
      '<button role="tab" class="tab ' + (t.id === active ? 'active' : '') + '" aria-selected="' + (t.id === active) + '" data-tab="' + esc(t.id) + '">' + esc(t.label) + '</button>'
    ).join('') + '</div>';
  }

  /** Trigger a file download; returns false if the browser blocked it. */
  function downloadText(filename, text, mime) {
    try {
      const blob = new Blob([text], { type: mime || 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url; a.download = filename; a.rel = 'noopener';
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 4000);
      return true;
    } catch (e) { return false; }
  }

  WT.ui = { icon, toast, modal, closeModal, confirmDialog, ring, bar, emptyState, statusChip, tabs, downloadText };
})();
