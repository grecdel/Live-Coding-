/* =========================================================================
   Pulse Code — les icônes maison
   Dessinées pour Pulse (traits arrondis + une touche de couleur), à la place
   des émoticônes du téléphone. Chaque émoticône du texte est remplacée
   automatiquement par l'icône correspondante (sauf dans le code).
   ========================================================================= */
(function (global) {
  'use strict';
  // f = remplissage coloré (couleur de l'icône), s = plein (couleur du texte)
  const I = {
    home: '<path class="f" d="M5 11v9h14v-9l-7-6z"/><path d="M3 12l9-8 9 8M5 10.5V20h14v-9.5"/><path d="M10 20v-5h4v5"/>',
    book: '<path class="f" d="M12 6.5C9.5 4.8 6.5 4.5 3 5.2v13.6c3.5-.7 6.5-.4 9 1.3z"/><path d="M12 6.5C9.5 4.8 6.5 4.5 3 5.2v13.6c3.5-.7 6.5-.4 9 1.3 2.5-1.7 5.5-2 9-1.3V5.2c-3.5-.7-6.5-.4-9 1.3zM12 6.5v13.6"/>',
    target: '<circle class="f" cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle class="s" cx="12" cy="12" r="1.6"/>',
    piano: '<rect class="f" x="3" y="5" width="18" height="14" rx="2.5"/><rect x="3" y="5" width="18" height="14" rx="2.5"/><path d="M9 19v-5M15 19v-5"/><path class="s" d="M7.5 5h3v9h-3zM13.5 5h3v9h-3z"/>',
    medal: '<path d="M8 2.5l3 6.5M16 2.5l-3 6.5"/><circle class="f" cx="12" cy="15" r="6.2"/><circle cx="12" cy="15" r="6.2"/><path class="s" d="M12 11.6l1 2.1 2.3.3-1.7 1.6.4 2.3-2-1.1-2 1.1.4-2.3-1.7-1.6 2.3-.3z"/>',
    knobs: '<rect class="f" x="3" y="4" width="18" height="16" rx="3"/><rect x="3" y="4" width="18" height="16" rx="3"/><circle cx="8.5" cy="10" r="2.6"/><circle cx="15.5" cy="10" r="2.6"/><path d="M8.5 10l1.3-1.8M15.5 10l-1.9-.7M7 16h10"/>',
    cog: '<path class="f" d="M12 7.5a4.5 4.5 0 1 0 0 9 4.5 4.5 0 0 0 0-9z"/><path d="M10.3 3h3.4l.5 2.3 1.6.9 2.2-.8 1.7 2.9-1.7 1.6v1.9l1.7 1.6-1.7 2.9-2.2-.8-1.6.9-.5 2.3h-3.4l-.5-2.3-1.6-.9-2.2.8-1.7-2.9 1.7-1.6v-1.9L4.6 8.3l1.7-2.9 2.2.8 1.6-.9z"/><circle cx="12" cy="12" r="2.6"/>',
    stop: '<rect class="s" x="6" y="6" width="12" height="12" rx="2.5"/>',
    play: '<path class="s" d="M7.5 5.2v13.6c0 .8.9 1.3 1.6.8l10-6.8c.6-.4.6-1.2 0-1.6l-10-6.8c-.7-.5-1.6 0-1.6.8z"/>',
    refresh: '<path d="M19.5 8.5A8 8 0 0 0 5 7.2M4.5 15.5A8 8 0 0 0 19 16.8"/><path d="M19.8 3.8v4.9h-4.9M4.2 20.2v-4.9h4.9"/>',
    drum: '<ellipse class="f" cx="12" cy="9" rx="8" ry="3.2"/><path d="M4 9v7c0 1.8 3.6 3.2 8 3.2s8-1.4 8-3.2V9"/><ellipse cx="12" cy="9" rx="8" ry="3.2"/><path d="M8 12.1l3 6.9M16 12.1l-3 6.9M9.5 2.5l3.3 5M17 3l-3.5 4.6"/>',
    reset: '<path d="M4.5 12a7.5 7.5 0 1 0 2.2-5.3"/><path d="M4.2 3.8v4.6h4.6"/>',
    check: '<path d="M4.5 12.5l5 5 10-11"/>',
    close: '<path d="M6 6l12 12M18 6L6 18"/>',
    volume: '<path class="f" d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/><path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/><path d="M15.5 9a4 4 0 0 1 0 6M18.2 6.5a7.5 7.5 0 0 1 0 11"/>',
    mute: '<path class="f" d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/><path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/><path d="M15.5 9.5l5 5M20.5 9.5l-5 5"/>',
    bot: '<rect class="f" x="4" y="8" width="16" height="11" rx="3.5"/><rect x="4" y="8" width="16" height="11" rx="3.5"/><path d="M12 8V4.5M2 12.5v3M22 12.5v3M9.5 16h5"/><circle class="s" cx="12" cy="3.8" r="1.4"/><circle class="s" cx="9" cy="12.6" r="1.4"/><circle class="s" cx="15" cy="12.6" r="1.4"/>',
    sparkle: '<path class="f" d="M10 3l1.7 5.3L17 10l-5.3 1.7L10 17l-1.7-5.3L3 10l5.3-1.7z"/><path d="M10 3l1.7 5.3L17 10l-5.3 1.7L10 17l-1.7-5.3L3 10l5.3-1.7z"/><path d="M18.5 14.5l.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8z"/>',
    star: '<path class="f" d="M12 3l2.7 5.6 6.1.8-4.5 4.2 1.1 6.1L12 16.8l-5.4 2.9 1.1-6.1-4.5-4.2 6.1-.8z"/><path d="M12 3l2.7 5.6 6.1.8-4.5 4.2 1.1 6.1L12 16.8l-5.4 2.9 1.1-6.1-4.5-4.2 6.1-.8z"/>',
    undo: '<path d="M9 14L4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/>',
    redo: '<path d="M15 14l5-5-5-5"/><path d="M20 9H9.5a5.5 5.5 0 0 0 0 11H13"/>',
    mixer: '<path d="M6 3v18M12 3v18M18 3v18"/><rect class="f" x="3.5" y="12" width="5" height="3.5" rx="1"/><rect class="f" x="9.5" y="6" width="5" height="3.5" rx="1"/><rect class="f" x="15.5" y="14" width="5" height="3.5" rx="1"/><rect x="3.5" y="12" width="5" height="3.5" rx="1"/><rect x="9.5" y="6" width="5" height="3.5" rx="1"/><rect x="15.5" y="14" width="5" height="3.5" rx="1"/>',
    loop: '<path d="M17 2.5l3 3-3 3"/><path d="M4 11.5v-1a5 5 0 0 1 5-5h11"/><path d="M7 21.5l-3-3 3-3"/><path d="M20 12.5v1a5 5 0 0 1-5 5H4"/>',
    zoom: '<circle class="f" cx="10.5" cy="10.5" r="6.5"/><circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5l5 5"/>',
    party: '<path class="f" d="M3 21l5.5-14 8.5 8.5z"/><path d="M3 21l5.5-14 8.5 8.5z"/><path d="M14 3.5c.5 1.5 0 3-1 4M20.5 10c-1.5-.5-3 0-4 1M17.5 2.5l.5 1.5M21.5 6l-1.5.5M19 13.5l1 1M10.5 2.5l.3 1.2"/>',
    headphones: '<path d="M4 15v-3a8 8 0 0 1 16 0v3"/><rect class="f" x="3" y="14" width="5" height="7" rx="2"/><rect class="f" x="16" y="14" width="5" height="7" rx="2"/><rect x="3" y="14" width="5" height="7" rx="2"/><rect x="16" y="14" width="5" height="7" rx="2"/>',
    record: '<circle class="f" cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="8.5"/><circle class="s" cx="12" cy="12" r="4.2"/>',
    magnet: '<path class="f" d="M5 4h4v8a3 3 0 0 0 6 0V4h4v8a7 7 0 0 1-14 0z"/><path d="M5 4h4v8a3 3 0 0 0 6 0V4h4v8a7 7 0 0 1-14 0zM5 8h4M15 8h4"/>',
    auto: '<circle cx="12" cy="12" r="8.5"/><path class="s" d="M12 3.5a8.5 8.5 0 0 1 0 17z"/>',
    sun: '<circle class="f" cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r="4.5"/><path d="M12 2v2.5M12 19.5V22M2 12h2.5M19.5 12H22M4.9 4.9l1.8 1.8M17.3 17.3l1.8 1.8M4.9 19.1l1.8-1.8M17.3 6.7l1.8-1.8"/>',
    moon: '<path class="f" d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z"/><path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z"/>',
    guitar: '<path class="f" d="M10.5 9.5c-2-.8-4.3-.3-5.6 1.4-1.6 2.1-.9 5.1 1.4 6.8 2.3 1.7 5.4 1.6 6.7-.6.9-1.5.7-3.3-.2-4.6z"/><path d="M10.5 9.5c-2-.8-4.3-.3-5.6 1.4-1.6 2.1-.9 5.1 1.4 6.8 2.3 1.7 5.4 1.6 6.7-.6.9-1.5.7-3.3-.2-4.6z"/><path d="M10 14l9.5-9.5M18 3l3 3"/><circle class="s" cx="9" cy="14.5" r="1.3"/>',
    cap: '<path class="f" d="M4 14a8 8 0 0 1 16 0z"/><path d="M4 14a8 8 0 0 1 16 0zM2 14h20c0 1.6-2 2.5-4 2.5H8"/><path d="M12 6V4"/>',
    bolt: '<path class="f" d="M13.5 2.5L5 13.5h6l-1 8 8.5-11h-6z"/><path d="M13.5 2.5L5 13.5h6l-1 8 8.5-11h-6z"/>',
    disco: '<path d="M12 2v3"/><circle class="f" cx="12" cy="13" r="8"/><circle cx="12" cy="13" r="8"/><path d="M4 13h16M12 5c-2.5 2.2-2.5 13.8 0 16M12 5c2.5 2.2 2.5 13.8 0 16M5.5 9h13M5.5 17h13"/>',
    palm: '<path d="M12.5 11c-.5 4 .5 7.5 2 10.5"/><path class="f" d="M12.5 11c-2-3.5-6-4.5-9-2.5 3-.5 6 .5 9 2.5zM12.5 11c1-4 5-6 8.5-4.5-3.5 0-6.5 1.5-8.5 4.5z"/><path d="M12.5 11c-2-3.5-6-4.5-9-2.5 3-.5 6 .5 9 2.5zM12.5 11c1-4 5-6 8.5-4.5-3.5 0-6.5 1.5-8.5 4.5zM12.5 11c-1-3-1-6 1-8.5"/><path d="M9 21.5h10"/>',
    spiral: '<path d="M12 12.2a1.6 1.6 0 0 1 1.6 1.7 3.2 3.2 0 0 1-3.4 3 4.8 4.8 0 0 1-4.6-5.1A6.4 6.4 0 0 1 12.3 5.5a8 8 0 0 1 7.9 8.4"/>',
    notes: '<path d="M9 18V5.5l11-2.5v12.5"/><ellipse class="f" cx="6.5" cy="18" rx="2.8" ry="2.2"/><ellipse class="f" cx="17.5" cy="15.5" rx="2.8" ry="2.2"/><ellipse cx="6.5" cy="18" rx="2.8" ry="2.2"/><ellipse cx="17.5" cy="15.5" rx="2.8" ry="2.2"/><path d="M9 9.5l11-2.5"/>',
    wave: '<path class="f" d="M2 14c2.5 0 2.5-3 5-3s2.5 3 5 3 2.5-3 5-3 2.5 3 5 3v6H2z"/><path d="M2 14c2.5 0 2.5-3 5-3s2.5 3 5 3 2.5-3 5-3 2.5 3 5 3M2 8c2.5 0 2.5-3 5-3s2.5 3 5 3 2.5-3 5-3 2.5 3 5 3"/>',
    rocket: '<path class="f" d="M12 2.5c3.5 2.5 5 6.5 4 11l-1.5 2.5h-5L8 13.5c-1-4.5.5-8.5 4-11z"/><path d="M12 2.5c3.5 2.5 5 6.5 4 11l-1.5 2.5h-5L8 13.5c-1-4.5.5-8.5 4-11z"/><circle cx="12" cy="9" r="1.8"/><path d="M8 13.5l-3 2.5v3l4.5-3M16 13.5l3 2.5v3l-4.5-3M10.5 19l1.5 2.5 1.5-2.5"/>',
    left: '<path class="s" d="M16 5.5v13c0 .8-.9 1.3-1.6.8l-8.8-6.5c-.5-.4-.5-1.2 0-1.6l8.8-6.5c.7-.5 1.6 0 1.6.8z"/>',
    right: '<path class="s" d="M8 5.5v13c0 .8.9 1.3 1.6.8l8.8-6.5c.5-.4.5-1.2 0-1.6L9.6 4.7C8.9 4.2 8 4.7 8 5.5z"/>',
    up: '<path class="s" d="M5.5 16h13c.8 0 1.3-.9.8-1.6l-6.5-8.8c-.4-.5-1.2-.5-1.6 0l-6.5 8.8c-.5.7 0 1.6.8 1.6z"/>',
    down: '<path class="s" d="M5.5 8h13c.8 0 1.3.9.8 1.6l-6.5 8.8c-.4.5-1.2.5-1.6 0L4.7 9.6C4.2 8.9 4.7 8 5.5 8z"/>',
    backspace: '<path class="f" d="M8 5h12a1.5 1.5 0 0 1 1.5 1.5v11A1.5 1.5 0 0 1 20 19H8l-6-7z"/><path d="M8 5h12a1.5 1.5 0 0 1 1.5 1.5v11A1.5 1.5 0 0 1 20 19H8l-6-7z"/><path d="M11.5 9l6 6M17.5 9l-6 6"/>',
    enter: '<path d="M20 4v7a4 4 0 0 1-4 4H5"/><path d="M9 11l-4 4 4 4"/>',
    bulb: '<path class="f" d="M12 2.5a6.5 6.5 0 0 0-3.8 11.8c.6.5.8 1.1.8 1.9V17h6v-.8c0-.8.2-1.4.8-1.9A6.5 6.5 0 0 0 12 2.5z"/><path d="M12 2.5a6.5 6.5 0 0 0-3.8 11.8c.6.5.8 1.1.8 1.9V17h6v-.8c0-.8.2-1.4.8-1.9A6.5 6.5 0 0 0 12 2.5zM9.5 20h5M10.5 22.5h3"/>',
    eye: '<path class="f" d="M2 12s3.5-6.5 10-6.5S22 12 22 12s-3.5 6.5-10 6.5S2 12 2 12z"/><path d="M2 12s3.5-6.5 10-6.5S22 12 22 12s-3.5 6.5-10 6.5S2 12 2 12z"/><circle class="s" cx="12" cy="12" r="3"/>',
    stage: '<rect class="f" x="2.5" y="4" width="19" height="13" rx="2"/><rect x="2.5" y="4" width="19" height="13" rx="2"/><path d="M8 21h8M12 17v4"/><path d="M6 13l3-3 2.5 2.5L15 8l3 3"/>',
    trash: '<path class="f" d="M5.5 7l1 13a1.5 1.5 0 0 0 1.5 1.4h8a1.5 1.5 0 0 0 1.5-1.4l1-13z"/><path d="M5.5 7l1 13a1.5 1.5 0 0 0 1.5 1.4h8a1.5 1.5 0 0 0 1.5-1.4l1-13M3.5 7h17M9 7V4h6v3M10 11v6M14 11v6"/>',
    signs: '<path d="M8 4C5.5 4 6 8 4 12c2 4 1.5 8 4 8M16 4c2.5 0 2 4 4 8-2 4-1.5 8-4 8"/><circle class="s" cx="12" cy="12" r="1.7"/>',
    bricks: '<rect class="f" x="3" y="4" width="18" height="16" rx="2"/><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 9.3h18M3 14.7h18M9 4v5.3M15 9.3v5.4M9 14.7V20"/>',
    hand: '<path class="f" d="M7 12V6.5a1.5 1.5 0 0 1 3 0V11V4.5a1.5 1.5 0 0 1 3 0V11V5.5a1.5 1.5 0 0 1 3 0V12V8.5a1.5 1.5 0 0 1 3 0v6A7.5 7.5 0 0 1 11.5 22a6.5 6.5 0 0 1-5.4-2.9L3.4 15a1.6 1.6 0 0 1 2.6-1.8z"/><path d="M7 12V6.5a1.5 1.5 0 0 1 3 0V11V4.5a1.5 1.5 0 0 1 3 0V11V5.5a1.5 1.5 0 0 1 3 0V12V8.5a1.5 1.5 0 0 1 3 0v6A7.5 7.5 0 0 1 11.5 22a6.5 6.5 0 0 1-5.4-2.9L3.4 15a1.6 1.6 0 0 1 2.6-1.8z"/>',
    smile: '<circle class="f" cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="9"/><path d="M8 14.5a5 5 0 0 0 8 0"/><circle class="s" cx="9" cy="10" r="1.3"/><circle class="s" cx="15" cy="10" r="1.3"/>',
    warning: '<path class="f" d="M12 3L2.5 20h19z"/><path d="M12 3L2.5 20h19zM12 10v4.5"/><circle class="s" cx="12" cy="17" r="1.2"/>',
    menu: '<path d="M4 6.5h16M4 12h16M4 17.5h16"/>',
    clock: '<circle class="f" cx="12" cy="13" r="8"/><circle cx="12" cy="13" r="8"/><path d="M12 9v4.5l3 2M9.5 2.5h5"/>',
    lock: '<rect class="f" x="4.5" y="10.5" width="15" height="10.5" rx="2.5"/><rect x="4.5" y="10.5" width="15" height="10.5" rx="2.5"/><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3"/><circle class="s" cx="12" cy="15.7" r="1.6"/>',
    laptop: '<rect class="f" x="4.5" y="4.5" width="15" height="10.5" rx="1.5"/><rect x="4.5" y="4.5" width="15" height="10.5" rx="1.5"/><path d="M2 19h20l-1.5-4H3.5z"/>',
    plug: '<path d="M9 2.5v4.5M15 2.5v4.5"/><path class="f" d="M6 7h12v3a6 6 0 0 1-12 0z"/><path d="M6 7h12v3a6 6 0 0 1-12 0zM12 16v5.5"/>',
    share: '<path d="M12 15V3M7.5 7.5L12 3l4.5 4.5"/><path class="f" d="M5 11v8.5A1.5 1.5 0 0 0 6.5 21h11a1.5 1.5 0 0 0 1.5-1.5V11z"/><path d="M8.5 11H5v8.5A1.5 1.5 0 0 0 6.5 21h11a1.5 1.5 0 0 0 1.5-1.5V11h-3.5"/>',
    turtle: '<path class="f" d="M4 15a7 7 0 0 1 14 0z"/><path d="M4 15a7 7 0 0 1 14 0zM2.5 15h17.5a2.5 2.5 0 0 0 0-5h-1.5M6 15l-1 3.5M15.5 15l1 3.5M8 10l3 2.5 3-2.5"/>',
    rabbit: '<path class="f" d="M7 21c-3 0-3.5-4-1.5-6.5C7.5 12 13 11 16 13.5c2 1.6 1.8 4.5 4 5L19 21z"/><path d="M7 21c-3 0-3.5-4-1.5-6.5C7.5 12 13 11 16 13.5c2 1.6 1.8 4.5 4 5L19 21zM14 12.5c-1-3-.5-7 1-9.5 1.5 2 1.5 6 .5 9.5M16 13.5c1-2.5 3-5.5 5-6.5-.3 2.5-1.8 5.5-3.5 7.5"/><circle class="s" cx="18" cy="16" r="1"/>',
    clipboard: '<rect class="f" x="4.5" y="4" width="15" height="17.5" rx="2"/><rect x="4.5" y="4" width="15" height="17.5" rx="2"/><path d="M9 2.5h6v3H9zM8 11h8M8 15h6"/>',
    panlr: '<path d="M3 12h18M7 8l-4 4 4 4M17 8l4 4-4 4"/>',
    mountain: '<path class="f" d="M2 20l6.5-11 4 6 3-4.5L22 20z"/><path d="M2 20l6.5-11 4 6 3-4.5L22 20z"/><path d="M15 4.5a3 3 0 0 1 3 3M16.5 2a5.5 5.5 0 0 1 4 4"/>',
    hall: '<path class="f" d="M3 10l9-6.5 9 6.5z"/><path d="M3 10l9-6.5 9 6.5zM4 21h16M5.5 10v11M9.5 10v11M14.5 10v11M18.5 10v11"/>',
    elephant: '<path class="f" d="M5 11a7 7 0 0 1 14 0v4c0 2-1 3-2.5 3h-3c0 2 1 3 2.5 3.5H5z"/><path d="M5 11a7 7 0 0 1 14 0v4c0 2-1 3-2.5 3h-3c0 2 1 3 2.5 3.5M5 11v10.5M5 11C3 11 2 13 2.5 16"/><circle class="s" cx="14.5" cy="10" r="1.2"/>',
    mic: '<rect class="f" x="9" y="2.5" width="6" height="11" rx="3"/><rect x="9" y="2.5" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21.5M8.5 21.5h7"/>',
    bird: '<path class="f" d="M4 13c0-4.5 3.5-8 8-8 2.5 0 4 1.2 5 3l4 1-3.5 2c0 5-3.5 9-9 9H3c2-1.5 1-4 1-7z"/><path d="M4 13c0-4.5 3.5-8 8-8 2.5 0 4 1.2 5 3l4 1-3.5 2c0 5-3.5 9-9 9H3c2-1.5 1-4 1-7zM8 13.5c2 1.5 4.5 1.5 6.5-.5"/><circle class="s" cx="14" cy="8.5" r="1.1"/>',
    rainbow: '<path d="M2.5 18a9.5 9.5 0 0 1 19 0"/><path class="f" d="M5.5 18a6.5 6.5 0 0 1 13 0h-3a3.5 3.5 0 0 0-7 0z"/><path d="M5.5 18a6.5 6.5 0 0 1 13 0M8.5 18a3.5 3.5 0 0 1 7 0"/>',
    diamond: '<path class="f" d="M12 2.5l8 9.5-8 9.5-8-9.5z"/><path d="M12 2.5l8 9.5-8 9.5-8-9.5zM12 7l4.2 5L12 17l-4.2-5z"/>',
    fire: '<path class="f" d="M12 21.5c-4 0-7-2.8-7-6.8 0-3.5 2.5-5.5 3.5-8.7 1.5 1.5 2.5 3.2 2.5 5 1.5-1.5 2-4 1.5-8.5 4.5 2.5 7.5 7.5 7.5 12.2 0 4-3 6.8-8 6.8z"/><path d="M12 21.5c-4 0-7-2.8-7-6.8 0-3.5 2.5-5.5 3.5-8.7 1.5 1.5 2.5 3.2 2.5 5 1.5-1.5 2-4 1.5-8.5 4.5 2.5 7.5 7.5 7.5 12.2 0 4-3 6.8-8 6.8z"/><path d="M12 21.5c-1.8 0-3-1.2-3-3 0-2 1.5-3 2.5-4.5 1 1.3 3.5 2.6 3.5 4.5 0 1.8-1.2 3-3 3z"/>',
    sprout: '<path d="M12 21.5V11"/><path class="f" d="M12 13C12 8.5 8.5 6 4 6c0 4.5 3.5 7 8 7zM12 10.5c0-3.5 2.5-6 7.5-6 0 3.5-2.5 6-7.5 6z"/><path d="M12 13C12 8.5 8.5 6 4 6c0 4.5 3.5 7 8 7zM12 10.5c0-3.5 2.5-6 7.5-6 0 3.5-2.5 6-7.5 6zM7 21.5h10"/>',
    tools: '<path class="f" d="M14.5 3.5a4.5 4.5 0 0 0-4.3 5.8L3.5 16a2.1 2.1 0 0 0 3 3l6.7-6.7a4.5 4.5 0 0 0 5.8-5.8l-2.8 2.8-2.5-.5-.5-2.5z"/><path d="M14.5 3.5a4.5 4.5 0 0 0-4.3 5.8L3.5 16a2.1 2.1 0 0 0 3 3l6.7-6.7a4.5 4.5 0 0 0 5.8-5.8l-2.8 2.8-2.5-.5-.5-2.5z"/>',
    flask: '<path class="f" d="M5.5 19.5l4-7.5V3h5v9l4 7.5a1.5 1.5 0 0 1-1.3 2H6.8a1.5 1.5 0 0 1-1.3-2z" style="clip-path:inset(55% 0 0 0)"/><path d="M5.5 19.5l4-7.5V3h5v9l4 7.5a1.5 1.5 0 0 1-1.3 2H6.8a1.5 1.5 0 0 1-1.3-2zM8 3h8M7.5 15h9"/>',
    disk: '<path class="f" d="M4 5.5A1.5 1.5 0 0 1 5.5 4H17l3 3v11.5a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 18.5z"/><path d="M4 5.5A1.5 1.5 0 0 1 5.5 4H17l3 3v11.5a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 18.5zM8 4v5h7V4M7.5 20v-6h9v6"/>',
    galaxy: '<circle class="f" cx="12" cy="12" r="3"/><circle cx="12" cy="12" r="3"/><ellipse cx="12" cy="12" rx="10" ry="4" transform="rotate(-25 12 12)"/><circle class="s" cx="19" cy="5" r="1"/><circle class="s" cx="5" cy="19.5" r=".9"/>',
    coffee: '<path class="f" d="M4 10h13v5a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5z"/><path d="M4 10h13v5a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5zM17 11.5h1.5a2.5 2.5 0 0 1 0 5H16.5M8 3c-.8 1 .8 2 0 3.5M12.5 3c-.8 1 .8 2 0 3.5M3 22h15"/>',
    gamepad: '<path class="f" d="M7 7h10a5 5 0 0 1 4.9 6l-.8 4.2a2.5 2.5 0 0 1-4.3 1.2L14.5 16h-5l-2.3 2.4a2.5 2.5 0 0 1-4.3-1.2L2.1 13A5 5 0 0 1 7 7z"/><path d="M7 7h10a5 5 0 0 1 4.9 6l-.8 4.2a2.5 2.5 0 0 1-4.3 1.2L14.5 16h-5l-2.3 2.4a2.5 2.5 0 0 1-4.3-1.2L2.1 13A5 5 0 0 1 7 7zM7.5 10v4M5.5 12h4"/><circle class="s" cx="15.5" cy="11" r="1.1"/><circle class="s" cx="17.8" cy="13.3" r="1.1"/>',
    bug: '<ellipse class="f" cx="12" cy="14" rx="5.5" ry="6.5"/><ellipse cx="12" cy="14" rx="5.5" ry="6.5"/><path d="M12 7.5v13M9 6a3 3 0 0 1 6 0M6.5 11L3 9.5M17.5 11L21 9.5M6.5 15H2.5M17.5 15h4M7 18.5l-3 2M17 18.5l3 2"/>',
    brain: '<path class="f" d="M12 5a3.5 3.5 0 0 0-6.5 1.5A3.5 3.5 0 0 0 4 12.5a3.5 3.5 0 0 0 2.5 5.5A3.5 3.5 0 0 0 12 19.5 3.5 3.5 0 0 0 17.5 18 3.5 3.5 0 0 0 20 12.5a3.5 3.5 0 0 0-1.5-6A3.5 3.5 0 0 0 12 5z"/><path d="M12 5a3.5 3.5 0 0 0-6.5 1.5A3.5 3.5 0 0 0 4 12.5a3.5 3.5 0 0 0 2.5 5.5A3.5 3.5 0 0 0 12 19.5 3.5 3.5 0 0 0 17.5 18 3.5 3.5 0 0 0 20 12.5a3.5 3.5 0 0 0-1.5-6A3.5 3.5 0 0 0 12 5zM12 5v14.5M8 10.5c1.5 0 2.5 1 2.5 2.5M16 10.5c-1.5 0-2.5 1-2.5 2.5"/>',
    palette: '<path class="f" d="M12 3a9 9 0 0 0 0 18c1.5 0 2-1 1.5-2-.6-1.2.3-2.5 1.6-2.5H17a4 4 0 0 0 4-4C21 7 17 3 12 3z"/><path d="M12 3a9 9 0 0 0 0 18c1.5 0 2-1 1.5-2-.6-1.2.3-2.5 1.6-2.5H17a4 4 0 0 0 4-4C21 7 17 3 12 3z"/><circle class="s" cx="7.5" cy="11" r="1.3"/><circle class="s" cx="10" cy="7" r="1.3"/><circle class="s" cx="15" cy="7.5" r="1.3"/>',
    crown: '<path class="f" d="M3 7l4.5 4L12 4l4.5 7L21 7l-2 11H5z"/><path d="M3 7l4.5 4L12 4l4.5 7L21 7l-2 11H5zM5 21h14"/>',
    dino: '<path class="f" d="M3 19c1-6 4-9 9-9h2V5.5A2.5 2.5 0 0 1 16.5 3h2A2.5 2.5 0 0 1 21 5.5V8h-4v4c0 4-2.5 7-6 7z"/><path d="M3 19c1-6 4-9 9-9h2V5.5A2.5 2.5 0 0 1 16.5 3h2A2.5 2.5 0 0 1 21 5.5V8h-4v4c0 4-2.5 7-6 7zM8 19v2.5M13 19v2.5M17 12h2"/><circle class="s" cx="17.5" cy="5.5" r="1"/>',
    family: '<circle class="f" cx="7" cy="6" r="2.8"/><circle class="f" cx="17" cy="6" r="2.8"/><circle cx="7" cy="6" r="2.8"/><circle cx="17" cy="6" r="2.8"/><circle cx="12" cy="13" r="2.2"/><path d="M2.5 21v-6.5a4.5 4.5 0 0 1 7.5-3.3M21.5 21v-6.5a4.5 4.5 0 0 0-7.5-3.3M8.5 21v-1.5a3.5 3.5 0 0 1 7 0V21"/>',
    // avatars : de petites créatures Pulse
    fox: '<path class="f" d="M3 4l5 5h8l5-5v8a9 9 0 0 1-18 0z"/><path d="M3 4l5 5h8l5-5v8a9 9 0 0 1-18 0zM8.5 16.5l3.5 2.5 3.5-2.5"/><circle class="s" cx="9" cy="12.5" r="1.2"/><circle class="s" cx="15" cy="12.5" r="1.2"/><circle class="s" cx="12" cy="18.3" r="1.1"/>',
    panda: '<circle class="s" cx="5.5" cy="5.5" r="2.7"/><circle class="s" cx="18.5" cy="5.5" r="2.7"/><circle class="f" cx="12" cy="13" r="8.5"/><circle cx="12" cy="13" r="8.5"/><ellipse class="s" cx="8.5" cy="12" rx="2" ry="2.6" transform="rotate(-25 8.5 12)"/><ellipse class="s" cx="15.5" cy="12" rx="2" ry="2.6" transform="rotate(25 15.5 12)"/><path d="M10.5 17.5h3"/>',
    frog: '<circle class="f" cx="7.5" cy="7" r="3.5"/><circle class="f" cx="16.5" cy="7" r="3.5"/><path class="f" d="M3 15c0-4 4-6 9-6s9 2 9 6-4 6-9 6-9-2-9-6z"/><circle cx="7.5" cy="7" r="3.5"/><circle cx="16.5" cy="7" r="3.5"/><path d="M4.5 10.5C3.5 12 3 13.4 3 15c0 4 4 6 9 6s9-2 9-6c0-1.6-.5-3-1.5-4.5M8 15.5c2.5 2 5.5 2 8 0"/><circle class="s" cx="7.5" cy="7" r="1.3"/><circle class="s" cx="16.5" cy="7" r="1.3"/>',
    unicorn: '<path class="f" d="M6 9c1.5-3 4-4.5 7-4.5L15 2l.5 3.5C18.5 7 20 10 19.5 13.5L21 18l-4 .5c-1 1.8-3 3-5.5 3-3.5 0-6-2.5-6-6 0-2 .2-4.5.5-6.5z"/><path d="M6 9c1.5-3 4-4.5 7-4.5L15 2l.5 3.5C18.5 7 20 10 19.5 13.5L21 18l-4 .5c-1 1.8-3 3-5.5 3-3.5 0-6-2.5-6-6 0-2 .2-4.5.5-6.5zM6 9L3 7.5l1.5 4M9 6c-.5 2-2 3-4 3.5"/><circle class="s" cx="14" cy="11" r="1.2"/>',
    octopus: '<path class="f" d="M5 12a7 7 0 0 1 14 0v2H5z"/><path d="M5 14v-2a7 7 0 0 1 14 0v2M5 14c-1 2-2.5 3-2.5 5M9 14c0 3-1.5 5-2.5 6.5M12 14v7M15 14c0 3 1.5 5 2.5 6.5M19 14c1 2 2.5 3 2.5 5"/><circle class="s" cx="9.5" cy="10" r="1.2"/><circle class="s" cx="14.5" cy="10" r="1.2"/>',
    invader: '<path class="f" d="M7 4h2v2h6V4h2v2h2v3h2v6h-2v-2h-1v4h-3v-2h-6v2H6v-4H5v2H3V9h2V6h2z"/><path d="M7 4h2v2h6V4h2v2h2v3h2v6h-2v-2h-1v4h-3v-2h-6v2H6v-4H5v2H3V9h2V6h2z"/><path class="s" d="M8 9h2.5v2.5H8zM13.5 9H16v2.5h-2.5z"/>',
    cat: '<path class="f" d="M4 3l4.5 4.5h7L20 3v9.5a8 8 0 0 1-16 0z"/><path d="M4 3l4.5 4.5h7L20 3v9.5a8 8 0 0 1-16 0zM1.5 14.5h5M1.5 17.5l5-1.3M22.5 14.5h-5M22.5 17.5l-5-1.3M10.5 16h3l-1.5 1.5z"/><circle class="s" cx="9" cy="12" r="1.2"/><circle class="s" cx="15" cy="12" r="1.2"/>',
    dog: '<path class="f" d="M7 6h10a4 4 0 0 1 4 4v4a9 9 0 0 1-18 0v-4a4 4 0 0 1 4-4z"/><path d="M7 6h10a4 4 0 0 1 4 4v4a9 9 0 0 1-18 0v-4a4 4 0 0 1 4-4z"/><path class="s" d="M3.5 7.5C2 9.5 1.8 13 3 15l2-4.5zM20.5 7.5c1.5 2 1.7 5.5.5 7.5l-2-4.5z"/><circle class="s" cx="9" cy="12" r="1.2"/><circle class="s" cx="15" cy="12" r="1.2"/><ellipse class="s" cx="12" cy="16" rx="1.8" ry="1.3"/>',
    bee: '<ellipse class="f" cx="12" cy="14" rx="7" ry="6.5"/><ellipse cx="12" cy="14" rx="7" ry="6.5"/><path d="M6 11.5h12M5.5 16.5h13M9.5 5.5L8 2.5M14.5 5.5L16 2.5"/><path class="f" d="M12 7.5c-2-3-6-3-7-1 1 2 4 2.5 7 1zM12 7.5c2-3 6-3 7-1-1 2-4 2.5-7 1z"/><path d="M12 7.5c-2-3-6-3-7-1 1 2 4 2.5 7 1zM12 7.5c2-3 6-3 7-1-1 2-4 2.5-7 1z"/>',
    // niveaux du son (égaliseur)
    low: '<rect class="f" x="3" y="10" width="4.5" height="10" rx="1"/><rect x="3" y="10" width="4.5" height="10" rx="1"/><rect x="9.75" y="14" width="4.5" height="6" rx="1"/><rect x="16.5" y="17" width="4.5" height="3" rx="1"/>',
    mid: '<rect x="3" y="15" width="4.5" height="5" rx="1"/><rect class="f" x="9.75" y="8" width="4.5" height="12" rx="1"/><rect x="9.75" y="8" width="4.5" height="12" rx="1"/><rect x="16.5" y="15" width="4.5" height="5" rx="1"/>',
    high: '<rect x="3" y="17" width="4.5" height="3" rx="1"/><rect x="9.75" y="14" width="4.5" height="6" rx="1"/><rect class="f" x="16.5" y="6" width="4.5" height="14" rx="1"/><rect x="16.5" y="6" width="4.5" height="14" rx="1"/>',
    filter: '<path class="f" d="M2 7h11c3 0 4 3 5 6.5S20 20 22 20H2z"/><path d="M2 7h11c3 0 4 3 5 6.5S20 20 22 20"/>',
    copy: '<rect class="f" x="8" y="8" width="13" height="13" rx="2"/><rect x="8" y="8" width="13" height="13" rx="2"/><path d="M16 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h3"/>',
    minus: '<path d="M5 12h14"/>',
    plus: '<path d="M5 12h14M12 5v14"/>',
    slow: '<path d="M13 6l-6 6 6 6"/>',
    fast: '<path d="M5 6l6 6-6 6M12 6l6 6-6 6"/>',
  };
  // couleur de chaque icône (pour la touche colorée)
  const COL = {
    home: '#fb923c', book: '#a78bfa', target: '#f472b6', piano: '#22d3ee', medal: '#fbbf24', knobs: '#34d399', cog: '#94a3b8',
    drum: '#f87171', volume: '#22d3ee', mute: '#f87171', bot: '#22d3ee', sparkle: '#fbbf24', star: '#fbbf24', mixer: '#a78bfa',
    zoom: '#60a5fa', party: '#f472b6', headphones: '#a78bfa', record: '#f87171', magnet: '#f87171', guitar: '#fb923c', cap: '#60a5fa',
    bolt: '#fbbf24', disco: '#e879f9', palm: '#34d399', notes: '#a78bfa', wave: '#22d3ee', rocket: '#f472b6', backspace: '#94a3b8',
    bulb: '#fbbf24', eye: '#60a5fa', stage: '#22d3ee', trash: '#f87171', bricks: '#fb923c', hand: '#fbbf24', smile: '#fbbf24',
    warning: '#fbbf24', clock: '#60a5fa', lock: '#fbbf24', laptop: '#60a5fa', plug: '#34d399', share: '#34d399', turtle: '#34d399',
    rabbit: '#f9a8d4', clipboard: '#a78bfa', mountain: '#60a5fa', hall: '#c4b5fd', elephant: '#94a3b8', mic: '#f472b6', bird: '#22d3ee',
    rainbow: '#f472b6', diamond: '#22d3ee', fire: '#fb923c', sprout: '#34d399', tools: '#94a3b8', flask: '#e879f9', disk: '#60a5fa',
    galaxy: '#a78bfa', coffee: '#d6a77a', gamepad: '#a78bfa', bug: '#fb923c', brain: '#f472b6', palette: '#34d399', crown: '#fbbf24',
    dino: '#34d399', family: '#fb923c', fox: '#fb923c', panda: '#e5e7eb', frog: '#4ade80', unicorn: '#f0abfc', octopus: '#f472b6',
    invader: '#a78bfa', cat: '#fbbf24', dog: '#d6a77a', bee: '#fbbf24', low: '#f87171', mid: '#fbbf24', high: '#22d3ee', filter: '#a78bfa',
    sun: '#fbbf24', moon: '#c4b5fd', copy: '#60a5fa', signs: '#c39bff', loop: '#22d3ee', panlr: '#60a5fa', auto: '#94a3b8',
  };
  // émoticône → icône
  const EMOJI = {
    '🏠': 'home', '🎓': 'book', '🎯': 'target', '🎹': 'piano', '🏅': 'medal', '🏆': 'medal', '🎛': 'knobs', '⚙': 'cog', '■': 'stop',
    '⏹': 'stop', '▶': 'play', '⟳': 'refresh', '🥁': 'drum', '↺': 'reset', '✓': 'check', '✔': 'check', '✕': 'close', '✖': 'close',
    '🔊': 'volume', '🔈': 'volume', '🔉': 'volume', '🔇': 'mute', '🤖': 'bot', '✨': 'sparkle', '🌟': 'star', '⭐': 'star', '↶': 'undo',
    '↷': 'redo', '🎚': 'mixer', '🔁': 'loop', '🔍': 'zoom', '🎉': 'party', '🎧': 'headphones', '⏺': 'record', '🧲': 'magnet',
    '🌗': 'auto', '🎸': 'guitar', '🧢': 'cap', '⚡': 'bolt', '💃': 'disco', '🕺': 'disco', '🌴': 'palm', '🌀': 'loop', '🎶': 'notes',
    '🎵': 'notes', '🌊': 'wave', '🚀': 'rocket', '◀': 'left', '▲': 'up', '▼': 'down', '⌫': 'backspace', '⏎': 'enter', '💡': 'bulb',
    '👀': 'eye', '🎬': 'stage', '☀': 'sun', '🌙': 'moon', '🗑': 'trash', '🔣': 'signs', '🧱': 'bricks', '✋': 'hand', '🙂': 'smile',
    '⚠': 'warning', '☰': 'menu', '⏱': 'clock', '🔒': 'lock', '💻': 'laptop', '🔌': 'plug', '📤': 'share', '🐢': 'turtle',
    '🐇': 'rabbit', '📋': 'clipboard', '↔': 'panlr', '🏔': 'mountain', '⛪': 'hall', '🐘': 'elephant', '🎤': 'mic', '🐦': 'bird',
    '🌈': 'rainbow', '💠': 'diamond', '🔥': 'fire', '🌱': 'sprout', '🛠': 'tools', '🧪': 'flask', '💾': 'disk', '🌌': 'galaxy',
    '☕': 'coffee', '🎮': 'gamepad', '🐛': 'bug', '🧠': 'brain', '🦎': 'palette', '👑': 'crown', '🦖': 'dino', '🦊': 'fox',
    '🐼': 'panda', '🐸': 'frog', '🦄': 'unicorn', '🐙': 'octopus', '👾': 'invader', '🐱': 'cat', '🐶': 'dog', '🐝': 'bee',
    '👨‍👩‍👧': 'family', '🎨': 'palette', '🔢': 'signs', '📦': 'clipboard',
  };
  const keys = Object.keys(EMOJI).sort((a, b) => b.length - a.length).map((k) => k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  const RE = new RegExp('(' + keys.join('|') + ')[\\uFE0E\\uFE0F]?', 'gu');

  function svg(name, extra) {
    const body = I[name]; if (!body) return '';
    return `<svg class="ic ic-${name}${extra ? ' ' + extra : ''}" viewBox="0 0 24 24" aria-hidden="true" focusable="false" style="--ic:${COL[name] || 'var(--accent)'}">${body}</svg>`;
  }
  // remplace les émoticônes d'un texte HTML par les icônes
  const html = (s) => String(s).replace(RE, (m, e) => svg(EMOJI[e]) || m);

  // Remplacement automatique dans la page (jamais dans le code ni les champs de saisie)
  const SKIP = 'textarea, input, script, style, svg, .ed-body, [data-noicon], code, kbd, title';
  function swapText(node) {
    const t = node.nodeValue;
    RE.lastIndex = 0;
    if (!t || !RE.test(t)) return;
    const p = node.parentNode;
    if (!p || (p.closest && p.closest(SKIP))) return;
    const span = document.createElement('span');
    span.innerHTML = html(t.replace(/&/g, '&amp;').replace(/</g, '&lt;'));
    const frag = document.createDocumentFragment();
    while (span.firstChild) frag.appendChild(span.firstChild);
    p.replaceChild(frag, node);
  }
  function swap(root) {
    if (!root) return;
    if (root.nodeType === 3) { swapText(root); return; }
    if (root.nodeType !== 1 || (root.closest && root.closest(SKIP))) return;
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    const list = []; let n;
    while ((n = w.nextNode())) list.push(n);
    list.forEach(swapText);
  }
  function watch() {
    swap(document.body);
    new MutationObserver((muts) => {
      for (const m of muts) {
        if (m.type === 'characterData') swapText(m.target);
        else m.addedNodes.forEach(swap);
      }
    }).observe(document.body, { childList: true, subtree: true, characterData: true });
  }
  global.Icons = { svg, html, swap, watch, names: Object.keys(I), EMOJI };
  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', watch); else watch();
  }
})(typeof window !== 'undefined' ? window : globalThis);
