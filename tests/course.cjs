'use strict';
const {chromium}=require(process.env.PLAYWRIGHT_PATH||'playwright');
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs');
const root=path.resolve(process.env.PULSE_SITE||path.join(__dirname,'..'));
const out=process.env.PULSE_TEST_OUTPUT||fs.mkdtempSync('/tmp/pulse-course-');
fs.mkdirSync(out,{recursive:true});
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined});
 const failures=[],rows=[];
 const check=(ok,label)=>{if(!ok){console.log('FAIL',label);failures.push(label)}};
 try{
 for(const [width,height] of [[360,800],[800,360]]){
  const page=await b.newPage({viewport:{width,height},hasTouch:true,isMobile:true,reducedMotion:'reduce'});
  page.setDefaultTimeout(5000);
  page.on('pageerror',e=>failures.push(e.message));
  await page.route('**/*',r=>{
   const u=new URL(r.request().url());
   if(u.origin!=='https://pulse.invalid'||!/^\/(index\.html|(css|js|fonts)\/[\w.-]+)$/.test(u.pathname)){
    failures.push(u.href);return r.abort();
   }
   return r.fulfill({path:path.join(root,u.pathname)});
  });
  const el=s=>page.locator(s).first();
  async function tap(s){
   await el(s).evaluate(x=>x.scrollIntoView({block:'center',behavior:'instant'}));
   await el(s).tap();
  }
  const snap=name=>page.screenshot({path:path.join(out,name+'-'+width+'.png')});
  await page.goto('https://pulse.invalid/index.html#apprendre/intro');
  const {lessons,tasks}=await page.evaluate(()=>({
   lessons:Content.LESSONS.map(l=>({id:l.id,title:l.title,n:l.blocks.filter(b=>b.type==='code').length})),
   tasks:Content.EXERCISES.map(({id,title,solution})=>({id,title,solution}))
  }));
  assert.equal(lessons.length,15);assert.equal(tasks.length,12);
  async function inspect(item){
   await page.waitForFunction(t=>document.querySelector('.lesson h1')?.textContent===t,item.title);
   await page.evaluate(()=>document.fonts.ready);
   const m=await page.evaluate(()=>{
    const all=[...document.querySelectorAll('article textarea')];
    return {overflow:document.documentElement.scrollWidth-innerWidth,editors:all.length,
     invalid:all.filter(x=>!Pulse.validate(x.value).ok).length,
     unnamed:all.filter(x=>!x.getAttribute('aria-label')).length,
     scroll:getComputedStyle(document.documentElement).scrollBehavior};
   });
   rows.push({width,id:item.id,...m});
   check(!m.overflow&&!m.invalid&&!m.unnamed&&m.editors===(item.n??1),width+' '+item.id+' '+JSON.stringify(m));
  }
  for(const [i,l] of lessons.entries()){
   await inspect(l);
   if(i===0){
    check(rows.at(-1).scroll!=='smooth','reduced scroll '+width);
    await tap('.ed-play');await page.waitForFunction(()=>Pulse.isPlaying());
    await tap('.ed-stop');await page.waitForFunction(()=>!Pulse.isPlaying());
   }
   if(i===1){
    const code=el('textarea'),before=await code.inputValue();
    await tap('.ed-keys button.key');
    check(await code.inputValue()!==before,'touch insertion '+width);
    await snap('touch');
   }
   await tap('#next-lesson');
  }
  await tap('.ex-card');
  const ed=el('#ex-editor textarea');
  await inspect(tasks[0]);
  await ed.fill('s("bddd")');
  await ed.press('Control+Enter');
  await el('.ed-msg.err').waitFor();
  await page.waitForTimeout(650);
  console.log(width,await el('.ed-msg.err').innerText());
  await snap('error');
  check(await el('.ed-msg.err').evaluate(m=>{
   const r=m.getBoundingClientRect();
   return r.top>=document.querySelector('.topbar').getBoundingClientRect().bottom&&
    r.bottom<=document.querySelector('.tabbar').getBoundingClientRect().top;
  }),'warning hidden '+width);
  check(await el('#ex-fb.ko').isVisible(),'incorrect sound accepted '+width);
  check((await el('.ed-msg.err').innerText()).includes('bddd'),'unknown sound '+width);
  await tap('#ex-hint');await el('#ex-hint-box').waitFor();
  // Terminer le dernier défi en premier ne doit pas annoncer 12 réussites.
  for(const t of [tasks.at(-1),...tasks.slice(0,-1)]){
   await page.evaluate(id=>location.hash='exercices/'+id,t.id);
   await inspect(t);
   if(t!==tasks[0]){
    await ed.press('Control+Enter');
    check(await el('#ex-fb.ko').isVisible()&&!(await el('#ex-fb').innerText()).includes('Impossible de vérifier'),'feedback '+t.id);
   }
   await ed.fill(t.solution);await ed.press('Control+Enter');
   await el('#ex-fb.ok').waitFor();
   if(t===tasks.at(-1)){
    check(!(await el('#ex-fb').innerText()).includes('tous les défis'),'premature completion '+width);
    check(await page.locator('.confetti').count()===0,'reduced confetti '+width);
    await ed.fill('s("bd")');
    check(!(await el('#ex-fb.ok').isVisible()),'stale success '+width);
   }
   await page.evaluate(()=>Pulse.stop());
  }
  assert.equal(await page.evaluate(()=>JSON.parse(localStorage['pulse:exercises']).length),12);
  await el('#ex-fb').evaluate(x=>x.scrollIntoView({block:'center',behavior:'instant'}));
  check((await el('#ex-fb').innerText()).includes('tous les défis'),'missing completion '+width);
  await snap('complete');
  await page.close();
 }
 }finally{await b.close();fs.writeFileSync(path.join(out,'course.json'),JSON.stringify({rows,failures},null,2));console.log(rows.length,'visits',failures.length,'failures')}
 assert.deepEqual(failures,[]);
})().catch(e=>{console.error(e);process.exitCode=1});
