/* =========================================================================
   Pulse — moteur de live coding dans le navigateur
   - Mini-notation (inspirée de TidalCycles / Strudel) : "bd [sd sd] <hh oh> ~"
   - Synthèse Web Audio (batterie + synthés) sans aucun sample
   - Horloge à anticipation (lookahead) pour un timing précis
   ========================================================================= */
(function (global) {
  'use strict';

  /* ---------------------------------------------------------------------
     1. MINI-NOTATION : tokenizer + parser
     --------------------------------------------------------------------- */
  function tokenize(src) {
    const toks = [];
    let i = 0;
    while (i < src.length) {
      const c = src[i];
      if (/\s/.test(c)) { i++; continue; }
      if ('[]<>*!@,~'.includes(c)) { toks.push({ t: c, pos: i }); i++; continue; }
      if (/[A-Za-z0-9#.\-_:]/.test(c)) {
        let j = i;
        while (j < src.length && /[A-Za-z0-9#.\-_:]/.test(src[j])) j++;
        toks.push({ t: 'word', v: src.slice(i, j), pos: i });
        i = j;
        continue;
      }
      throw new Error('Caractère inattendu « ' + c + ' » dans le motif "' + src + '"');
    }
    return toks;
  }

  function parseMini(src) {
    const toks = tokenize(String(src));
    let p = 0;
    const peek = () => toks[p];
    const next = () => toks[p++];

    function parseNumber() {
      const tk = next();
      if (!tk || tk.t !== 'word' || isNaN(parseFloat(tk.v))) {
        throw new Error('Un nombre est attendu après * ou ! ou @ dans "' + src + '"');
      }
      return parseFloat(tk.v);
    }

    // Retourne une liste d'items { node, weight }
    function parseItems(end) {
      const layers = [[]];
      while (true) {
        const tk = peek();
        if (!tk) {
          if (end) throw new Error('Il manque un « ' + end + ' » dans "' + src + '"');
          break;
        }
        if (tk.t === end) { next(); break; }
        if (tk.t === ',') { next(); layers.push([]); continue; }
        if (tk.t === ']' || tk.t === '>') throw new Error('« ' + tk.t + ' » en trop dans "' + src + '"');

        let node = parseAtom();
        let weight = 1;
        let reps = 1;
        // postfix
        while (peek() && ['*', '!', '@'].includes(peek().t)) {
          const op = next().t;
          if (op === '*') {
            const n = Math.max(1, Math.round(parseNumber()));
            node = { type: 'fast', n, node };
          } else if (op === '!') {
            const tk2 = peek();
            if (tk2 && tk2.t === 'word' && !isNaN(parseFloat(tk2.v))) reps = Math.max(1, Math.round(parseNumber()));
            else reps += 1;
          } else if (op === '@') {
            weight = Math.max(0.01, parseNumber());
          }
        }
        const layer = layers[layers.length - 1];
        for (let r = 0; r < reps; r++) layer.push({ node, weight });
      }
      return layers;
    }

    function layersToNode(layers) {
      const seqs = layers.map((items) => ({ type: 'seq', items }));
      return seqs.length === 1 ? seqs[0] : { type: 'stack', layers: seqs };
    }

    function parseAtom() {
      const tk = next();
      if (!tk) throw new Error('Motif incomplet : "' + src + '"');
      if (tk.t === '[') return layersToNode(parseItems(']'));
      if (tk.t === '<') {
        const layers = parseItems('>');
        const items = layers[0].map((it) => it.node);
        if (!items.length) throw new Error('Alternance vide <> dans "' + src + '"');
        return { type: 'alt', items };
      }
      if (tk.t === '~') return { type: 'rest' };
      if (tk.t === 'word') return { type: 'atom', value: tk.v, pos: tk.pos, len: tk.v.length };
      throw new Error('Symbole inattendu « ' + tk.t + ' » dans "' + src + '"');
    }

    return layersToNode(parseItems(null));
  }

  function queryNode(node, cyc, s, d, out) {
    switch (node.type) {
      case 'atom': out.push({ start: s, dur: d, value: node.value, loc: node.pos, len: node.len }); break;
      case 'rest': break;
      case 'seq': {
        const total = node.items.reduce((a, it) => a + it.weight, 0);
        if (!total) break;
        let pos = s;
        for (const it of node.items) {
          const w = (d * it.weight) / total;
          queryNode(it.node, cyc, pos, w, out);
          pos += w;
        }
        break;
      }
      case 'stack': for (const l of node.layers) queryNode(l, cyc, s, d, out); break;
      case 'alt': {
        const n = node.items.length;
        const idx = ((cyc % n) + n) % n;
        queryNode(node.items[idx], Math.floor(cyc / n), s, d, out);
        break;
      }
      case 'fast': {
        const k = node.n;
        for (let i = 0; i < k; i++) queryNode(node.node, cyc * k + i, s + (i * d) / k, d / k, out);
        break;
      }
    }
  }

  class Pattern {
    constructor(src) {
      this.src = String(src);
      this.root = parseMini(this.src);
      this.cache = new Map();
    }
    query(cycle) {
      if (this.cache.has(cycle)) return this.cache.get(cycle);
      const out = [];
      queryNode(this.root, cycle, 0, 1, out);
      out.sort((a, b) => a.start - b.start);
      if (this.cache.size > 64) this.cache.clear();
      this.cache.set(cycle, out);
      return out;
    }
    valueAt(cycle, pos) {
      const evs = this.query(cycle);
      for (const e of evs) if (pos >= e.start - 1e-9 && pos < e.start + e.dur - 1e-9) return e.value;
      return evs.length ? evs[evs.length - 1].value : null;
    }
  }

  /* ---------------------------------------------------------------------
     2. NOTES & GAMMES
     --------------------------------------------------------------------- */
  const PC = { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 };
  const SCALES = {
    major: [0, 2, 4, 5, 7, 9, 11],
    majeur: [0, 2, 4, 5, 7, 9, 11],
    minor: [0, 2, 3, 5, 7, 8, 10],
    mineur: [0, 2, 3, 5, 7, 8, 10],
    dorian: [0, 2, 3, 5, 7, 9, 10],
    phrygian: [0, 1, 3, 5, 7, 8, 10],
    lydian: [0, 2, 4, 6, 7, 9, 11],
    mixolydian: [0, 2, 4, 5, 7, 9, 10],
    pentatonic: [0, 2, 4, 7, 9],
    minpent: [0, 3, 5, 7, 10],
    blues: [0, 3, 5, 6, 7, 10],
    chromatic: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11],
  };

  function noteToMidi(v) {
    const m = /^([a-gA-G])(#|s|b)?(-?\d+)?$/.exec(v);
    if (!m) return null;
    let midi = PC[m[1].toLowerCase()];
    if (m[2] === '#' || m[2] === 's') midi += 1;
    if (m[2] === 'b') midi -= 1;
    const oct = m[3] !== undefined ? parseInt(m[3], 10) : 3;
    return midi + 12 * (oct + 1);
  }

  function parseScale(str) {
    // "c:minor", "a3:pentatonic", "minor"
    const parts = String(str).toLowerCase().split(':');
    let root = 'c3', name = parts[0];
    if (parts.length > 1) { root = parts[0]; name = parts[1]; }
    const steps = SCALES[name];
    if (!steps) throw new Error('Gamme inconnue « ' + name + ' ». Essaie : ' + Object.keys(SCALES).join(', '));
    const rootMidi = noteToMidi(root);
    if (rootMidi === null) throw new Error('Note de base inconnue « ' + root + ' » pour la gamme');
    return { rootMidi, steps };
  }

  function degreeToMidi(deg, scale) {
    const n = scale.steps.length;
    const oct = Math.floor(deg / n);
    const idx = ((deg % n) + n) % n;
    return scale.rootMidi + oct * 12 + scale.steps[idx];
  }

  const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);

  /* ---------------------------------------------------------------------
     3. PISTES (ce que l'utilisateur crée avec s() et note())
     --------------------------------------------------------------------- */
  const DRUMS = ['bd', 'sd', 'hh', 'oh', 'cp', 'rim', 'lt', 'mt', 'ht', 'cb', 'cr'];
  const WAVES = { saw: 'sawtooth', sawtooth: 'sawtooth', square: 'square', sine: 'sine', tri: 'triangle', triangle: 'triangle', supersaw: 'supersaw' };

  function pv(v, name) {
    if (typeof v === 'number') return v;
    if (typeof v === 'string') {
      const pat = new Pattern(v);
      pat.numeric = true;
      return pat;
    }
    throw new Error('Valeur invalide pour .' + name + '() : utilise un nombre ou un motif "0.2 0.8"');
  }

  class Track {
    constructor(kind, src) {
      if (typeof src !== 'string') throw new Error((kind === 'drum' ? 's' : 'note') + '() attend un texte entre guillemets, ex : ' + (kind === 'drum' ? 's("bd sd")' : 'note("c3 e3 g3")'));
      this.kind = kind;
      this.pat = new Pattern(src);
      // vitesse de la piste (.fast/.slow). S'appelait « speed », ce qui cachait la méthode .speed() (hauteur de la batterie).
      this.vitesse = 1;
      this.p = {
        gain: 0.8, wave: 'sawtooth', cutoff: kind === 'drum' ? 20000 : 4000, resonance: 1,
        attack: 0.005, release: kind === 'drum' ? 0 : 0.25, pan: 0, delay: 0,
        transpose: 0, scale: null, speedRate: 1,
      };
    }
    gain(v) { this.p.gain = pv(v, 'gain'); return this; }
    cutoff(v) { this.p.cutoff = pv(v, 'cutoff'); return this; }
    lpf(v) { return this.cutoff(v); }
    resonance(v) { this.p.resonance = pv(v, 'resonance'); return this; }
    attack(v) { this.p.attack = pv(v, 'attack'); return this; }
    release(v) { this.p.release = pv(v, 'release'); return this; }
    pan(v) { this.p.pan = pv(v, 'pan'); return this; }
    delay(v) { this.p.delay = pv(v, 'delay'); return this; }
    transpose(v) { this.p.transpose = pv(v, 'transpose'); return this; }
    speed(v) { this.p.speedRate = pv(v, 'speed'); return this; }
    wave(w) {
      const k = WAVES[String(w).toLowerCase()];
      if (!k) throw new Error('Forme d\'onde inconnue « ' + w + ' ». Essaie : sine, square, saw, tri, supersaw');
      this.p.wave = k; return this;
    }
    sound(w) { return this.wave(w); }
    scale(str) { this.p.scale = parseScale(str); return this; }
    fast(n) { if (!(n > 0)) throw new Error('.fast() attend un nombre positif'); this.vitesse *= n; return this; }
    slow(n) { if (!(n > 0)) throw new Error('.slow() attend un nombre positif'); this.vitesse /= n; return this; }

    param(name, cycle, pos) {
      const v = this.p[name];
      if (v instanceof Pattern) {
        const x = parseFloat(v.valueAt(cycle, pos));
        return isNaN(x) ? 0 : x;
      }
      return v;
    }
    events(cycle) { return this.pat.query(cycle); }
  }

  /* ---------------------------------------------------------------------
     4. AUDIO
     --------------------------------------------------------------------- */
  let ctx = null, master = null, analyser = null, delayIn = null, delayNode = null, noiseBuf = null;
  let reverbIn = null, eq = null, comp = null;

  /* ---------- Table de mixage : une tranche par piste + la sortie générale ---------- */
  const MIX_DEFAULT = { vol: 1, mute: false, solo: false, pan: 0, echo: 0, reverb: 0, tone: 1 };
  const MASTER_DEFAULT = { low: 0, mid: 0, high: 0, comp: true };
  const MAX_BUSES = 16;
  let mixState = [];                       // réglages voulus, par numéro de piste
  let masterState = Object.assign({}, MASTER_DEFAULT);
  const buses = [];                        // nœuds audio, créés à la demande et réutilisés
  const clamp = (v, a, b) => Math.max(a, Math.min(b, Number(v) || 0));
  const mixOf = (i) => mixState[i] || (mixState[i] = Object.assign({}, MIX_DEFAULT));
  const toneHz = (t) => 180 * Math.pow(20000 / 180, clamp(t, 0, 1));

  function ensureAudio() {
    if (ctx) return ctx;
    const AC = global.AudioContext || global.webkitAudioContext;
    if (!AC) throw new Error('Ton navigateur ne supporte pas Web Audio.');
    ctx = new AC();
    comp = ctx.createDynamicsCompressor();
    master = ctx.createGain(); master.gain.value = 0.7;
    analyser = ctx.createAnalyser(); analyser.fftSize = 2048;
    // égaliseur 3 bandes : graves, médiums, aigus
    const low = ctx.createBiquadFilter(); low.type = 'lowshelf'; low.frequency.value = 200;
    const mid = ctx.createBiquadFilter(); mid.type = 'peaking'; mid.frequency.value = 1000; mid.Q.value = 0.8;
    const high = ctx.createBiquadFilter(); high.type = 'highshelf'; high.frequency.value = 4000;
    eq = { low, mid, high };
    master.connect(low); low.connect(mid); mid.connect(high); high.connect(comp);
    // limiteur de sécurité, toujours allumé : aucun son ne peut devenir trop fort
    const limiter = ctx.createDynamicsCompressor();
    limiter.threshold.value = -6; limiter.knee.value = 0; limiter.ratio.value = 20;
    limiter.attack.value = 0.001; limiter.release.value = 0.15;
    const safe = ctx.createGain(); safe.gain.value = 0.85;
    // dernier filet : au-delà de 0,8 la courbe s'arrondit, le son ne dépasse jamais le maximum
    const clip = ctx.createWaveShaper(), N = 2048, curve = new Float32Array(N);
    for (let i = 0; i < N; i++) {
      const x = (i / (N - 1)) * 2 - 1, a = Math.abs(x);
      curve[i] = a <= 0.8 ? x : Math.sign(x) * (0.8 + 0.18 * Math.tanh((a - 0.8) / 0.18));
    }
    clip.curve = curve;
    comp.connect(limiter); limiter.connect(safe); safe.connect(clip); clip.connect(analyser); analyser.connect(ctx.destination);

    delayIn = ctx.createGain();
    delayNode = ctx.createDelay(2);
    const fb = ctx.createGain(); fb.gain.value = 0.38;
    const dlp = ctx.createBiquadFilter(); dlp.type = 'lowpass'; dlp.frequency.value = 3500;
    delayIn.connect(delayNode); delayNode.connect(dlp); dlp.connect(fb); fb.connect(delayNode);
    dlp.connect(master);

    noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const data = noiseBuf.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;

    // réverbération (« écho de salle ») fabriquée avec du bruit qui s'éteint : pas de fichier son
    reverbIn = ctx.createGain();
    const conv = ctx.createConvolver();
    const len = Math.floor(ctx.sampleRate * 2.4), ir = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let c = 0; c < 2; c++) {
      const d = ir.getChannelData(c);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3.2);
    }
    conv.buffer = ir;
    const rvOut = ctx.createGain(); rvOut.gain.value = 0.55;
    reverbIn.connect(conv); conv.connect(rvOut); rvOut.connect(master);
    applyMaster();
    return ctx;
  }

  function applyMaster() {
    if (!ctx) return;
    const now = ctx.currentTime, m = masterState;
    eq.low.gain.setTargetAtTime(m.low, now, 0.03);
    eq.mid.gain.setTargetAtTime(m.mid, now, 0.03);
    eq.high.gain.setTargetAtTime(m.high, now, 0.03);
    // compresseur coupé = réglé pour ne presque rien faire
    comp.threshold.setTargetAtTime(m.comp ? -12 : 0, now, 0.03);
    comp.ratio.setTargetAtTime(m.comp ? 4 : 1, now, 0.03);
  }

  // la tranche d'une piste : volume → gauche/droite → filtre → vumètre → sortie, + envois écho et réverb
  function getBus(i) {
    if (buses[i]) return buses[i];
    const b = { in: ctx.createGain(), pan: ctx.createStereoPanner ? ctx.createStereoPanner() : null,
      filt: ctx.createBiquadFilter(), meter: ctx.createAnalyser(), echo: ctx.createGain(), rev: ctx.createGain() };
    b.filt.type = 'lowpass'; b.filt.Q.value = 0.7;
    b.meter.fftSize = 512; b.buf = new Float32Array(b.meter.fftSize);
    let n = b.in;
    if (b.pan) { n.connect(b.pan); n = b.pan; }
    n.connect(b.filt); b.filt.connect(b.meter); b.meter.connect(master);
    b.filt.connect(b.echo); b.echo.connect(delayIn);
    b.filt.connect(b.rev); b.rev.connect(reverbIn);
    buses[i] = b;
    applyBus(i, true);
    return b;
  }
  function soloOn() { return mixState.some((m) => m && m.solo); }
  function applyBus(i, instant) {
    const b = buses[i]; if (!b) return;
    const m = mixOf(i), now = ctx.currentTime, tc = instant ? 0.001 : 0.03;
    const audible = !m.mute && (!soloOn() || m.solo);
    b.in.gain.setTargetAtTime(audible ? m.vol : 0, now, tc);
    if (b.pan) b.pan.pan.setTargetAtTime(m.pan, now, tc);
    b.filt.frequency.setTargetAtTime(toneHz(m.tone), now, tc);
    b.echo.gain.setTargetAtTime(m.echo, now, tc);
    b.rev.gain.setTargetAtTime(m.reverb, now, tc);
  }
  function applyAllBuses() { buses.forEach((b, i) => applyBus(i)); }

  function setMix(i, patch) {
    i = Math.floor(i); if (!(i >= 0 && i < MAX_BUSES)) return;
    const m = mixOf(i);
    if ('vol' in patch) m.vol = clamp(patch.vol, 0, 1.5);
    if ('pan' in patch) m.pan = clamp(patch.pan, -1, 1);
    if ('echo' in patch) m.echo = clamp(patch.echo, 0, 1);
    if ('reverb' in patch) m.reverb = clamp(patch.reverb, 0, 1);
    if ('tone' in patch) m.tone = clamp(patch.tone, 0, 1);
    if ('mute' in patch) m.mute = !!patch.mute;
    if ('solo' in patch) m.solo = !!patch.solo;
    if (!ctx) return;
    if ('solo' in patch) applyAllBuses(); else applyBus(i);
  }
  function setMaster(patch) {
    for (const k of ['low', 'mid', 'high']) if (k in patch) masterState[k] = clamp(patch[k], -12, 9);
    if ('comp' in patch) masterState.comp = !!patch.comp;
    applyMaster();
  }
  function getMix() {
    return { tracks: Array.from({ length: Math.max(mixState.length, tracks.length) }, (_, i) => Object.assign({}, mixOf(i))),
      master: Object.assign({}, masterState) };
  }
  function loadMix(saved) {
    if (!saved || typeof saved !== 'object') return;
    mixState = [];
    (saved.tracks || []).slice(0, MAX_BUSES).forEach((t, i) => { if (t) { setMix(i, t); } });
    mixState.forEach((m) => { if (m) m.solo = false; }); // l'écoute seule ne se garde pas d'une fois sur l'autre
    if (saved.master) setMaster(saved.master);
    if (ctx) applyAllBuses();
  }
  function resetMix() {
    mixState = []; masterState = Object.assign({}, MASTER_DEFAULT);
    if (ctx) { applyAllBuses(); applyMaster(); }
  }
  // niveau sonore d'une piste, de 0 à 1 (pour le vumètre)
  function meter(i) {
    const b = buses[i]; if (!b) return 0;
    b.meter.getFloatTimeDomainData(b.buf);
    let peak = 0;
    for (let k = 0; k < b.buf.length; k++) { const v = Math.abs(b.buf[k]); if (v > peak) peak = v; }
    return Math.min(1, peak);
  }

  function noise(t, len) {
    const src = ctx.createBufferSource();
    src.buffer = noiseBuf; src.loop = true;
    src.start(t, Math.random() * 0.5); src.stop(t + len + 0.05);
    return src;
  }

  function env(g, t, peak, attack, decay) {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + attack + decay);
  }

  function playDrum(name, t, out, rate) {
    const r = rate || 1;
    switch (name) {
      case 'bd': {
        const o = ctx.createOscillator(); const g = ctx.createGain();
        o.frequency.setValueAtTime(160 * r, t);
        o.frequency.exponentialRampToValueAtTime(42 * r, t + 0.13);
        env(g, t, 1, 0.003, 0.42);
        o.connect(g); g.connect(out); o.start(t); o.stop(t + 0.5);
        return true;
      }
      case 'sd': {
        const n = noise(t, 0.25); const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 1200 * r;
        const g = ctx.createGain(); env(g, t, 0.7, 0.002, 0.2);
        n.connect(hp); hp.connect(g); g.connect(out);
        const o = ctx.createOscillator(); o.type = 'triangle'; o.frequency.setValueAtTime(200 * r, t);
        o.frequency.exponentialRampToValueAtTime(120 * r, t + 0.1);
        const g2 = ctx.createGain(); env(g2, t, 0.6, 0.002, 0.12);
        o.connect(g2); g2.connect(out); o.start(t); o.stop(t + 0.2);
        return true;
      }
      case 'hh': case 'oh': {
        const len = name === 'hh' ? 0.06 : 0.35;
        const n = noise(t, len); const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 7500 * r;
        const g = ctx.createGain(); env(g, t, 0.45, 0.001, len);
        n.connect(hp); hp.connect(g); g.connect(out);
        return true;
      }
      case 'cr': {
        const n = noise(t, 1.4); const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 5000 * r;
        const g = ctx.createGain(); env(g, t, 0.35, 0.002, 1.3);
        n.connect(hp); hp.connect(g); g.connect(out);
        return true;
      }
      case 'cp': {
        const n = noise(t, 0.3); const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 1400 * r; bp.Q.value = 1.2;
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.0001, t);
        [0, 0.012, 0.024].forEach((dt) => {
          g.gain.setValueAtTime(0.9, t + dt);
          g.gain.exponentialRampToValueAtTime(0.1, t + dt + 0.01);
        });
        g.gain.setValueAtTime(0.8, t + 0.036);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.25);
        n.connect(bp); bp.connect(g); g.connect(out);
        return true;
      }
      case 'rim': {
        const o = ctx.createOscillator(); o.type = 'triangle'; o.frequency.value = 1700 * r;
        const g = ctx.createGain(); env(g, t, 0.5, 0.001, 0.04);
        o.connect(g); g.connect(out); o.start(t); o.stop(t + 0.08);
        return true;
      }
      case 'lt': case 'mt': case 'ht': {
        const f = { lt: 90, mt: 135, ht: 190 }[name] * r;
        const o = ctx.createOscillator(); o.frequency.setValueAtTime(f * 1.6, t);
        o.frequency.exponentialRampToValueAtTime(f, t + 0.08);
        const g = ctx.createGain(); env(g, t, 0.8, 0.003, 0.35);
        o.connect(g); g.connect(out); o.start(t); o.stop(t + 0.45);
        return true;
      }
      case 'cb': {
        const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 900 * r; bp.Q.value = 2;
        const g = ctx.createGain(); env(g, t, 0.45, 0.002, 0.25);
        [540, 800].forEach((f) => {
          const o = ctx.createOscillator(); o.type = 'square'; o.frequency.value = f * r;
          o.connect(bp); o.start(t); o.stop(t + 0.3);
        });
        bp.connect(g); g.connect(out);
        return true;
      }
    }
    return false;
  }

  function playNote(track, midi, t, dur, out, cyc, pos) {
    const atk = Math.max(0.002, track.param('attack', cyc, pos));
    const rel = Math.max(0.01, track.param('release', cyc, pos));
    const cutoff = Math.min(18000, Math.max(40, track.param('cutoff', cyc, pos)));
    const q = Math.min(20, Math.max(0.1, track.param('resonance', cyc, pos)));
    const freq = mtof(midi);

    const filt = ctx.createBiquadFilter(); filt.type = 'lowpass';
    filt.frequency.setValueAtTime(Math.min(18000, cutoff * 2.5), t);
    filt.frequency.exponentialRampToValueAtTime(cutoff, t + Math.min(0.25, dur));
    filt.Q.value = q;
    const g = ctx.createGain();
    const hold = Math.max(atk, dur * 0.85);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.5, t + atk);
    g.gain.setValueAtTime(0.5, t + hold);
    g.gain.exponentialRampToValueAtTime(0.0001, t + hold + rel);
    filt.connect(g); g.connect(out);

    const end = t + hold + rel + 0.05;
    const oscs = track.p.wave === 'supersaw'
      ? [-14, -6, 0, 6, 14].map((det) => { const o = ctx.createOscillator(); o.type = 'sawtooth'; o.detune.value = det; return o; })
      : [(() => { const o = ctx.createOscillator(); o.type = track.p.wave; return o; })()];
    const scaleG = ctx.createGain(); scaleG.gain.value = 1 / Math.sqrt(oscs.length);
    scaleG.connect(filt);
    oscs.forEach((o) => { o.frequency.value = freq; o.connect(scaleG); o.start(t); o.stop(end); });
  }

  function resolveMidi(track, value, cyc, pos) {
    let midi = null;
    const num = Number(value);
    if (value !== '' && !isNaN(num)) {
      midi = track.p.scale ? degreeToMidi(Math.round(num), track.p.scale) : num;
    } else {
      midi = noteToMidi(value);
    }
    if (midi === null) return null;
    return midi + track.param('transpose', cyc, pos);
  }

  function trigger(track, value, t, dur, cyc, pos) {
    // protection des oreilles : même avec .gain(50), on ne dépasse pas 1,5
    const gain = Math.min(1.5, Math.max(0, track.param('gain', cyc, pos)));
    if (gain <= 0) return;
    const pan = Math.max(-1, Math.min(1, track.param('pan', cyc, pos)));
    const dly = Math.max(0, Math.min(1, track.param('delay', cyc, pos)));

    const vg = ctx.createGain(); vg.gain.value = gain;
    let last = vg;
    if (ctx.createStereoPanner) {
      const p = ctx.createStereoPanner(); p.pan.value = pan; vg.connect(p); last = p;
    }
    // chaque piste passe par sa tranche de la table de mixage (sauf la pré-écoute)
    const bus = track.index >= 0 && track.index < MAX_BUSES ? getBus(track.index) : null;
    last.connect(bus ? bus.in : master);
    if (dly > 0) { const s = ctx.createGain(); s.gain.value = dly; last.connect(s); s.connect(delayIn); }
    // libère les nœuds après lecture
    setTimeout(() => { try { vg.disconnect(); last.disconnect(); } catch (e) { /* déjà libéré */ } }, (t - ctx.currentTime + dur + 3) * 1000);

    const name = String(value).split(':')[0].toLowerCase();
    if (track.kind === 'drum') {
      let out = vg;
      const cutoff = track.param('cutoff', cyc, pos);
      if (cutoff < 19000) {
        const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = Math.max(40, cutoff);
        f.connect(vg); out = f;
      }
      if (playDrum(name, t, out, track.param('speedRate', cyc, pos))) return;
    }
    const midi = resolveMidi(track, value, cyc, pos);
    if (midi !== null) playNote(track, midi, t, dur, vg, cyc, pos);
  }

  /* ---------------------------------------------------------------------
     5. HORLOGE & ÉVALUATION
     --------------------------------------------------------------------- */
  const LOOKAHEAD = 0.12;
  let tracks = [];
  let bpmValue = 120;
  let cps = bpmValue / 60 / 4; // 1 cycle = 1 mesure de 4 temps
  let playing = false, timer = null;
  let anchorTime = 0, anchorCycle = 0, schedCycle = 0;
  const listeners = new Set();
  let hits = [], evalGen = 0; // sons programmés, lus par l'interface pour animer le code

  const cycleAt = (t) => anchorCycle + (t - anchorTime) * cps;
  const timeAt = (c) => anchorTime + (c - anchorCycle) / cps;

  function scheduleTrack(track, a, b) {
    const sp = track.vitesse;
    const la = a * sp, lb = b * sp;
    for (let c = Math.floor(la); c < lb; c++) {
      for (const e of track.events(c)) {
        const ls = c + e.start;
        if (ls < la || ls >= lb) continue;
        const t = timeAt(ls / sp);
        if (t < ctx.currentTime - 0.02) continue;
        const when = Math.max(t, ctx.currentTime);
        trigger(track, e.value, when, e.dur / sp / cps, c, e.start);
        // pour l'affichage : quel mot du code joue, et quand
        if (hits.length < 400) hits.push({ t: when, dur: e.dur / sp / cps, at: track.srcAt >= 0 && e.loc !== undefined ? track.srcAt + e.loc : -1, track: track.index, value: e.value, kind: track.kind, gen: track.gen });
      }
    }
  }

  function tick() {
    const until = cycleAt(ctx.currentTime + LOOKAHEAD);
    if (until <= schedCycle) return;
    for (const tr of tracks) {
      try { scheduleTrack(tr, schedCycle, until); } catch (e) { console.error(e); }
    }
    schedCycle = until;
  }

  function setBpm(b) {
    b = Number(b);
    if (!(b >= 20 && b <= 300)) throw new Error('bpm() attend un tempo entre 20 et 300');
    if (playing && ctx) {
      // ré-ancre l'horloge au dernier point déjà programmé : continuité parfaite
      anchorTime = timeAt(schedCycle);
      anchorCycle = schedCycle;
      cps = b / 60 / 4;
    } else {
      cps = b / 60 / 4;
    }
    bpmValue = b;
    if (delayNode) delayNode.delayTime.value = Math.min(1.9, (60 / b) * 0.75);
  }

  // Repère où se trouve chaque texte "..." dans le code (pour allumer les mots qui jouent)
  function stringLiterals(code) {
    const out = [];
    const re = /(\/\/.*$)|"((?:[^"\\\n]|\\.)*)"|'((?:[^'\\\n]|\\.)*)'/gm;
    let m;
    while ((m = re.exec(code))) {
      if (m[1]) continue;
      out.push({ text: m[2] !== undefined ? m[2] : m[3], at: m.index + 1, used: false });
    }
    return out;
  }

  function evaluate(code) {
    const created = [];
    let newBpm = null;
    const lits = stringLiterals(code);
    let lastAt = -1;
    const place = (t, p) => {
      const l = lits.find((x) => !x.used && x.at > lastAt && x.text === p);
      if (l) { l.used = true; t.srcAt = l.at; lastAt = l.at; } else t.srcAt = -1;
      t.index = created.length;
      created.push(t);
      return t;
    };
    const api = {
      s: (p) => place(new Track('drum', p), p),
      note: (p) => place(new Track('note', p), p),
      bpm: (b) => { newBpm = b; },
    };
    api.sound = api.s; api.n = api.note;
    try {
      const fn = new Function('s', 'sound', 'note', 'n', 'bpm', '"use strict";\n' + code);
      fn(api.s, api.sound, api.note, api.n, api.bpm);
    } catch (e) {
      const h = humanError(e, code);
      return { ok: false, error: h.msg, fix: h.fix };
    }
    try { if (newBpm !== null) setBpm(newBpm); } catch (e) { return { ok: false, error: e.message }; }
    evalGen++;
    created.forEach((t) => { t.gen = evalGen; });
    tracks = created;
    return { ok: true, gen: evalGen, tracks: created, bpm: bpmValue, warnings: unknownSounds(created) };
  }

  /* ---------- Messages d'erreur compréhensibles par un enfant ---------- */
  const FUNCS = ['s', 'note', 'bpm', 'sound', 'n'];
  const METHODS = ['gain', 'cutoff', 'lpf', 'resonance', 'attack', 'release', 'pan', 'delay', 'transpose', 'speed', 'wave', 'scale', 'fast', 'slow'];

  function distance(a, b) {
    const d = Array.from({ length: a.length + 1 }, (_, i) => [i]);
    for (let j = 1; j <= b.length; j++) d[0][j] = j;
    for (let i = 1; i <= a.length; i++) {
      for (let j = 1; j <= b.length; j++) {
        d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      }
    }
    return d[a.length][b.length];
  }
  function closest(word, list) {
    let best = null, bd = Infinity;
    for (const w of list) { const x = distance(word.toLowerCase(), w); if (x < bd) { bd = x; best = w; } }
    return bd <= Math.max(1, Math.round(word.length / 2.5)) ? best : null;
  }
  const escRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

  function humanError(e, code) {
    const msg = e && e.message ? e.message : String(e);
    const lines = code.split('\n');
    if (/Il manque un « [\]>] »/.test(msg)) {
      for (let i = 0; i < lines.length; i++) {
        for (const lit of lines[i].match(/"[^"]*"/g) || []) {
          const ob = (lit.match(/\[/g) || []).length - (lit.match(/\]/g) || []).length;
          const oa = (lit.match(/</g) || []).length - (lit.match(/>/g) || []).length;
          if (ob > 0 || oa > 0) {
            const nl = lit.slice(0, -1) + ']'.repeat(Math.max(0, ob)) + '>'.repeat(Math.max(0, oa)) + '"';
            return { msg: `Il manque ${ob > 0 ? 'un crochet « ] »' : 'un « > »'} à la ligne ${i + 1}. Chaque « ${ob > 0 ? '[' : '<'} » a besoin de son « ${ob > 0 ? ']' : '>'} ».`,
              fix: lines.map((x, j) => (j === i ? x.replace(lit, nl) : x)).join('\n') };
          }
        }
      }
    }
    if (e instanceof SyntaxError) {
      // guillemets « jolis » du clavier du téléphone : “bd” ou «bd» au lieu de "bd"
      if (/[“”„«»″]/.test(code)) {
        return { msg: 'Ton clavier a mis des guillemets spéciaux (“ ” ou « »). Le code a besoin des guillemets droits " ".',
          fix: code.replace(/[“”„″]/g, '"').replace(/«\s?/g, '"').replace(/\s?»/g, '"') };
      }
      // une ligne avec un nombre impair de guillemets ?
      const bad = lines.findIndex((l) => ((l.replace(/\/\/.*$/, '').match(/"/g) || []).length) % 2 === 1);
      if (bad >= 0) {
        // s("bd sd) → s("bd sd")
        const l = lines[bad], m = /^(.*\(\s*"[^"]*?)(\s*\)[^"]*)$/.exec(l);
        const fixed = m ? m[1] + '"' + m[2] : (/\(\s*"[^"]*$/.test(l) ? l.replace(/\s*$/, '")') : null);
        const fix = fixed !== null ? lines.map((x, i) => (i === bad ? fixed : x)).join('\n') : undefined;
        return { msg: `Oups ! Il manque un guillemet " à la ligne ${bad + 1}. Un motif s'écrit toujours entre deux guillemets, comme s("bd sd").`, fix };
      }
      // deux commandes collées sur la même ligne : s("bd") s("sd")
      if (lines.some((l) => /\)\s+(s|note|n|sound|bpm)\(/.test(l))) {
        return { msg: 'Une seule commande par ligne : passe à la ligne avant le deuxième s(…) ou note(…).',
          fix: code.replace(/\)[ \t]+(?=(s|note|n|sound|bpm)\()/g, ')\n') };
      }
      // s(bd sd) : les guillemets ont été oubliés
      const nq = /\b(s|note|n|sound)\(\s*([A-Za-z~\[<][^)"']*)\)/.exec(code);
      if (nq) return { msg: `Il manque les guillemets autour des sons : écris ${nq[1]}("${nq[2].trim()}") au lieu de ${nq[1]}(${nq[2].trim()}).`, fix: code.replace(/\b(s|note|n|sound)\(\s*([A-Za-z~\[<][^)"']*)\)/g, (_, f, a) => `${f}("${a.trim()}")`) };
      const open = (code.match(/\(/g) || []).length, close = (code.match(/\)/g) || []).length;
      if (open > close) {
        // on ferme la parenthèse au bout de la ligne qui en manque
        const li = lines.findIndex((l) => (l.match(/\(/g) || []).length > (l.match(/\)/g) || []).length);
        const fix = li >= 0 ? lines.map((x, i) => (i === li ? x.replace(/\s*$/, '') + ')'.repeat((x.match(/\(/g) || []).length - (x.match(/\)/g) || []).length) : x)).join('\n') : undefined;
        return { msg: 'Oups ! Il manque une parenthèse fermante « ) ». Chaque « ( » a besoin de sa « ) ».', fix };
      }
      if (close > open) return { msg: 'Oups ! Il y a une parenthèse « ) » en trop.' };
      // la lettre O à la place du chiffre 0 : .gain(O.8)
      if (/\(\s*[Oo](?=[.,\d)])/.test(code)) {
        return { msg: 'Tu as tapé la lettre O au lieu du chiffre 0. Les nombres s\'écrivent avec des chiffres : 0.8', fix: code.replace(/\(\s*[Oo](?=[.,\d)])/g, '(0') };
      }
      const bl = lines.findIndex((l) => { try { new Function(l.replace(/\/\/.*$/, '')); return false; } catch (err) { return true; } });
      return { msg: `Le code est mal écrit${bl >= 0 ? ' à la ligne ' + (bl + 1) : ' quelque part'}. Vérifie les guillemets " et les parenthèses ( ). Si tu es perdu, le bouton ↶ sous le code revient en arrière.` };
    }
    let m = /^(\w+) is not defined/.exec(msg);
    if (m) {
      const w = m[1];
      if (FUNCS.includes(w.toLowerCase())) {
        return { msg: `Écris « ${w.toLowerCase()} » en minuscules : l'ordinateur fait la différence entre ${w} et ${w.toLowerCase()}.`, fix: code.replace(new RegExp('\\b' + escRe(w) + '(?=\\s*\\()', 'g'), w.toLowerCase()) };
      }
      const c = closest(w, ['s', 'note', 'bpm']);
      if (c && c !== 's') return { msg: `Je ne connais pas « ${w} ». Tu voulais écrire « ${c} » ?`, fix: code.replace(new RegExp('\\b' + escRe(w) + '\\b', 'g'), c) };
      return { msg: `Je ne connais pas « ${w} ». Les commandes sont : s("…") pour la batterie, note("…") pour les notes, bpm(…) pour la vitesse. N'oublie pas les guillemets autour des sons !` };
    }
    m = /\.?(\w+) is not a function/.exec(msg);
    if (m) {
      const w = m[1].split('.').pop();
      const c = closest(w, METHODS);
      if (c) return { msg: `Je ne connais pas « .${w}() ». Tu voulais écrire « .${c}() » ?`, fix: code.replace(new RegExp('\\.' + escRe(w) + '\\s*\\(', 'g'), '.' + c + '(') };
      return { msg: `« .${w}() » n'existe pas. Regarde l'aide-mémoire du Studio pour voir ce qui existe.` };
    }
    return { msg };
  }

  // Sons de batterie inconnus (ex : s("kick")) : la musique joue, mais on prévient.
  function unknownSounds(list) {
    const bad = new Set();
    for (const t of list) {
      if (t.kind !== 'drum') {
        for (let c = 0; c < 4; c++) for (const e of t.events(c)) {
          const name = String(e.value).toLowerCase();
          if (noteToMidi(name) === null && isNaN(Number(name))) bad.add(name);
        }
        continue;
      }
      for (let c = 0; c < 4; c++) {
        for (const e of t.events(c)) {
          const name = String(e.value).split(':')[0].toLowerCase();
          if (!DRUMS.includes(name) && noteToMidi(name) === null && isNaN(Number(name))) bad.add(name);
        }
      }
    }
    return [...bad];
  }

  /* ---------- Volume général ---------- */
  let volume = 0.7;
  function setVolume(v) {
    volume = Math.max(0, Math.min(1, Number(v)));
    if (master) { master.gain.cancelScheduledValues(ctx.currentTime); master.gain.setTargetAtTime(volume, ctx.currentTime, 0.02); }
  }

  /* ---------- Enregistrement en .wav ---------- */
  let rec = null;
  function startRecording() {
    ensureAudio();
    if (rec) return;
    const node = ctx.createScriptProcessor(4096, 2, 2);
    rec = { node, left: [], right: [], frames: 0 };
    const MAX = ctx.sampleRate * 300; // 5 minutes maximum
    node.onaudioprocess = (ev) => {
      if (!rec || rec.frames > MAX) return;
      rec.left.push(new Float32Array(ev.inputBuffer.getChannelData(0)));
      rec.right.push(new Float32Array(ev.inputBuffer.getChannelData(1)));
      rec.frames += ev.inputBuffer.length;
    };
    analyser.connect(node);
    node.connect(ctx.destination); // nécessaire pour que le nœud tourne (il ne produit que du silence)
  }
  function stopRecording() {
    if (!rec) return null;
    const r = rec; rec = null;
    try { analyser.disconnect(r.node); r.node.disconnect(); } catch (e) { /* déjà débranché */ }
    if (!r.frames) return null;
    return encodeWav(r.left, r.right, r.frames, ctx.sampleRate);
  }
  function encodeWav(left, right, frames, rate) {
    const buf = new ArrayBuffer(44 + frames * 4);
    const v = new DataView(buf);
    const str = (o, s) => { for (let i = 0; i < s.length; i++) v.setUint8(o + i, s.charCodeAt(i)); };
    str(0, 'RIFF'); v.setUint32(4, 36 + frames * 4, true); str(8, 'WAVE');
    str(12, 'fmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 2, true);
    v.setUint32(24, rate, true); v.setUint32(28, rate * 4, true); v.setUint16(32, 4, true); v.setUint16(34, 16, true);
    str(36, 'data'); v.setUint32(40, frames * 4, true);
    let o = 44;
    for (let b = 0; b < left.length; b++) {
      const L = left[b], R = right[b];
      for (let i = 0; i < L.length; i++) {
        v.setInt16(o, Math.max(-1, Math.min(1, L[i])) * 0x7fff, true);
        v.setInt16(o + 2, Math.max(-1, Math.min(1, R[i])) * 0x7fff, true);
        o += 4;
      }
    }
    return new Blob([buf], { type: 'audio/wav' });
  }

  function start() {
    ensureAudio();
    if (ctx.state === 'suspended') ctx.resume();
    if (playing) return;
    playing = true;
    master.gain.cancelScheduledValues(ctx.currentTime);
    master.gain.setValueAtTime(volume, ctx.currentTime);
    anchorTime = ctx.currentTime + 0.06; anchorCycle = 0; schedCycle = 0;
    if (delayNode) delayNode.delayTime.value = Math.min(1.9, (60 / bpmValue) * 0.75);
    timer = setInterval(tick, 25);
    tick();
    listeners.forEach((f) => f('start'));
  }

  function stop() {
    if (!playing) return;
    playing = false;
    clearInterval(timer); timer = null;
    tracks = [];
    hits = [];
    if (master) {
      // coupe brièvement le master pour éviter les queues de sons
      const now = ctx.currentTime;
      master.gain.cancelScheduledValues(now);
      master.gain.setValueAtTime(master.gain.value, now);
      master.gain.linearRampToValueAtTime(0, now + 0.05);
      master.gain.setValueAtTime(0, now + 0.4);
      master.gain.linearRampToValueAtTime(volume, now + 0.45);
    }
    listeners.forEach((f) => f('stop'));
  }

  // Pré-écoute d'un son seul (pour les boutons « écouter »)
  function preview(kind, value) {
    ensureAudio();
    if (ctx.state === 'suspended') ctx.resume();
    const t = new Track(kind, value);
    t.p.gain = 0.9;
    const now = ctx.currentTime + 0.02;
    trigger(t, value, now, 0.4, 0, 0);
  }

  global.Pulse = {
    Pattern, Track, parseMini, noteToMidi, SCALES, DRUMS,
    evaluate, start, stop, preview, setBpm, setVolume, startRecording, stopRecording,
    isRecording: () => !!rec,
    isPlaying: () => playing,
    getTracks: () => tracks,
    getBpm: () => bpmValue,
    // sons programmés depuis le dernier appel (avec l'heure audio où ils sonnent)
    takeHits: () => { const h = hits; hits = []; return h; },
    audioTime: () => (ctx ? ctx.currentTime : 0),
    // position courante (en cycles) pour l'affichage
    now: () => (playing && ctx ? Math.max(0, cycleAt(ctx.currentTime)) : 0),
    analyser: () => analyser,
    // table de mixage
    setMix, setMaster, getMix, loadMix, resetMix, meter,
    on: (f) => { listeners.add(f); return () => listeners.delete(f); },
  };
})(typeof window !== 'undefined' ? window : globalThis);
