const {chromium}=require('playwright');
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const out=__dirname;
(async()=>{
 const {server,url}=await require('./test-server.cjs')();
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--disable-gpu-sandbox','--no-sandbox']});
 fs.mkdirSync(path.join(out,'captures'),{recursive:true});fs.mkdirSync(path.join(out,'sprites'),{recursive:true});
 const tests=[],errors=[],external=[];
 const page=await browser.newPage({viewport:{width:1480,height:1100},deviceScaleFactor:1,acceptDownloads:true});
 page.on('pageerror',e=>errors.push(e.message));page.on('console',msg=>{if(msg.type()==='error')errors.push(msg.text());});
 page.on('request',r=>{if(!r.url().startsWith(url)&&!r.url().startsWith('blob:')&&!r.url().startsWith('data:'))external.push(r.url());});
 const test=async(name,run)=>{try{await run();tests.push({name,result:'PASS'});}catch(e){tests.push({name,result:'FAIL',error:e.stack});}};
 try{
  await page.goto(url+'/slowly/');await page.waitForFunction(()=>document.documentElement.dataset.slowlyReady==='true');
  await test('11 selectable clips render distinct WebGL frames during actual seeking',async()=>{
   const ids=await page.evaluate(()=>SlowlyStudio.clips.map(c=>c.id));assert.equal(ids.length,11);
   for(const id of ids){
    await page.locator('[data-clip="'+id+'"]').click();
    const images=await page.evaluate(id=>{const d=SlowlyStudio.clips.find(c=>c.id===id).duration;SlowlyStudio.seek(d*.15);const a=SlowlyStudio.renderer.domElement.toDataURL();SlowlyStudio.seek(d*.5);return [a,SlowlyStudio.renderer.domElement.toDataURL()];},id);
    assert.notEqual(images[0],images[1],id);
    await page.locator('#stage').screenshot({path:path.join(out,'captures',id+'.png')});
   }
  });
  await test('One-shot playback stops exactly at its endpoint',async()=>{
   await page.locator('[data-clip="wave"]').click();await page.selectOption('#speed','2');
   await page.waitForFunction(()=>!SlowlyStudio.snapshot().playing);const s=await page.evaluate(()=>SlowlyStudio.snapshot());assert.equal(s.time,2);
  });
  await test('Loop checkbox can repeat a one-shot clip',async()=>{
   await page.locator('[data-clip="wave"]').click();await page.locator('#repeat').check();
   await page.waitForTimeout(1200);assert.equal((await page.evaluate(()=>SlowlyStudio.snapshot())).playing,true);
  });
  await test('Timeline pauses and seeks to exact fraction',async()=>{
   await page.evaluate(()=>{const e=document.getElementById('timeline');e.value=500;e.dispatchEvent(new Event('input'));});
   const s=await page.evaluate(()=>SlowlyStudio.snapshot());assert.equal(s.playing,false);assert.equal(s.time,1);
  });
  await test('Reduced-motion rendering remains still across seeks',async()=>{
   await page.locator('#reduced').check();
   const images=await page.evaluate(()=>{SlowlyStudio.seek(.1);const a=SlowlyStudio.renderer.domElement.toDataURL();SlowlyStudio.seek(1.8);return[a,SlowlyStudio.renderer.domElement.toDataURL()];});assert.equal(images[0],images[1]);await page.locator('#reduced').uncheck();
  });
  await test('Four camera presets and reset work',async()=>{
   for(const preset of ['quarter','profile','back','front']){await page.locator('[data-view="'+preset+'"]').click();assert.equal(await page.locator('[data-view="'+preset+'"]').getAttribute('aria-pressed'),'true');}
   await page.locator('#resetCamera').click();
  });
  await test('Desktop demo shows soft prompt and selects snooze gesture',async()=>{
   await page.locator('#desktop').check();assert(await page.locator('#bubble').isVisible());
   await page.screenshot({path:path.join(out,'captures','desktop.png'),fullPage:true});
   await page.locator('#demoSnooze').click();assert.equal((await page.evaluate(()=>SlowlyStudio.snapshot())).clip,'impatient');
   await page.locator('#desktop').uncheck();
  });
  await test('Transparent PNG download is a valid RGBA image',async()=>{
   await page.evaluate(()=>{SlowlyStudio.selectClip('idle',{autoplay:false});SlowlyStudio.seek(0);});
   const download=page.waitForEvent('download');await page.locator('#exportFrame').click();const result=await download;
   const file=path.join(out,'sprites','idle-frame.png');await result.saveAs(file);const b=fs.readFileSync(file);assert.equal(b.readUInt32BE(0),0x89504e47);assert.equal(b.readUInt32BE(16),512);assert.equal(b[25],6);
  });
  await test('Every clip exports a transparent 12 fps sprite sheet with a restorable view',async()=>{
   const list=await page.evaluate(()=>SlowlyStudio.clips.map(c=>({id:c.id,duration:c.duration})));
   for(const c of list){
    await page.evaluate(id=>{SlowlyStudio.selectClip(id,{autoplay:false});SlowlyStudio.seek(.7);},c.id);
    const download=page.waitForEvent('download');await page.locator('#exportAtlas').click();const result=await download;
    const file=path.join(out,'sprites',c.id+'-12fps.png');await result.saveAs(file);
    const b=fs.readFileSync(file);assert.equal(b.readUInt32BE(16),2048);assert.equal(b.readUInt32BE(20),Math.ceil(c.duration*12/8)*256);assert.equal(b[25],6);
    await page.waitForFunction(()=>!document.getElementById('exportAtlas').disabled);const s=await page.evaluate(()=>SlowlyStudio.snapshot());assert.equal(s.time,.7);assert.equal(s.playing,false);
    console.log('Exported '+c.id);
   }
  });
  await test('Manifest download matches all shipped atlases',async()=>{
   const download=page.waitForEvent('download');await page.locator('#exportManifest').click();const result=await download;const file=path.join(out,'animation-manifest.json');await result.saveAs(file);
   const m=JSON.parse(fs.readFileSync(file));assert.equal(m.clips.length,11);for(const c of m.clips)assert(fs.existsSync(path.join(out,'sprites',c.file)));
  });
  await test('Mobile layout fits without horizontal overflow',async()=>{
   await page.setViewportSize({width:390,height:844});await page.waitForTimeout(100);
   assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
   await page.screenshot({path:path.join(out,'captures','mobile.png'),fullPage:true});
  });
  await test('Existing Ohana page loads its catalogue and the new entry link',async()=>{
   await page.goto(url+'/');await page.waitForFunction(()=>window.OhanaLab?.catalog?.length===48);
   assert(await page.locator('a[href="slowly/"]').isVisible());
  });
  await test('No page errors, no external network requests',async()=>{assert.deepEqual(errors,[]);assert.deepEqual(external,[]);});
 }finally{
  const report={environment:process.platform+' '+process.arch+'; installed Chrome headless; actual Three.js WebGL rendering (software or hardware)',tests,passed:tests.filter(t=>t.result==='PASS').length,failed:tests.filter(t=>t.result==='FAIL').length,errors,externalRequests:external};
  fs.writeFileSync(path.join(out,'browser-verification.json'),JSON.stringify(report,null,2));console.log(JSON.stringify(report,null,2));
  await browser.close();server.close();process.exitCode=report.failed?1:0;
 }
})().catch(e=>{console.error(e);process.exitCode=1;});
