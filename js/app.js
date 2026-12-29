/* =========================================================================
   Pulse — interface : navigation, éditeurs, visualisation, pages,
   réglages (thème clair/sombre), badges, mots magiques
   ========================================================================= */
(function () {
  'use strict';
  const { LEVELS, LESSONS, EXERCISES, GEAR, GEAR_CATS, KITS, PRESETS, CHEATSHEET, H, BADGES, GLOSSARY, LEVEL_KIDS } = window.Content;
  const view = document.getElementById('view');
  const ANDROID = window.PulseAndroid || null; // pont fourni par l'appli Android

  /* ---------- utilitaires ---------- */
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
  const el = (html) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
  const badge = (lvl) => `<span class="badge" style="--c:${LEVELS[lvl].color}">${LEVELS[lvl].icon} ${LEVELS[lvl].label}</span>`;
  const euro = (n) => (n === 0 ? 'Gratuit' : n.toLocaleString('fr-FR') + ' €');

  const store = {
    get(k, d) {
      try {
        const v = localStorage.getItem('pulse:' + k); if (!v) return d;
        const x = JSON.parse(v);
        // une valeur abîmée (mauvais type) ne doit pas casser l'appli
        if (d !== undefined && d !== null && (x === null || Array.isArray(d) !== Array.isArray(x) || typeof x !== typeof d)) return d;
        return x;
      } catch (e) { return d; }
    },
    set(k, v) { try { localStorage.setItem('pulse:' + k, JSON.stringify(v)); return true; } catch (e) { return false; } },
    clear() { try { Object.keys(localStorage).filter((k) => k.startsWith('pulse:')).forEach((k) => localStorage.removeItem(k)); } catch (e) { /* */ } },
  };
  const doneSet = (k) => new Set(store.get(k, []));
  const markDone = (k, id) => { const s = doneSet(k); s.add(id); store.set(k, [...s]); checkBadges(); };

  const isTouch = window.matchMedia('(pointer: coarse)').matches;
  document.body.classList.toggle('touch', isTouch);

  let toastTimer;
  function toast(msg) {
    const t = $('#toast');
    t.textContent = msg; t.classList.add('show');
    clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove('show'), 2800);
  }

  // Confettis : une petite gerbe qui jaillit de la carte (badge, « Bravo »), sans pleuvoir sur tout l'écran
  function confetti(from) {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const colors = ['#a78bfa', '#22d3ee', '#f472b6', '#34d399', '#fbbf24'];
    const r = from && from.getBoundingClientRect ? from.getBoundingClientRect() : null;
    const x0 = r ? r.left + r.width / 2 : innerWidth / 2, y0 = r ? r.top + 10 : innerHeight - 140;
    const spread = r ? Math.min(r.width / 2, 200) : 160;
    for (let i = 0; i < 28; i++) {
      const c = document.createElement('div');
      c.className = 'confetti';
      c.style.left = (x0 + (Math.random() - 0.5) * spread) + 'px';
      c.style.top = y0 + 'px';
      c.style.setProperty('--dx', ((Math.random() - 0.5) * 160).toFixed(0) + 'px');
      c.style.setProperty('--dy', (-60 - Math.random() * 110).toFixed(0) + 'px');
      c.style.background = colors[i % colors.length];
      c.style.animationDuration = 0.9 + Math.random() * 0.6 + 's';
      document.body.appendChild(c);
      setTimeout(() => c.remove(), 1800);
    }
  }

  /* ---------- réglages ---------- */
  const AV = window.PulseAvatars; // nos propres personnages (js/avatars.js)
  const settings = Object.assign({ theme: 'auto', size: 'normal', volume: 0.7, name: '', avatar: 'bip', toolsMode: 'progress', autoUpdate: 'on' }, store.get('settings', {}));
  settings.avatar = AV.fix(settings.avatar); // ancien avatar émoticône → personnage Pulse
  function applySettings() {
    const root = document.documentElement;
    if (settings.theme === 'auto') root.removeAttribute('data-theme'); else root.setAttribute('data-theme', settings.theme);
    root.setAttribute('data-size', settings.size);
    root.style.setProperty('--code-zoom', settings.codeZoom || 1);
    window.Pulse.setVolume(settings.volume);
    const dark = settings.theme === 'dark' || (settings.theme === 'auto' && !window.matchMedia('(prefers-color-scheme: light)').matches);
    const meta = $('meta[name="theme-color"]'); if (meta) meta.content = dark ? '#0b0b14' : '#f7f6fc';
    if (ANDROID && ANDROID.setDarkBars) { try { ANDROID.setDarkBars(dark); } catch (e) { /* ancienne appli */ } }
    readThemeColors();
  }
  function saveSettings() { store.set('settings', settings); applySettings(); }
  window.matchMedia('(prefers-color-scheme: light)').addEventListener('change', applySettings);

  /* ---------- statistiques et badges ---------- */
  const stats = Object.assign({ plays: 0, fixes: 0, maxTracks: 0, presets: [], recordings: 0, themeChanged: 0, noHelpWins: 0 }, store.get('stats', {}));
  if (!Array.isArray(stats.presets)) stats.presets = [];
  function bump(k, n = 1) { stats[k] = (stats[k] || 0) + n; store.set('stats', stats); checkBadges(); }
  function gotBadges() { return store.get('badges', {}); }
  const badgeQueue = [];
  function checkBadges() {
    const got = gotBadges();
    const st = { lessons: doneSet('lessons'), exercises: doneSet('exercises'), stats };
    let changed = false;
    for (const b of BADGES) {
      if (got[b.id]) continue;
      let ok = false; try { ok = b.check(st); } catch (e) { /* */ }
      if (ok) { got[b.id] = new Date().toISOString().slice(0, 10); changed = true; badgeQueue.push(b); }
    }
    if (changed) { store.set('badges', got); updateStarCount(); showNextBadge(); }
  }
  function updateStarCount() {
    const n = Object.keys(gotBadges()).length;
    const t = window.Content.BADGES.length;
    const s = $('#star-count'); if (s) { s.innerHTML = `<span aria-hidden="true">🏅</span><span>${n}<small>/${t}</small></span>`; s.setAttribute('aria-label', `Mes badges : ${n} sur ${t}`); }
  }
  // Nouveau badge : une carte qui glisse en bas de l'écran, sans bloquer le jeu
  let badgeShowing = false;
  let closeBadge = null; // ferme la carte « Nouveau badge » affichée (s'il y en a une)
  function showNextBadge() {
    if (badgeShowing || !badgeQueue.length) return;
    const b = badgeQueue.shift();
    badgeShowing = true;
    const pop = el(`<a class="badge-pop" href="#badges" role="status" style="--c:${b.color}">
        <span class="medal-icon" aria-hidden="true">${b.icon}</span>
        <span><span class="eyebrow">Nouveau badge !</span><strong>${esc(b.title)}</strong><span class="muted">${esc(b.desc)}</span></span>
        <button class="btn-icon" aria-label="Fermer">✕</button></a>`);
    let gone = false;
    const close = () => { if (gone) return; gone = true; closeBadge = null; pop.classList.add('out'); document.body.classList.remove('badge-on'); setTimeout(() => { pop.remove(); badgeShowing = false; showNextBadge(); }, 300); };
    $('button', pop).addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); close(); });
    pop.addEventListener('click', close);
    document.body.appendChild(pop);
    document.body.classList.add('badge-on');
    closeBadge = close;
    confetti(pop);
    setTimeout(close, 4500);
  }

  /* ---------- fenêtres (réglages, confirmation) ---------- */
  function openSheet(inner, label) {
    const back = el(`<div class="sheet-back" role="dialog" aria-modal="true" aria-label="${esc(label)}"><div class="sheet">${inner}</div></div>`);
    const trigger = document.activeElement;
    const close = () => {
      document.removeEventListener('keydown', onKey);
      if (!back.isConnected) return;
      const restore = back.contains(document.activeElement) || document.activeElement === document.body;
      back.remove();
      if (restore && trigger && trigger.isConnected) trigger.focus();
    };
    const onKey = (e) => {
      const sheets = $$('.sheet-back');
      if (sheets[sheets.length - 1] !== back) return;
      if (e.key === 'Escape') { close(); return; }
      if (e.key !== 'Tab') return;
      const controls = $$('button, input, select, textarea, a[href], [tabindex]', back)
        .filter(n => n.tabIndex >= 0 && !n.disabled && n.getClientRects().length);
      const first = controls[0], last = controls[controls.length - 1];
      if (first && (!back.contains(document.activeElement) ||
          document.activeElement === (e.shiftKey ? first : last))) {
        e.preventDefault();
        (e.shiftKey ? last : first).focus();
      }
    };
    back.addEventListener('click', (e) => { if (e.target === back || e.target.closest('[data-close]')) close(); });
    document.addEventListener('keydown', onKey);
    document.body.appendChild(back);
    back.close = close;
    const cancel = $('[data-close]', back);
    if (cancel) cancel.focus({ preventScroll: true });
    return back;
  }
  function confirmSheet(title, text, yes, onYes) {
    const s = openSheet(`<h2>${title}</h2><p>${text}</p>
      <div style="display:flex;gap:10px;justify-content:flex-end;flex-wrap:wrap;margin-top:20px">
        <button class="btn" data-close>Non, annuler</button><button class="btn btn-primary" data-yes>${yes}</button></div>`, title);
    $('[data-yes]', s).addEventListener('click', () => { s.close(); onYes(); });
  }

  function openSettings() {
    const seg = (key, opts) => `<div class="seg" data-key="${key}">${opts.map(([v, l]) => `<button data-v="${v}" class="${settings[key] === v ? 'on' : ''}">${l}</button>`).join('')}</div>`;
    const s = openSheet(`
      <h2>⚙️ Réglages <button class="btn-icon" data-close aria-label="Fermer">✕</button></h2>
      <div class="row"><span class="label">Ton avatar</span>
        <div class="avatars">${AV.list.map((a) => `<button data-av="${a.id}" class="${settings.avatar === a.id ? 'on' : ''}" aria-label="${esc(a.name)}" title="${esc(a.name)}">${AV.svg(a.id)}</button>`).join('')}</div>
        <p class="muted av-name" style="margin:6px 0 0;font-size:.92rem">${esc(AV.name(settings.avatar))}</p></div>
      <div class="row"><label for="set-name">Ton surnom</label>
        <input id="set-name" class="text-input" maxlength="20" placeholder="Ex : DJ Pixel" value="${esc(settings.name)}" autocomplete="off">
        <small class="muted">Il reste sur cet appareil, il n'est envoyé nulle part.</small></div>
      <div class="row"><span class="label">Couleurs</span>${seg('theme', [['auto', '🌗 Auto'], ['light', '☀️ Clair'], ['dark', '🌙 Sombre']])}</div>
      <div class="row"><span class="label">Taille du texte</span>${seg('size', [['normal', 'Normal'], ['grand', 'Grand texte']])}</div>
      <div class="row"><span class="label">Les outils du code</span>${seg('toolsMode', [['progress', 'Au fil des leçons'], ['all', 'Tous tout de suite']])}
        <small class="muted">« Au fil des leçons » : chaque leçon fait découvrir un nouvel outil.</small></div>
      <div class="row"><label for="set-vol">🔊 Volume</label><input id="set-vol" type="range" min="0" max="1" step="0.05" value="${settings.volume}"></div>
      <div class="row"><span class="label">Version ${esc(installedVersion())}</span>
        <div class="upd-btns"><button class="btn btn-sm" id="set-news">✨ Nouveautés</button>
        ${canCheckUpdates() ? '<button class="btn btn-sm" id="set-check">🔄 Chercher une mise à jour</button>' : ''}</div>
        ${canCheckUpdates() ? `<div style="margin-top:12px"><span class="label" style="font-weight:600">Chercher tout seul une fois par semaine</span>${seg('autoUpdate', [['on', 'Oui'], ['off', 'Non']])}</div>` : ''}
        <small class="muted">${canCheckUpdates() ? 'Pulse lit juste un petit fichier sur GitHub pour connaître le dernier numéro de version. Rien n\'est envoyé sur toi.' : (ANDROID ? 'Google Play met Pulse à jour tout seul.' : 'Sur le site, tu as toujours la dernière version.')}</small></div>
      <div class="row"><span class="label">Recommencer</span>
        <button class="btn btn-danger" id="set-reset">🗑️ Effacer ma progression et mes badges</button></div>
      <div class="row"><a href="#materiel" data-close>🎛️ Choisir son matériel</a> · <a href="#apropos" data-close>À propos et confidentialité</a></div>`, 'Réglages');
    $$('.seg', s).forEach((g) => g.addEventListener('click', (e) => {
      const b = e.target.closest('button'); if (!b) return;
      settings[g.dataset.key] = b.dataset.v; saveSettings();
      $$('button', g).forEach((x) => x.classList.toggle('on', x === b));
      if (g.dataset.key === 'theme') bump('themeChanged');
      if (g.dataset.key === 'toolsMode') { s.close(); router(); toast(b.dataset.v === 'all' ? 'Tous les outils sont là !' : 'Les outils arriveront au fil des leçons.'); }
    }));
    $('#set-news', s).addEventListener('click', () => { s.close(); showNews(CHANGELOG); });
    if ($('#set-check', s)) $('#set-check', s).addEventListener('click', () => { s.close(); checkUpdate(true); });
    $('.avatars', s).addEventListener('click', (e) => {
      const b = e.target.closest('button'); if (!b) return;
      settings.avatar = b.dataset.av; saveSettings(); updateProfileBits();
      $('.av-name', s).textContent = AV.name(b.dataset.av);
      $$('.avatars button', s).forEach((x) => x.classList.toggle('on', x === b));
    });
    $('#set-name', s).addEventListener('input', (e) => { settings.name = e.target.value.trim(); saveSettings(); updateProfileBits(); });
    $('#set-vol', s).addEventListener('input', (e) => { settings.volume = +e.target.value; saveSettings(); });
    $('#set-reset', s).addEventListener('click', () => {
      s.close();
      confirmSheet('Tout effacer ?', 'Tes leçons terminées, tes défis réussis et tes badges seront effacés. Ça ne peut pas être annulé.', 'Oui, tout effacer', () => {
        const keep = { ...settings };
        unsavedStudio = null; store.clear(); store.set('settings', keep);
        Object.keys(stats).forEach((k) => { stats[k] = Array.isArray(stats[k]) ? [] : 0; });
        updateStarCount(); toast('Tout est effacé. C\'est reparti !'); router();
      });
    });
  }
  function updateProfileBits() { $$('[data-avatar]').forEach((n) => { n.innerHTML = AV.svg(settings.avatar); }); }

  /* ---------- coloration syntaxique ---------- */
  const TOKEN_RE = /(\/\/.*$)|("(?:[^"\\\n]|\\.)*"?|'(?:[^'\\\n]|\\.)*'?)|(\b\d+(?:\.\d+)?\b)|([A-Za-z_]\w*)(?=\s*\()/gm;
  // Texte "..." : chaque mot reçoit sa position dans le code (data-o) pour pouvoir s'allumer quand il joue
  const symHtml = (t) => esc(t).replace(/([\[\]~*!@,]|&lt;|&gt;)/g, '<span class="hl-sym">$1</span>');
  function strHtml(str, base) {
    let out = '', last = 0, w;
    const re = /[A-Za-z0-9#.\-_:]+/g;
    while ((w = re.exec(str))) {
      out += symHtml(str.slice(last, w.index)) + `<span class="w" data-o="${base + w.index}">${esc(w[0])}</span>`;
      last = w.index + w[0].length;
    }
    return out + symHtml(str.slice(last));
  }

  function highlight(code) {
    let out = '', last = 0, m;
    TOKEN_RE.lastIndex = 0;
    while ((m = TOKEN_RE.exec(code))) {
      if (m[0] === '') { TOKEN_RE.lastIndex++; continue; }
      out += esc(code.slice(last, m.index));
      if (m[1]) out += `<span class="hl-com">${esc(m[1])}</span>`;
      else if (m[2]) out += `<span class="hl-str">${strHtml(m[2], m.index)}</span>`;
      else if (m[3]) out += `<span class="hl-num">${m[3]}</span>`;
      else if (m[4]) out += `<span class="${code[m.index - 1] === '.' ? 'hl-fn hl-meth' : 'hl-fn'}">${esc(m[4])}</span>`;
      last = m.index + m[0].length;
    }
    return out + esc(code.slice(last)) + '\n';
  }

  /* ---------- éditeur jouable ---------- */
  let activeEditor = null;
  let playbackEpoch = 0;
  function queuePlay(ed, run, delay) {
    const epoch = playbackEpoch;
    return setTimeout(() => {
      if (epoch === playbackEpoch && ed.root.isConnected) run();
    }, delay);
  }
  const KEY_SYMBOLS = ['"', '~', '*2', '*4', '*8', '[', ']', '<', '>', ',', '.', '(', ')'];
  const KEY_DRUMS = ['bd', 'sd', 'hh', 'oh', 'cp', 'rim', 'lt', 'cb'];
  const KEY_NOTES = ['c3', 'd3', 'e3', 'f3', 'g3', 'a3', 'b3', 'c4'];
  // Boutons rapides, rangés par catégories : on écrit sans le clavier du téléphone
  const KEY_LOOPS = [
    ['🥁 Batterie de base', '// Batterie de base\ns("bd hh sd hh")'],
    ['🎸 Rock', '// Rock\ns("bd ~ bd sd, hh*8")'],
    ['🎤 Hip-hop', '// Hip-hop\ns("bd ~ ~ bd sd ~ bd ~, hh*8").gain(0.9)'],
    ['⚡ Techno', '// Techno\ns("bd*4, ~ hh ~ hh, ~ cp")'],
    ['🏠 House', '// House\ns("bd*4, ~ oh ~ oh, ~ cp ~ cp")'],
    ['💃 Disco', '// Disco\ns("bd*4, hh*8, ~ sd ~ sd, ~ ~ ~ oh")'],
    ['🌴 Reggaeton', '// Reggaeton\ns("bd ~ ~ bd ~ ~ bd ~, ~ ~ ~ sd ~ ~ sd ~")'],
    ['🥁 Toms africains', '// Toms\ns("lt ~ mt lt ~ ht mt ~, ~ cb ~ cb")'],
    ['🔊 Basse', '// Basse\nnote("c2 c2 eb2 g1").wave("saw").cutoff(600)'],
    ['🦖 Grosse basse', '// Grosse basse\nnote("c1*8").wave("square").cutoff("<300 600 900 1500>")'],
    ['🌀 Arpège', '// Arpège\nnote("c4 e4 g4 c5 g4 e4").fast(2).wave("tri").delay(0.4)'],
    ['🎹 Accords', '// Accords\nnote("<[c3,e3,g3] [a2,c3,e3] [f2,a2,c3] [g2,b2,d3]>").wave("supersaw").gain(0.5)'],
    ['🎶 Mélodie', '// Mélodie\nnote("c4 d4 e4 g4 e4 d4 <c4 a4> ~").wave("tri")'],
    ['🌊 Nappe douce', '// Nappe douce\nnote("<c4 a3 f3 g3>").slow(2).wave("sine").attack(0.5).release(2)'],
    ['🚀 Trance', '// Trance\ns("bd*4, ~ oh ~ oh")\nnote("<a2 f2 c3 g2>*8").wave("supersaw").cutoff(1200).gain(0.5)'],
  ];
  // petit nom en français sous chaque bouton de code
  const KEY_FR = {
    bd: 'grosse caisse', sd: 'caisse claire', hh: 'charleston', oh: 'charleston ouvert', cp: 'clap', rim: 'clic', lt: 'tom grave',
    mt: 'tom moyen', ht: 'tom aigu', cb: 'cloche', cr: 'cymbale', '~': 'silence',
    c2: 'do très grave', g2: 'sol très grave', c3: 'do', d3: 'ré', e3: 'mi', f3: 'fa', g3: 'sol', a3: 'la', b3: 'si', c4: 'do du milieu', d4: 'ré aigu', e4: 'mi aigu', f4: 'fa aigu', g4: 'sol aigu', 'f#3': 'fa dièse', eb3: 'mi bémol', bb3: 'si bémol',
    '.fast(2)': 'plus vite', '.slow(2)': 'plus lent', '.gain(0.5)': 'moins fort', '.delay(0.5)': 'écho', '.pan("-1 1")': 'gauche-droite',
    '.wave("saw")': 'son qui gratte', '.wave("sine")': 'son tout doux', '.cutoff(800)': 'plus sourd', '.speed(1.5)': 'plus aigu',
    '.transpose(12)': 'une octave plus haut', '.attack(0.3)': 'arrive doucement', '.release(1)': 'traîne longtemps',
    's("")': 'ligne de batterie', 'note("")': 'ligne de notes', 'bpm(120)': 'vitesse', '// ': 'petite note pour toi',
    '"': 'guillemet', '*2': 'répéter 2 fois', '*4': 'répéter 4 fois', '*8': 'répéter 8 fois', '[': 'grouper', ']': 'fin du groupe', '<': 'alterner', '>': "fin d'alterner", ',': 'en même temps', '.': 'ajoute un effet', '(': 'ouvrir', ')': 'fermer',
  };
  const KEY_CATS = [
    { id: 'sym', icon: '🔣', name: 'Signes', keys: KEY_SYMBOLS.map((k) => (k === '~' ? { t: k, word: 1 } : { t: k })) },
    { id: 'snd', icon: '🥁', name: 'Sons', keys: [...KEY_DRUMS, 'mt', 'ht', 'cr', '~'].map((k) => ({ t: k, word: 1, cls: 'snd' })) },
    { id: 'note', icon: '🎵', name: 'Notes', keys: ['c2', 'g2', ...KEY_NOTES, 'd4', 'e4', 'f4', 'g4', 'f#3', 'eb3', 'bb3', '~'].map((k) => ({ t: k, word: 1, cls: 'snd' })) },
    { id: 'fx', icon: '✨', name: 'Effets', keys: ['.fast(2)', '.slow(2)', '.gain(0.5)', '.delay(0.5)', '.pan("-1 1")', '.wave("saw")', '.wave("sine")', '.cutoff(800)', '.speed(1.5)', '.transpose(12)', '.attack(0.3)', '.release(1)']
      .map((k) => ({ t: k, meth: 1, cls: 'fx' })) },
    { id: 'line', icon: '🧱', name: 'Lignes', keys: ['s("")', 'note("")', 'bpm(120)', '// ']
      .map((k) => ({ t: k, line: 1, cls: 'fx' })) },
    { id: 'loop', icon: '🔁', name: 'Boucles', keys: KEY_LOOPS.map(([l, c]) => ({ t: c, label: l, line: 1, cls: 'loop' })) },
    { id: 'move', icon: '✋', name: 'Bouger', keys: [
      { act: 'left', label: '◀', aria: 'Curseur à gauche' }, { act: 'right', label: '▶', aria: 'Curseur à droite' },
      { act: 'up', label: '▲', aria: 'Ligne du dessus' }, { act: 'down', label: '▼', aria: 'Ligne du dessous' },
      { act: 'enter', label: '⏎', aria: 'Nouvelle ligne' }, { act: 'back', label: '⌫', aria: 'Effacer' },
      { act: 'undo', label: '↶ Annuler' }, { act: 'redo', label: '↷ Refaire' },
      { act: 'dup', label: '⧉ Copier la ligne' }, { act: 'del', label: '🗑 Effacer la ligne' },
    ].map((k) => Object.assign({ cls: 'act' }, k)) },
  ];
  const ZOOMS = [0.8, 0.9, 1, 1.15, 1.3, 1.5, 1.75, 2];

  /* ---------- Les outils arrivent au fil des leçons ---------- */
  // leçon → outils qu'elle fait découvrir (la 1re leçon : seulement ▶ Jouer et ■ Stop)
  const TOOL_UNLOCK = {
    'premier-son': ['snd', 'cursor', 'reset'],
    sequences: ['sym', 'record'],
    subdivisions: ['zoom'],
    melodies: ['note', 'line'],
    pistes: ['loop', 'move', 'tempo'],
    alternance: ['stage'],
    tempo: ['fx'],
    effets: ['mixer'],
  };
  const TOOL_INFO = {
    snd: ['Sons', 'des boutons pour écrire les sons de batterie'], cursor: ['Curseur', 'avancer, reculer, effacer et annuler'],
    reset: ['Recommencer', 'revenir au code du début'], sym: ['Signes', 'les signes du code : guillemets, ~, *, crochets…'],
    record: ['Enregistrer', 'garder ta musique dans un fichier (au Studio)'], zoom: ['Loupe', 'grossir ou rapetisser le code'],
    note: ['Notes', 'do, ré, mi… à toucher'], line: ['Lignes', 'une nouvelle ligne de batterie ou de notes'],
    loop: ['Boucles', '15 boucles toutes prêtes'], move: ['Bouger', 'monter, descendre, copier une ligne'],
    stage: ['Mode scène', 'le code en grand avec des images qui dansent (au Studio)'], fx: ['Effets', 'plus vite, plus lent, écho…'],
    tempo: ['Vitesse', 'le curseur de vitesse du Studio'], mixer: ['Table de mixage', 'régler chaque piste (au Studio)'],
  };
  const ALL_TOOLS = Object.keys(TOOL_INFO);
  const unlockedUpTo = (idx) => new Set(LESSONS.slice(0, idx + 1).flatMap((l) => TOOL_UNLOCK[l.id] || []));
  // jusqu'où le joueur est allé : la plus loin des leçons ouvertes ou finies
  function reachIdx() {
    const done = doneSet('lessons');
    let r = Math.max(-1, store.get('reach', -1));
    LESSONS.forEach((l, i) => { if (done.has(l.id) && i > r) r = i; });
    return r;
  }
  function myTools() { return settings.toolsMode === 'all' ? new Set(ALL_TOOLS) : unlockedUpTo(Math.max(reachIdx(), 1)); }
  const lessonOfTool = (t) => LESSONS.find((l) => (TOOL_UNLOCK[l.id] || []).includes(t));

  function createEditor(code, opts = {}) {
    const tools = opts.tools || new Set(ALL_TOOLS);
    const cats = KEY_CATS.filter((c) => tools.has(c.id));
    const root = el(`
      <div class="editor">
        <div class="ed-bar">
          <button class="ed-play" title="Jouer / mettre à jour">▶ Jouer</button>
          <button class="ed-stop" title="Arrêter" aria-label="Stop">■ <span class="lbl">Stop</span></button>
          ${tools.has('reset') ? '<button class="ed-reset" title="Revenir au code du début" aria-label="Revenir au code du début">↺</button>' : ''}
          <span class="ed-hint only-keyboard"><span class="kbd">Ctrl</span>+<span class="kbd">Entrée</span> jouer · <span class="kbd">Ctrl</span>+<span class="kbd">.</span> stop</span>
          ${tools.has('zoom') ? `<span class="ed-zoom"><button class="ed-zm" title="Loupe : change la taille du code" aria-label="Loupe : change la taille du code">🔍<small>Taille</small></button></span>` : ''}
        </div>
        <div class="ed-body"><pre aria-hidden="true"></pre><textarea rows="1" maxlength="${window.Pulse.limits.code}" spellcheck="false" autocapitalize="off" autocomplete="off" autocorrect="off" aria-label="Code de la musique" aria-keyshortcuts="Control+Enter Control+]" title="Ctrl + ] pour insérer deux espaces"></textarea></div>
        ${cats.length || tools.has('cursor') ? `<div class="ed-tabs" role="tablist" aria-label="Boutons rapides">
          ${cats.map((c) => `<button class="ed-tab" role="tab" data-cat="${c.id}" tabindex="-1"><span aria-hidden="true">${c.icon}</span><small>${c.name}</small></button>`).join('')}
          ${tools.has('cursor') ? `<span class="ed-quick"><span class="ed-quick-l">Curseur :</span>
            <button class="key act" data-act="left" aria-label="Curseur à gauche">◀</button>
            <button class="key act" data-act="right" aria-label="Curseur à droite">▶</button>
            <button class="key act" data-act="back" aria-label="Effacer">⌫</button>
            <button class="key act" data-act="undo" aria-label="Annuler">↶</button>
          </span>` : ''}
        </div>` : ''}
        ${cats.length ? '<div class="ed-keys" aria-label="Touches magiques"></div>' : ''}
        <canvas class="ed-viz"></canvas>
        <div class="ed-msg" role="status"></div>
      </div>`);
    const ta = $('textarea', root), pre = $('pre', root), msgEl = $('.ed-msg', root);
    const original = code;

    const ed = {
      root, canvas: $('canvas', root), pre: $('pre', root), hadError: false, gen: 0, playedCode: null,
      getCode: () => ta.value,
      refresh: () => sync(),
      setCode(c) { if (c !== ta.value && ed.remember) ed.remember(); ta.value = c; sync(); },
      msg(text, kind, fix) {
        msgEl.innerHTML = '';
        if (text) {
          // une erreur à corriger passe avant la fête : la carte badge s'efface
          if (kind === 'err' && closeBadge) closeBadge();
          if (kind === 'err') {
            ed.errCode = ta.value;
            // Inclure les avertissements de sons muets, même si le code est valide.
            clearTimeout(ed.messageTimer);
            ed.messageTimer = setTimeout(() => {
              if (msgEl.isConnected && msgEl.classList.contains('err')) {
                msgEl.scrollIntoView({ block: 'center', behavior: 'auto' });
              }
            }, 300);
          }
          msgEl.appendChild(document.createTextNode(text));
          if (fix) {
            const b = el('<div class="fix"><button class="btn btn-sm btn-primary">✨ Corriger pour moi</button></div>');
            b.firstChild.addEventListener('click', () => { ed.setCode(fix); opts.onRun ? opts.onRun(ed) : ed.play(); });
            msgEl.appendChild(b);
          }
        }
        msgEl.className = 'ed-msg' + (text ? ' show ' + kind : '');
      },
      setActive(on) {
        root.classList.toggle('is-active', on);
        $('.ed-play', root).textContent = on ? '⟳ Mettre à jour' : '▶ Jouer';
      },
      play() { return playEditor(ed); },
    };

    function sync() {
      // le code a changé : l'ancien message d'erreur ne veut plus rien dire, on l'enlève
      if (ed.errCode != null && ta.value !== ed.errCode && msgEl.classList.contains('err')) { ed.errCode = null; ed.msg(''); }
      pre.innerHTML = highlight(ta.value);
      ta.style.height = 'auto';
      ta.style.height = ta.scrollHeight + 'px';
      pre.scrollLeft = ta.scrollLeft;
      if (opts.onChange) opts.onChange(ta.value);
    }

    // Historique pour « Annuler » / « Refaire »
    const undoStack = [], redoStack = [];
    let typing = null;
    const remember = () => {
      if (undoStack[undoStack.length - 1] !== ta.value) { undoStack.push(ta.value); if (undoStack.length > 150) undoStack.shift(); }
      redoStack.length = 0;
    };
    ed.remember = remember;
    ta.addEventListener('beforeinput', () => { if (!typing) remember(); clearTimeout(typing); typing = setTimeout(() => { typing = null; }, 900); });

    // Touches magiques : insèrent un symbole, un son, un effet ou une boucle sans faire disparaître le clavier du téléphone
    const keys = $('.ed-keys', root), tabs = $('.ed-tabs', root);
    let cat = [opts.keyTab, opts.notes ? 'note' : 'snd', ...cats.map((c) => c.id)].find((id) => id && cats.some((c) => c.id === id));
    function showCat(id) {
      if (!keys) return;
      cat = id;
      const c = KEY_CATS.find((x) => x.id === id);
      keys.innerHTML = c.keys.map((k, i) => `<button class="key ${k.cls || ''}" data-i="${i}"${k.t && !k.line ? ` data-k="${esc(k.t)}"` : ''}${k.aria ? ` aria-label="${esc(k.aria)}"` : ''}>${esc(k.label || k.t)}${!k.label && KEY_FR[k.t] ? `<small>${KEY_FR[k.t]}</small>` : ''}</button>`).join('');
      $$('.ed-tab', tabs).forEach((b) => { const on = b.dataset.cat === id; b.classList.toggle('on', on); b.setAttribute('aria-selected', on); b.tabIndex = on ? 0 : -1; });
      keys.scrollTop = 0;
    }
    showCat(cat);
    if (tabs) tabs.addEventListener('keydown', e => {
      const current = e.target.closest('.ed-tab');
      if (!current || !['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key)) return;
      const all = $$('.ed-tab', tabs), i = all.indexOf(current);
      const n = e.key === 'Home' ? 0 : e.key === 'End' ? all.length - 1 :
        (i + (e.key === 'ArrowRight' ? 1 : -1) + all.length) % all.length;
      e.preventDefault();
      showCat(all[n].dataset.cat);
      all[n].focus();
    });
    if (tabs) tabs.addEventListener('pointerdown', (e) => { if (e.target.closest('.ed-tab, .key')) e.preventDefault(); });
    if (tabs) tabs.addEventListener('click', (e) => {
      const q = e.target.closest('[data-act]'); if (q) { moveAction(q.dataset.act, document.activeElement === ta); return; }
      const b = e.target.closest('.ed-tab'); if (b) showCat(b.dataset.cat);
    });
    if (keys) keys.addEventListener('pointerdown', (e) => { if (e.target.closest('.key')) e.preventDefault(); });
    const lineBounds = (v, pos) => { const a = v.lastIndexOf('\n', pos - 1) + 1; let b = v.indexOf('\n', pos); if (b < 0) b = v.length; return [a, b]; };
    if (keys) keys.addEventListener('click', (e) => {
      const kb = e.target.closest('.key'); if (!kb) return;
      const k = KEY_CATS.find((x) => x.id === cat).keys[+kb.dataset.i];
      const focused = document.activeElement === ta;
      const v = ta.value;
      let s = focused ? ta.selectionStart : v.length, en = focused ? ta.selectionEnd : v.length;
      if (k.act) { moveAction(k.act, focused); return; }
      remember();
      if (k.cls === 'loop' && v.includes(k.t.split('\n')[0])) { toast('🙂 ' + k.label + ' est déjà dans ton code'); return; }
      if (k.line) {
        // une ligne entière (ou une boucle) : sous la ligne du curseur, ou tout en bas
        let at = focused ? lineBounds(v, en)[1] : v.replace(/\s+$/, '').length;
        const before = v.slice(0, at);
        const txt = (before && !/\n$/.test(before) ? '\n' : '') + (k.cls === 'loop' && before.trim() ? '\n' : '') + k.t;
        ta.setRangeText(txt, at, at, 'end');
        // ligne vide s("") ou note("") : le curseur se met entre les guillemets, prêt pour les sons
        if (/""\)$/.test(k.t)) { const c = at + txt.length - 2; ta.setSelectionRange(c, c); if (isTouch) ta.focus(); }
      } else if (k.meth) {
        // un effet s'accroche au bout de la ligne : s("bd sd") → s("bd sd").fast(2)
        let lineEnd;
        if (focused) lineEnd = lineBounds(v, s)[1];
        else {
          const lines = v.split('\n'); let off = v.length;
          for (let i = lines.length - 1; i >= 0; i--) {
            off -= lines[i].length + (i < lines.length - 1 ? 1 : 0);
            if (/\)\s*$/.test(lines[i]) && !/^\s*\/\//.test(lines[i])) { lineEnd = off + lines[i].length; break; }
          }
          if (lineEnd === undefined) lineEnd = v.length;
        }
        const ln = v.slice(lineBounds(v, lineEnd)[0], lineEnd);
        const trimmed = ln.replace(/\s+$/, '');
        const at = lineEnd - (ln.length - trimmed.length);
        ta.setRangeText(k.t, at, at, 'end');
      } else {
        let txt = k.t;
        if (!focused) {
          // pas de curseur : on vise la fin du dernier motif "…" (jamais dans un commentaire // …)
          const q = lastCodeQuote(v); if (q > 0) { s = en = q; }
        }
        if (k.word && focused && s === en) {
          // le curseur est sur un mot d'un motif : on remplace ce mot (cp → rim)
          let a = s, b = s;
          while (a > 0 && /[\w#]/.test(v[a - 1])) a--;
          while (b < v.length && /[\w#]/.test(v[b])) b++;
          const inStr = ((v.slice(lineBounds(v, s)[0], a).match(/"/g) || []).length) % 2 === 1;
          if (b > a && s < b && inStr && !/^\d+$/.test(v.slice(a, b))) { s = a; en = b; }
        }
        if (k.word) {
          const before = v.slice(0, s), after = v.slice(en);
          if (before && !/[\s"[<,]$/.test(before)) txt = ' ' + txt;
          if (after && !/^[\s"\]>,*]/.test(after)) txt = txt + ' ';
        }
        ta.setRangeText(txt, s, en, 'end');
      }
      sync();
      if (focused || !isTouch) ta.focus();
      // une boucle ajoutée pendant que ça joue : on l'entend tout de suite
      const live = ed.root.classList.contains('is-active') && window.Pulse.isPlaying();
      if (live && k.cls !== 'loop' && (k.word || k.meth || k.line)) { clearTimeout(ed.liveTimer); ed.liveTimer = queuePlay(ed, () => (opts.onRun ? opts.onRun(ed) : ed.play()), 250); }
      if (k.cls === 'loop') {
        if (ed.root.classList.contains('is-active') && window.Pulse.isPlaying()) { opts.onRun ? opts.onRun(ed) : ed.play(); toast('🔁 Boucle ajoutée : ' + k.label); }
        else toast('🔁 ' + k.label + ' ajoutée : appuie sur ▶ Jouer');
      }
    });
    function lastCodeQuote(v) {
      const lines = v.split('\n'); let off = v.length + 1;
      for (let i = lines.length - 1; i >= 0; i--) {
        off -= lines[i].length + 1;
        let inQ = false, last = -1;
        for (let j = 0; j < lines[i].length; j++) {
          const ch = lines[i][j];
          if (ch === '"') { inQ = !inQ; if (!inQ) last = j; }
          else if (!inQ && ch === '/' && lines[i][j + 1] === '/') break;
        }
        if (last >= 0) return off + last;
      }
      return -1;
    }
    function moveAction(act, focused) {
      const v = ta.value;
      let s = focused ? ta.selectionStart : v.length, en = focused ? ta.selectionEnd : v.length;
      const put = (p) => { ta.focus(); ta.setSelectionRange(p, p); };
      const col = s - lineBounds(v, s)[0];
      switch (act) {
        case 'left': put(Math.max(0, s - (s === en ? 1 : 0))); break;
        case 'right': put(Math.min(v.length, en + (s === en ? 1 : 0))); break;
        case 'up': { const [a] = lineBounds(v, s); if (a === 0) { put(0); break; } const [pa, pb] = lineBounds(v, a - 1); put(Math.min(pa + col, pb)); break; }
        case 'down': { const [, b] = lineBounds(v, s); if (b >= v.length) { put(v.length); break; } const [na, nb] = lineBounds(v, b + 1); put(Math.min(na + col, nb)); break; }
        case 'enter': remember(); ta.setRangeText('\n', s, en, 'end'); sync(); ta.focus(); break;
        case 'back':
          if (s === en && s === 0) break;
          remember(); ta.setRangeText('', s === en ? s - 1 : s, en, 'end'); sync(); if (focused || !isTouch) ta.focus(); break;
        case 'undo': case 'redo': {
          const from = act === 'undo' ? undoStack : redoStack, to = act === 'undo' ? redoStack : undoStack;
          if (!from.length) { toast(act === 'undo' ? 'Rien à annuler' : 'Rien à refaire'); break; }
          to.push(v); ta.value = from.pop(); sync();
          break;
        }
        case 'dup': { remember(); const [a, b] = lineBounds(v, s); const line = v.slice(a, b); ta.setRangeText('\n' + line, b, b, 'end'); sync(); if (focused || !isTouch) ta.focus(); break; }
        case 'del': {
          remember(); const [a, b] = lineBounds(v, s);
          ta.setRangeText('', a > 0 ? a - 1 : a, a > 0 ? b : Math.min(v.length, b + 1), 'end'); sync(); if (focused || !isTouch) ta.focus(); break;
        }
      }
    }

    // Loupe : grossir ou rapetisser le code (gardé dans les réglages)
    if ($('.ed-zoom', root)) $('.ed-zoom', root).addEventListener('click', (e) => {
      const b = e.target.closest('.ed-zm'); if (!b) return;
      // un seul bouton : chaque appui grossit, et après la plus grande taille on repart du plus petit
      let i = ZOOMS.indexOf(settings.codeZoom); if (i < 0) i = 2;
      i = (i + 1) % ZOOMS.length;
      settings.codeZoom = ZOOMS[i]; saveSettings();
      toast('🔍 Taille du code : ' + Math.round(ZOOMS[i] * 100) + ' %' + (i === ZOOMS.length - 1 ? ' (la plus grande)' : i === 0 ? ' (la plus petite)' : ''));
      window.dispatchEvent(new Event('pulse-zoom'));
    });
    const onZoom = () => { if (!root.isConnected) { window.removeEventListener('pulse-zoom', onZoom); return; } sync(); };
    window.addEventListener('pulse-zoom', onZoom);

    ta.value = code;
    ta.addEventListener('input', sync);
    ta.addEventListener('scroll', () => { pre.scrollLeft = ta.scrollLeft; });
    ta.addEventListener('keydown', (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') { e.preventDefault(); opts.onRun ? opts.onRun(ed) : ed.play(); }
      else if ((e.ctrlKey || e.metaKey) && e.key === '.') { e.preventDefault(); window.Pulse.stop(); }
      // Tab et Maj+Tab doivent permettre de sortir du champ sans modifier le code.
      else if (e.ctrlKey && !e.altKey && e.key === ']') {
        e.preventDefault();
        if (ta.value.length - (ta.selectionEnd - ta.selectionStart) + 2 > ta.maxLength) return;
        remember();
        ta.setRangeText('  ', ta.selectionStart, ta.selectionEnd, 'end');
        sync();
      }
    });
    $('.ed-play', root).addEventListener('click', () => (opts.onRun ? opts.onRun(ed) : ed.play()));
    $('.ed-stop', root).addEventListener('click', () => window.Pulse.stop());
    // ↺ remplace tout le code : on demande d'abord (et ↶ Annuler peut encore le rattraper)
    if ($('.ed-reset', root)) $('.ed-reset', root).addEventListener('click', () => {
      const original = opts.resetTo || code;
      if (ta.value === original) return;
      confirmSheet('↺ Revenir au début ?', 'Ton code sera remplacé par le code du début. (Si tu changes d\'avis après, le bouton ↶ sous le code le rattrape.)', 'Oui, revenir au début',
        () => { ed.setCode(original); ed.msg('', ''); });
    });

    requestAnimationFrame(sync);
    return ed;
  }

  function playEditor(ed) {
    let r;
    try { r = window.Pulse.evaluate(ed.getCode()); } catch (e) { r = { ok: false, error: e.message }; }
    if (!r.ok) {
      ed.hadError = true; ed.msg('🤖 ' + r.error, 'err', r.fix);
      return r;
    }
    if (ed.hadError) { ed.hadError = false; bump('fixes'); }
    ed.gen = r.gen; ed.playedCode = ed.getCode();
    ed.msg('', '');
    if (activeEditor && activeEditor !== ed) activeEditor.setActive(false);
    activeEditor = ed;
    ed.setActive(true);
    try { window.Pulse.start(); } catch (e) { ed.msg('⚠ ' + e.message, 'err'); return { ok: false, error: e.message }; }
    if (!r.tracks.length) ed.msg('Il n\'y a aucun son à jouer. Écris par exemple : s("bd sd")', 'ok');
    else if (r.warnings && r.warnings.length) {
      const noteBad = r.tracks.some((t) => t.kind !== 'drum' && r.warnings.some((w) => t.pat.src.toLowerCase().includes(w)));
      ed.msg(`🤖 Je ne connais pas ${r.warnings.map((w) => '« ' + w + ' »').join(', ')} : ce son reste muet. ` +
        (noteBad ? 'Les notes vont de a à g (c d e f g a b), avec un chiffre pour la hauteur : c3, e4… ' : '') +
        `Sons de batterie : ${window.Pulse.DRUMS.join(', ')}.`, 'err');
    }
    stats.maxTracks = Math.max(stats.maxTracks || 0, r.tracks.length);
    bump('plays');
    return r;
  }

  window.Pulse.on((ev) => {
    if (ev === 'recording-limit') { toast('Durée maximale atteinte. Ton son va être enregistré.'); finishRecording(); return; }
    document.body.classList.toggle('is-playing', ev === 'start');
    if (ev === 'stop') playbackEpoch++;
    if (ev === 'stop' && activeEditor) { activeEditor.setActive(false); activeEditor = null; }
    if (ev === 'stop' && window.Pulse.isRecording()) finishRecording();
  });

  /* ---------- le code qui s'allume au rythme de la musique ---------- */
  let pendingHits = [];
  let neonOn = false; // mode scène en style « Néon »
  const hitListeners = new Set(); // le mode scène s'y abonne
  const reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function animateHits() {
    requestAnimationFrame(animateHits);
    if (!window.Pulse.isPlaying()) { pendingHits = []; return; }
    const fresh = window.Pulse.takeHits();
    if (fresh.length) pendingHits.push(...fresh);
    if (!pendingHits.length) return;
    const now = window.Pulse.audioTime();
    const due = [], later = [];
    for (const h of pendingHits) (h.t <= now ? due : later).push(h);
    pendingHits = later.length > 300 ? later.slice(-300) : later;
    const ed = activeEditor;
    for (const h of due) {
      if (now - h.t > 0.25) continue; // trop vieux (onglet en pause…)
      hitListeners.forEach((f) => f(h));
      if (!ed || h.gen !== ed.gen || h.at < 0 || ed.playedCode !== ed.getCode()) continue;
      const span = ed.pre.querySelector(`[data-o="${h.at}"]`);
      if (!span) continue;
      const col = TRACK_COLORS[h.track % TRACK_COLORS.length];
      const ms = Math.max(120, Math.min(600, h.dur * 1000));
      if (neonOn && ed.root.closest('.stage')) {
        // style néon : un fin cadre de la couleur de la piste autour du mot, tant que le son dure
        span.animate([
          { boxShadow: `0 0 0 1px ${col}, 0 0 8px ${col}99`, backgroundColor: col + '26' },
          { boxShadow: `0 0 0 1px ${col}, 0 0 8px ${col}99`, backgroundColor: col + '10', offset: 0.7 },
          { boxShadow: `0 0 0 1px ${col}00`, backgroundColor: col + '00' },
        ], { duration: Math.max(140, Math.min(900, h.dur * 1000)) });
        continue;
      }
      if (reduceMotion) { span.animate([{ backgroundColor: col + '88' }, { backgroundColor: 'transparent' }], { duration: ms }); continue; }
      span.animate([
        { backgroundColor: col, color: '#0b0b14', boxShadow: `0 0 0 2px ${col}, 0 0 18px ${col}` },
        { backgroundColor: col + '00', boxShadow: `0 0 0 2px ${col}00, 0 0 18px ${col}00` },
      ], { duration: ms, easing: 'ease-out' });
    }
  }
  requestAnimationFrame(animateHits);

  /* ---------- visualisation ---------- */
  const TRACK_COLORS = ['#a78bfa', '#22d3ee', '#f472b6', '#34d399', '#fbbf24', '#fb923c', '#60a5fa', '#e879f9'];
  let themeCol = {};
  function readThemeColors() {
    const cs = getComputedStyle(document.documentElement);
    const v = (n) => cs.getPropertyValue(n).trim();
    themeCol = { text: v('--text'), bg: v('--viz-bg'), line: v('--line'), onAccent: v('--on-accent'), a1: v('--accent'), a2: v('--accent-2'), a3: v('--accent-3') };
  }
  let scopeBuf = null;

  function drawViz() {
    requestAnimationFrame(drawViz);
    const ed = activeEditor;
    if (!ed || !window.Pulse.isPlaying() || !document.body.contains(ed.root)) return;
    const cv = ed.canvas;
    const tracks = window.Pulse.getTracks();
    const laneH = 26, scopeH = 44, pad = 10;
    const cssH = pad * 2 + Math.max(1, tracks.length) * laneH + scopeH;
    ed.root.style.setProperty('--viz-h', cssH + 'px');
    const dpr = window.devicePixelRatio || 1;
    const W = cv.clientWidth, Hh = cssH;
    if (!W) return;
    if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(Hh * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(Hh * dpr); }
    const g = cv.getContext('2d');
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, W, Hh);

    const now = window.Pulse.now();
    const x0 = 12, w = W - 24;
    g.strokeStyle = themeCol.line; g.lineWidth = 1;
    for (let i = 0; i <= 16; i++) {
      const x = x0 + (w * i) / 16;
      g.globalAlpha = i % 4 === 0 ? 0.9 : 0.35;
      g.beginPath(); g.moveTo(x, pad); g.lineTo(x, pad + tracks.length * laneH); g.stroke();
    }
    g.globalAlpha = 1;
    g.font = '600 11px JetBrains Mono, monospace'; g.textBaseline = 'middle';

    tracks.forEach((tr, i) => {
      const col = TRACK_COLORS[i % TRACK_COLORS.length];
      const lc = now * tr.vitesse, c = Math.floor(lc), frac = lc - c;
      const y = pad + i * laneH + 3, h = laneH - 6;
      let evs = [];
      try { evs = tr.events(c); } catch (e) { /* ignore */ }
      evs.forEach((e) => {
        const ex = x0 + e.start * w, ew = Math.max(3, e.dur * w - 2);
        const on = frac >= e.start && frac < e.start + e.dur;
        g.fillStyle = col; g.globalAlpha = on ? 1 : 0.32;
        roundRect(g, ex, y, ew, h, 5); g.fill();
        if (ew > 22) {
          g.globalAlpha = 1;
          g.fillStyle = on ? '#0b0b14' : themeCol.text;
          g.fillText(String(e.value).slice(0, Math.floor(ew / 7.5)), ex + 5, y + h / 2 + 1);
        }
      });
      g.globalAlpha = 1;
      g.fillStyle = themeCol.text;
      g.fillRect(x0 + frac * w, y - 2, 2, h + 4);
    });

    const an = window.Pulse.analyser();
    if (an) {
      if (!scopeBuf || scopeBuf.length !== an.fftSize) scopeBuf = new Uint8Array(an.fftSize);
      an.getByteTimeDomainData(scopeBuf);
      const sy = Hh - scopeH / 2 - 4;
      const grad = g.createLinearGradient(0, 0, W, 0);
      grad.addColorStop(0, themeCol.a1); grad.addColorStop(0.5, themeCol.a2); grad.addColorStop(1, themeCol.a3);
      g.strokeStyle = grad; g.lineWidth = 2; g.beginPath();
      const step = scopeBuf.length / W;
      for (let x = 0; x < W; x++) {
        const v = (scopeBuf[Math.floor(x * step)] - 128) / 128;
        const yy = sy + v * (scopeH / 2 - 2);
        x ? g.lineTo(x, yy) : g.moveTo(x, yy);
      }
      g.stroke();
    }
  }
  function roundRect(g, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    g.beginPath();
    g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r);
    g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
  }

  /* ---------- animation de l'accueil ---------- */
  let heroRAF = null;
  function heroAnim(cv) {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const g = cv.getContext('2d');
    const lines = [{ k: 'a1', a: 38, f: 0.009, s: 0.6, o: 0.35 }, { k: 'a2', a: 28, f: 0.014, s: -0.9, o: 0.55 }, { k: 'a3', a: 46, f: 0.006, s: 0.4, o: 0.75 }];
    let t = 0;
    function frame() {
      if (!document.body.contains(cv)) { heroRAF = null; return; }
      const dpr = window.devicePixelRatio || 1, W = cv.clientWidth, Hh = cv.clientHeight;
      if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(Hh * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(Hh * dpr); }
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.clearRect(0, 0, W, Hh);
      const energy = document.body.classList.contains('is-playing') ? 1.8 : 1;
      lines.forEach((l) => {
        g.strokeStyle = themeCol[l.k]; g.globalAlpha = 0.5; g.lineWidth = 2; g.beginPath();
        for (let x = 0; x <= W; x += 4) {
          const y = Hh * l.o + Math.sin(x * l.f + t * l.s) * l.a * energy * Math.sin(x * 0.002 + t * 0.3);
          x ? g.lineTo(x, y) : g.moveTo(x, y);
        }
        g.stroke();
      });
      g.globalAlpha = 1;
      t += 0.03;
      if (!reduce) heroRAF = requestAnimationFrame(frame);
    }
    if (heroRAF) cancelAnimationFrame(heroRAF);
    frame();
  }

  /* ---------- mots magiques (lexique) ---------- */
  const GLOSS_RE = GLOSSARY.map(([w], i) => ({ i, re: new RegExp('(^|[^\\p{L}])(' + w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + 's?)(?=[^\\p{L}]|$)', 'iu') }));
  function addGlossary(root) { addGlossaryRest(root, new Set()); }
  function addGlossaryRest(root, used) {
    // transforme le 1er passage de chaque mot, puis recommence sur le texte restant
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
      acceptNode: (n) => (n.parentElement.closest('code, a, button, .editor, h1, h2, h3, .kbd, table') ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT),
    });
    const nodes = []; while (walker.nextNode()) nodes.push(walker.currentNode);
    for (const node of nodes) {
      const text = node.nodeValue;
      for (const g of GLOSS_RE) {
        if (used.has(g.i)) continue;
        const m = g.re.exec(text);
        if (!m) continue;
        used.add(g.i);
        const start = m.index + m[1].length, end = start + m[2].length;
        const btn = document.createElement('button');
        btn.className = 'term'; btn.dataset.t = g.i; btn.textContent = text.slice(start, end);
        const after = document.createTextNode(text.slice(end));
        node.nodeValue = text.slice(0, start);
        node.parentNode.insertBefore(btn, node.nextSibling);
        node.parentNode.insertBefore(after, btn.nextSibling);
        return addGlossaryRest(root, used);
      }
    }
  }
  let termPop = null;
  function closeTerm() { if (termPop) { termPop.remove(); termPop = null; } }
  document.addEventListener('click', (e) => {
    const t = e.target.closest('.term');
    if (!t) { if (termPop && !e.target.closest('.term-pop')) closeTerm(); return; }
    closeTerm();
    const [w, def] = GLOSSARY[+t.dataset.t];
    termPop = el(`<div class="term-pop" role="tooltip"><strong>✨ ${esc(w)}</strong>${esc(def)}</div>`);
    document.body.appendChild(termPop);
    const r = t.getBoundingClientRect(), pw = termPop.offsetWidth, ph = termPop.offsetHeight;
    let x = Math.min(Math.max(16, r.left + r.width / 2 - pw / 2), innerWidth - pw - 16);
    let y = r.bottom + 8; if (y + ph > innerHeight - 16) y = r.top - ph - 8;
    termPop.style.left = x + 'px'; termPop.style.top = y + 'px';
  });
  window.addEventListener('scroll', closeTerm, { passive: true });

  const bip = (html) => `<div class="tip"><span class="bip" aria-hidden="true">🤖</span><div><span class="tip-who">Bip, ton robot musicien :</span>${html}</div></div>`;

  /* =====================================================================
     PAGES
     ===================================================================== */
  function progressBar(done, total) {
    const pct = total ? Math.round((done / total) * 100) : 0;
    return `<div class="progress" role="progressbar" aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100"><span style="width:${pct}%"></span></div><div class="progress-label"><span>${done}/${total}</span><span>${pct}%</span></div>`;
  }
  const nextLesson = () => { const d = doneSet('lessons'); return LESSONS.find((l) => !d.has(l.id)) || LESSONS[0]; };

  /* ---------- Accueil ---------- */
  function renderHome() {
    const dl = doneSet('lessons'), de = doneSet('exercises');
    const nb = Object.keys(gotBadges()).length;
    const started = dl.size + de.size > 0;
    const nl = nextLesson();
    const levelCards = Object.entries(LEVELS).map(([k, L]) => {
      const ls = LESSONS.filter((l) => l.level === k), ex = EXERCISES.filter((e) => e.level === k);
      const done = ls.filter((l) => dl.has(l.id)).length + ex.filter((e) => de.has(e.id)).length;
      const first = ls.find((l) => !dl.has(l.id)) || ls[0];
      return `<a class="card level-card" style="--c:${L.color}" href="#apprendre/${first.id}">
        <span class="card-icon">${L.icon}</span><h3>${L.label}</h3><p>${LEVEL_KIDS[k]}</p>
        <div style="margin-top:18px">${progressBar(done, ls.length + ex.length)}</div>
        <div class="card-foot">${done ? 'Continuer' : 'Commencer'} →</div></a>`;
    }).join('');

    view.innerHTML = `
      <section class="hero">
        <canvas aria-hidden="true"></canvas>
        <div class="container hero-inner">
          <div class="fade-in">
            <div class="eyebrow">Apprendre le live coding</div>
            <h1>Fais de la musique<br><span class="grad-text">avec du code !</span></h1>
            <p class="lead">Tu écris quelques mots, tu appuies sur ▶… et ton ordinateur se met à jouer de la batterie. Des leçons courtes, des défis, des badges à gagner.</p>
            ${started ? `<div class="welcome-back"><span class="avatar" data-avatar>${AV.svg(settings.avatar)}</span>
              <div><strong>Re-bonjour${settings.name ? ' ' + esc(settings.name) : ''} !</strong><br><span class="muted">${dl.size} leçon${dl.size > 1 ? 's' : ''} · ${de.size} défi${de.size > 1 ? 's' : ''} · ${nb} badge${nb > 1 ? 's' : ''}</span></div></div>` : ''}
            <div class="hero-actions">
              <a class="btn btn-primary btn-big" href="#apprendre/${nl.id}">${started ? '▶ Continuer : ' + esc(nl.title) : '▶ C\'est parti !'}</a>
              <a class="btn btn-big" href="#studio">🎹 Jouer librement</a>
            </div>
            <div class="hero-stats">
              <div><strong>${LESSONS.length}</strong><span>leçons</span></div>
              <div><strong>${EXERCISES.length}</strong><span>défis</span></div>
              <div><strong>${BADGES.length}</strong><span>badges</span></div>
            </div>
          </div>
          <div class="fade-in" id="hero-editor" style="animation-delay:.15s"></div>
        </div>
      </section>

      <section class="section"><div class="container">
        <h2 class="section-title">Choisis ton niveau</h2>
        <p class="section-sub">Commence par le début si tu n'as jamais codé : tout est expliqué pas à pas.</p>
        <div class="cards cards-3">${levelCards}</div>
      </div></section>

      <section class="section"><div class="container">
        <h2 class="section-title">Comment ça marche ?</h2>
        <div class="steps">
          <div class="step"><h3>J'apprends</h3><p>Des leçons courtes avec des exemples à écouter. Change-les, casse-les : rien ne peut s'abîmer !</p></div>
          <div class="step"><h3>Je relève des défis</h3><p>Pulse écoute ta musique et te dit ce qui manque. Coincé ? Bip te donne un indice.</p></div>
          <div class="step"><h3>Je gagne des badges</h3><p>Chaque progrès débloque une médaille. Arriveras-tu à toutes les collectionner ?</p></div>
        </div>
      </div></section>

      <section class="section"><div class="container">
        <div class="cards cards-4">
          <a class="card" href="#apprendre"><span class="card-icon">🎓</span><h3>Leçons</h3><p>De ton premier « boum » jusqu'à ton premier concert.</p><div class="card-foot">Apprendre →</div></a>
          <a class="card" href="#exercices"><span class="card-icon">🎯</span><h3>Défis</h3><p>${EXERCISES.length} défis musicaux, corrigés tout de suite.</p><div class="card-foot">Relever un défi →</div></a>
          <a class="card" href="#badges"><span class="card-icon">🏅</span><h3>Badges</h3><p>${nb} sur ${BADGES.length} gagnés. Collectionne-les tous !</p><div class="card-foot">Voir mes badges →</div></a>
          <a class="card" href="#materiel"><span class="card-icon">🎛️</span><h3>Matériel</h3><p>Pour les parents et les grands : de quoi s'équiper, du bricolage au studio.</p><div class="card-foot">Choisir son matériel →</div></a>
        </div>
      </div></section>`;

    heroAnim($('.hero > canvas'));
    const ed = createEditor(`bpm(118)
s("bd*4")
s("~ cp").fast(2)
s("hh*8").gain("0.4 0.15")
note("<c2 eb2 ab1 bb1>*4").wave("saw").cutoff(700)
note("0 2 4 6").scale("c4:minor").wave("tri").delay(0.4).gain(0.3)`, { tools: myTools() });
    $('#hero-editor').appendChild(ed.root);
  }

  /* ---------- Sidebar commune ---------- */
  function sidebar(items, doneKey, base, currentId, title) {
    const done = doneSet(doneKey);
    const count = items.filter((x) => done.has(x.id)).length;
    const groups = Object.entries(LEVELS).map(([k, L]) => {
      const list = items.filter((x) => x.level === k);
      if (!list.length) return '';
      return `<h4 style="--c:${L.color}">${L.icon} ${L.label}</h4>` + list.map((x) =>
        `<a class="side-link ${x.id === currentId ? 'active' : ''} ${done.has(x.id) ? 'done' : ''}" href="#${base}/${x.id}"><span class="check">${done.has(x.id) ? '✓' : ''}</span>${esc(x.title)}</a>`).join('');
    }).join('');
    return `<aside class="sidebar">
      <div class="side-progress"><strong>${title}</strong><div class="bar-wrap">${progressBar(count, items.length)}</div>
      <button class="btn btn-sm sidebar-toggle" aria-expanded="false">☰ Liste</button></div>
      <div class="sidebar-list">${groups}</div></aside>`;
  }
  function bindSidebar() {
    const sb = $('.sidebar'), btn = $('.sidebar-toggle');
    if (sb && btn) btn.addEventListener('click', () => { const o = sb.classList.toggle('open'); btn.setAttribute('aria-expanded', String(o)); });
  }

  /* ---------- Leçons ---------- */
  function renderLearn(id) {
    const lesson = LESSONS.find((l) => l.id === id) || nextLesson();
    if (lesson.id !== id) history.replaceState(null, '', '#apprendre/' + lesson.id);
    const idx = LESSONS.indexOf(lesson);
    const prev = LESSONS[idx - 1], next = LESSONS[idx + 1];
    const isDone = doneSet('lessons').has(lesson.id);
    const usesNotes = (code) => /note\(/.test(code);

    view.innerHTML = `<div class="container learn">
      ${sidebar(LESSONS, 'lessons', 'apprendre', lesson.id, 'Leçons')}
      <article class="lesson fade-in">
        <header class="lesson-head">
          <div class="lesson-meta">${badge(lesson.level)}<span>Leçon ${idx + 1} sur ${LESSONS.length}</span><span>· ⏱ ${lesson.minutes} min</span></div>
          <h1>${esc(lesson.title)}</h1>
          <p class="muted" style="margin:0;font-size:1.08rem">${esc(lesson.summary)}</p>
        </header>
        <div class="lesson-blocks"></div>
        <nav class="lesson-nav">
          ${prev ? `<a class="btn btn-ghost" href="#apprendre/${prev.id}">← Leçon précédente</a>` : '<span></span>'}
          <div style="display:flex;gap:10px;flex-wrap:wrap">
            <button class="btn ${isDone ? 'btn-good' : ''}" id="mark-done">${isDone ? '✓ Leçon finie' : '✓ J\'ai fini'}</button>
            ${next ? `<a class="btn btn-primary" id="next-lesson" href="#apprendre/${next.id}">Suivante : ${esc(next.title)} →</a>` : `<a class="btn btn-primary" id="next-lesson" href="#exercices">Place aux défis ! →</a>`}
          </div>
        </nav>
      </article></div>`;

    const wrap = $('.lesson-blocks');
    const before = reachIdx();
    if (idx > store.get('reach', -1)) store.set('reach', idx);
    const tools = settings.toolsMode === 'all' ? new Set(ALL_TOOLS) : unlockedUpTo(Math.max(idx, reachIdx()));
    // leçons sautées : on annonce aussi les outils des leçons qu'on n'a pas ouvertes
    const skipped = settings.toolsMode !== 'all' && idx > before + 1;
    const fresh = skipped ? [...unlockedUpTo(idx)].filter((t) => !unlockedUpTo(Math.max(before, 0)).has(t)) : (TOOL_UNLOCK[lesson.id] || []);
    if (fresh.length) {
      wrap.appendChild(el(`<div class="new-tools"><div class="eyebrow">Nouveau !</div>
        ${skipped ? '<p>Tu as sauté des leçons : voici les outils que tu gagnes. Chacun est expliqué dans sa leçon.</p>' : ''}
        <ul>${fresh.map((t) => `<li><strong>${TOOL_INFO[t][0]}</strong> : ${TOOL_INFO[t][1]}</li>`).join('')}</ul></div>`));
    }
    const playsAtStart = stats.plays;
    lesson.blocks.forEach((b) => {
      if (b.type === 'text') wrap.appendChild(el(`<div class="prose">${b.html}</div>`));
      else if (b.type === 'tip') wrap.appendChild(el(bip(b.html)));
      else if (b.type === 'code') wrap.appendChild(createEditor(b.code, { tools, fresh, notes: usesNotes(b.code) && !/s\(/.test(b.code) }).root);
      else if (b.type === 'sounds') {
        const pads = el(`<div class="sound-pads">${b.items.map(([n, l]) => `<button class="pad" data-s="${n}"><strong>${n}</strong><span>${l}</span></button>`).join('')}</div>`);
        pads.addEventListener('click', (e) => {
          const p = e.target.closest('.pad'); if (!p) return;
          window.Pulse.preview('drum', p.dataset.s);
          p.classList.add('hit'); setTimeout(() => p.classList.remove('hit'), 120);
        });
        wrap.appendChild(pads);
      }
    });
    addGlossary(wrap);

    $('#mark-done').addEventListener('click', () => { markDone('lessons', lesson.id); toast('Leçon finie, bravo ! 🎉'); renderLearn(lesson.id); });
    // « Suivante » ne valide la leçon que si on a joué au moins un exemple (pas de badge en tapant juste « Suivante »)
    $('#next-lesson').addEventListener('click', () => { if (stats.plays > playsAtStart || lesson.blocks.every((b) => b.type !== 'code')) markDone('lessons', lesson.id); });
    bindSidebar();
  }

  /* ---------- Défis ---------- */
  // la leçon qui prépare chaque défi (pour savoir quels outils montrer)
  const EX_LESSON = {
    'ex-coeur': 'premier-son', 'ex-boomtchak': 'sequences', 'ex-hh': 'subdivisions', 'ex-melodie': 'melodies',
    'ex-groupe': 'pistes', 'ex-alterne': 'alternance', 'ex-accord': 'gammes', 'ex-acid': 'timbre',
    'ex-house': 'effets', 'ex-gamme': 'gammes', 'ex-poly': 'polyrythmes', 'ex-morceau': 'performance',
  };
  let exFilter = 'tous';
  function renderExercises(id) {
    if (id) return renderExercise(id);
    const de = doneSet('exercises');
    const list = EXERCISES.filter((e) => exFilter === 'tous' || e.level === exFilter);
    view.innerHTML = `<div class="container">
      <div class="page-head fade-in">
        <div class="eyebrow">À toi de jouer</div>
        <h1 class="section-title">Défis</h1>
        <p class="section-sub">Pulse écoute ta musique et te dit si le défi est réussi. Coincé ? Demande un indice à Bip.</p>
        <div style="max-width:420px;margin-bottom:24px">${progressBar(EXERCISES.filter((e) => de.has(e.id)).length, EXERCISES.length)}</div>
        <div class="chips" id="ex-filters">
          <button class="chip ${exFilter === 'tous' ? 'on' : ''}" data-f="tous">Tous</button>
          ${Object.entries(LEVELS).map(([k, L]) => `<button class="chip ${exFilter === k ? 'on' : ''}" data-f="${k}">${L.icon} ${L.label}</button>`).join('')}
        </div>
      </div>
      <div class="ex-grid section" style="padding-top:24px">
        ${list.map((e) => `<a class="card ex-card ${de.has(e.id) ? 'done' : ''}" href="#exercices/${e.id}">
          <span class="ex-num">Défi ${EXERCISES.indexOf(e) + 1}</span> ${badge(e.level)}
          <h3>${esc(e.title)}</h3><p>${e.goal}</p></a>`).join('')}
      </div></div>`;
    $('#ex-filters').addEventListener('click', (e) => {
      const c = e.target.closest('.chip'); if (!c) return;
      exFilter = c.dataset.f; renderExercises();
    });
  }

  function renderExercise(id) {
    const ex = EXERCISES.find((e) => e.id === id);
    if (!ex) { location.hash = '#exercices'; return; }
    const idx = EXERCISES.indexOf(ex), next = EXERCISES[idx + 1];
    let helped = false;
    view.innerHTML = `<div class="container learn">
      ${sidebar(EXERCISES, 'exercises', 'exercices', ex.id, 'Défis')}
      <article class="lesson fade-in">
        <header class="lesson-head">
          <div class="lesson-meta">${badge(ex.level)}<span>Défi ${idx + 1} sur ${EXERCISES.length}</span></div>
          <h1>${esc(ex.title)}</h1>
        </header>
        <div class="ex-goal"><strong>🎯 Ta mission</strong><span id="ex-goal-text">${ex.goal}</span></div>
        <div id="ex-editor"></div>
        <div class="ex-actions">
          <button class="btn btn-primary btn-big" id="ex-check">✓ Vérifier</button>
          <button class="btn" id="ex-hint">💡 Un indice</button>
          <button class="btn btn-ghost" id="ex-sol">👀 La solution</button>
        </div>
        <div class="ex-feedback" id="ex-fb" role="status"></div>
        <div id="ex-hint-box" hidden>${bip(ex.hint)}</div>
        <nav class="lesson-nav">
          <a class="btn btn-ghost" href="#exercices">← Tous les défis</a>
          ${next ? `<a class="btn" href="#exercices/${next.id}">Défi suivant →</a>` : '<a class="btn" href="#studio">Direction le studio →</a>'}
        </nav>
      </article></div>`;
    addGlossary($('.ex-goal'));

    const draftKey = 'draft:' + ex.id;
    const notes = /note\(/.test(ex.starter) && !/s\(/.test(ex.starter);
    // les outils : ceux déjà découverts, et ceux de la leçon qui prépare ce défi
    const exLesson = LESSONS.findIndex((l) => l.id === EX_LESSON[ex.id]);
    const exTools = settings.toolsMode === 'all' ? new Set(ALL_TOOLS) : unlockedUpTo(Math.max(reachIdx(), exLesson, 1));
    // le bouton ↺ revient au code de départ du défi, pas au brouillon
    const fb = $('#ex-fb');
    let checkedCode = null;
    const ed = createEditor(store.get(draftKey, ex.starter), {
      tools: exTools, resetTo: ex.starter, notes, onRun: check,
      onChange(c) {
        store.set(draftKey, c);
        if (checkedCode !== null && c !== checkedCode) {
          checkedCode = null;
          fb.className = 'ex-feedback';
          fb.textContent = '';
        }
      }
    });
    $('#ex-editor').appendChild(ed.root);

    function check(edi) {
      checkedCode = edi.getCode();
      const r = playEditor(edi);
      if (!r.ok) { fb.className = 'ex-feedback show ko'; fb.textContent = 'Il y a une erreur dans le code : lis le message de Bip juste au-dessus.'; return; }
      let res;
      try { res = ex.check(r.tracks, H); } catch (e) { res = { ok: false, msg: 'Impossible de vérifier : ' + e.message }; }
      if (res.ok) {
        const first = !doneSet('exercises').has(ex.id);
        if (first && !helped) bump('noHelpWins');
        markDone('exercises', ex.id);
        fb.className = 'ex-feedback show ok';
        const done = doneSet('exercises');
        const remaining = EXERCISES.find(e => !done.has(e.id));
        const target = next && !done.has(next.id) ? next : remaining;
        const link = target ? `<a href="#exercices/${target.id}">${target === next ? 'Défi suivant' : 'Continuer les défis'} →</a>` : 'Tu as réussi tous les défis !';
        fb.innerHTML = `<strong>🎉 Bravo, défi réussi !</strong> Écoute ce que tu as créé… ${link}`;
        if (first) { confetti(fb); $$('.side-link.active').forEach((a) => { a.classList.add('done'); $('.check', a).textContent = '✓'; }); }
      } else {
        fb.className = 'ex-feedback show ko';
        fb.innerHTML = `<strong>Presque !</strong> ${esc(res.msg)}`;
      }
    }
    $('#ex-check').addEventListener('click', () => check(ed));
    $('#ex-hint').addEventListener('click', () => { helped = true; $('#ex-hint-box').hidden = false; });
    $('#ex-sol').addEventListener('click', () => {
      confirmSheet('👀 Voir la solution ?', 'Ton code sera remplacé par la solution. Tu peux d\'abord essayer l\'indice 💡 !', 'Oui, montre-moi', () => {
        helped = true;
        ed.setCode(ex.solution); ed.msg('Voici la solution. Appuie sur ✓ Vérifier pour l\'écouter, puis essaie de la changer !', 'ok');
      });
    });
    bindSidebar();
  }

  /* ---------- Badges ---------- */
  function renderBadges() {
    const got = gotBadges();
    const n = Object.keys(got).length;
    view.innerHTML = `<div class="container">
      <div class="page-head fade-in">
        <div class="eyebrow">Ta collection</div>
        <h1 class="section-title"><span class="avatar" data-avatar>${AV.svg(settings.avatar)}</span> ${settings.name ? 'Les badges de ' + esc(settings.name) : 'Mes badges'}</h1>
        <p class="section-sub">Tu en as gagné <strong>${n}</strong> sur ${BADGES.length}. Les badges gris sont encore à gagner : lis comment les débloquer !</p>
        <div style="max-width:420px;margin-bottom:12px">${progressBar(n, BADGES.length)}</div>
        <button class="btn btn-sm" id="edit-profile">⚙️ Changer mon avatar ou mon surnom</button>
      </div>
      <div class="badge-grid section" style="padding-top:24px">
        ${BADGES.map((b) => `<div class="medal ${got[b.id] ? 'got' : 'locked'}" style="--c:${b.color}">
          <div class="medal-icon" aria-hidden="true">${b.icon}</div>
          <h3>${esc(b.title)}</h3><p>${esc(b.desc)}</p>
          ${got[b.id] ? `<span class="medal-date">Gagné le ${new Date(got[b.id]).toLocaleDateString('fr-FR')}</span>` : '<span class="medal-date" style="color:var(--muted)">🔒 À gagner</span>'}
        </div>`).join('')}
      </div></div>`;
    $('#edit-profile').addEventListener('click', openSettings);
  }

  /* ---------- Matériel ---------- */
  const gearState = { level: 'tous', cat: 'tous', max: 3000, all: false };
  function renderGear() {
    const priceOf = (n) => (GEAR.find((g) => g.name === n) || { price: 0 }).price;
    view.innerHTML = `<div class="container">
      <div class="page-head fade-in">
        <div class="eyebrow">S'équiper</div>
        <h1 class="section-title">Choisir son matériel</h1>
        <p class="section-sub">Bonne nouvelle : pour commencer, <strong>un ordinateur ou une tablette et un casque suffisent</strong>. Le reste, c'est pour aller plus loin.</p>
        <div class="parents-note"><span style="font-size:1.8rem">👨‍👩‍👧</span><div><strong>Pour les parents</strong><br><span class="muted">Pulse fonctionne sans rien acheter. Les prix ci-dessous sont indicatifs (neuf) ; l'occasion est une très bonne option. Aucun lien de vente : à vous de comparer.</span></div></div>
      </div>

      <div class="signal-chain fade-in">
        <div class="node"><b>🎛️</b>Contrôleur<br><small>tes mains</small></div><span class="arrow">→</span>
        <div class="node"><b>💻</b>Ordinateur<br><small>ton code</small></div><span class="arrow">→</span>
        <div class="node"><b>🔌</b>Interface audio<br><small>un son propre</small></div><span class="arrow">→</span>
        <div class="node"><b>🎚️</b>Table de mixage<br><small>pas obligatoire</small></div><span class="arrow">→</span>
        <div class="node"><b>🎧</b>Écoute<br><small>casque, enceintes</small></div>
      </div>

      <section class="section">
        <h2 class="section-title">4 équipements tout prêts</h2>
        <p class="section-sub">Du bricolage à 60 € au studio professionnel. Touche un équipement pour voir le détail de ses pièces.</p>
        <div class="kits">
          ${KITS.map((k) => `<div class="card kit hoverable" style="--c:${k.color};cursor:pointer" data-level="${k.level}" role="button" tabindex="0">
            <span class="card-icon">${k.icon}</span><h3>${k.title}</h3>
            <div class="kit-budget">${k.budget}</div><p>${k.desc}</p>
            <ul>${k.items.map((i) => { const g = GEAR.find((x) => x.name === i); return `<li><span>${GEAR_CATS[g.cat].icon}</span>${esc(i)}</li>`; }).join('')}</ul>
            <div class="kit-total">Total indicatif : <strong>${euro(k.items.reduce((a, i) => a + priceOf(i), 0))}</strong></div>
          </div>`).join('')}
        </div>
      </section>

      <section class="section" style="padding-top:0" id="catalogue">
        <h2 class="section-title">Le catalogue</h2>
        <div class="gear-filters">
          <div><span class="label">Niveau</span><div class="chips" data-k="level" style="margin-top:8px">
            <button class="chip" data-v="tous">Tous</button>
            ${Object.entries(LEVELS).map(([k, L]) => `<button class="chip" data-v="${k}">${L.icon} ${L.label}</button>`).join('')}
          </div></div>
          <div><span class="label">Catégorie</span><div class="chips" data-k="cat" style="margin-top:8px">
            <button class="chip" data-v="tous">Tout</button>
            ${Object.entries(GEAR_CATS).map(([k, c]) => `<button class="chip" data-v="${k}">${c.icon} ${c.label}</button>`).join('')}
          </div></div>
          <div><label class="label" for="budget">Prix maximum</label><div class="budget-row">
            <input type="range" id="budget" min="0" max="3000" step="10" value="${gearState.max}"><output id="budget-out"></output>
          </div></div>
        </div>
        <div class="gear-grid" id="gear-grid"></div>
        <div class="more-btn" id="gear-more"></div>
      </section></div>`;

    const grid = $('#gear-grid'), out = $('#budget-out'), range = $('#budget'), more = $('#gear-more');
    function update() {
      $$('.gear-filters .chips').forEach((cs) => $$('.chip', cs).forEach((c) => c.classList.toggle('on', c.dataset.v === gearState[cs.dataset.k])));
      out.textContent = gearState.max >= 3000 ? 'Sans limite' : euro(gearState.max);
      const list = GEAR
        .filter((g) => (gearState.level === 'tous' || g.level === gearState.level) && (gearState.cat === 'tous' || g.cat === gearState.cat) && (gearState.max >= 3000 || g.price <= gearState.max))
        .sort((a, b) => a.price - b.price);
      const shown = gearState.all ? list : list.slice(0, 9);
      grid.innerHTML = shown.length ? shown.map((g) => `<div class="card gear">
          <div class="gear-top"><div><div class="gear-cat">${GEAR_CATS[g.cat].icon} ${GEAR_CATS[g.cat].label}</div><h3>${esc(g.name)}</h3></div>
          <div class="gear-price ${g.price === 0 ? 'free' : ''}">${g.price === 0 ? 'Gratuit' : '~' + euro(g.price)}</div></div>
          <div>${badge(g.level)}</div>
          <p>${esc(g.desc)}</p>
          <div class="pc"><ul class="pros">${g.pros.map((p) => `<li>${esc(p)}</li>`).join('')}</ul><ul class="cons">${g.cons.map((p) => `<li>${esc(p)}</li>`).join('')}</ul></div>
        </div>`).join('') : '<div class="empty">Rien ne correspond. Augmente le prix maximum ou change de filtre.</div>';
      more.innerHTML = list.length > shown.length ? `<button class="btn">Voir les ${list.length - shown.length} autres</button>` : '';
      if (more.firstChild) more.firstChild.addEventListener('click', () => { gearState.all = true; update(); });
    }
    $$('.gear-filters .chips').forEach((cs) => cs.addEventListener('click', (e) => {
      const c = e.target.closest('.chip'); if (!c) return;
      gearState[cs.dataset.k] = c.dataset.v; update();
    }));
    range.addEventListener('input', () => { gearState.max = +range.value; update(); });
    $$('.kit').forEach((k) => {
      const go = () => {
        gearState.level = k.dataset.level; gearState.cat = 'tous'; gearState.max = 3000; gearState.all = true; range.value = 3000; update();
        $('#catalogue').scrollIntoView({ behavior: 'smooth' });
      };
      k.addEventListener('click', go);
      k.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } });
    });
    update();
  }

  /* ---------- Studio ---------- */
  let savingWav = false;
  const MAX_WAV_BYTES = 64 * 1024 * 1024, WAV_CHUNK_BYTES = 192 * 1024;
  function readBase64(blob) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result).split(',')[1] || '');
      reader.onerror = reader.onabort = () => reject(new Error('Lecture audio impossible.'));
      reader.readAsDataURL(blob);
    });
  }

  async function saveWav(blob, name) {
    if (savingWav) { toast('Attends la fin du précédent enregistrement.'); return false; }
    savingWav = true;
    try {
      if (ANDROID) {
        let result = '', token = '';
        if (typeof ANDROID.beginWav === 'function') {
          if (blob.size < 48 || blob.size > MAX_WAV_BYTES) throw new Error('Cet enregistrement est trop volumineux ou vide.');
          try {
            token = ANDROID.beginWav(await readBase64(blob.slice(0, 44)), name);
            if (!token) throw new Error('Impossible de préparer le fichier audio.');
            toast('Enregistrement du fichier audio…');
            for (let offset = 44; offset < blob.size; offset += WAV_CHUNK_BYTES) {
              const encoded = await readBase64(blob.slice(offset, offset + WAV_CHUNK_BYTES));
              if (!ANDROID.appendWav(token, offset, encoded)) throw new Error('Impossible d’écrire le fichier audio.');
            }
            result = ANDROID.finishWav(token);
            if (!result) throw new Error('Impossible de terminer le fichier audio.');
            token = '';
          } finally {
            if (token) { try { ANDROID.abortWav(token); } catch (e) { /* transaction déjà annulée */ } }
          }
        } else if (typeof ANDROID.saveWav === 'function') {
          // Compatibilité avec une ancienne WebView : ne pas franchir le pont
          // en une seule chaîne Base64 volumineuse. Mettre à jour Pulse si besoin.
          if (blob.size > 4 * 1024 * 1024) throw new Error('Mets Pulse à jour pour enregistrer un son plus long.');
          result = ANDROID.saveWav(await readBase64(blob), name);
          if (!result) throw new Error('Impossible d’enregistrer le fichier audio.');
        } else throw new Error('Cette version de Pulse ne permet pas l’enregistrement natif.');
        const actualName = String(result).split(' : ').pop() || name;
        recordedSheet(blob, actualName, String(result).replace(/ : .*$/, '').replace('Son enregistré dans', 'Le fichier est dans') + '.');
        return true;
      }
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob); a.download = name;
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 4000);
      recordedSheet(blob, name, 'Le fichier est dans ton dossier Téléchargements.');
      return true;
    } catch (error) {
      toast(error.message || 'Impossible d’enregistrer le fichier audio.');
      return false;
    } finally { savingWav = false; }
  }
  // Après l'enregistrement : réécouter, et envoyer à quelqu'un
  function recordedSheet(blob, name, where) {
    if (closeBadge) closeBadge();
    let file = null;
    try { file = new File([blob], name, { type: 'audio/wav' }); } catch (e) { /* vieux navigateur */ }
    const canAndroid = !!(ANDROID && ANDROID.shareWav && (typeof ANDROID.canShareWav !== 'function' || ANDROID.canShareWav()));
    const canWeb = !!(file && navigator.canShare && navigator.canShare({ files: [file] }));
    const url = URL.createObjectURL(blob);
    const s = openSheet(`<h2>🎉 Ta musique est prête ! <button class="btn-icon" data-close aria-label="Fermer">✕</button></h2>
      <p>${esc(where)}<br><span class="muted">${esc(name)}</span></p>
      <audio controls src="${url}" style="width:100%;margin:8px 0 14px"></audio>
      <div style="display:flex;gap:10px;flex-wrap:wrap;justify-content:flex-end">
        ${canAndroid || canWeb ? '<button class="btn btn-primary" data-share>📤 Envoyer à quelqu\'un</button>' : ''}
        <button class="btn" data-close>OK</button></div>`, 'Ta musique est prête');
    const old = s.close; s.close = () => { URL.revokeObjectURL(url); old(); };
    const sh = $('[data-share]', s);
    if (sh) sh.addEventListener('click', async () => {
      if (canAndroid) { try { if (!ANDROID.shareWav()) toast('Partage impossible sur ce téléphone.'); } catch (e) { toast('Partage impossible.'); } return; }
      try { await navigator.share({ files: [file], title: 'Ma musique Pulse Code' }); } catch (e) { /* annulé */ }
    });
  }
  function finishRecording() {
    const blob = window.Pulse.stopRecording();
    const b = $('#rec-btn'); if (b) { b.classList.remove('recording'); b.textContent = '⏺ Enregistrer'; }
    if (!blob) return;
    const d = new Date(), p = (n) => String(n).padStart(2, '0');
    saveWav(blob, `ma-musique-${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}-${p(d.getHours())}h${p(d.getMinutes())}-${p(d.getSeconds())}.wav`).then(saved => { if (saved) bump('recordings'); });
  }

  const nativeProjects = !!(ANDROID && typeof ANDROID.openProject === 'function' && typeof ANDROID.saveProject === 'function');
  let nativeRequestId = 0, pendingNativeProject = null;
  function requestNativeProject(save, text, callback) {
    if (pendingNativeProject) { toast('Un fichier est déjà en cours de sélection.'); return; }
    const id = String(++nativeRequestId);
    const trigger = $(save ? '#project-export' : '#project-import');
    pendingNativeProject = { id, callback, save, trigger };
    try {
      if (!(save ? ANDROID.saveProject(id, text) : ANDROID.openProject(id))) throw new Error('Impossible d’ouvrir le sélecteur. Réessaie.');
    } catch (e) {
      pendingNativeProject = null;
      callback('error', e.message || 'Sélecteur de fichiers indisponible.');
    }
  }
  function onNativeProjectResult(id, status, text) {
    const pending = pendingNativeProject;
    if (!pending || pending.id !== id) return;
    pendingNativeProject = null;
    // Le sélecteur peut laisser le focus sur le document. Respecter toute navigation ultérieure.
    if (pending.trigger && pending.trigger.isConnected && document.activeElement === document.body) {
      pending.trigger.focus();
    }
    if (status === 'cancel') { toast('Sélection annulée.'); return; }
    if (status === 'error') { pending.callback('error', typeof text === 'string' ? text : 'Erreur de fichier.'); return; }
    if (status !== (pending.save ? 'saved' : 'opened') || typeof text !== 'string') {
      pending.callback('error', 'Réponse de fichier invalide.'); return;
    }
    pending.callback(status, text);
  }

  let unsavedStudio = null;
  function renderStudio() {
    const saved = unsavedStudio ?? store.get('studio', '// Ma batterie\nbpm(110)\ns("bd hh sd hh")\n');
    const tools = myTools();
    const locked = ALL_TOOLS.filter((t) => !tools.has(t));
    const hide = (t) => (tools.has(t) ? '' : ' hidden');
    view.innerHTML = `<div class="container">
      <div class="page-head fade-in">
        <div class="eyebrow">Jouer librement</div>
        <h1 class="section-title">Studio</h1>
        <p class="section-sub" style="margin-bottom:0">Ton espace de création. Choisis un morceau pour t'inspirer, ou pars d'une page blanche. <span id="studio-saved">Ton code est gardé automatiquement.</span></p>
        <p role="alert" id="studio-storage" hidden>Stockage indisponible. Ton code reste en mémoire ici. Exporte-le avant de fermer ou de recharger la page.</p>
      </div>
      <div class="studio">
        <div>
          <div class="presets" id="presets">
            ${PRESETS.map((p, i) => `<button class="chip" data-i="${i}">${p.name}</button>`).join('')}
            <button class="chip" data-i="-1">✨ Page blanche</button>
            ${locked.length ? `<button class="chip locked-btn" id="locked-btn">🔒 ${locked.length} outil${locked.length > 1 ? 's' : ''} à découvrir</button>` : ''}
          </div>
          <div id="studio-editor"></div>
          <div class="studio-tools">
            <div class="tempo"${hide('tempo')}><label for="tempo">🐢 Vitesse 🐇</label><input type="range" id="tempo" min="60" max="180" step="1"><output id="tempo-out"></output></div>
            <button class="btn rec-btn" id="rec-btn"${hide('record')} title="Enregistrer la musique dans un fichier .wav">⏺ Enregistrer</button>
            <button class="btn mix-btn" id="mix-btn"${hide('mixer')} title="Régler le volume, l'écho, la réverb… de chaque piste">🎚️ Table de mixage</button>
            <button class="btn" id="project-export"${ANDROID && !nativeProjects ? ' hidden' : ''} title="Garder le code du morceau sur ton appareil">Exporter le code</button>
            <button class="btn" id="project-import"${ANDROID && !nativeProjects ? ' hidden' : ''} title="Ouvrir un fichier Pulse déjà exporté">Importer un morceau</button>
            <input id="project-file" type="file" accept=".pulse,application/json" hidden>
            <button class="btn btn-stage" id="stage-btn"${hide('stage')} title="Le code en grand, avec des images qui bougent avec la musique">🎬 Mode scène</button>
          </div>
        </div>
        <aside class="cheat">
          <h3>📋 Aide-mémoire</h3>
          <p class="muted" style="font-size:.92rem;margin:-6px 0 12px">Touche une ligne pour l'ajouter à ton code.</p>
          <dl>${CHEATSHEET.map(([c, d]) => `<div><dt><button data-c="${esc(c)}">${esc(c)}</button></dt><dd>${esc(d)}</dd></div>`).join('')}</dl>
        </aside>
      </div></div>`;

    let previous = saved;
    const warning = $('#studio-storage'), savedLabel = $('#studio-saved');
    const ed = createEditor(saved, { tools, keyTab: 'loop', onChange: (c) => {
      // Le premier dessin et le zoom ne doivent jamais écraser un fichier illisible.
      if (!ed.root.isConnected || (previous === c && unsavedStudio === null)) return;
      previous = c;
      const ok = store.set('studio', c);
      unsavedStudio = ok ? null : c;
      warning.hidden = ok;
      savedLabel.hidden = !ok;
      syncTempo();
    } });
    $('#studio-editor').appendChild(ed.root);
    const ta = $('textarea', ed.root);
    const tempo = $('#tempo'), tout = $('#tempo-out');
    // retour au Studio pendant que sa musique joue encore : on rebranche l'éditeur
    if (window.Pulse.isPlaying() && window.Pulse.getTracks().length) {
      const t0 = window.Pulse.getTracks()[0];
      ed.gen = t0.gen; ed.playedCode = ed.getCode(); activeEditor = ed; ed.setActive(true);
    }

    // c'est le dernier bpm(…) du code qui compte
    function codeBpm() { const m = [...ed.getCode().matchAll(/\bbpm\(\s*(\d+(?:\.\d+)?)\s*\)/g)].pop(); return m ? +m[1] : 120; }
    function syncTempo() { const b = Math.round(codeBpm()); tempo.value = b; tout.textContent = b + ' bpm'; }
    let tempoTimer;
    tempo.addEventListener('input', () => {
      const b = +tempo.value; tout.textContent = b + ' bpm';
      const c = ed.getCode();
      ed.setCode(/\bbpm\(\s*[\d.]+\s*\)/.test(c) ? c.replace(/\bbpm\(\s*[\d.]+\s*\)/g, `bpm(${b})`) : `bpm(${b})\n${c}`);
      clearTimeout(tempoTimer);
      if (activeEditor === ed) tempoTimer = queuePlay(ed, () => ed.play(), 120);
    });
    syncTempo();


    function importProjectText(text, token) {
      if (token !== importToken || !ed.root.isConnected) return;
      try {
        const incoming = window.Pulse.importProject(text);
        confirmSheet('Ouvrir ce morceau ?', 'Ton code actuel sera remplacé. Tu peux revenir en arrière avec Annuler. Le morceau ne joue pas tout seul.', 'Oui, ouvrir', () => {
          if (token !== importToken || !ed.root.isConnected) return;
          window.Pulse.stop();
          ed.setCode(incoming);
          toast('Morceau ouvert. Appuie sur Jouer pour l’écouter.');
        });
      } catch (e) { ed.msg(e.message, 'err'); }
    }

    $('#project-export').addEventListener('click', () => {
      try {
        const data = window.Pulse.exportProject(ed.getCode());
        if (nativeProjects) {
          requestNativeProject(true, data, (status, msg) => {
            if (status === 'saved') toast('Ton morceau a été enregistré.');
            else if (ed.root.isConnected) ed.msg(msg, 'err');
            else toast(msg);
          });
          return;
        }
        const url = URL.createObjectURL(new Blob([data], { type: 'application/json' }));
        const a = document.createElement('a');
        a.href = url; a.download = 'mon-morceau.pulse';
        document.body.appendChild(a); a.click(); a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 4000);
        toast('Ton code est prêt à être téléchargé.');
      } catch (e) { toast(e.message); }
    });
    const projectFile = $('#project-file');
    let importToken = 0;
    $('#project-import').addEventListener('click', () => {
      if (!nativeProjects) { projectFile.click(); return; }
      // Ne pas invalider une sélection native déjà en cours.
      if (pendingNativeProject) { toast('Un fichier est déjà en cours de sélection.'); return; }
      const token = ++importToken;
      requestNativeProject(false, '', (status, msg) => {
        if (status === 'opened') importProjectText(msg, token);
        else if (token === importToken && ed.root.isConnected) ed.msg(msg, 'err');
      });
    });
    projectFile.addEventListener('change', async () => {
      const token = ++importToken;
      const file = projectFile.files[0]; projectFile.value = '';
      if (!file) return;
      try {
        if (file.size > 100000) throw new Error('Ce fichier Pulse est trop volumineux.');
        const bytes = await file.arrayBuffer();
        let text;
        try { text = new TextDecoder('utf-8', { fatal: true }).decode(bytes); }
        catch (_) { throw new Error('Ce fichier Pulse contient du texte UTF-8 invalide.'); }
        importProjectText(text, token);
      } catch (e) { if (token === importToken && ed.root.isConnected) ed.msg(e.message, 'err'); }
    });

    $('#presets').addEventListener('click', (e) => {
      const c = e.target.closest('.chip[data-i]'); if (!c) return;
      const i = +c.dataset.i;
      // nouveau morceau : les pistes repartent à zéro sur la table de mixage (la sortie générale reste)
      const keepMaster = window.Pulse.getMix().master;
      window.Pulse.resetMix(); window.Pulse.setMaster(keepMaster); saveMix(); updateMixButtons();
      ed.setCode(i < 0 ? '// Ma batterie\nbpm(120)\ns("bd")\n' : PRESETS[i].code);
      if (i >= 0) {
        ed.play();
        if (!stats.presets.includes(i)) { stats.presets.push(i); store.set('stats', stats); checkBadges(); }
      } else window.Pulse.stop();
    });
    $$('.cheat dt button').forEach((b) => b.addEventListener('click', () => {
      const snippet = b.dataset.c;
      const s = document.activeElement === ta ? ta.selectionStart : ta.value.length;
      ta.setRangeText((s && ta.value[s - 1] !== '\n' && /^[a-z]/.test(snippet) ? '\n' : '') + snippet, s, document.activeElement === ta ? ta.selectionEnd : s, 'end');
      ta.dispatchEvent(new Event('input'));
      if (!isTouch) ta.focus();
      toast('Ajouté : ' + snippet);
    }));
    $('#rec-btn').addEventListener('click', () => {
      if (window.Pulse.isRecording()) { finishRecording(); return; }
      if (savingWav) { toast('Attends la fin du précédent enregistrement.'); return; }
      if (!window.Pulse.isPlaying()) { const r = ed.play(); if (!r.ok) return; }
      window.Pulse.startRecording();
      const b = $('#rec-btn'); if (b) { b.classList.add('recording'); b.textContent = '⏹ Arrêter l\'enregistrement'; }
      toast('⏺ Ça enregistre… appuie à nouveau pour finir.');
    });
    $('#stage-btn').addEventListener('click', () => { openStage(ed); bump('stage'); });
    $('#mix-btn').addEventListener('click', openMixer);
    if ($('#locked-btn')) $('#locked-btn').addEventListener('click', () => {
      const sh = openSheet(`<h2>🔒 Outils à découvrir <button class="btn-icon" data-close aria-label="Fermer">✕</button></h2>
        <p class="muted">Les leçons te font découvrir de nouveaux outils. Ils apparaissent ici au fur et à mesure.</p>
        <ul class="locked-list">${locked.map((t) => { const l = lessonOfTool(t); return `<li><strong>${TOOL_INFO[t][0]}</strong> : ${TOOL_INFO[t][1]}
          ${l ? `<br><a href="#apprendre/${l.id}" data-close>Leçon ${LESSONS.indexOf(l) + 1} · ${esc(l.title)} →</a>` : ''}</li>`; }).join('')}</ul>
        <p class="muted" style="font-size:.92rem">Tu connais déjà le live coding ?</p>
        <button class="btn" data-all>Tout débloquer maintenant</button>`, 'Outils à découvrir');
      $('[data-all]', sh).addEventListener('click', () => { settings.toolsMode = 'all'; saveSettings(); sh.close(); renderStudio(); toast('Tous les outils sont là !'); });
    });
    updateMixButtons();
  }

  /* ---------- Table de mixage : régler chaque piste et la sortie générale ---------- */
  window.Pulse.loadMix(store.get('mix', null));
  const saveMix = () => store.set('mix', window.Pulse.getMix());
  const MIX_KNOBS = [
    { k: 'pan', icon: '↔️', name: 'Gauche · Droite', min: -1, max: 1, step: 0.05, def: 0,
      fmt: (v) => (Math.abs(v) < 0.03 ? 'Milieu' : (v < 0 ? 'Gauche ' : 'Droite ') + Math.round(Math.abs(v) * 100) + ' %') },
    { k: 'echo', icon: '🏔️', name: 'Écho', min: 0, max: 1, step: 0.02, def: 0, fmt: (v) => (v ? Math.round(v * 100) + ' %' : 'Aucun') },
    { k: 'reverb', icon: '⛪', name: 'Réverb (grande salle)', min: 0, max: 1, step: 0.02, def: 0, fmt: (v) => (v ? Math.round(v * 100) + ' %' : 'Aucune') },
    { k: 'tone', icon: '🌗', name: 'Filtre : sourd ↔ brillant', min: 0, max: 1, step: 0.02, def: 1, fmt: (v) => (v > 0.98 ? 'Ouvert' : Math.round(v * 100) + ' %') },
  ];
  const EQ_KNOBS = [['low', '🐘', 'Graves'], ['mid', '🎤', 'Médiums'], ['high', '🐦', 'Aigus']];
  const dbFmt = (v) => (v > 0 ? '+' : '') + Math.round(v) + (Math.abs(v) < 0.5 ? ' (normal)' : '');
  function trackLabel(t) {
    const src = t.pat ? t.pat.src : '';
    // la petite note // au-dessus de la ligne donne un joli nom (ex : « 🥁 Batterie de base »)
    const code = activeEditor ? activeEditor.getCode() : '';
    if (code && t.srcAt >= 0) {
      const lines = code.slice(0, t.srcAt).split('\n');
      for (let i = lines.length - 2; i >= 0 && i >= lines.length - 4; i--) {
        const m = /^\s*\/\/\s*(.+?)\s*$/.exec(lines[i]);
        if (m) return m[1].slice(0, 28);
        if (/\b(s|note|n|sound)\(/.test(lines[i])) break;
      }
    }
    return (t.kind === 'drum' ? '🥁 Batterie : ' : '🎹 Notes : ') + (src.length > 16 ? src.slice(0, 15) + '…' : src);
  }
  function mixChanged() {
    const m = window.Pulse.getMix();
    return m.tracks.some((t) => t.mute || t.solo || t.vol !== 1 || t.pan || t.echo || t.reverb || t.tone !== 1) || m.master.low || m.master.mid || m.master.high || !m.master.comp;
  }
  function updateMixButtons() { $$('.mix-btn').forEach((b) => b.classList.toggle('mix-set', !!mixChanged())); }
  function openMixer() {
    const sh = openSheet(`<div class="mixer">
      <h2>🎚️ Table de mixage <button class="btn-icon" data-close aria-label="Fermer">✕</button></h2>
      <p class="muted mx-help">Chaque ligne de ton code qui fait du son a sa bande de couleur. Fais glisser les boutons ronds pendant que la musique joue pour entendre la différence.</p>
      <p class="muted mx-help">🔇 <b>Muet</b> : coupe ce son. 🎧 <b>Solo</b> : n'écoute que ce son. La barre qui bouge montre la force du son : elle devient rouge seulement si c'est trop fort.</p>
      <div class="mx-tracks"></div>
      <section class="mx-master">
        <h3>🔈 Tout le morceau</h3>
        <label class="mx-row"><span>🔊 Volume général <output data-o="volume"></output></span>
          <input type="range" data-g="volume" min="0" max="1" step="0.05" aria-label="Volume général"></label>
        ${EQ_KNOBS.map(([k, ic, n]) => `<label class="mx-row"><span>${ic} ${n} <output data-o="${k}"></output></span>
          <input type="range" data-g="${k}" min="-12" max="9" step="1" aria-label="${n}"></label>`).join('')}
        <button class="btn mx-comp" aria-pressed="true"></button>
        <p class="muted mx-help">🧲 Le compresseur rend le son plus régulier : les sons trop forts sont un peu adoucis.</p>
        <button class="btn mx-reset">↺ Tout remettre comme au début</button>
      </section></div>`, 'Table de mixage');
    sh.classList.add('mixer-back');
    const list = $('.mx-tracks', sh);
    let sig = '';
    function render() {
      const tr = window.Pulse.getTracks(), mix = window.Pulse.getMix().tracks;
      sig = tr.map((t) => t.index + (t.pat ? t.pat.src : '')).join('|');
      if (!tr.length) { list.innerHTML = '<p class="mx-empty">▶ Appuie sur <strong>Jouer</strong> : tes pistes apparaîtront ici.</p>'; return; }
      list.innerHTML = tr.map((t) => {
        const i = t.index, m = mix[i] || {}, col = TRACK_COLORS[i % TRACK_COLORS.length];
        return `<div class="mx-strip" data-i="${i}" style="--c:${col}">
          <div class="mx-head"><span class="mx-num">${i + 1}</span><span class="mx-name">${esc(trackLabel(t))}</span>
            <button class="mx-mute" aria-pressed="${!!m.mute}" title="Couper cette piste">🔇<span> Muet</span></button>
            <button class="mx-solo" aria-pressed="${!!m.solo}" title="N'écouter que cette piste">🎧<span> Solo</span></button></div>
          <div class="mx-vu" aria-hidden="true"><i></i></div>
          <label class="mx-row"><span>🔊 Volume <output data-o="vol">${Math.round((m.vol ?? 1) * 100)} %</output></span>
            <input type="range" data-k="vol" min="0" max="1" step="0.02" value="${m.vol ?? 1}" aria-label="Volume piste ${i + 1}"></label>
          <details class="mx-more"><summary>🎛️ Plus de réglages</summary>
            ${MIX_KNOBS.map((kn) => `<label class="mx-row"><span>${kn.icon} ${kn.name} <output data-o="${kn.k}">${kn.fmt(m[kn.k] ?? kn.def)}</output></span>
              <input type="range" data-k="${kn.k}" min="${kn.min}" max="${kn.max}" step="${kn.step}" value="${m[kn.k] ?? kn.def}" aria-label="${kn.name} piste ${i + 1}"></label>`).join('')}
          </details></div>`;
      }).join('');
    }
    function renderMaster() {
      const m = window.Pulse.getMix().master;
      $('[data-g="volume"]', sh).value = settings.volume; $('[data-o="volume"]', sh).textContent = Math.round(settings.volume * 100) + ' %';
      EQ_KNOBS.forEach(([k]) => { $(`[data-g="${k}"]`, sh).value = m[k]; $(`[data-o="${k}"]`, sh).textContent = dbFmt(m[k]); });
      const c = $('.mx-comp', sh); c.setAttribute('aria-pressed', m.comp); c.textContent = m.comp ? '🧲 Compresseur : allumé' : '🧲 Compresseur : éteint';
    }
    render(); renderMaster();
    const changed = () => { saveMix(); updateMixButtons(); };
    list.addEventListener('input', (e) => {
      const r = e.target.closest('input[data-k]'); if (!r) return;
      const i = +r.closest('.mx-strip').dataset.i, k = r.dataset.k, v = +r.value;
      window.Pulse.setMix(i, { [k]: v });
      const kn = MIX_KNOBS.find((x) => x.k === k);
      $(`output[data-o="${k}"]`, r.closest('.mx-row')).textContent = kn ? kn.fmt(v) : Math.round(v * 100) + ' %';
      changed();
    });
    // double-toucher un curseur le remet à sa place
    list.addEventListener('dblclick', (e) => {
      const r = e.target.closest('input[data-k]'); if (!r) return;
      const kn = MIX_KNOBS.find((x) => x.k === r.dataset.k); r.value = kn ? kn.def : 1; r.dispatchEvent(new Event('input', { bubbles: true }));
    });
    list.addEventListener('click', (e) => {
      const b = e.target.closest('.mx-mute, .mx-solo'); if (!b) return;
      const i = +b.closest('.mx-strip').dataset.i, k = b.classList.contains('mx-mute') ? 'mute' : 'solo';
      const on = b.getAttribute('aria-pressed') !== 'true';
      // muet et solo sur la même piste ne vont pas ensemble : l'un enlève l'autre
      const other = k === 'mute' ? 'solo' : 'mute';
      window.Pulse.setMix(i, on ? { [k]: true, [other]: false } : { [k]: false }); b.setAttribute('aria-pressed', on);
      if (on) $(k === 'mute' ? '.mx-solo' : '.mx-mute', b.closest('.mx-strip')).setAttribute('aria-pressed', 'false');
      changed();
    });
    sh.addEventListener('input', (e) => {
      const r = e.target.closest('input[data-g]'); if (!r) return;
      if (r.dataset.g === 'volume') { settings.volume = +r.value; saveSettings(); }
      else window.Pulse.setMaster({ [r.dataset.g]: +r.value });
      renderMaster(); changed();
    });
    $('.mx-comp', sh).addEventListener('click', () => { window.Pulse.setMaster({ comp: !window.Pulse.getMix().master.comp }); renderMaster(); changed(); });
    $('.mx-reset', sh).addEventListener('click', () => {
      window.Pulse.resetMix(); settings.volume = 0.7; saveSettings(); render(); renderMaster(); changed();
      toast('↺ Table de mixage remise à zéro');
    });
    // vumètres qui bougent avec le son, et nouvelles pistes quand le code change
    let raf = 0;
    const loop = () => {
      if (!sh.isConnected) { cancelAnimationFrame(raf); return; }
      const tr = window.Pulse.getTracks();
      const now = tr.map((t) => t.index + (t.pat ? t.pat.src : '')).join('|');
      if (now !== sig && !list.contains(document.activeElement)) render();
      $$('.mx-strip', list).forEach((st) => {
        const lv = window.Pulse.isPlaying() ? window.Pulse.meter(+st.dataset.i) : 0;
        const bar = $('.mx-vu i', st), old = +bar.dataset.l || 0, l = Math.max(lv, old * 0.88);
        bar.dataset.l = l; bar.style.transform = `scaleX(${Math.min(1, Math.sqrt(l)).toFixed(3)})`;
        bar.parentNode.classList.toggle('hot', l > 0.95);
      });
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    bump('mixer');
  }

  /* ---------- Mode scène : le code en grand sur des images qui dansent ---------- */
  let closeStage = null;
  function openStage(ed) {
    if (closeStage) return;
    const stage = el(`<div class="stage" role="dialog" aria-modal="true" aria-label="Mode scène">
      <canvas class="stage-bg" aria-hidden="true"></canvas>
      <div class="stage-top"><span class="stage-title"><span class="neon-only glitch" data-t="PULSE CODE">PULSE CODE</span><span class="rainbow-only">🎬 Mode scène</span></span><span class="stage-info" aria-live="off"></span>
        <button class="btn stage-look" title="Changer le style de la scène"></button>
        <button class="btn mix-btn stage-mix" title="Table de mixage" aria-label="Table de mixage">🎚️<span class="wide-only"> Mixage</span></button>
        <button class="btn stage-exit">✕ Quitter<span class="wide-only"> la scène</span></button></div>
      <div class="stage-main">
        <div class="stage-code"></div>
        <div class="stage-side neon-only" aria-hidden="true">
          <div class="hud hud-orb"><div class="hud-in"><canvas class="orb"></canvas></div></div>
          <div class="hud hud-rolls"><div class="hud-in"><canvas class="rolls"></canvas></div></div>
        </div>
      </div></div>`);
    const home = ed.root.parentNode, after = ed.root.nextSibling;
    $('.stage-code', stage).appendChild(ed.root);
    document.body.appendChild(stage);
    document.body.classList.add('on-stage');
    ed.refresh(); // le code est plus grand sur scène : on recalcule la hauteur
    const onResize = () => ed.refresh();
    window.addEventListener('resize', onResize);
    try { if (stage.requestFullscreen && !isTouch) stage.requestFullscreen().catch(() => {}); } catch (e) { /* pas de plein écran */ }

    const cv = $('.stage-bg', stage), g = cv.getContext('2d'), info = $('.stage-info', stage);
    const ripples = [], sparks = [];
    let flash = 0, raf = 0, W = 0, H = 0, dpr = 1, scope = null;
    // zone des pistes : sous le code s'il reste de la place (téléphone), sinon derrière le code
    let zTop = 0, zH = 0;
    const zone = () => {
      const r = ed.root.getBoundingClientRect(), below = H * 0.8 - r.bottom;
      if (below > 140) { zTop = r.bottom + 16; zH = below - 16; } else { zTop = H * 0.14; zH = H * 0.62; }
    };
    const laneH = (n) => Math.min(90, zH / Math.max(1, n));
    const laneY = (i, n) => { const h = laneH(n); return zTop + h * (i + 0.5) + (zH - h * n) / 2; };
    const playX = () => W * 0.3;
    const onHit = (h) => {
      const n = window.Pulse.getTracks().length, col = TRACK_COLORS[h.track % TRACK_COLORS.length];
      const y = laneY(h.track, n);
      ripples.push({ x: playX(), y, r: 6, col, life: 1 });
      colorFlare[h.track % 8] = 1;
      if (h.kind === 'drum' && /^(bd|kick)/.test(h.value)) { flash = 1; kickJolt = 1; }
      else if (h.kind === 'drum' && /^(sd|cp|rim)/.test(h.value)) flash = Math.max(flash, 0.45);
      if (!reduceMotion) for (let k = 0; k < 7; k++) {
        const a = Math.random() * Math.PI * 2, v = 1.5 + Math.random() * 3.5;
        sparks.push({ x: playX(), y, vx: Math.cos(a) * v + 1.5, vy: Math.sin(a) * v, col, life: 1 });
      }
      if (ripples.length > 60) ripples.splice(0, ripples.length - 60);
      if (sparks.length > 300) sparks.splice(0, sparks.length - 300);
    };
    hitListeners.add(onHit);

    // ---- style « Néon » : tout en bleu électrique, éclair qui danse, rouleaux de notes ----
    let look = settings.stageLook === 'rainbow' ? 'rainbow' : 'neon';
    const lookBtn = $('.stage-look', stage);
    const setLook = (l) => {
      look = l; neonOn = l === 'neon';
      stage.classList.toggle('look-neon', neonOn);
      lookBtn.innerHTML = neonOn ? '🌈<span class="wide-only"> Arc-en-ciel</span>' : '💠<span class="wide-only"> Néon</span>';
      lookBtn.setAttribute('aria-label', neonOn ? 'Style arc-en-ciel' : 'Style néon');
      settings.stageLook = l; saveSettings();
      requestAnimationFrame(() => { ed.refresh(); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cv.width, cv.height); });
    };
    lookBtn.addEventListener('click', () => setLook(look === 'neon' ? 'rainbow' : 'neon'));
    const orbCv = $('.orb', stage), og = orbCv.getContext('2d'), rollCv = $('.rolls', stage), rg2 = rollCv.getContext('2d');
    let energy = 0, kickJolt = 0;
    const colorFlare = []; // chaque piste fait briller les fils de sa couleur
    // particules de la boule : angles sur la sphère + distance au centre
    const ORB_N = isTouch ? 260 : 420;
    const orb = Array.from({ length: ORB_N }, () => {
      const th = Math.random() * Math.PI * 2, ph = Math.acos(2 * Math.random() - 1);
      return { x: Math.sin(ph) * Math.cos(th), y: Math.cos(ph), z: Math.sin(ph) * Math.sin(th),
        c: Math.floor(Math.random() * 8), r: 0.55 + 0.45 * Math.pow(Math.random(), 0.6), s1: Math.random() * 10, s2: Math.random() * 10, px: null, py: null };
    });
    let orbT = 0, orbLast = performance.now();
    function drawOrb(ow, oh) {
      const nowMs = performance.now(), dt = Math.min(0.05, (nowMs - orbLast) / 1000); orbLast = nowMs;
      const speed = (reduceMotion ? 0.25 : 1) * (0.35 + 2.4 * energy + 1.5 * kickJolt);
      orbT += dt * (0.6 + energy);
      const cx = ow / 2, cy = oh / 2, R = Math.min(ow, oh) * (0.22 + 0.16 * energy + 0.05 * kickJolt);
      const rotY = orbT * 0.5, rotX = 0.35 + Math.sin(orbT * 0.23) * 0.25;
      const cyR = Math.cos(rotY), syR = Math.sin(rotY), cxR = Math.cos(rotX), sxR = Math.sin(rotX);
      // halo doux au centre
      const halo = og.createRadialGradient(cx, cy, 0, cx, cy, R * 1.5);
      halo.addColorStop(0, `rgba(40, 170, 230, ${0.03 + 0.07 * energy})`); halo.addColorStop(1, 'rgba(0, 0, 0, 0)');
      og.globalCompositeOperation = 'lighter';
      og.fillStyle = halo; og.fillRect(0, 0, ow, oh);
      // 3 tracés selon la profondeur : derrière (pâle), milieu, devant (vif)
      // une couleur par piste (comme dans le code), 3 profondeurs par couleur
      const nCol = Math.max(3, Math.min(8, window.Pulse.getTracks().length || 3));
      const paths = Array.from({ length: nCol }, () => [new Path2D(), new Path2D(), new Path2D()]);
      for (const p of orb) {
        // un courant invisible fait glisser chaque particule sur la sphère (des fils souples, sans pôle où s'entasser)
        const q = 2.6, ph2 = orbT * 0.8;
        let fx = Math.sin(p.y * q + ph2 + p.s1 * 0.3) + 0.6 * Math.sin(p.z * q * 1.7 - ph2 * 1.3);
        let fy = Math.sin(p.z * q - ph2 * 0.9 + p.s2 * 0.3) + 0.6 * Math.sin(p.x * q * 1.7 + ph2 * 1.1);
        let fz = Math.sin(p.x * q + ph2 * 0.7) + 0.6 * Math.sin(p.y * q * 1.7 - ph2);
        const dot = fx * p.x + fy * p.y + fz * p.z;
        fx -= dot * p.x; fy -= dot * p.y; fz -= dot * p.z;           // on reste collé à la sphère
        const st = dt * speed * 1.1;
        p.x += fx * st; p.y += fy * st; p.z += fz * st;
        const len = Math.hypot(p.x, p.y, p.z) || 1; p.x /= len; p.y /= len; p.z /= len;
        // de temps en temps une particule renaît ailleurs : la boule reste bien ronde
        if (Math.random() < dt * 0.9) {
          const th = Math.random() * Math.PI * 2, c = 2 * Math.random() - 1, sn = Math.sqrt(1 - c * c);
          p.x = sn * Math.cos(th); p.y = c; p.z = sn * Math.sin(th); p.px = null;
        }
        const rr = p.r * (1 + 0.08 * Math.sin(orbT * 3 + p.s1 * 2) * (0.3 + energy) + 0.12 * kickJolt * Math.sin(p.s2 * 7));
        const x = rr * p.x, y = rr * p.y, z = rr * p.z;
        let x2 = x * cyR + z * syR, z2 = -x * syR + z * cyR;       // rotation autour de l'axe vertical
        const y2 = y * cxR - z2 * sxR; z2 = y * sxR + z2 * cxR;     // légère inclinaison
        const k = 1 / (1.9 - z2 * 0.6);
        const sx = cx + x2 * R * k * 1.9, sy = cy + y2 * R * k * 1.9;
        if (p.px !== null && Math.abs(sx - p.px) < R * 0.5 && Math.abs(sy - p.py) < R * 0.5) {
          const layer = z2 < -0.3 ? 0 : z2 < 0.3 ? 1 : 2;
          const pc = paths[p.c % nCol][layer]; pc.moveTo(p.px, p.py); pc.lineTo(sx, sy);
        }
        p.px = sx; p.py = sy;
      }
      og.lineCap = 'round';
      const glow = 0.35 + 0.65 * energy;
      paths.forEach((layers, ci) => {
        const col = TRACK_COLORS[ci % TRACK_COLORS.length], boost = 0.6 + 0.8 * (colorFlare[ci] || 0);
        [[0.3, 0.8], [0.6, 1.1], [0.9, 1.4]].forEach(([al, lw], i) => {
          og.strokeStyle = col; og.globalAlpha = Math.min(1, al * glow * boost); og.lineWidth = lw;
          og.stroke(layers[i]);
        });
        colorFlare[ci] = (colorFlare[ci] || 0) * 0.9;
      });
      // petit cœur lumineux, flou (pas une bille blanche)
      const core = og.createRadialGradient(cx, cy, 0, cx, cy, R * 0.45);
      core.addColorStop(0, `rgba(120, 220, 255, ${0.04 + 0.12 * energy})`); core.addColorStop(1, 'rgba(92, 225, 255, 0)');
      og.globalAlpha = 1; og.fillStyle = core; og.fillRect(cx - R, cy - R, R * 2, R * 2);
      og.globalCompositeOperation = 'source-over';
      kickJolt *= 0.88;
    }
    const fit = (c) => { const w = c.clientWidth, h = c.clientHeight; if (c.width !== Math.round(w * dpr) || c.height !== Math.round(h * dpr)) { c.width = Math.round(w * dpr); c.height = Math.round(h * dpr); } return [w, h]; };
    function drawNeon() {
      const playing = window.Pulse.isPlaying(), tracks = window.Pulse.getTracks();
      info.textContent = playing ? `${Math.round(window.Pulse.getBpm())} bpm · ${tracks.length} piste${tracks.length > 1 ? 's' : ''}` : 'Appuie sur ▶ pour jouer';
      // niveau du son
      let level = 0;
      const an = window.Pulse.analyser();
      if (an && playing) {
        if (!scope || scope.length !== an.fftSize) scope = new Uint8Array(an.fftSize);
        an.getByteTimeDomainData(scope);
        let sum = 0; for (let i = 0; i < scope.length; i += 4) { const v = (scope[i] - 128) / 128; sum += v * v; }
        level = Math.sqrt(sum / (scope.length / 4));
      }
      energy = Math.max(energy * 0.92, Math.min(1, level * 3.2 + flash * 0.6));
      // La boule d'énergie : des centaines de particules glissent sur une sphère qui tourne,
      // en laissant des traînées lumineuses (une pelote de fils électriques qui gonfle avec le son)
      const [ow, oh] = fit(orbCv);
      og.setTransform(dpr, 0, 0, dpr, 0, 0);
      og.globalCompositeOperation = 'source-over';
      og.fillStyle = `rgba(0, 0, 0, ${reduceMotion ? 0.3 : 0.13})`; og.fillRect(0, 0, ow, oh);
      drawOrb(ow, oh);
      // Les rouleaux de notes : une bande par piste, qui défile sous une ligne fixe
      const [rw, rh] = fit(rollCv);
      rg2.setTransform(dpr, 0, 0, dpr, 0, 0);
      rg2.globalCompositeOperation = 'source-over';
      rg2.fillStyle = '#000'; rg2.fillRect(0, 0, rw, rh);
      const n = Math.max(1, tracks.length), scopeH = Math.min(70, rh * 0.25), bandH = (rh - scopeH - 8) / n;
      const now = window.Pulse.now(), cyc = 2, px = rw * 0.5;
      if (playing) tracks.forEach((tr, i) => {
        const y0 = 4 + i * bandH, v = tr.vitesse, tcol = TRACK_COLORS[i % TRACK_COLORS.length];
        const from = Math.floor((now - cyc / 2) * v), to = Math.ceil((now + cyc / 2) * v);
        // valeurs de la piste pour placer les notes en hauteur
        const vals = [];
        for (let c = from; c <= to && c - from < 64; c++) { let evs = []; try { evs = tr.events(c); } catch (e) { /* */ } evs.forEach((e) => vals.push({ c, e })); }
        const num = (val) => { const m = window.Pulse.noteToMidi(String(val)); return m !== null ? m : (parseFloat(val) || 0); };
        let lo = Infinity, hi = -Infinity;
        vals.forEach(({ e }) => { const k = tr.kind === 'note' ? num(e.value) : 0; lo = Math.min(lo, k); hi = Math.max(hi, k); });
        const span = Math.max(1, hi - lo);
        for (const { c, e } of vals) {
          const x = px + ((c + e.start) / v - now) * (rw / cyc), w = Math.max(2, (e.dur / v) * (rw / cyc) - 2);
          if (x > rw || x + w < 0) continue;
          const k = tr.kind === 'note' ? (num(e.value) - lo) / span : 0.5;
          const hh = Math.max(3, bandH * 0.16), y = y0 + 3 + (1 - k) * (bandH - hh - 6);
          const on = x <= px && px < x + w;
          rg2.fillStyle = tcol; rg2.globalAlpha = on ? 1 : 0.7;
          rg2.fillRect(x, y, w, hh);
          if (on) { rg2.fillStyle = '#ffffff'; rg2.globalAlpha = 0.45; rg2.fillRect(x, y, w, hh); }
        }
        rg2.globalAlpha = 0.25; rg2.fillStyle = tcol; rg2.fillRect(0, y0 + bandH - 1, rw, 1);
      });
      rg2.globalAlpha = 0.9; rg2.fillStyle = '#5ce1ff'; rg2.fillRect(px, 0, 1, rh - scopeH - 4);
      // l'onde du son (comme ._scope())
      if (an && playing) {
        const sg = rg2.createLinearGradient(0, 0, rw, 0); sg.addColorStop(0, '#a78bfa'); sg.addColorStop(0.5, '#22d3ee'); sg.addColorStop(1, '#f472b6');
        rg2.globalAlpha = 1; rg2.strokeStyle = sg; rg2.lineWidth = 1.5; rg2.shadowColor = '#a78bfa'; rg2.shadowBlur = 8;
        rg2.beginPath();
        const base = rh - scopeH / 2 - 2, step = scope.length / rw;
        for (let x = 0; x < rw; x += 2) { const yv = base + ((scope[Math.floor(x * step)] - 128) / 128) * scopeH * 0.9; x ? rg2.lineTo(x, yv) : rg2.moveTo(x, yv); }
        rg2.stroke(); rg2.shadowBlur = 0;
      }
      rg2.globalAlpha = 1;
      flash *= 0.9;
      if (!reduceMotion) stage.style.setProperty('--kick', flash.toFixed(3));
    }

    function frame() {
      raf = requestAnimationFrame(frame);
      if (look === 'neon') { dpr = Math.min(2, window.devicePixelRatio || 1); drawNeon(); return; }
      dpr = Math.min(2, window.devicePixelRatio || 1);
      const w = cv.clientWidth, h = cv.clientHeight;
      if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); }
      W = w; H = h; zone();
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      // fond : léger fondu pour laisser des traînées
      g.globalCompositeOperation = 'source-over';
      g.fillStyle = 'rgba(6, 6, 14, 0.28)'; g.fillRect(0, 0, W, H);
      const t = performance.now() / 1000;
      if (flash > 0.01) {
        const rg = g.createRadialGradient(W * 0.5, H * 0.5, 0, W * 0.5, H * 0.5, Math.max(W, H) * 0.7);
        rg.addColorStop(0, `rgba(167, 139, 250, ${0.22 * flash})`); rg.addColorStop(1, 'rgba(34, 211, 238, 0)');
        g.fillStyle = rg; g.fillRect(0, 0, W, H);
      }
      // halos qui tournent doucement
      for (let k = 0; k < 3; k++) {
        const cx = W * (0.5 + 0.35 * Math.cos(t * 0.13 + k * 2.1)), cy = H * (0.5 + 0.3 * Math.sin(t * 0.17 + k * 1.7));
        const rg = g.createRadialGradient(cx, cy, 0, cx, cy, Math.max(W, H) * 0.35);
        rg.addColorStop(0, ['rgba(167,139,250,0.05)', 'rgba(34,211,238,0.045)', 'rgba(244,114,182,0.045)'][k]); rg.addColorStop(1, 'rgba(0,0,0,0)');
        g.fillStyle = rg; g.fillRect(0, 0, W, H);
      }
      const tracks = window.Pulse.getTracks(), playing = window.Pulse.isPlaying();
      info.textContent = playing ? `${Math.round(window.Pulse.getBpm())} bpm · ${tracks.length} piste${tracks.length > 1 ? 's' : ''}` : 'Appuie sur ▶ pour jouer';
      const px = playX(), ppc = W * 0.42, now = window.Pulse.now();
      g.globalCompositeOperation = 'lighter';
      if (playing) tracks.forEach((tr, i) => {
        const col = TRACK_COLORS[i % TRACK_COLORS.length], y = laneY(i, tracks.length);
        const lh = laneH(tracks.length);
        const v = tr.vitesse, from = Math.floor((now - px / ppc) * v), to = Math.ceil((now + (W - px) / ppc) * v);
        g.globalAlpha = 0.12; g.fillStyle = col; g.fillRect(0, y - 0.5, W, 1);
        for (let c = from; c <= to && c - from < 64; c++) {
          let evs = []; try { evs = tr.events(c); } catch (e) { /* ignore */ }
          for (const e of evs) {
            const x = px + ((c + e.start) / v - now) * ppc, ew = Math.max(4, (e.dur / v) * ppc - 3);
            if (x > W || x + ew < 0) continue;
            let dy = 0;
            if (tr.kind === 'note') {
              const m = window.Pulse.noteToMidi(String(e.value)), n = m !== null ? m : parseFloat(e.value) || 0;
              dy = (((n % 12) + 12) % 12 / 11 - 0.5) * lh * 0.6;
            }
            const on = x <= px && px < x + ew;
            g.globalAlpha = on ? 0.7 : 0.3; g.fillStyle = col;
            if (on) { g.globalAlpha = 0.25; roundRect(g, x - 4, y + dy - 11, ew + 8, 22, 11); g.fill(); g.globalAlpha = 0.75; }
            roundRect(g, x, y + dy - 7, ew, 14, 7); g.fill();
          }
        }
      });
      g.globalAlpha = 1;
      // la tête de lecture
      const pg = g.createLinearGradient(0, 0, 0, H);
      pg.addColorStop(0, 'rgba(255,255,255,0)'); pg.addColorStop(0.5, 'rgba(255,255,255,0.55)'); pg.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = pg; g.fillRect(px - 1, 0, 2, H);
      // ondes et étincelles
      for (const r of ripples) {
        r.r += 2.4; r.life -= 0.022;
        g.globalAlpha = Math.max(0, r.life) * 0.8; g.strokeStyle = r.col; g.lineWidth = 2;
        g.beginPath(); g.arc(r.x, r.y, r.r, 0, Math.PI * 2); g.stroke();
      }
      while (ripples.length && ripples[0].life <= 0) ripples.shift();
      for (const p of sparks) {
        p.x += p.vx; p.y += p.vy; p.vx *= 0.97; p.vy = p.vy * 0.97 + 0.03; p.life -= 0.02;
        g.globalAlpha = Math.max(0, p.life); g.fillStyle = p.col;
        g.beginPath(); g.arc(p.x, p.y, 2.2, 0, Math.PI * 2); g.fill();
      }
      for (let k = sparks.length - 1; k >= 0; k--) if (sparks[k].life <= 0) sparks.splice(k, 1);
      // l'onde du son, en bas
      const an = window.Pulse.analyser();
      if (an && playing) {
        if (!scope || scope.length !== an.fftSize) scope = new Uint8Array(an.fftSize);
        an.getByteTimeDomainData(scope);
        const base = H * 0.86, amp = H * 0.1;
        const gr = g.createLinearGradient(0, 0, W, 0);
        gr.addColorStop(0, '#a78bfa'); gr.addColorStop(0.5, '#22d3ee'); gr.addColorStop(1, '#f472b6');
        g.strokeStyle = gr;
        g.beginPath();
        const step = scope.length / W;
        for (let x = 0; x < W; x += 3) { const yv = base + ((scope[Math.floor(x * step)] - 128) / 128) * amp; x ? g.lineTo(x, yv) : g.moveTo(x, yv); }
        g.globalAlpha = 0.2; g.lineWidth = 9; g.stroke();   // halo (plus léger qu'un flou)
        g.globalAlpha = 0.9; g.lineWidth = 3; g.stroke();
      }
      g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
      flash *= 0.9;
      if (!reduceMotion) stage.style.setProperty('--kick', flash.toFixed(3));
    }
    setLook(look);
    frame();

    const onKey = (e) => { if (e.key === 'Escape' && !document.fullscreenElement && !document.querySelector('.sheet-back')) close(); };
    const onFs = () => { /* sortie du plein écran par Échap : on reste sur la scène */ };
    // bouton « retour » du téléphone : il ferme la scène (et pas le Studio)
    history.pushState({ stage: 1 }, '');
    const onPop = () => {
      const sh = document.querySelector('.sheet-back');
      if (sh) { (sh.close || (() => sh.remove()))(); history.pushState({ stage: 1 }, ''); return; }
      close(true);
    };
    window.addEventListener('popstate', onPop);
    function close(fromBack) {
      window.removeEventListener('popstate', onPop);
      if (fromBack !== true && history.state && history.state.stage) history.back();
      cancelAnimationFrame(raf);
      hitListeners.delete(onHit);
      neonOn = false;
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('fullscreenchange', onFs);
      window.removeEventListener('resize', onResize);
      if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
      if (home && home.isConnected) home.insertBefore(ed.root, after && after.parentNode === home ? after : null);
      stage.remove();
      document.body.classList.remove('on-stage');
      ed.refresh();
      closeStage = null;
    }
    $('.stage-exit', stage).addEventListener('click', () => close());
    $('.stage-mix', stage).addEventListener('click', openMixer); updateMixButtons();
    document.addEventListener('keydown', onKey);
    document.addEventListener('fullscreenchange', onFs);
    closeStage = close;
    if (!window.Pulse.isPlaying()) ed.play();
  }

  /* ---------- À propos / confidentialité ---------- */
  function renderAbout() {
    view.innerHTML = `<div class="container" style="max-width:780px">
      <div class="page-head fade-in"><div class="eyebrow">À propos</div><h1 class="section-title">Pulse et ta vie privée</h1></div>
      <div class="lesson"><div class="prose">
        <p><strong>Pulse ne collecte aucune donnée.</strong> Pas de compte, pas de publicité, pas de traceur, pas de statistiques envoyées.</p>
        <p>Ta progression, tes badges, ton surnom et tes réglages restent uniquement sur cet appareil (dans sa mémoire locale). Tu peux tout effacer à tout moment depuis ⚙️ Réglages.</p>
        <p>Les sons sont fabriqués en direct par ton appareil : rien n'est téléchargé pendant que tu joues. Les seuls liens vers d'autres sites (dans la leçon « Aller plus loin ») s'ouvrent dans ton navigateur.</p>
        <p><strong>Mises à jour :</strong> l'appli Android installée sans Google Play regarde au plus une fois par semaine s'il existe une nouvelle version. Elle lit seulement un petit fichier public sur GitHub (le numéro de la dernière version) et n'envoie rien sur toi. Tu peux l'arrêter dans ⚙️ Réglages. Avec Google Play, c'est Google Play qui s'occupe des mises à jour.</p>
        <p>Pulse est inspiré par <a href="https://strudel.cc" target="_blank" rel="noopener">Strudel</a>, <a href="https://tidalcycles.org" target="_blank" rel="noopener">TidalCycles</a> et la communauté <a href="https://toplap.org" target="_blank" rel="noopener">TOPLAP</a>.</p>
      </div></div></div>`;
  }

  /* =====================================================================
     NOUVEAUTÉS ET MISES À JOUR
     - « Nouveautés » : après une mise à jour, une fenêtre dit ce qui a changé (js/changelog.js).
     - Mise à jour : seulement l'appli Android installée à la main (Google Play met à jour tout seul, le site est
       toujours à jour). Elle lit version.json sur GitHub (une fois par semaine au plus) et propose de télécharger.
     ===================================================================== */
  const CHANGELOG = window.PULSE_CHANGELOG || [];
  const APP_VERSION = CHANGELOG.length ? CHANGELOG[0].version : '0';
  const UPDATE_URL = 'https://raw.githubusercontent.com/grecdel/Live-Coding-/main/version.json';
  const APK_URL = 'https://github.com/grecdel/Live-Coding-/raw/main/android/dist/pulse.apk';
  function vcmp(a, b) {
    const x = String(a).split('.').map((n) => parseInt(n, 10) || 0), y = String(b).split('.').map((n) => parseInt(n, 10) || 0);
    for (let i = 0; i < 3; i++) if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) - (y[i] || 0);
    return 0;
  }
  function androidInfo() { try { return ANDROID && ANDROID.appInfo ? JSON.parse(ANDROID.appInfo()) : null; } catch (e) { return null; } }
  function canCheckUpdates() { const i = androidInfo(); return !!(i && i.version && !i.store); }
  function installedVersion() { const i = androidInfo(); return (i && i.version) || APP_VERSION; }
  const notesHTML = (list) => list.map((v) => `<h3 class="news-v">Version ${esc(v.version)}</h3><ul class="news-list">${v.notes.map((n) => `<li>${esc(n)}</li>`).join('')}</ul>`).join('');

  function showNews(list) {
    if (!list.length) return;
    openSheet(`<h2>✨ Quoi de neuf ? <button class="btn-icon" data-close aria-label="Fermer">✕</button></h2>
      ${notesHTML(list)}
      <div style="display:flex;justify-content:flex-end;margin-top:14px"><button class="btn btn-primary" data-close>Super !</button></div>`, 'Nouveautés');
  }
  function maybeShowNews() {
    const seen = store.get('seenVersion', '');
    store.set('seenVersion', APP_VERSION);
    // un tout nouveau joueur n'a pas besoin de la liste des changements
    const veteran = stats.plays > 0 || doneSet('lessons').size > 0;
    if (veteran && vcmp(APP_VERSION, seen || '0') > 0) setTimeout(() => showNews(CHANGELOG.filter((v) => vcmp(v.version, seen || '0') > 0).slice(0, 3)), 800);
  }
  async function checkUpdate(manual) {
    if (!canCheckUpdates()) return;
    if (!manual) {
      if (settings.autoUpdate === 'off' || !navigator.onLine) return;
      if (Date.now() - store.get('updateCheck', 0) < 7 * 864e5) return;
    }
    store.set('updateCheck', Date.now());
    if (manual) toast('🔄 Je regarde s\'il existe une nouvelle version…');
    let info = null;
    try { const r = await fetch(UPDATE_URL, { cache: 'no-store' }); if (r.ok) info = await r.json(); } catch (e) { /* pas de réseau */ }
    if (!info || typeof info.version !== 'string') { if (manual) toast('Pas de connexion à internet : réessaie plus tard.'); return; }
    const mine = installedVersion();
    if (vcmp(info.version, mine) <= 0) { if (manual) toast('👍 Tu as déjà la dernière version (' + mine + ').'); return; }
    if (!manual && store.get('skipVersion', '') === info.version) return;
    const notes = Array.isArray(info.notes) ? info.notes.filter((n) => typeof n === 'string').slice(0, 8) : [];
    const sh = openSheet(`<h2>🎁 Nouvelle version ${esc(info.version)} <button class="btn-icon" data-close aria-label="Fermer">✕</button></h2>
      <p>Tu as la version ${esc(mine)}. Voici ce qui change :</p>
      ${notes.length ? `<ul class="news-list">${notes.map((n) => `<li>${esc(n)}</li>`).join('')}</ul>` : ''}
      <p class="muted" style="font-size:.95rem">Ta progression, tes badges et ton code sont gardés. Après le téléchargement, ouvre le fichier pour installer la nouvelle version par-dessus.</p>
      <div style="display:flex;gap:10px;flex-wrap:wrap;justify-content:flex-end"><button class="btn" data-later>Plus tard</button><button class="btn btn-primary" data-get>📥 Télécharger</button></div>`, 'Nouvelle version');
    $('[data-later]', sh).addEventListener('click', () => { store.set('skipVersion', info.version); sh.close(); });
    $('[data-get]', sh).addEventListener('click', () => {
      sh.close();
      let ok = false; try { ok = ANDROID.openUpdate(APK_URL); } catch (e) { /* ancienne appli */ }
      toast(ok ? '📥 Téléchargement lancé : ouvre le fichier quand il est arrivé.' : 'Impossible d\'ouvrir le téléchargement.');
    });
  }

  /* =====================================================================
     ROUTEUR
     ===================================================================== */
  const ROUTES = { accueil: renderHome, apprendre: renderLearn, exercices: renderExercises, materiel: renderGear, studio: renderStudio, badges: renderBadges, apropos: renderAbout };
  const TITLES = { accueil: 'Pulse — Fais de la musique avec du code', apprendre: 'Leçons · Pulse', exercices: 'Défis · Pulse', materiel: 'Matériel · Pulse', studio: 'Studio · Pulse', badges: 'Badges · Pulse', apropos: 'À propos · Pulse' };
  let lastRoute = null;
  let bgStudio = false; // la musique du Studio continue pendant qu'on regarde une autre page

  function router() {
    const [name, arg] = location.hash.replace(/^#/, '').split('/');
    const r = Object.prototype.hasOwnProperty.call(ROUTES, name) ? name : 'accueil';
    // on change de page : l'ancienne bulle ne concerne plus ce qu'on voit
    if (r + '/' + (arg || '') !== lastRoute) { const t = $('#toast'); if (t) t.classList.remove('show'); }
    // la musique continue sur les pages sans code (badges, matériel, à propos) ; ■ en haut l'arrête
    const quiet = ['badges', 'materiel', 'apropos'].includes(r);
    if (quiet && lastRoute && lastRoute.startsWith('studio/') && window.Pulse.isPlaying()) bgStudio = true;
    else if (!quiet && !(r === 'studio' && bgStudio)) bgStudio = false;
    if (window.Pulse.isPlaying() && !quiet && !(r === 'studio' && bgStudio)) window.Pulse.stop();
    if (r === 'studio') bgStudio = false;
    if (closeStage) closeStage();
    activeEditor = null;
    closeTerm();
    $$('.sheet-back').reverse().forEach(n => n.close());
    ROUTES[r](arg);
    $$('.nav a, .tabbar a').forEach((a) => a.classList.toggle('active', a.dataset.route === r));
    const key = r + '/' + (arg || '');
    if (key !== lastRoute) window.scrollTo({ top: 0, behavior: 'instant' });
    lastRoute = key;
    document.title = TITLES[r];
    setTimeout(showNextBadge, 400);
  }

  window.addEventListener('hashchange', router);
  $('#global-stop').addEventListener('click', () => window.Pulse.stop());
  $('#settings-btn').addEventListener('click', openSettings);
  document.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key === '.') { e.preventDefault(); window.Pulse.stop(); }
    if (e.key === 'Escape') closeTerm();
  });
  // l'appli Android appelle ceci quand elle passe en arrière-plan
  window.PulseApp = { onNativeProjectResult, pause: () => { playbackEpoch++; if (window.Pulse.isRecording()) finishRecording(); window.Pulse.stop(); } };
  if (ANDROID && typeof ANDROID.openExternal === 'function') document.addEventListener('click', e => {
    const a = e.target.closest('a[href]');
    if (!a || !a.href.startsWith('https://') || a.href.startsWith('https://pulse.local/')) return;
    e.preventDefault();
    try { if (!ANDROID.openExternal(a.href)) toast('Lien externe non autorisé.'); }
    catch (err) { toast('Impossible d’ouvrir le lien.'); }
  });

  applySettings();
  updateStarCount();
  requestAnimationFrame(drawViz);
  router();
  checkBadges();
  maybeShowNews();
  setTimeout(() => checkUpdate(false), 4000);
})();
