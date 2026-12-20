/* App shell: navigation, hash router, onboarding, service worker. */
(function () {
  'use strict';
  const WT = (window.WT = window.WT || {});
  const icon = (n, c) => WT.ui.icon(n, c);

  const NAV = [
    { id: 'dashboard', href: '#/dashboard', label: 'Dashboard', short: 'Home', icon: 'home' },
    { id: 'today', href: '#/today', label: "Today's Workout", short: 'Today', icon: 'today' },
    { id: 'plan', href: '#/plan', label: 'Weekly Plan', short: 'Plan', icon: 'plan' },
    { id: 'progress', href: '#/progress', label: 'Progress', short: 'Progress', icon: 'progress' },
    { id: 'library', href: '#/library', label: 'Exercise Library', short: 'Library', icon: 'library' },
    { id: 'flexibility', href: '#/flexibility', label: 'Flexibility', short: 'Flex', icon: 'flex' },
    { id: 'settings', href: '#/settings', label: 'Settings', short: 'Settings', icon: 'settings' }
  ];

  const ROUTES = [
    { re: /^\/?(?:dashboard)?$/, view: 'dashboard', nav: 'dashboard' },
    { re: /^\/today$/, view: 'workout', nav: 'today', params: () => ({ date: WT.today() }) },
    { re: /^\/workout\/(\d{4}-\d{2}-\d{2})$/, view: 'workout', nav: 'today', params: (m) => ({ date: m[1] }) },
    { re: /^\/plan(?:\/week\/(\d{1,3}))?$/, view: 'plan', nav: 'plan', params: (m) => ({ week: m[1] ? +m[1] : null }) },
    { re: /^\/plan\/edit\/(mon|tue|wed|thu|fri|sat|sun)$/, view: 'planEdit', nav: 'plan', params: (m) => ({ day: m[1] }) },
    { re: /^\/progress(?:\/(overview|strength|body|punching))?$/, view: 'progress', nav: 'progress', params: (m) => ({ tab: m[1] || 'overview' }) },
    { re: /^\/library(?:\/([\w-]+))?$/, view: 'library', nav: 'library', params: (m) => ({ id: m[1] || null }) },
    { re: /^\/flexibility$/, view: 'flexibility', nav: 'flexibility' },
    { re: /^\/settings$/, view: 'settings', nav: 'settings' }
  ];

  let current = null; // { key, route, params }
  let renderedDay = WT.today();

  function buildNav() {
    const links = (cls) => NAV.map((n) =>
      '<a href="' + n.href + '" class="' + cls + '" data-nav="' + n.id + '">' + icon(n.icon) + '<span class="nav-long">' + WT.esc(n.label) + '</span><span class="nav-short">' + WT.esc(n.short) + '</span></a>'
    ).join('');
    document.getElementById('sidenav-links').innerHTML = links('nav-link');
    document.getElementById('bottomnav').innerHTML = links('tab-link');
  }

  function parseHash() {
    const path = decodeURIComponent((location.hash || '').replace(/^#/, '')) || '/dashboard';
    for (const r of ROUTES) {
      const m = r.re.exec(path);
      if (m) return { route: r, params: r.params ? r.params(m) : {}, key: path };
    }
    return null;
  }

  function setActiveNav(navId) {
    WT.$$('[data-nav]').forEach((a) => {
      const on = a.dataset.nav === navId;
      a.classList.toggle('active', on);
      if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });
  }

  /** Render the current route. keepScroll = re-render in place (data changed). */
  function render(keepScroll) {
    const match = parseHash();
    if (!match) { location.replace('#/dashboard'); return; }
    const view = WT.views[match.route.view];
    const main = document.getElementById('main');
    const scrollY = window.scrollY;
    const routeChanged = !current || current.key !== match.key;
    current = match;
    renderedDay = WT.today();
    WT.ui.closeModal();
    // A fresh host element per render, so event listeners never pile up.
    main.innerHTML = '';
    const host = document.createElement('div');
    host.className = 'view';
    main.appendChild(host);
    view.render(host, match.params);
    const title = typeof view.title === 'function' ? view.title(match.params) : view.title;
    document.getElementById('page-title').textContent = title;
    document.title = title + ' · Workout Tracker';
    setActiveNav(match.route.nav);
    if (routeChanged && !keepScroll) { window.scrollTo(0, 0); main.focus({ preventScroll: true }); }
    else window.scrollTo(0, scrollY);
  }

  function applyAccent() {
    document.documentElement.dataset.accent = WT.store.state.settings.accent || 'lime';
  }

  function showBanner(html, cls) {
    const b = document.getElementById('banner');
    const el = document.createElement('div');
    el.className = 'banner ' + (cls || '');
    el.innerHTML = html;
    b.appendChild(el);
    return el;
  }

  /* ---------- First-run onboarding ---------- */
  function onboarding() {
    const thisMon = WT.mondayOf(WT.today());
    const nextMon = WT.addDays(thisMon, 7);
    WT.ui.modal({
      title: 'Welcome — set up your programme',
      content:
        '<p class="muted">This tracker runs your 7-day home programme: three supersets per strength day, a punching and conditioning day and a recovery day. ' +
        'Everything is saved on this device only.</p>' +
        '<div class="field"><label>When does Week 1 (the re-entry week) start?</label>' +
        '<div class="radio-list">' +
          '<label class="radio"><input type="radio" name="start" value="' + thisMon + '" checked> This week — Monday ' + WT.esc(WT.fmtDate(thisMon, { day: 'numeric', month: 'long' })) + '</label>' +
          '<label class="radio"><input type="radio" name="start" value="' + nextMon + '"> Next week — Monday ' + WT.esc(WT.fmtDate(nextMon, { day: 'numeric', month: 'long' })) + '</label>' +
          '<label class="radio"><input type="radio" name="start" value="custom"> Pick a date</label>' +
        '</div><input type="date" id="ob-date" hidden></div>' +
        '<div class="row2"><div class="field"><label for="ob-wu">Weight unit</label><select id="ob-wu"><option value="kg">Kilograms (kg)</option><option value="lb">Pounds (lb)</option></select></div>' +
        '<div class="field"><label for="ob-lu">Measurement unit</label><select id="ob-lu"><option value="cm">Centimetres</option><option value="in">Inches</option></select></div></div>' +
        '<div class="callout warn small">' + icon('alert') + '<div>Weeks 1–2 are a re-entry phase: lower rep ranges, light backpack, no training to failure. Never train through joint pain.</div></div>' +
        '<div class="modal-actions"><button class="btn primary" data-ob-save>Start tracking</button></div>',
      onMount(root, close) {
        const date = root.querySelector('#ob-date');
        root.querySelectorAll('input[name=start]').forEach((r) => r.addEventListener('change', () => { date.hidden = r.value !== 'custom' || !r.checked; }));
        root.querySelector('[data-ob-save]').addEventListener('click', () => {
          const sel = root.querySelector('input[name=start]:checked').value;
          let start = sel;
          if (sel === 'custom') {
            if (!WT.isISODate(date.value)) { WT.setFieldError(date, 'Choose a valid date.'); return; }
            start = date.value;
          }
          WT.store.update((s) => {
            s.settings.startDate = start;
            s.settings.weightUnit = root.querySelector('#ob-wu').value;
            s.settings.lengthUnit = root.querySelector('#ob-lu').value;
            s.settings.onboarded = true;
          });
          close();
          render(true);
          WT.ui.toast('Programme set. Week 1 starts ' + WT.fmtDate(WT.mondayOf(start)) + '.', 'good');
        });
      },
      onClose() {
        if (!WT.store.state.settings.onboarded) WT.store.update((s) => { s.settings.onboarded = true; });
      }
    });
  }

  /* ---------- Service worker (offline + install on phone) ---------- */
  function registerSW() {
    if (!('serviceWorker' in navigator) || !/^https?:$/.test(location.protocol)) return;
    let updateRequested = false, reloaded = false;
    navigator.serviceWorker.register('sw.js').then((reg) => {
      const prompt = (worker) => {
        const el = showBanner('<span>A new version of the app is ready.</span> <button class="btn sm primary">Update</button>', 'info');
        el.querySelector('button').addEventListener('click', () => { updateRequested = true; worker.postMessage('skipWaiting'); });
      };
      if (reg.waiting && navigator.serviceWorker.controller) prompt(reg.waiting);
      reg.addEventListener('updatefound', () => {
        const w = reg.installing;
        if (!w) return;
        w.addEventListener('statechange', () => { if (w.state === 'installed' && navigator.serviceWorker.controller) prompt(w); });
      });
    }).catch(() => { /* offline support unavailable; app still works */ });
    // Reload only when the user asked for an update — never on the first install,
    // which would interrupt whatever they are typing.
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (updateRequested && !reloaded) { reloaded = true; location.reload(); }
    });
  }

  function init() {
    buildNav();
    applyAccent();
    WT.timer.init();
    if (!WT.store.storageOk) showBanner(icon('alert') + '<span>Storage is unavailable in this browser mode (e.g. private browsing). Your data will not be saved.</span>', 'danger');
    if (WT._loadWarning) showBanner(icon('alert') + '<span>' + WT.esc(WT._loadWarning) + '</span>', 'warn');

    WT.store.on((meta) => {
      if (meta.type === 'replace' || meta.type === 'external') {
        applyAccent(); render(true);
        if (meta.type === 'replace' && !WT.store.state.settings.onboarded) onboarding();
      }
      if (meta.type === 'settings') applyAccent();
    });
    window.addEventListener('hashchange', () => render(false));
    // Roll over to the new day if the app stays open past midnight.
    const dayCheck = () => {
      if (WT.today() !== renderedDay && current && ['dashboard', 'workout'].includes(current.route.view) && !document.querySelector('.modal-backdrop')) render(true);
    };
    document.addEventListener('visibilitychange', () => { if (!document.hidden) dayCheck(); });
    setInterval(dayCheck, 60000);

    render(false);
    if (!WT.store.state.settings.onboarded) onboarding();
    registerSW();
  }

  WT.app = { render, rerender: () => render(true), showBanner, applyAccent };
  WT.views = WT.views || {};
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
