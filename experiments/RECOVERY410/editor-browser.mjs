import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE||'playwright');
const origin=new URL(process.env.RECOVERY_ORIGIN).origin;
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--enable-unsafe-swiftshader']});
const draft='astral.3d.draft.02cl.v1';
try {
  const page=await browser.newPage({viewport:{width:393,height:873},isMobile:true,hasTouch:true});
  const errors=[];
  page.on('pageerror',err=>errors.push(err.message));
  page.on('console',msg=>{if(msg.type()==='error'&&msg.text().includes('RECOVERY410 bootstrap'))errors.push(msg.text());});
  // User's old-format board and real project library share the test origin.
  await page.goto(origin+'/liitutaulu/?view=3d&tyhja=1');
  const ready=async()=>{try{await page.waitForFunction(()=>window.AstralBoard3D?.getStatus().active&&window.AstralProjectLibraryD16ZK);}catch(error){console.error('RECOVERY410 boot diagnostic',JSON.stringify({url:page.url(),errors,body:(await page.locator('body').innerText()).slice(0,800)}));throw error;}};
  await ready();
  const result=await page.evaluate(async()=>{
    const part={plane:1,shape:'line',points:[[0,0,0],[.1,.2,.3]],edges:[[0,1]],width:.008,color:'#ffffff',sourceId:'recovery-original'};
    window.AstralAnimationBridge.insertCharacter([part],'Alkuperäinen');
    sessionStorage.setItem('recovery410-test','säilytä');
    return await window.AstralProjectLibraryD16ZK.save('Säilytettävä projekti');
  });
  assert.equal(result.ok,true,JSON.stringify(result));
  const packet=()=>page.evaluate(id=>window.AstralProjectLibraryD16ZK.get(id),result.id);
  const original=await packet();
  const originalDraft=original.state[draft];
  assert.ok(JSON.parse(originalDraft).strokes.length>0);
  for(const [route,names,counts] of [
    ['/liitutaulu/palapeli/',['Koottu pallo','Alusta 1/3','Alusta 2/3','Alusta 3/3'],[9,4,4,1]],
    ['/aloita/aiempi/',['Avaa sätkyukko'],[11]]
  ]) {
    await page.goto(origin+'/');
    await page.locator('.more-tools summary').click();
    await page.locator('a[href^="'+route+'"]').first().click();
    for(const [i,name] of names.entries()){
      await page.getByRole('link',{name,exact:true}).click();
      await ready();
      const inventory=()=>page.evaluate(key=>{
        const parts=JSON.parse(localStorage.getItem(key)).strokes;
        return {live:window.AstralBoard3D.getStatus().strokes,total:parts.length,
          sectors:parts.filter(p=>p.printSector).map(p=>p.printSector),puppet:parts.filter(p=>p.puppetPart).length};
      },draft);
      const model=await inventory();
      assert.equal(model.live,model.total);
      assert.equal(model.puppet||model.sectors.length,counts[i]);
      if(model.puppet)await page.waitForFunction(()=>window.AstralPuppetTexture01?.status().ready);
      else assert.deepEqual(model.sectors,[Array.from({length:9},(_,j)=>j+1),[1,2,3,4],[5,6,7,8],[9]][i]);
      if(i===0){
        const changed=await page.evaluate(async()=>{
          await window.AstralAnimationBridge.insertCharacter([{plane:1,shape:'line',points:[[0,0,0],[.4,0,.2]],edges:[[0,1]],width:.008,color:'#ffffff'}],'Muutos');
          return window.AstralBoard3D.getStatus().strokes;
        });
        assert.equal(changed,model.live+1);
        await page.reload();await ready();assert.equal((await inventory()).live,changed);
      }
      await page.getByRole('link',{name:'Palaa mallin valintaan'}).click();
    }
  }
  await page.getByRole('link',{name:'Palaa omaan liitutauluun'}).click();
  await ready();
  await page.goto(origin+'/liitutaulu/?view=3d&tyhja=1');
  await ready();
  assert.deepEqual(await packet(),original);
  assert.equal(await page.evaluate(k=>localStorage.getItem(k),draft),originalDraft);
  assert.equal(await page.evaluate(()=>sessionStorage.getItem('recovery410-test')),'säilytä');
  const restored=await page.evaluate(id=>window.AstralProjectLibraryD16ZK.open(id,true),result.id);
  assert.equal(restored.ok,true,JSON.stringify(restored));
  await page.reload();await ready();
  assert.equal(await page.evaluate(()=>window.AstralBoard3D.getStatus().strokes),JSON.parse(originalDraft).strokes.length);
  assert.deepEqual(errors,[]);
  console.log('RECOVERY410 EDITOR PASS: native model counts 9/4/4/1 and 11, puppet texture, edit/reload in both routes, saved packet equality, original draft and session, native restore and reload.');
} finally { await browser.close(); }
