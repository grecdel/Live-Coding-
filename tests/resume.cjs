'use strict';
const {chromium}=require(process.env.PLAYWRIGHT_PATH||'playwright');
const assert=require('node:assert/strict');
const path=require('node:path');
const root=path.resolve(process.env.PULSE_SITE||path.join(__dirname,'..'));
const url='https://pulse.invalid/index.html#studio';
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined});
  try {
    const ctx=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
    const errors=[];
    await ctx.route('**/*',r=>{
      const u=new URL(r.request().url());
      if(u.origin!=='https://pulse.invalid'||!/^\/(index\.html|(css|js|fonts)\/[\w.-]+)$/.test(u.pathname)){
        errors.push(u.href);return r.abort();
      }
      return r.fulfill({path:path.join(root,u.pathname)});
    });
    const p=await ctx.newPage();
    p.on('pageerror',e=>errors.push(e.message));
    await p.addInitScript(()=>{
      localStorage.setItem('pulse:seenVersion','999');
      localStorage.setItem('pulse:settings','{"toolsMode":"all"}');
      const write=Storage.prototype.setItem;
      Storage.prototype.setItem=function(k,v){
        if(window.fullDisk&&k==='pulse:studio')throw new DOMException('full','QuotaExceededError');
        return write.call(this,k,v);
      };
    });
    await p.goto(url);
    const ed=p.locator('#studio-editor textarea');
    const failures=[];
    const check=(label,ok)=>{console.log(label,ok);if(!ok)failures.push(label)};
    const draft='bpm(104)\nnote("a3").wave("sine").gain(.3)';
    await ed.fill(draft);
    await ed.press('Control+Enter');
    await p.waitForFunction(()=>Pulse.isPlaying());
    const signal=()=>p.evaluate(async()=>{
      const a=Pulse.analyser(),b=new Float32Array(a.fftSize);
      let peak=0,sum=0,frames=0;
      for(let i=0;i<30;i++){
        await new Promise(r=>setTimeout(r,30));a.getFloatTimeDomainData(b);
        for(const x of b){peak=Math.max(peak,Math.abs(x));sum+=x*x;frames++}
      }
      return {peak,rms:Math.sqrt(sum/frames)};
    });
    const playing=await signal();
    console.log({playing});
    assert.ok(playing.rms>.0001&&playing.peak<1);
    await p.setViewportSize({width:844,height:390});
    await ed.blur();
    assert.equal(await ed.inputValue(),draft);
    assert.equal(await p.evaluate(()=>Pulse.isPlaying()),true);
    await p.evaluate(()=>{
      const t=document.querySelector('#tempo');t.value='117';
      t.dispatchEvent(new Event('input',{bubbles:true}));
      PulseApp.pause();
    });
    await p.waitForTimeout(1400);
    const stopped=await signal();
    console.log({stopped});
    check('pause cancels queued tempo',await p.evaluate(()=>!Pulse.isPlaying())&&stopped.peak<.001);
    await p.evaluate(()=>PulseApp.pause());
    await p.setViewportSize({width:390,height:425});
    await ed.focus();
    await ed.press('Control+End');
    await ed.press('Enter');
    await p.keyboard.insertText('// été');
    const text=await ed.inputValue();
    assert.ok(text.endsWith('// été')&&text.includes('117'));
    await p.reload();
    assert.equal(await ed.inputValue(),text);
    assert.equal(await p.evaluate(()=>Pulse.isPlaying()),false);
    await ed.fill('');
    await p.reload();
    check('empty draft preserved',(await ed.inputValue())==='');
    await ed.fill(draft);
    await p.evaluate(()=>window.fullDisk=true);
    await ed.fill(text);
    check('storage warning',await p.locator('#studio-storage').isVisible());
    await p.evaluate(()=>location.hash='badges');
    await ed.waitFor({state:'detached'});
    await p.evaluate(()=>location.hash='studio');
    check('in-memory draft recovered',(await ed.inputValue())===text);
    assert.equal(await p.evaluate(()=>JSON.parse(localStorage.getItem('pulse:studio'))),draft);
    await p.evaluate(()=>window.fullDisk=false);
    await ed.fill(text+'!');
    await p.reload();
    assert.equal(await ed.inputValue(),text+'!');
    await p.evaluate(()=>localStorage.setItem('pulse:studio','{incomplet'));
    await p.reload();
    await ed.waitFor();
    await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r()))));
    assert.equal(await p.evaluate(()=>localStorage.getItem('pulse:studio')),'{incomplet');
    assert.deepEqual(errors,[]);
    assert.deepEqual(failures,[]);
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
