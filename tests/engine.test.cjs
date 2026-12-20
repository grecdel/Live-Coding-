'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

// Le code musical est une chaîne inerte. Le seul JS exécuté vient des scripts
// versionnés de Pulse. Le moteur tourne même quand la génération de code est interdite.
const base = path.resolve(__dirname, '..');
const context = vm.createContext({ console }, { codeGeneration: { strings: false, wasm: false } });
for (const name of ['engine', 'content']) {
  vm.runInContext(fs.readFileSync(path.join(base, 'js', name + '.js'), 'utf8'), context, { filename: name + '.js' });
}
const {Pulse, Content} = context;
const normalize = x => JSON.parse(JSON.stringify(x));
const ok = code => {
  const r = Pulse.validate(code);
  assert.equal(r.ok, true, code + ': ' + r.error);
  return r;
};
const bad = code => {
  const r = Pulse.validate(code);
  assert.equal(r.ok, false, 'Aurait dû refuser: ' + String(code).slice(0, 100));
  assert.equal(typeof r.error, 'string');
  assert.ok(r.error.length);
};

test('tous les exemples, défis et presets (64 morceaux) + 15 boucles de l’éditeur', () => {
  const cases = [];
  for (const lesson of Content.LESSONS) for (const b of lesson.blocks) if (b.code) cases.push([lesson.id, b.code]);
  for (const ex of Content.EXERCISES) {
    cases.push([ex.id + ' départ', ex.starter]);
    cases.push([ex.id + ' solution', ex.solution]);
  }
  for(const p of Content.PRESETS) cases.push([p.name, p.code]);
  assert.equal(cases.length, 64);
  // Extraire uniquement les LITTÉRAUX de la liste déclarative, sans exécuter app.js.
  const source = fs.readFileSync(path.join(base, 'js', 'app.js'), 'utf8');
  const list = source.split('const KEY_LOOPS = [')[1].split('];')[0];
  const loops = [...list.matchAll(/\['[^']+',\s*'([^']+)'\]/g)].map(m => m[1].replace(/\\n/g, '\n'));
  assert.equal(loops.length, 15);
  for (const [label, code] of [...cases,...loops.map((c,i)=>['boucle '+i,c])]) {
    const r = ok(code);
    assert.deepEqual(normalize(r.warnings), [], label);
  }
  for(const ex of Content.EXERCISES) {
    const r = Pulse.evaluate(ex.solution);
    assert.equal(r.ok,true,ex.id);
    assert.equal(ex.check(r.tracks,Content.H).ok,true,ex.id);
  }
});

test('notation : subdivisions, repos, poids, répétition, accords, alternance', () => {
  const events = (code, cycle = 0) => normalize(ok('s("'+code+'")').tracks[0].events(cycle)).map(e => [e.value, e.start, e.dur]);
  assert.deepEqual(events('bd*4'),[0,.25,.5,.75].map(x=>['bd',x,.25]));
  assert.deepEqual(events('bd!2 sd ~'),[['bd',0,.25],['bd',.25,.25],['sd',.5,.25]]);
  assert.deepEqual(events('bd@3 sd'),[['bd',0,.75],['sd',.75,.25]]);
  assert.deepEqual(events('[bd sd] hh'),[['bd',0,.25],['sd',.25,.25],['hh',.5,.5]]);
  assert.deepEqual(events('[bd,sd]'),[['bd',0,1],['sd',0,1]]);
  assert.deepEqual(events('<bd sd hh>', 0),[['bd',0,1]]);
  assert.deepEqual(events('<bd sd hh>', 4),[['sd',0,1]]);
  assert.deepEqual(events('~*64'),[]);
});
test('alias, commentaires, valeurs décimales, retour ligne, mise en évidence', () => {
  const code = "// départ\nbpm(124); sound('bd hh').gain(.4)\n\t.lpf(800)\n/* autre piste */ n(\"0 -2\").sound('tri').scale('c:minor').pan('-1 0.5').fast(2)";
  const r = ok(code);
  assert.equal(r.bpm,124); assert.equal(r.tracks.length,2);
  assert.equal(r.tracks[0].p.gain,.4); assert.equal(r.tracks[0].p.cutoff,800);
  const t = r.tracks[1];
  assert.equal(t.p.wave,'triangle'); assert.equal(t.vitesse,2);
  assert.equal(t.param('pan',0,0),-1); assert.equal(t.param('pan',0,.75),.5);
  for (const track of r.tracks) for (const e of track.events(0)) assert.equal(code.slice(track.srcAt+e.loc,track.srcAt+e.loc+e.len),e.value);
  const duplicate = ok('s("bd").gain("1"); s("bd")');
  assert.equal(duplicate.tracks[1].srcAt,22);
});
test('autorise uniquement la grammaire musicale, jamais du JavaScript', () => {
  const rejected = [
    'while (true) {}','for(;;){}','globalThis.pwned=1','window.PulseAndroid.saveWav("x","x")',
    'fetch("https://example.invalid")','document.body.innerHTML="x"','localStorage.clear()',
    's.constructor("globalThis.pwned=1")()','s("bd").constructor.constructor("globalThis.pwned=1")()',
    's("bd").constructor("return this")','s("bd")["gain"](1)','s("bd").pat.query(0)',
    'bpm(120).gain(1)','s("bd").gain(1+2)','s(["bd"])','s(`bd`)','s("bd", "hh")',
    's("bd").wave("__proto__")','s("bd").sound("constructor")','note("0").scale("c:constructor")',
    's("bd") s("sd")', 's("bd").gain()', 's("bd").gain("nope")', 's("bd").gain("0.3 1e999")',
    's("bd").fast("2")','s("bd").slow(0)','note("c3").fast(16).fast(16)','bpm("90")','bpm(301)','bpm(1e500)',
    's("bd").gain(Infinity)','s("bd").gain(1e500)','s("bd").gain(NaN)',
    's("bd") /* unterminated','s("bd'
  ];
  for (const code of rejected) bad(code);
  // Ne pas tolérer la présence du pont Android ou du DOM comme expression.
  assert.equal(context.pwned, undefined);
});
test('limites et expansion, y compris les motifs sans sons', () => {
  for (const code of [
    's("'+'['.repeat(17)+'bd'+']'.repeat(17)+'")',
    's("bd!999999999")', 's("bd*64*64")','s("~*64*64")','s("bd*4*4*4*4*4")',
    's("bd@999999")','s("bd*3hello")','s("bd*0")','s("bd*2.5abc")','s("bd!-2")',
    's("'+'x'.repeat(2049)+'")','s("'+ 'bd '.repeat(513) +'")',
    Array(17).fill('s("bd")').join('\n'), Array(65).fill('bpm(120)').join('\n'),
    's("bd")'+'.gain(0.5)'.repeat(25), 's("bd*64").fast(16)','s("bd*64")\ns("bd*64")\ns("bd*64")\ns("bd*64")\ns("bd*64")',
    '//'+ ' '.repeat(16384), 's("<bd,sd>")'
  ]) bad(code);
  assert.equal(ok('s("bd*16")').tracks[0].events(0).length,16);
  const pat = new Pulse.Pattern('<bd hh>');
  for (let i=0;i<1000;i++) pat.query(i);
  assert.ok(pat.cache.size<=16);
});
test('évaluation atomique : une faute tardive ne remplace ni tempo, ni piste', () => {
  const orig = Pulse.evaluate('bpm(111)\ns("bd")');
  assert.equal(orig.ok,true);
  for(const code of ['bpm(120)\ns("hh").fast(200)','bpm(160)\ns("hh")\nwindow.location="x"','bpm(110)\nbpm(999)']) {
    assert.equal(Pulse.evaluate(code).ok,false);
    assert.equal(Pulse.getBpm(),111);
    assert.strictEqual(Pulse.getTracks(),orig.tracks);
  }
  Pulse.validate('bpm(123)\ns("sd")');
  assert.equal(Pulse.getBpm(),111);
  assert.equal(Pulse.getTracks()[0].pat.src,'bd');
});
test('repère les sons inconnus dans toute alternance, et correction de frappe pédagogique', () => {
  assert.deepEqual(normalize(ok('s("<bd hh sd oh cp rim xxx>")').warnings),['xxx']);
  const r=Pulse.validate('s("bd").gian(0.5)');
  assert.equal(r.ok,false);
  assert.equal(r.fix,'s("bd").gain(0.5)');
  assert.equal(Pulse.validate('S("bd")').fix,'s("bd")');
});
test('notes extrêmes, données mixeur abîmées, clés héritées', () => {
  assert.equal(Pulse.noteToMidi('c4'),60);
  assert.equal(Pulse.noteToMidi('c99999999999999'),null);
  for (const value of [null, [], 5, {tracks:'oops',master:true}, {tracks:[42,null,{gain:3,pan:{valueOf:2,toString:4}}],master:{low:{valueOf:0,toString:0}}}]) {
    assert.doesNotThrow(()=>Pulse.loadMix(value));
  }
  Pulse.loadMix({tracks:[{vol:.35,solo:true,pan:-.5}],master:{low:3,comp:false}});
  const m=Pulse.getMix();
  assert.equal(m.tracks[0].vol,.35); assert.equal(m.tracks[0].solo,false);
  assert.equal(m.tracks[0].pan,-.5); assert.equal(m.master.low,3); assert.equal(m.master.comp,false);
  const ex=Content.EXERCISES.find(e=>e.id==='ex-poly');
  assert.doesNotThrow(()=>ex.check(ok('s("constructor __proto__")').tracks));
});
test('format .pulse versionné : aller-retour, rejet des fichiers invalides sans état mutable', () => {
  const code='bpm(120)\ns("bd")\nnote("c3").volume(2)';
  const good='bpm(120)\ns("bd")\nnote("c3").gain(.2)';
  const serialized=Pulse.exportProject(good);
  assert.equal(Pulse.importProject(serialized),good);
  for(const payload of ['{','null','[]',JSON.stringify({format:'pulse-code',version:2,code:good}),
    JSON.stringify({format:'pulse-code',version:1,code:'fetch("x")'}),JSON.stringify({format:'pulse-code',version:1,code}),
    JSON.stringify({format:'pulse-code',version:1,code:42}),JSON.stringify({format:'pulse-code',version:1,code:good,other:1}),
    ' '.repeat(100001)]) assert.throws(()=>Pulse.importProject(payload));
});
test('500 entrées pseudo-aléatoires reproductibles, sans exécution ou exception échappée', () => {
  let seed=0x5EED;
  const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed;};
  const alphabet=['a','b','d',' ','"',"'",'(',')','[',']','~','<','>','*','!','@',',','0','9','1','-','.',';','\n','/'];
  for(let i=0;i<500;i++){
    const len=1+rand()%240;
    let str='';for(let j=0;j<len;j++)str+=alphabet[rand()%alphabet.length];
    const code=i%2?'s("'+str+'")':str;
    const r=Pulse.validate(code);
    assert.equal(typeof r.ok,'boolean');
  }
});
