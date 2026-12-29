'use strict';
// WebView simulée : uniquement le contrat JS/Java, pas de prétention à un émulateur Android.
const { chromium } = require(process.env.PLAYWRIGHT_PATH || 'playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const http = require('node:http');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const output = path.resolve(process.env.PULSE_TEST_OUTPUT || '/tmp/pulse-native-evidence');
const mime = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.woff2': 'font/woff2' };
const server = http.createServer(async (req, res) => {
  const name = path.resolve(root, '.' + decodeURIComponent(new URL(req.url, 'http://127.0.0.1').pathname));
  if (!name.startsWith(root + path.sep)) {res.writeHead(404);res.end();return}
  try {const b=await fs.readFile(name); res.setHeader('content-type',mime[path.extname(name)]||'application/octet-stream');res.end(b)}
  catch(e){res.writeHead(404);res.end()}
});
(async () => {
  await fs.mkdir(output,{recursive:true});
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const origin='http://127.0.0.1:'+server.address().port;
  const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage','--autoplay-policy=no-user-gesture-required']});
  try {
    const ctx=await browser.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true});
    const errors=[], external=[];
    await ctx.route('**/*',r=>{if(r.request().url().startsWith(origin)||r.request().url().startsWith('blob:')||r.request().url().startsWith('data:'))return r.continue();external.push(r.request().url());return r.abort()});
    await ctx.addInitScript(()=>{
      localStorage.setItem('pulse:settings',JSON.stringify({toolsMode:'all',theme:'dark'}));
      const state=window.__nativeTest={request:null,calls:[],audio:null,failAppend:false,aborted:0,external:[]};
      window.PulseAndroid={
        appInfo:()=>JSON.stringify({version:'1.2.0',code:3,store:true}),
        setDarkBars:()=>{},
        openExternal:(url)=>{state.external.push(url);return true},
        openProject:id=>{state.request={id,save:false};state.calls.push('open');return true},
        saveProject:(id,text)=>{state.request={id,save:true,text};state.calls.push('save');return true},
        beginWav:(header,name)=>{
          const bytes=Uint8Array.from(atob(header),c=>c.charCodeAt(0));
          if(bytes.length!==44)return '';
          const view=new DataView(bytes.buffer);
          state.audio={name,header,chunks:[],size:44,expect:view.getUint32(40,true)+44,done:false};
          return 'test-token';
        },
        appendWav:(token,offset,base64)=>{
          if(token!=='test-token'||!state.audio||offset!==state.audio.size||state.failAppend)return false;
          const n=atob(base64).length;
          if(n>192*1024)return false;
          state.audio.size+=n;state.audio.chunks.push(base64);
          return state.audio.size<=state.audio.expect;
        },
        finishWav:token=>{
          if(token!=='test-token'||!state.audio||state.audio.size!==state.audio.expect)return '';
          state.audio.done=true;
          return 'Son enregistré dans Téléchargements/Pulse : '+state.audio.name;
        },
        abortWav:token=>{if(token==='test-token')state.aborted++},
        canShareWav:()=>false
      };
    });
    const page=await ctx.newPage();
    page.on('pageerror',e=>errors.push(e.message));
    page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
    await page.goto(origin+'/index.html#studio');
    const editor=page.locator('#studio-editor textarea');
    await editor.waitFor();
    assert.equal(await page.locator('#project-import').isVisible(),true);
    assert.equal(await page.locator('#project-export').isVisible(),true);
    const draft='bpm(120)\ns("bd*4")';
    await editor.fill(draft);
    await page.locator('#studio-editor .ed-play').click();
    await page.waitForFunction(()=>Pulse.isPlaying());
    const gen=await page.evaluate(()=>Pulse.getTracks()[0].gen);
    const reply=async(status,msg='',override)=>{
      await page.evaluate(({status,msg,override})=>PulseApp.onNativeProjectResult(override||__nativeTest.request.id,status,msg),{status,msg,override});
    };
    // Le callback d'un fichier invalide ne modifie pas le texte ni le moteur.
    await page.locator('#project-import').click();
    await reply('opened',JSON.stringify({format:'pulse-code',version:1,code:'fetch("https://example.invalid")'}));
    await page.locator('#studio-editor .ed-msg.err').waitFor();
    assert.equal(await editor.inputValue(),draft);
    assert.equal(await page.evaluate(()=>Pulse.getTracks()[0].gen),gen);
    // Requête périmée ignorée, annulation non destructive.
    await page.locator('#project-import').click();
    const good='bpm(92)\ns("hh*4").gain(.3)';
    const project=JSON.stringify({format:'pulse-code',version:1,code:good});
    await reply('opened',project,'999999');
    assert.equal(await page.locator('button[data-yes]').count(),0);
    await reply('cancel');
    assert.equal(await editor.inputValue(),draft);
    // Pause Android pendant le picker : le code est préservé même si la lecture s'arrête.
    await page.locator('#project-import').click();
    await page.evaluate(()=>PulseApp.pause());
    await reply('opened',project);
    await page.locator('button[data-yes]').waitFor();
    assert.equal(await editor.inputValue(),draft);
    assert.equal(await page.evaluate(()=>Pulse.isPlaying()),false);
    await page.getByRole('button',{name:'Non, annuler'}).click();
    assert.equal(await editor.inputValue(),draft);
    await page.locator('#project-import').click();
    await reply('opened',project);
    await page.locator('button[data-yes]').click();
    assert.equal(await editor.inputValue(),good);
    assert.equal(await page.evaluate(()=>Pulse.isPlaying()),false);
    await page.locator('#project-export').click();
    assert.equal(await page.evaluate(()=>JSON.parse(__nativeTest.request.text).code),good);
    await reply('error','Impossible d’enregistrer le morceau.');
    await page.locator('#studio-editor .ed-msg.err').waitFor();
    await page.locator('#project-export').click();
    await reply('saved');
    assert.equal(await editor.inputValue(),good);
    // WAV réel produit dans Chromium, envoyé au faux pont en blocs, puis vérifié sur JVM.
    await page.locator('#rec-btn').click();
    await page.waitForFunction(()=>Pulse.isRecording());
    await page.waitForTimeout(1400);
    await page.locator('#rec-btn').click();
    await page.waitForFunction(()=>__nativeTest.audio && __nativeTest.audio.done);
    const audio=await page.evaluate(()=>__nativeTest.audio);
    const wav=Buffer.concat([audio.header,...audio.chunks].map(x=>Buffer.from(x,'base64')));
    assert.equal(wav.toString('ascii',0,4),'RIFF');assert.equal(wav.toString('ascii',8,12),'WAVE');
    assert.equal(wav.length,audio.expect);assert.ok(audio.chunks.length>=2);
    assert.ok(wav.subarray(44).some(b=>b!==0),'PCM silencieux');
    await fs.writeFile(path.join(output,'native-mock-generated.wav'),wav);
    await page.getByRole('button',{name:'OK',exact:true}).click();
    await page.evaluate(()=>{__nativeTest.failAppend=true});
    await page.locator('#rec-btn').click();
    await page.waitForFunction(()=>Pulse.isRecording());
    await page.waitForTimeout(600);
    await page.locator('#rec-btn').click();
    await page.waitForFunction(()=>__nativeTest.aborted===1);
    assert.equal(await page.evaluate(()=>__nativeTest.audio.done),false);
    await page.locator('#global-stop').click();
    // Lien externe transmis au pont plutôt que chargé dans la page.
    await page.evaluate(()=>location.hash='apropos');
    await page.getByRole('link',{name:'Strudel',exact:true}).click();
    assert.ok((await page.evaluate(()=>__nativeTest.external)).includes('https://strudel.cc/'));
    assert.equal(await page.evaluate(()=>location.hash),'#apropos');
    assert.deepEqual(errors,[]);assert.deepEqual(external,[]);
    const result={mock:true,chromium:browser.version(),importInvalidAtomic:true,staleCallbackIgnored:true,cancel:true,confirmation:true,exportStatus:true,wavBytes:wav.length,wavChunks:audio.chunks.length,wavAbortOnFailure:true,externalDelegated:true,errors:0,externalNetwork:0};
    console.log(JSON.stringify(result));
    await fs.writeFile(path.join(output,'native-mock.json'),JSON.stringify(result,null,2));
    await ctx.close();
  } finally {await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>server.close());
