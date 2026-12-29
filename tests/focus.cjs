'use strict';
// UI réelle et fichiers du navigateur. Seuls les appels Java sont doublés dans le troisième scénario.
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs/promises');
const {chromium} = require(process.env.PLAYWRIGHT_PATH || 'playwright');
const root = path.resolve(process.env.PULSE_SITE || path.join(__dirname, '..'));
const failures = [];
function check(ok, name) {
  console.log(ok ? 'OK' : 'FAIL', name);
  if (!ok) failures.push(name);
}
async function scenario(browser, mode) {
  const mock = mode === 'bridge-double';
  const p = await browser.newPage({viewport:{width:360,height:800},reducedMotion:'reduce'});
  p.setDefaultTimeout(5000);
  p.on('pageerror', e=>failures.push(e.message));
  await p.route('**/*', r=>{
    const u=new URL(r.request().url());
    if(u.origin!=='https://pulse.invalid'||!/^\/(index\.html|(css|js|fonts)\/[\w.-]+)$/.test(u.pathname)){
      failures.push(u.href);return r.abort();
    }
    return r.fulfill({path:path.join(root,u.pathname)});
  });
  if(mock) await p.addInitScript(()=>{
    window.requests=[];
    window.PulseAndroid={
      appInfo:()=>JSON.stringify({store:true,version:'1.2.0',code:3}),
      setDarkBars:()=>{},
      openProject:id=>{requests.push({id});return true},
      saveProject:(id,text)=>{requests.push({id,text});return true}
    };
  });
  const active = selector=>p.evaluate(s=>document.activeElement.matches(s),selector);
  const key = k=>p.keyboard.press(k);
  const invoke = async s=>{await p.locator(s).focus();await key('Enter')};
  const dialog=p.getByRole('dialog');
  const checkDialog=async trigger=>{
    await dialog.waitFor();
    check(await active('[data-close]'),mode+' safe initial focus');
    await p.locator('[data-yes]').focus();await key('Tab');
    check(await active('[data-close]'),mode+' forward wrap');
    await p.locator('[data-close]').focus();await key('Shift+Tab');
    check(await active('[data-yes]'),mode+' reverse wrap');
    await key('Escape');await dialog.waitFor({state:'detached'});
    check(await active(trigger),mode+' return to trigger');
  };
  if(mode==='challenge'){
    await p.goto('https://pulse.invalid/index.html#exercices/ex-coeur');
    const ed=p.locator('#ex-editor textarea');
    const before=await ed.inputValue();
    await ed.focus();await key('Control+a');await key('Tab');
    check(!await active('textarea')&&await ed.inputValue()===before,mode+' Tab leaves selection intact');
    await ed.fill(before);
    await ed.press('Control+Home');await ed.press('Control+]');
    check(await ed.inputValue()==='  '+before,'explicit indentation');
    await ed.fill(before);
    await invoke('#ex-sol');await checkDialog('#ex-sol');
    await invoke('#settings-btn');
    assert.equal(await p.getByRole('dialog',{name:'Réglages'}).isVisible(),true);
    check(await active('[data-close]'),'settings focus');
    await key('Escape');
    check(await active('#settings-btn'),'settings return');
    await invoke('#ex-sol');
    await p.evaluate(()=>location.hash='badges');
    await dialog.waitFor({state:'detached'});
    await p.evaluate(()=>location.hash='exercices/ex-coeur');
    await ed.waitFor();
    assert.equal(await ed.inputValue(),before);
    await invoke('#ex-sol');await p.locator('[data-yes]').press('Enter');
    assert.notEqual(await ed.inputValue(),before);
    await p.close();return;
  }
  await p.goto('https://pulse.invalid/index.html#studio');
  const ed=p.locator('#studio-editor textarea');
  const draft='// essai\ns("bd")', incoming='// été\ns("hh")';
  await ed.fill(draft);
  await key('Control+Home');await key('Shift+ArrowRight');
  const selection=()=>ed.evaluate(t=>[t.selectionStart,t.selectionEnd,t.selectionDirection]);
  const original=await selection();
  assert.deepEqual(original.slice(0,2),[0,1]);
  const reply=(status,text='',id)=>p.evaluate(({status,text,id})=>
    PulseApp.onNativeProjectResult(id||requests.at(-1).id,status,text),{status,text,id});
  const open=async text=>{
    if(mock){
      await invoke('#project-import');
      // Reproduire une perte de focus pendant la sélection, sans lancer Android.
      await p.evaluate(()=>document.activeElement.blur());
      await reply('opened',text);
    }
    else{
      const [picker]=await Promise.all([p.waitForEvent('filechooser'),invoke('#project-import')]);
      await picker.setFiles({name:'essai.pulse',mimeType:'application/json',buffer:Buffer.from(text)});
    }
  };
  const project=JSON.stringify({format:'pulse-code',version:1,code:incoming});
  if(mock){
    await invoke('#project-import');
    await p.evaluate(()=>{document.activeElement.blur();PulseApp.pause()});
    await p.setViewportSize({width:800,height:360});
    await reply('opened',project,'stale');
    assert.equal(await dialog.count(),0);
    await reply('cancel');
    assert.match(await p.locator('#toast').innerText(),/annulée/);
    check(await active('#project-import'),'bridge-double picker cancel focus');
    assert.deepEqual(await selection(),original);
  }
  await open('{bad');
  await p.locator('#studio-editor .ed-msg.err').waitFor();
  assert.equal(await dialog.count(),0);
  check(await active('#project-import'),mode+' invalid return focus');
  assert.equal(await ed.inputValue(),draft);
  await open(project);
  await checkDialog('#project-import');
  assert.equal(await ed.inputValue(),draft);
  assert.deepEqual(await selection(),original);
  await open(project);
  await p.locator('[data-close]').press('Enter');
  check(await active('#project-import'),mode+' explicit cancel focus');
  assert.equal(await ed.inputValue(),draft);
  assert.equal(await p.evaluate(()=>JSON.parse(localStorage['pulse:studio'])),draft);
  await open(project);
  await p.locator('[data-yes]').press('Enter');
  assert.equal(await ed.inputValue(),incoming);
  assert.equal(await p.evaluate(()=>Pulse.isPlaying()),false);
  if(mock){
    await invoke('#project-export');
    assert.equal(await p.evaluate(()=>JSON.parse(requests.at(-1).text).code),incoming);
    await ed.focus();
    await reply('error','Écriture refusée');
    assert.equal(await active('textarea'),true);
    await p.getByText('Écriture refusée',{exact:false}).waitFor();
    await invoke('#project-export');
    await p.evaluate(()=>document.activeElement.blur());
    await reply('saved');
    check(await active('#project-export'),'bridge-double export return focus');
    assert.match(await p.locator('#toast').innerText(),/enregistré/);
    await invoke('#project-import');
    await p.evaluate(()=>location.hash='badges');await ed.waitFor({state:'detached'});
    await reply('opened',project);
    assert.equal(await dialog.count(),0);
  }else{
    const [d]=await Promise.all([p.waitForEvent('download'),invoke('#project-export')]);
    assert.equal(JSON.parse(await fs.readFile(await d.path(),'utf8')).code,incoming);
  }
  console.log('OK',mode,'invalid / cancel / selection / confirm / export');
  await p.close();
}
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined});
 try{
   console.log('Chromium',browser.version());
   for(const mode of ['challenge','browser-file','bridge-double'])await scenario(browser,mode);
 }finally{await browser.close()}
 assert.deepEqual(failures,[]);
})().catch(e=>{console.error(e);process.exitCode=1});
