/* Pulse Code — les avatars maison : 12 petites créatures musicales dessinées pour Pulse (aucune image externe). */
(function () {
  'use strict';
  const INK = '#1e1838';
  // un œil : blanc, pupille et petit reflet
  const eye = (x, y, r = 4.2) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff"/><circle cx="${x + r * 0.15}" cy="${y + r * 0.1}" r="${r * 0.5}" fill="${INK}" stroke="none"/><circle cx="${x + r * 0.35}" cy="${y - r * 0.25}" r="${r * 0.18}" fill="#fff" stroke="none"/>`;
  const smile = (x, y, w = 8) => `<path d="M${x - w / 2} ${y}q${w / 2} ${w * 0.55} ${w} 0" fill="none"/>`;
  const cheek = (x, y) => `<ellipse cx="${x}" cy="${y}" rx="2.6" ry="1.6" fill="#ff8fab" stroke="none" opacity=".7"/>`;

  const LIST = [
    { id: 'bip', name: 'Bip l’enceinte', bg: '#ddd6fe', art: `
      <rect x="15" y="9" width="34" height="47" rx="8" fill="#7c5cff"/>
      ${eye(25, 20)}${eye(39, 20)}
      <circle cx="32" cy="39" r="11" fill="#2a2350"/><circle cx="32" cy="39" r="5" fill="#c4b5fd"/>
      ${cheek(20, 28)}${cheek(44, 28)}` },
    { id: 'kassi', name: 'Kassi la cassette', bg: '#ffedd5', art: `
      <rect x="7" y="16" width="50" height="33" rx="6" fill="#fb923c"/>
      <rect x="13" y="20" width="38" height="9" rx="2" fill="#fff7ed"/>
      <path d="M17 24.5h30" stroke="#fdba74" stroke-width="1.6"/>
      ${eye(23, 38, 5.5)}${eye(41, 38, 5.5)}
      ${smile(32, 43, 6)}
      <path d="M18 49l3-5h22l3 5" fill="#fdba74"/>` },
    { id: 'boum', name: 'Boum la grosse caisse', bg: '#fee2e2', art: `
      <path d="M21 17L13 5M43 17l8-12" stroke-width="3"/><circle cx="13" cy="5" r="3" fill="#fde68a"/><circle cx="51" cy="5" r="3" fill="#fde68a"/>
      <path d="M10 24v24c0 4 10 8 22 8s22-4 22-8V24" fill="#ef4444"/>
      <ellipse cx="32" cy="24" rx="22" ry="7" fill="#fff1f2"/>
      <path d="M10 46l7-9 7 9 8-9 8 9 7-9 7 9" fill="none" stroke="#fecaca" stroke-width="1.8"/>
      ${eye(25, 36)}${eye(39, 36)}
      <ellipse cx="32" cy="44" rx="3" ry="2.4" fill="${INK}"/>` },
    { id: 'synthi', name: 'Synthi le clavier', bg: '#cffafe', art: `
      <path d="M44 22l6-12" stroke-width="2.4"/><circle cx="50" cy="9" r="2.8" fill="#f472b6"/>
      <rect x="5" y="21" width="54" height="29" rx="6" fill="#22d3ee"/>
      ${eye(21, 29, 4)}${eye(35, 29, 4)}
      <circle cx="48" cy="29" r="3" fill="#fbbf24"/>
      <rect x="9" y="36" width="46" height="11" rx="2" fill="#fff"/>
      <path d="M18 36v11M27 36v11M36 36v11M45 36v11" stroke-width="1.5"/>
      <rect x="15.5" y="36" width="4" height="6" fill="${INK}" stroke="none"/><rect x="24.5" y="36" width="4" height="6" fill="${INK}" stroke="none"/><rect x="42.5" y="36" width="4" height="6" fill="${INK}" stroke="none"/>` },
    { id: 'wavo', name: 'Wavo l’onde', bg: '#d1fae5', art: `
      <path d="M11 27q5.25-9 10.5 0t10.5 0 10.5 0 10.5 0V46a8 8 0 0 1-8 8H19a8 8 0 0 1-8-8z" fill="#34d399"/>
      ${eye(25, 37)}${eye(39, 37)}
      ${cheek(19, 44)}${cheek(45, 44)}
      ${smile(32, 45, 8)}` },
    { id: 'casko', name: 'Casko le casque', bg: '#fef3c7', art: `
      <circle cx="32" cy="36" r="17" fill="#fbbf24"/>
      <path d="M11 35a21 21 0 0 1 42 0" fill="none" stroke-width="4"/>
      <rect x="6" y="29" width="10" height="16" rx="4" fill="#a78bfa"/><rect x="48" y="29" width="10" height="16" rx="4" fill="#a78bfa"/>
      <path d="M23 35q3-3.5 6 0M35 35q3-3.5 6 0" fill="none" stroke-width="2.4"/>
      ${cheek(22, 41)}${cheek(42, 41)}
      ${smile(32, 43, 9)}
      <path d="M50 14l3-6 1 5" fill="none" stroke="#7c5cff" stroke-width="2"/>` },
    { id: 'vinyla', name: 'Vinyla le disque', bg: '#fce7f3', art: `
      <circle cx="32" cy="33" r="23" fill="${INK}"/>
      <circle cx="32" cy="33" r="18.5" fill="none" stroke="#4b4470" stroke-width="1.2"/><circle cx="32" cy="33" r="14" fill="none" stroke="#4b4470" stroke-width="1.2"/>
      ${eye(24, 25, 4.6)}${eye(40, 25, 4.6)}
      <circle cx="32" cy="39" r="7.5" fill="#f472b6" stroke="none"/><circle cx="32" cy="39" r="1.6" fill="${INK}" stroke="none"/>
      <path d="M28 42.5q4 3 8 0" fill="none" stroke="#fff" stroke-width="1.8"/>` },
    { id: 'micro', name: 'Micro la voix', bg: '#e2e8f0', art: `
      <path d="M32 44v11M23 57h18" stroke-width="3"/>
      <rect x="26" y="33" width="12" height="13" rx="4" fill="#475569"/>
      <circle cx="32" cy="22" r="14" fill="#94a3b8"/>
      <path d="M21 16h22M19 22h26M21 28h22" stroke="#64748b" stroke-width="1.2"/>
      ${eye(27, 21, 3.8)}${eye(37, 21, 3.8)}
      <path d="M8 18q-3 5 0 10M56 18q3 5 0 10" fill="none" stroke="#7c5cff" stroke-width="2"/>` },
    { id: 'notto', name: 'Notto la note', bg: '#fbcfe8', art: `
      <path d="M38 44V9c6 3 13 7 12 17" fill="none" stroke-width="4"/>
      <ellipse cx="28" cy="45" rx="12" ry="9.5" transform="rotate(-18 28 45)" fill="#f472b6"/>
      ${eye(23, 43, 3.8)}${eye(32, 40, 3.8)}
      ${cheek(20, 50)}
      <path d="M27 50q3 2 5.5-1" fill="none"/>` },
    { id: 'knob', name: 'Knob le bouton', bg: '#ede9fe', art: `
      <path d="M12 47l-3 3M52 47l3 3M8 31H4M60 31h-4M17 15l-3-3M47 15l3-3" stroke="#7c5cff" stroke-width="2.4"/>
      <circle cx="32" cy="33" r="19" fill="#a78bfa"/>
      <circle cx="32" cy="33" r="14" fill="#c4b5fd" stroke="none"/>
      <path d="M32 14v8" stroke-width="3.2"/>
      ${eye(26, 32)}${eye(38, 32)}
      ${smile(32, 40, 7)}` },
    { id: 'tempo', name: 'Tempo le métronome', bg: '#fde9d4', art: `
      <path d="M17 56l8-45h14l8 45z" fill="#d6a77a"/>
      <path d="M32 52L41 13" stroke-width="2.6"/><rect x="36" y="20" width="7" height="6" rx="1.5" transform="rotate(13 39.5 23)" fill="#fbbf24"/>
      ${eye(24.5, 42, 3.8)}${eye(41, 42, 3.4)}
      ${cheek(23, 49)}
      <path d="M17 56h30"/>` },
    { id: 'loopi', name: 'Loopi la boucle', bg: '#cffafe', art: `
      <path d="M32 33c-5-9-19-9-19 0s14 9 19 0 19-9 19 0-14 9-19 0z" fill="none" stroke="${INK}" stroke-width="11"/>
      <path d="M32 33c-5-9-19-9-19 0s14 9 19 0 19-9 19 0-14 9-19 0z" fill="none" stroke="#22d3ee" stroke-width="7"/>
      ${eye(19, 33, 4.4)}${eye(45, 33, 4.4)}
      <path d="M46 16l4-5M50 19l6-2" stroke="#f472b6" stroke-width="2"/>` },
  ];
  const BY = Object.fromEntries(LIST.map((a) => [a.id, a]));
  // anciens avatars (émoticônes) → nouveaux personnages
  const OLD = ['🦊', '🐼', '🐸', '🦄', '🐙', '🤖', '👾', '🐱', '🐶', '🦖', '🐝', '🌟'];
  const fix = (id) => (BY[id] ? id : (OLD.indexOf(id) >= 0 ? LIST[OLD.indexOf(id)].id : LIST[0].id));
  const svg = (id) => {
    const a = BY[fix(id)];
    return `<svg class="pav" viewBox="0 0 64 64" role="img" aria-label="${a.name}"><circle cx="32" cy="32" r="32" fill="${a.bg}"/>`
      + `<g stroke="${INK}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">${a.art}</g></svg>`;
  };
  window.PulseAvatars = { list: LIST, fix, svg, name: (id) => BY[fix(id)].name };
})();
