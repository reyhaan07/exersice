/* Exercise library: search, filter, detail, edit, add custom exercises.
   Media slots are placeholders until you add your own verified demonstration link. */
(function () {
  'use strict';
  const WT = (window.WT = window.WT || {});
  WT.views = WT.views || {};
  const { esc } = WT;
  const icon = (n, c) => WT.ui.icon(n, c);

  let query = '', cat = 'All';

  function usedIn(id) {
    const days = [];
    const sch = WT.store.state.schedule;
    WT.WEEK_ORDER.forEach((d) => { if (sch[d].supersets.some((ss) => ss.items.some((i) => i.exId === id))) days.push(WT.DAY_NAMES[d]); });
    return days;
  }

  function isImageUrl(u) { return /\.(png|jpe?g|gif|webp|avif)(\?.*)?$/i.test(u); }

  function mediaHtml(ex) {
    if (ex.mediaUrl) {
      return '<div class="media has-media">' +
        (isImageUrl(ex.mediaUrl) ? '<img src="' + esc(ex.mediaUrl) + '" alt="Demonstration of ' + esc(ex.name) + '" loading="lazy" referrerpolicy="no-referrer">' : icon('link')) +
        '<a class="btn ghost sm" href="' + esc(ex.mediaUrl) + '" target="_blank" rel="noopener noreferrer">Open your demonstration ' + icon('chevR') + '</a></div>';
    }
    return '<div class="media placeholder" role="img" aria-label="No demonstration added">' + icon('image') +
      '<p><b>Demo placeholder</b><br><span class="small muted">Add a link to a verified video or image demonstration with “Edit”.</span></p></div>';
  }

  function listHtml() {
    const exs = WT.store.state.exercises;
    const q = query.trim().toLowerCase();
    const items = Object.keys(exs).map((k) => exs[k])
      .filter((e) => cat === 'All' || e.category === cat)
      .filter((e) => !q || [e.name, e.description].concat(e.primary, e.secondary, e.equipment).join(' ').toLowerCase().includes(q))
      .sort((a, b) => a.name.localeCompare(b.name));
    if (!items.length) return WT.ui.emptyState('No exercises match your search.');
    return '<div class="lib-grid">' + items.map((e) =>
      '<a class="card lib-card" href="#/library/' + esc(e.id) + '"><div class="lib-top"><span class="chip">' + esc(e.category) + '</span>' + (e.custom ? '<span class="chip">Custom</span>' : '') + (e.safety ? '<span class="chip st-missed" title="Has safety notes">' + icon('alert') + 'Safety</span>' : '') + '</div>' +
      '<h3>' + esc(e.name) + '</h3><p class="small muted">' + esc(e.primary.join(', ')) + '</p></a>').join('') + '</div>';
  }

  function renderList(main) {
    const cats = ['All'].concat(WT.EXERCISE_CATEGORIES, Array.from(new Set(Object.values(WT.store.state.exercises).map((e) => e.category))).filter((c) => !WT.EXERCISE_CATEGORIES.includes(c)));
    main.innerHTML = '<div class="page">' +
      '<div class="lib-tools"><div class="field grow"><label for="lib-q" class="sr-only">Search exercises</label><input id="lib-q" type="search" placeholder="Search by name, muscle or equipment" value="' + esc(query) + '"></div>' +
      '<button class="btn primary sm" data-add-ex>' + icon('plus') + 'Add exercise</button></div>' +
      '<div class="filter-row" role="group" aria-label="Filter by category">' + cats.map((c) => '<button class="chip-btn' + (c === cat ? ' active' : '') + '" data-cat="' + esc(c) + '" aria-pressed="' + (c === cat) + '">' + esc(c) + '</button>').join('') + '</div>' +
      '<div id="lib-list">' + listHtml() + '</div></div>';
    const list = main.querySelector('#lib-list');
    main.querySelector('#lib-q').addEventListener('input', (e) => { query = e.target.value; list.innerHTML = listHtml(); });
    main.addEventListener('click', (e) => {
      const c = e.target.closest('[data-cat]');
      if (c) {
        cat = c.dataset.cat;
        main.querySelectorAll('[data-cat]').forEach((b) => { b.classList.toggle('active', b === c); b.setAttribute('aria-pressed', String(b === c)); });
        list.innerHTML = listHtml();
      }
      if (e.target.closest('[data-add-ex]')) editDialog(null);
    });
  }

  function renderDetail(main, id) {
    const ex = WT.store.state.exercises[id];
    if (!ex) { main.innerHTML = '<div class="page">' + WT.ui.emptyState('Exercise not found.', '<a class="btn primary" href="#/library">Back to library</a>') + '</div>'; return; }
    const days = usedIn(id);
    const list = (arr, ordered) => arr.length ? '<' + (ordered ? 'ol class="steps"' : 'ul class="bullets"') + '>' + arr.map((x) => '<li>' + esc(x) + '</li>').join('') + '</' + (ordered ? 'ol' : 'ul') + '>' : '<p class="muted small">Not added yet.</p>';
    main.innerHTML = '<div class="page">' +
      '<div class="page-head"><a class="btn ghost sm" href="#/library">' + icon('chevL') + 'Library</a><div class="btn-row">' +
      '<button class="btn ghost sm" data-edit>' + icon('edit') + 'Edit</button>' + (ex.custom ? '<button class="btn ghost sm danger-text" data-del>' + icon('trash') + 'Delete</button>' : '') + '</div></div>' +
      '<section class="card"><p class="eyebrow">' + esc(ex.category) + (ex.custom ? ' · Custom' : '') + '</p><h2>' + esc(ex.name) + '</h2>' +
      (ex.description ? '<p class="muted">' + esc(ex.description) + '</p>' : '') +
      mediaHtml(ex) +
      (ex.safety ? '<div class="callout danger">' + icon('alert') + '<span>' + esc(ex.safety) + '</span></div>' : '') +
      '<dl class="kv"><div><dt>Primary muscles</dt><dd>' + esc(ex.primary.join(', ') || '—') + '</dd></div>' +
      '<div><dt>Secondary muscles</dt><dd>' + esc(ex.secondary.join(', ') || '—') + '</dd></div>' +
      '<div><dt>Equipment</dt><dd>' + esc(ex.equipment.join(', ') || '—') + '</dd></div>' +
      '<div><dt>In your plan</dt><dd>' + esc(days.join(', ') || 'Not scheduled') + '</dd></div></dl></section>' +
      '<div class="grid-2"><section class="card"><h3>Instructions</h3>' + list(ex.instructions, true) + '</section>' +
      '<section class="card"><h3>Technique cues</h3>' + list(ex.technique) + '<h3>Common mistakes</h3>' + list(ex.mistakes) + '</section></div>' +
      '<div class="grid-2"><section class="card"><h3>Easier variation</h3><p>' + esc(ex.easier || '—') + '</p></section>' +
      '<section class="card"><h3>Harder variation</h3><p>' + esc(ex.harder || '—') + '</p></section></div></div>';
    main.querySelector('[data-edit]').addEventListener('click', () => editDialog(id));
    const del = main.querySelector('[data-del]');
    if (del) del.addEventListener('click', async () => {
      if (days.length) { WT.ui.toast('Remove it from ' + days.join(', ') + ' in the Weekly Plan first.', 'error'); return; }
      if (!(await WT.ui.confirmDialog({ title: 'Delete ' + ex.name + '?', message: 'The exercise is removed from the library. Past workout records that used it are kept.', confirmText: 'Delete', danger: true }))) return;
      WT.store.update((s) => { delete s.exercises[id]; });
      location.hash = '#/library';
    });
  }

  function editDialog(id) {
    const ex = id ? WT.store.state.exercises[id] : { name: '', category: 'Arms', description: '', primary: [], secondary: [], equipment: [], instructions: [], technique: [], mistakes: [], easier: '', harder: '', safety: '', loadable: false, mediaUrl: '', flexArea: '' };
    const lines = (a) => esc((a || []).join('\n'));
    WT.ui.modal({
      title: id ? 'Edit ' + ex.name : 'Add exercise',
      wide: true,
      content: '<form data-ex-form novalidate>' +
        '<div class="row2"><div class="field"><label for="e-name">Name</label><input id="e-name" maxlength="120" value="' + esc(ex.name) + '" required></div>' +
        '<div class="field"><label for="e-cat">Category</label><select id="e-cat">' + WT.EXERCISE_CATEGORIES.map((c) => '<option ' + (ex.category === c ? 'selected' : '') + '>' + c + '</option>').join('') + '</select></div></div>' +
        '<div class="field"><label for="e-desc">Short description</label><input id="e-desc" maxlength="300" value="' + esc(ex.description) + '"></div>' +
        '<div class="row2"><div class="field"><label for="e-pri">Primary muscles (one per line)</label><textarea id="e-pri" rows="2">' + lines(ex.primary) + '</textarea></div>' +
        '<div class="field"><label for="e-sec">Secondary muscles (one per line)</label><textarea id="e-sec" rows="2">' + lines(ex.secondary) + '</textarea></div></div>' +
        '<div class="field"><label for="e-eq">Equipment (one per line)</label><textarea id="e-eq" rows="2">' + lines(ex.equipment) + '</textarea></div>' +
        '<div class="field"><label for="e-ins">Instructions (one step per line)</label><textarea id="e-ins" rows="4">' + lines(ex.instructions) + '</textarea></div>' +
        '<div class="row2"><div class="field"><label for="e-tech">Technique cues (one per line)</label><textarea id="e-tech" rows="3">' + lines(ex.technique) + '</textarea></div>' +
        '<div class="field"><label for="e-mis">Common mistakes (one per line)</label><textarea id="e-mis" rows="3">' + lines(ex.mistakes) + '</textarea></div></div>' +
        '<div class="row2"><div class="field"><label for="e-easy">Easier variation</label><input id="e-easy" maxlength="300" value="' + esc(ex.easier) + '"></div>' +
        '<div class="field"><label for="e-hard">Harder variation</label><input id="e-hard" maxlength="300" value="' + esc(ex.harder) + '"></div></div>' +
        '<div class="field"><label for="e-safe">Safety note (optional)</label><textarea id="e-safe" rows="2" maxlength="800">' + esc(ex.safety) + '</textarea></div>' +
        '<div class="field"><label for="e-url">Demonstration link (optional)</label><input id="e-url" type="url" inputmode="url" value="' + esc(ex.mediaUrl) + '" placeholder="https://… (a video or image you have checked)"></div>' +
        '<label class="switch"><input type="checkbox" id="e-load" ' + (ex.loadable ? 'checked' : '') + '><span class="track"></span><span>Uses backpack / water-bottle load (shows a weight field when logging)</span></label>' +
        '<div class="modal-actions"><button type="button" class="btn ghost" data-close>Cancel</button><button class="btn primary" type="submit">Save</button></div></form>',
      onMount(root, close) {
        root.querySelector('[data-ex-form]').addEventListener('submit', (e) => {
          e.preventDefault();
          const v = (s) => root.querySelector(s).value.trim();
          const arr = (s) => root.querySelector(s).value.split('\n').map((x) => x.trim()).filter(Boolean).slice(0, 30);
          const nameIn = root.querySelector('#e-name'), urlIn = root.querySelector('#e-url');
          let bad = 0;
          if (!v('#e-name')) { WT.setFieldError(nameIn, 'Name is required.'); bad++; } else WT.setFieldError(nameIn, '');
          if (v('#e-url') && !WT.isHttpUrl(v('#e-url'))) { WT.setFieldError(urlIn, 'Enter a full link starting with https://'); bad++; } else WT.setFieldError(urlIn, '');
          if (bad) return;
          const newId = id || (v('#e-name').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 30) || 'exercise') + '-' + Date.now().toString(36);
          WT.store.update((s) => {
            s.exercises[newId] = Object.assign({}, s.exercises[newId] || { id: newId, custom: true, flexArea: '' }, {
              id: newId, name: v('#e-name').slice(0, 120), category: v('#e-cat'), description: v('#e-desc').slice(0, 300),
              primary: arr('#e-pri'), secondary: arr('#e-sec'), equipment: arr('#e-eq'),
              instructions: arr('#e-ins'), technique: arr('#e-tech'), mistakes: arr('#e-mis'),
              easier: v('#e-easy').slice(0, 300), harder: v('#e-hard').slice(0, 300), safety: v('#e-safe').slice(0, 800),
              mediaUrl: v('#e-url'), loadable: root.querySelector('#e-load').checked
            });
          });
          close();
          WT.ui.toast('Exercise saved.', 'good');
          if (id) WT.app.rerender(); else location.hash = '#/library/' + newId;
        });
      }
    });
  }

  WT.views.library = {
    title: (p) => (p.id && WT.store.state.exercises[p.id] ? WT.store.state.exercises[p.id].name : 'Exercise Library'),
    render(main, params) { if (params.id) renderDetail(main, params.id); else renderList(main); }
  };
})();
