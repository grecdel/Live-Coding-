// Applique le thème avant affichage, sans script en ligne.
(function () {
  'use strict';
  try {
    const s = JSON.parse(localStorage.getItem('pulse:settings') || '{}');
    if (s && ['dark', 'light'].includes(s.theme)) document.documentElement.setAttribute('data-theme', s.theme);
    if (s && typeof s.size === 'string') document.documentElement.setAttribute('data-size', s.size);
  } catch (e) { /* stockage indisponible */ }
})();
