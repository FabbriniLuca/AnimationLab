const {chromium}=require('playwright');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{execFileSync}=require('node:child_process');
const root=path.resolve(__dirname,'../..'),dir=__dirname;
(async()=>{
 const {server,url}=await require('../test-server.cjs')();
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--disable-gpu-sandbox','--no-sandbox']});
 const page=await browser.newPage({viewport:{width:1420,height:1100}}),tests=[],errors=[];
 page.on('pageerror',e=>errors.push(e.message));page.on('console',msg=>{if(msg.type()==='error')errors.push(msg.text());});
 const test=async(name,fn)=>{try{await fn();tests.push({name,result:'PASS'});}catch(e){tests.push({name,result:'FAIL',error:e.stack});}};
 try{
  await test('New front render loads with a transparent 1000x1000 source',async()=>{
   await page.goto(url+'/slowly/lookdev/');await page.locator('#render').evaluate(img=>img.decode());
   assert.equal(await page.locator('#render').evaluate(img=>img.naturalWidth),1000);
   const stats=await page.locator('#render').evaluate(img=>{const c=document.createElement('canvas');c.width=c.height=1000;const x=c.getContext('2d');x.drawImage(img,0,0);return{corner:x.getImageData(0,0,1,1).data[3],center:x.getImageData(500,500,1,1).data[3]};});assert.equal(stats.corner,0);assert.equal(stats.center,255);
   await page.locator('.stage').screenshot({path:path.join(dir,'capture-front.png')});
   await page.screenshot({path:path.join(dir,'capture-page.png'),fullPage:true});
  });
  await test('Three-quarter render loads through its control',async()=>{await page.locator('[data-mode=quarter]').click();await page.locator('#render').evaluate(img=>img.decode());assert((await page.locator('#render').getAttribute('src')).includes('quarter.png'));});
  await test('Actual new GLB loads, has geometry, and contains no pretend animation clips',async()=>{
   await page.locator('[data-mode=model]').click();await page.waitForFunction(()=>document.documentElement.dataset.modelReady==='true');
   const meshCount=await page.evaluate(()=>{let n=0;SlowlyReview.model.traverse(o=>{if(o.isMesh)n++;});return n;});assert(meshCount>15);
   await page.locator('.stage').screenshot({path:path.join(dir,'capture-webgl.png')});
   const b=fs.readFileSync(path.join(dir,'slowly-soft-v2.glb'));assert.equal(b.toString('utf8',0,4),'glTF');const len=b.readUInt32LE(12);const gltf=JSON.parse(b.toString('utf8',20,20+len));assert.equal((gltf.animations||[]).length,0);
  });
  await test('Real model rotation responds to pointer dragging',async()=>{
   const before=await page.locator('#viewer canvas').screenshot();const box=await page.locator('#viewer').boundingBox();await page.mouse.move(box.x+box.width*.5,box.y+box.height*.5);await page.mouse.down();await page.mouse.move(box.x+box.width*.7,box.y+box.height*.52,{steps:12});await page.mouse.up();await page.waitForTimeout(100);const after=await page.locator('#viewer canvas').screenshot();assert(!before.equals(after));
  });
  await test('Mobile review has no horizontal overflow and defaults remain viewable',async()=>{await page.locator('[data-mode=front]').click();await page.setViewportSize({width:390,height:844});await page.waitForTimeout(100);assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));});
  await test('Old studio includes the new review link',async()=>{await page.goto(url+'/slowly/');await page.waitForFunction(()=>document.documentElement.dataset.slowlyReady==='true');assert.equal(await page.locator('a[href="lookdev/"]').count(),1);});
  await test('Every previous model, animation and sprite is unchanged',async()=>{
   const base='1808e1aefa137d4c6a6bff951eba2d72b6605f6e';
   const files=execFileSync('git',['ls-tree','-r','--name-only',base],{cwd:root,encoding:'utf8'}).trim().split('\n');
   for(const file of files.filter(f=>f!=='slowly/index.html')){
    const expected=execFileSync('git',['rev-parse',base+':'+file],{cwd:root,encoding:'utf8'}).trim();const actual=execFileSync('git',['hash-object','--path='+file,file],{cwd:root,encoding:'utf8'}).trim();assert.equal(actual,expected,file);
   }
  });
  await test('No browser errors',async()=>assert.deepEqual(errors,[]));
 }finally{
  const report={environment:'Windows; Blender 5.0 Cycles CPU renders; Chrome headless WebGL review',tests,passed:tests.filter(t=>t.result==='PASS').length,failed:tests.filter(t=>t.result==='FAIL').length,errors};fs.writeFileSync(path.join(dir,'verification.json'),JSON.stringify(report,null,2));console.log(JSON.stringify(report,null,2));await browser.close();server.close();process.exitCode=report.failed?1:0;
 }
})().catch(e=>{console.error(e);process.exitCode=1;});
