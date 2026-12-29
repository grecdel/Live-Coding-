'use strict';
// Installer Playwright (npm install --no-save playwright) ou préciser PLAYWRIGHT_PATH.
// CHROMIUM_PATH peut pointer sur un Chromium déjà disponible.
const {chromium}=require(process.env.PLAYWRIGHT_PATH || 'playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs/promises');
const http=require('node:http');
const path=require('node:path');
const root=path.resolve(__dirname,'..');
const output=path.resolve(process.env.PULSE_TEST_OUTPUT || '/tmp/pulse-browser-evidence');
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.woff2':'font/woff2'};
const server=http.createServer(async(req,res)=>{
  const filename=path.resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://127.0.0.1').pathname));
  if(!filename.startsWith(root+path.sep)){res.writeHead(404);res.end();return}
  try{const b=await fs.readFile(filename);res.setHeader('content-type',mime[path.extname(filename)]||'application/octet-stream');res.end(b)}
  catch(e){res.writeHead(404);res.end()}
});
const steps=[];
async function delay(ms){await new Promise(r=>setTimeout(r,ms))}
(async()=>{
  await fs.mkdir(output,{recursive:true});
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const origin='http://127.0.0.1:'+server.address().port;
  const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage','--autoplay-policy=no-user-gesture-required']});
  console.log('Chromium '+browser.version());
  try {
    for(const [width,height] of [[360,800],[768,1024],[1440,900]]){
      const ctx=await browser.newContext({viewport:{width,height},isMobile:width===360,hasTouch:width===360,acceptDownloads:true});
      const errors=[],network=[];
      await ctx.route('**/*',route=>{
        const url=route.request().url();
        if(url.startsWith(origin)||url.startsWith('blob:')||url.startsWith('data:'))return route.continue();
        network.push(url);return route.abort();
      });
      await ctx.addInitScript(()=>{
        localStorage.setItem('pulse:settings',JSON.stringify({toolsMode:'all',theme:'dark'}));
        localStorage.setItem('pulse:mix',JSON.stringify({tracks:'bad',master:true}));
        localStorage.setItem('pulse:seenVersion','999');
      });
      const p=await ctx.newPage();
      p.on('pageerror',e=>errors.push(e.message));
      p.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
      p.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url())});
      await p.goto(origin+'/index.html#studio');
      await p.locator('#studio-editor textarea').waitFor();
      const editor=p.locator('#studio-editor textarea');
      const code='bpm(120)\ns("bd*4").delay(.3)\nnote("c3").wave("sine").slow(2).release(2)';
      await editor.fill(code);
      await p.locator('#studio-editor .ed-play').click();
      await p.waitForFunction(()=>Pulse.isPlaying()&&Pulse.getTracks().length===2);
      await p.waitForFunction(()=>{const a=Pulse.analyser(),b=new Float32Array(a.fftSize);a.getFloatTimeDomainData(b);return Math.max(...b.map(Math.abs))>.001});
      const gen=await p.evaluate(()=>Pulse.getTracks()[0].gen);
      assert.equal(await p.evaluate(()=>Pulse.getBpm()),120);
      // Un faux JS est du texte inerte et le live continue avec le morceau précédent.
      await editor.fill('bpm(160)\ns("bd")\nwindow.__pulseTest=42');
      await p.locator('#studio-editor .ed-play').click();
      await p.locator('#studio-editor .ed-msg.err').waitFor();
      assert.equal(await p.evaluate(()=>window.__pulseTest),undefined);
      assert.equal(await p.evaluate(()=>Pulse.getTracks()[0].gen),gen);
      assert.equal(await p.evaluate(()=>Pulse.getBpm()),120);
      await editor.fill(code);
      const picker=p.locator('#project-file');
      await picker.setInputFiles({name:'invalid.pulse',mimeType:'application/json',buffer:Buffer.from(JSON.stringify({format:'pulse-code',version:1,code:'fetch("https://example.invalid")'}))});
      await p.locator('#studio-editor .ed-msg.err').waitFor();
      assert.equal(await editor.inputValue(),code);
      assert.equal(await p.evaluate(()=>Pulse.getTracks()[0].gen),gen);
      // Une séquence UTF-8 invalide dans un commentaire resterait jouable après remplacement silencieux.
      const corrupt=Buffer.from(JSON.stringify({format:'pulse-code',version:1,code:code+'\n// @'}));
      corrupt[corrupt.lastIndexOf(64)]=0xff;
      await picker.setInputFiles({name:'corrupt.pulse',mimeType:'application/json',buffer:corrupt});
      await p.locator('#studio-editor .ed-msg.err, button[data-yes]').filter({hasText:/UTF-8|Oui/}).first().waitFor({timeout:3000});
      assert.equal(await p.locator('button[data-yes]').count(),0,'UTF-8 invalide proposé à la confirmation');
      assert.match(await p.locator('#studio-editor .ed-msg.err').innerText(),/UTF-8/);
      assert.equal(await editor.inputValue(),code);
      assert.equal(await p.evaluate(()=>Pulse.getTracks()[0].gen),gen);
      // Import accepté, sans jouer; annulation protège la version ouverte.
      const good='// été ☀\nbpm(92)\ns("hh*4").gain(.3)';
      const data=Buffer.from(JSON.stringify({format:'pulse-code',version:1,code:good}));
      await picker.setInputFiles({name:'good.pulse',mimeType:'application/json',buffer:data});
      await p.locator('button[data-yes]').waitFor();
      await p.getByRole('button',{name:'Non, annuler'}).click();
      assert.equal(await editor.inputValue(),code);
      await picker.setInputFiles({name:'good.pulse',mimeType:'application/json',buffer:data});
      await p.locator('button[data-yes]').click();
      assert.equal(await editor.inputValue(),good);
      assert.equal(await p.evaluate(()=>Pulse.isPlaying()),false);
      await delay(1300);
      // Le master ne doit pas remonter : après l'arrêt aucune trace mesurable.
      const max=await p.evaluate(()=>{const a=Pulse.analyser(),b=new Float32Array(a.fftSize);a.getFloatTimeDomainData(b);return Math.max(...b.map(Math.abs))});
      assert.ok(max < .001, 'signal résiduel après stop: '+max);
      await p.locator('#project-export').evaluate(el=>el.scrollIntoView({block:'center',behavior:'instant'}));
      const [d]=await Promise.all([p.waitForEvent('download'),
        p.locator('#project-export').click({timeout:5000})]);
      assert.equal(d.suggestedFilename(),'mon-morceau.pulse');
      const bytes=await fs.readFile(await d.path(),'utf8');
      assert.equal(JSON.parse(bytes).code,good);
      await p.evaluate(()=>window.scrollTo(0,0));
      await p.waitForTimeout(3000); // toast d'export terminé
      await p.screenshot({path:path.join(output,'studio-'+width+'.png'),fullPage:true});
      await p.screenshot({path:path.join(output,'viewport-'+width+'.png')});
      // Navigation clavier des catégories.
      const tab=p.locator('.ed-tab[aria-selected="true"]');
      await tab.focus();
      const lastTab=await tab.getAttribute('data-cat');
      await p.keyboard.press('ArrowRight');
      assert.notEqual(await p.locator('.ed-tab[aria-selected="true"]').getAttribute('data-cat'),lastTab);
      assert.equal(await p.locator('.ed-keys .key').first().getAttribute('tabindex'),null);
      // Vérifier réellement la génération et le téléchargement WAV sur ordinateur.
      if(width===1440){
        await p.locator('#rec-btn').click();
        await p.waitForFunction(()=>Pulse.isRecording());
        await delay(800);
        const wavDownload=p.waitForEvent('download');
        await p.locator('#rec-btn').click();
        const wav=await wavDownload;
        const wavBytes=await fs.readFile(await wav.path());
        assert.equal(wavBytes.toString('ascii',0,4),'RIFF');
        assert.equal(wavBytes.toString('ascii',8,12),'WAVE');
        assert.ok(wavBytes.length>44);
        assert.ok(wavBytes.subarray(44).some(b=>b!==0),'PCM silencieux');
        assert.equal(wavBytes.readUInt32LE(40),wavBytes.length-44);
        await fs.writeFile(path.join(output, 'pulse-generated.wav'), wavBytes);
        await p.getByRole('button',{name:'OK',exact:true}).click();
        await p.locator('#global-stop').click();
      }
      await p.reload();
      assert.equal(await p.locator('#studio-editor textarea').inputValue(),good);
      // Naviguer toutes les rubriques et les 15 leçons/12 défis sans réseau extérieur.
      const routes=await p.evaluate(()=>['accueil','apprendre','exercices','materiel','badges','apropos',...Content.LESSONS.map(x=>'apprendre/'+x.id),...Content.EXERCISES.map(x=>'exercices/'+x.id)]);
      for (const route of routes){await p.evaluate(r=>location.hash=r,route);await p.waitForTimeout(70)}
      await p.evaluate(()=>location.hash='__proto__');
      await p.waitForTimeout(100);
      assert.ok(await p.locator('main h1').count(),'route de secours');
      assert.deepEqual(network,[]);
      assert.deepEqual(errors,[]);
      steps.push({width,height,routeCount:routes.length,import:true,export:true,invalidAtomic:true,stopPeak:max,persistence:true,consoleErrors:errors.length,keyboard:true,wav:width===1440?'RIFF/WAVE vérifié':'non exécuté'});
      console.log(JSON.stringify(steps.at(-1)));
      await ctx.close();
    }
  } finally {await browser.close()}
  await fs.writeFile(path.join(output,'resultats.json'),JSON.stringify(steps,null,2));
})().catch(e=>{console.error(e);process.exitCode=1;}).finally(()=>server.close());
