"""ACTOR-UI-CAMERA01 browser regression on the generated 3D board.

Chromium software WebGL, synthetic touch input. Physical Android validation separate.
"""
import argparse
import json
import math
import mimetypes
from pathlib import Path
from urllib.parse import urlparse, urlencode
from playwright.sync_api import sync_playwright, TimeoutError as PlaywrightTimeoutError

ORIGIN = "https://actor-ui-randuxnet-4977.vercel.app"
BASE = "/liitutaulu/?view=3d&uiTest=1&placeTest=1"
STATE = """() => ({
  input:AstralActorUiCamera01.status(),
  board:AstralBoard3D.getStatus(),
  routes:AstralRoutesD07a.serialize(),
  draft:JSON.parse(localStorage.getItem('astral.3d.draft.02cl.v1')||'null')?.strokes||[]
})"""

def open_native_editor(page):
    # The clean workdesk has its own preview canvas. Enter the existing
    # native editor through the actual user-facing Edit 3D control.
    if page.evaluate("window.AstralMenuCorePilot===true && new URLSearchParams(location.search).get('menuSkin')==='1'"):
        page.wait_for_function("window.AstralBoard3D?.getStatus().loaded && document.getElementById('astral-3d-canvas')?.getBoundingClientRect().width>0")
        assert page.evaluate("!window.AstralK04W && !document.getElementById('k04w-canvas') && !document.getElementById('k04w-desk')")
        return
    page.wait_for_function("window.AstralK04W?.state().loaded")
    edit = page.locator("#k04w-edit")
    if edit.is_visible() and not page.evaluate("AstralK04W.state().edit"):
        try:
            edit.click(timeout=2000)
        except PlaywrightTimeoutError:
            # The audit showed that a newly loaded native draft can hide
            # the clean desk while Playwright is waiting for its click.
            assert not page.locator("#k04w-desk").is_visible()
        page.wait_for_function("AstralK04W.state().edit || document.getElementById('k04w-desk')?.getClientRects().length===0")
    page.wait_for_function("document.getElementById('astral-3d-canvas')?.getBoundingClientRect().width > 0")


def points(page):
    # Find a genuinely exposed part of the canvas, not an overlapping menu.
    return page.evaluate("""() => {
      const c=document.getElementById('astral-3d-canvas'),r=c.getBoundingClientRect();
      const valid=(x,y)=>document.elementFromPoint(x,y)===c;
      for(let y=Math.max(50,r.top+24);y<Math.min(innerHeight-100,r.bottom-50);y+=24)
        for(let x=Math.max(20,r.left+24);x<Math.min(innerWidth-95,r.right-95);x+=22)
          if([[x,y],[x+40,y+20],[x+70,y+40],[x+85,y+25],[x+15,y+25]].every(([a,b])=>valid(a,b)))
            return {x,y};
      const hits=[];
      for(let y=Math.max(0,r.top+12);y<Math.min(innerHeight,r.bottom);y+=36)
        for(let x=Math.max(0,r.left+12);x<Math.min(innerWidth,r.right);x+=36){
          const el=document.elementFromPoint(x,y);
          const tag=el?.tagName+'#'+el?.id;
          if(!hits.includes(tag))hits.push(tag);
        }
      throw Error('No exposed canvas gesture area '+JSON.stringify({
        rect:r.toJSON(), hits, viewport:[innerWidth,innerHeight],
        desk:window.AstralK04W?.state(), body:document.body.className
      }));
    }""")

def straight_gesture(page):
    # A straight line needs horizontal room, not the larger freehand
    # gesture rectangle. All sampled points must hit the actual canvas.
    # Wait only for layout to settle; do not bypass overlapping controls.
    handle=page.wait_for_function("""() => {
      const c=document.getElementById('astral-3d-canvas'),r=c.getBoundingClientRect();
      const left=Math.max(0,r.left)+8,right=Math.min(innerWidth,r.right)-8;
      const top=Math.max(0,r.top)+8,bottom=Math.min(innerHeight,r.bottom)-8;
      for(let y=top;y<=bottom;y+=4)
        for(let x=left;x+70<=right;x+=4){
          if([0,10,20,30,35,40,50,60,70].every(dx=>document.elementFromPoint(x+dx,y)===c))
            return {x,y};
        }
      return false;
    }""",timeout=3000)
    value=handle.json_value()
    handle.dispose()
    print("MENU-CORE01M1 exposed straight gesture "+json.dumps(value),flush=True)
    return value


def touch(client, kind, *coords):
    client.send("Input.dispatchTouchEvent", {"type":kind, "touchPoints":[
        {"x":x,"y":y,"id":i+1} for i,(x,y) in enumerate(coords)]})

def stable(before, after):
    assert before["board"]["strokes"] == after["board"]["strokes"], (before["board"], after["board"])
    assert before["board"]["undoCount"] == after["board"]["undoCount"]
    assert before["board"]["planes"] == after["board"]["planes"]
    assert before["draft"] == after["draft"]
    assert before["routes"] == after["routes"]
    assert not after["input"]["drawArmed"]
    assert after["input"]["routeMode"] == "camera"
    assert not after["input"]["placement"]

def return_snapshot(page, label):
    value = page.evaluate("""() => {
      const scene=window.AstralAnimator?.scene?.();
      const row=document.getElementById('astral-rabbit-persistent-add');
      const dock=document.getElementById('astral-animation-dock');
      const describe=e=>{const s=getComputedStyle(e),r=e.getBoundingClientRect();return {
        id:e.id,tag:e.tagName,hidden:e.hidden,display:s.display,visibility:s.visibility,
        opacity:s.opacity,pointerEvents:s.pointerEvents,width:r.width,height:r.height
      };};
      const ancestry=e=>{const a=[];for(let p=e;p;p=p.parentElement)a.push(describe(p));return a;};
      const b=row?.querySelector("button[data-rabbit-batch='1']");
      const r=b?.getBoundingClientRect();
      const hit=r&&r.width>0&&r.height>0?document.elementFromPoint(r.x+r.width/2,r.y+r.height/2):null;
      return {presenting:window.AstralPresentationD16D?.status?.().presenting??null,
        presentationClass:document.body.classList.contains('astral-d16d-present'),
        scene:scene?{enabled:scene.enabled,mode:scene.mode,playing:scene.playing,ids:scene.entries.map(e=>e.id)}:null,
        drawArmed:window.AstralActorUiCamera01?.status?.().drawArmed??null,
        rowConnected:!!row?.isConnected,dock:ancestry(dock),row:ancestry(row),
        plusOne:b?{disabled:b.disabled,hit:!!hit&&(hit===b||b.contains(hit))}:null};
    }""")
    print("STAB-RETURN01 "+label+" "+json.dumps(value),flush=True)
    return value

def boot_snapshot(page, label):
    value=page.evaluate("""() => ({
      lastBoot:window.AstralHouseAttachmentsD16C?.status?.().lastBoot??null,
      startFlag:localStorage.getItem('astral.d16c.initial-city-once.v1'),
      board:AstralBoard3D.getStatus(),
      actorCount:AstralAnimator.scene().entries.length,
      objects:window.AstralSceneObjects?.ids?.().length??null,
      elapsedMs:performance.now()
    })""")
    print("STAB-BOOT01 "+label+" "+json.dumps(value),flush=True)
    return value


def wait_board(page):
    page.wait_for_function("window.AstralActorUiCamera01 && AstralBoard3D.getStatus().active && AstralBoard3D.getStatus().loaded && window.AstralAnimator && window.AstralToolMode")


def wait_boot(page, label):
    page.wait_for_function("window.AstralHouseAttachmentsD16C?.status?.().lastBoot",timeout=10000)
    return boot_snapshot(page,label)


def world_snapshot(page):
    return page.evaluate("""() => ({
      strokes:AstralBoard3D.getStatus().strokes,
      draft:JSON.parse(localStorage.getItem('astral.3d.draft.02cl.v1')||'null'),
      actors:AstralAnimator.scene().entries.map(e=>e.id),
      objects:window.AstralSceneObjects.ids(),
      routes:AstralRoutesD07a.serialize()
    })""")


def exercise_city(page, context):
    # The historical default scene is tested on its own, without disabling
    # startup or opening any menu. A successful build alone is insufficient.
    page.goto(ORIGIN+BASE)
    wait_board(page)
    boot_snapshot(page,"city-before-settle")
    loaded=wait_boot(page,"city-first")
    assert loaded["lastBoot"]=={"ok":True,"actors":2,"houses":6},loaded
    assert loaded["startFlag"]=="loaded" and loaded["actorCount"]==2 and loaded["objects"]==6,loaded
    assert loaded["board"]["strokes"]>0,loaded
    before=world_snapshot(page)
    page.wait_for_timeout(650)
    assert world_snapshot(page)==before,"city changed after initializer completed"
    page.reload()
    wait_board(page)
    again=wait_boot(page,"city-reload")
    assert again["lastBoot"]=={"ok":False,"reason":"previously-loaded"},again
    assert again["actorCount"]==2 and again["objects"]==6,again
    assert world_snapshot(page)==before,"city reload changed saved world or duplicated entries"
    print("STAB-BOOT02 PASS default city and reload",flush=True)

    # The populated world must also accept actual camera gestures without
    # editing its houses, actors, paths or saved stroke geometry.
    open_native_editor(page)
    initial=page.evaluate(STATE)
    city=world_snapshot(page)
    assert city["actors"]==before["actors"] and city["objects"]==before["objects"]
    assert city["strokes"]==before["strokes"] and city["draft"]["strokes"]==before["draft"]["strokes"]
    assert initial["input"]["drawMode"]=="turn" and not initial["input"]["drawArmed"]
    page.locator("#astral-preset-toggle").click()
    assert page.locator("#astral-preset-dialog").is_visible()
    page.locator("#astral-preset-close").click()
    stable(initial,page.evaluate(STATE))
    client=context.new_cdp_session(page)
    p=points(page);x,y=p["x"],p["y"]
    touch(client,"touchStart",(x,y))
    touch(client,"touchMove",(x+40,y+20))
    touch(client,"touchMove",(x+70,y+40))
    touch(client,"touchEnd")
    page.wait_for_timeout(120)
    orbited=page.evaluate(STATE)
    stable(initial,orbited)
    assert initial["board"]["camera"]["eye"]!=orbited["board"]["camera"]["eye"],"city orbit did not move camera"
    # Native turn mode changes projection zoom, not necessarily eye distance.
    camera_before=page.evaluate("AstralTerrainNativeD14C.camera()")
    p=points(page);x,y=p["x"],p["y"]
    touch(client,"touchStart",(x+15,y+25),(x+40,y+20))
    touch(client,"touchMove",(x,y),(x+85,y+25))
    touch(client,"touchEnd")
    page.wait_for_timeout(120)
    zoomed=page.evaluate(STATE)
    stable(orbited,zoomed)
    camera_after=page.evaluate("AstralTerrainNativeD14C.camera()")
    print("STAB-INPUT04 city pinch "+json.dumps({"before":camera_before,"after":camera_after}),flush=True)
    assert camera_after["zoom"]>camera_before["zoom"]+1e-6,"city pinch did not increase native projection zoom"
    p=points(page);x,y=p["x"],p["y"]
    touch(client,"touchStart",(x,y))
    touch(client,"touchMove",(x+40,y+20))
    touch(client,"touchCancel")
    stable(zoomed,page.evaluate(STATE))
    final=world_snapshot(page)
    assert final["actors"]==city["actors"] and final["objects"]==city["objects"]
    assert final["draft"]["strokes"]==city["draft"]["strokes"] and final["routes"]==city["routes"]
    print("STAB-INPUT03 PASS populated city menu, orbit, pinch and cancellation",flush=True)


def exercise_saved(page, context):
    # Use real drawing in a native empty workspace, not a mock draft.
    page.goto(ORIGIN+BASE+"&tyhja=1")
    wait_board(page)
    open_native_editor(page)
    blank=wait_boot(page,"saved-fixture-empty")
    assert blank["lastBoot"]=={"ok":False,"reason":"user-override"},blank
    assert blank["board"]["strokes"]==0 and blank["actorCount"]==0 and blank["objects"]==0,blank
    assert page.evaluate("AstralToolMode.setMode('draw')")
    client=context.new_cdp_session(page)
    p=points(page);x,y=p["x"],p["y"]
    touch(client,"touchStart",(x,y))
    touch(client,"touchMove",(x+40,y+20))
    touch(client,"touchMove",(x+70,y+40))
    touch(client,"touchEnd")
    page.wait_for_function("AstralBoard3D.getStatus().strokes===1")
    assert page.evaluate("AstralActorUiCamera01.idle()")
    before=world_snapshot(page)
    assert before["strokes"]==1 and len(before["draft"]["strokes"])==1,before
    assert page.evaluate("localStorage.getItem('astral.d16c.initial-city-once.v1')") is None
    # Remove the empty-workspace URL override; the native existing-work
    # check, not a previous-city flag, must now protect the saved drawing.
    page.goto(ORIGIN+BASE)
    wait_board(page)
    loaded=wait_boot(page,"saved-normal-url")
    assert loaded["lastBoot"]=={"ok":False,"reason":"existing-work"},loaded
    assert loaded["actorCount"]==0 and loaded["objects"]==0 and loaded["startFlag"] is None,loaded
    assert world_snapshot(page)==before,"saved work changed by startup"
    assert not page.evaluate("AstralActorUiCamera01.status().drawArmed")
    print("STAB-BOOT02 PASS saved workspace without city override",flush=True)


def exercise(page, context, rabbit, return_path="top"):
    page.goto(ORIGIN+BASE+("&rabbitLoad=1&actorCapacity=100" if rabbit else "&tyhja=1"))
    page.wait_for_function("window.AstralActorUiCamera01 && AstralBoard3D.getStatus().active && AstralBoard3D.getStatus().loaded")
    page.wait_for_function("window.AstralAnimator && window.AstralToolMode")
    open_native_editor(page)
    if rabbit:
        page.wait_for_function("AstralAnimator.scene().mode==='test'")
        page.wait_for_function("window.AstralPresetWorkspace?.status()?.preset==='rabbit'")
        identity=page.evaluate("AstralPresetWorkspace.status()")
        assert identity["name"] in ("Pupujen testaus","Rabbit test") and identity["id"]
        result=page.evaluate("AstralAnimator.addRabbitLoadBatch(1)")
        assert result["added"]==1 and result["reason"]=="ok",result
    if not rabbit:
        blank=wait_boot(page,"empty-invariant-baseline")
        assert blank["lastBoot"]=={"ok":False,"reason":"user-override"},blank
        assert blank["board"]["strokes"]==0 and blank["board"]["undoCount"]==0,blank
        assert blank["actorCount"]==0 and blank["objects"]==0 and blank["startFlag"] is None,blank
    initial=page.evaluate(STATE)
    assert not page.locator("#astral-preset-dialog").is_visible()
    page.locator("#astral-preset-toggle").click()
    assert page.locator("#astral-preset-dialog").is_visible()
    assert page.locator("#astral-preset-list button").count()==10
    assert page.locator("[data-preset='adventure']").is_disabled()
    for group, expected in (("worlds", ["shark", "dry"]), ("building", ["house"]),
                            ("shows", ["circus", "ufo", "adventure"]),
                            ("tests", ["vehicle", "dice", "dice-dual", "rabbit"])):
        page.locator("[data-category='"+group+"']").click()
        assert page.locator("#astral-preset-list button").evaluate_all(
            "(buttons) => buttons.map(b => b.dataset.preset)") == expected
    page.locator("[data-preset='rabbit']").click()
    page.locator("#astral-preset-close").click()
    if not rabbit:
        settled=boot_snapshot(page,"empty-after-menu")
        assert settled["lastBoot"]=={"ok":False,"reason":"user-override"},settled
        assert settled["actorCount"]==0 and settled["objects"]==0,settled
    stable(initial,page.evaluate(STATE))
    print("ACTOR-UI-CAMERA01 initial "+json.dumps({"rabbit":rabbit,"input":initial["input"],"camera":initial["board"]["camera"]}),flush=True)
    assert initial["input"]["drawMode"]=="turn" and not initial["input"]["drawArmed"],initial["input"]
    assert initial["input"]["routeMode"]=="camera"
    client=context.new_cdp_session(page)
    p=points(page);x,y=p["x"],p["y"]
    touch(client,"touchStart",(x,y))
    touch(client,"touchMove",(x+40,y+20))
    touch(client,"touchMove",(x+70,y+40))
    touch(client,"touchEnd")
    page.wait_for_timeout(120)
    after=page.evaluate(STATE)
    stable(initial,after)
    assert initial["board"]["camera"]["eye"]!=after["board"]["camera"]["eye"],"orbit did not move camera"

    p=points(page);x,y=p["x"],p["y"]
    touch(client,"touchStart",(x+15,y+25),(x+40,y+20))
    touch(client,"touchMove",(x,y),(x+85,y+25))
    touch(client,"touchEnd")
    page.wait_for_timeout(120)
    stable(after,page.evaluate(STATE))
    # A canceled pointer cannot paint either.
    touch(client,"touchStart",(x,y))
    touch(client,"touchMove",(x+40,y+20))
    touch(client,"touchCancel")
    stable(after,page.evaluate(STATE))

    if not rabbit:
        # Activate the existing native explicit Draw mode, not a new edit engine.
        assert page.evaluate("AstralToolMode.setMode('draw')")
        assert page.evaluate("AstralActorUiCamera01.status().drawAllowed"),"explicit draw not enabled"
        before=page.evaluate(STATE)
        p=points(page);x,y=p["x"],p["y"]
        touch(client,"touchStart",(x,y))
        touch(client,"touchMove",(x+40,y+20))
        touch(client,"touchMove",(x+70,y+40))
        touch(client,"touchEnd")
        page.wait_for_timeout(100)
        drawn=page.evaluate(STATE)
        assert drawn["board"]["strokes"]==before["board"]["strokes"]+1, "explicit draw regression"
        assert page.evaluate("AstralActorUiCamera01.idle()")
        idle=page.evaluate(STATE)
        p=points(page);x,y=p["x"],p["y"]
        touch(client,"touchStart",(x,y))
        touch(client,"touchMove",(x+40,y+20))
        touch(client,"touchEnd")
        stable(idle,page.evaluate(STATE))
        # A stale saved tool preference must not reactivate drawing on reload.
        page.evaluate("""() => {
          sessionStorage.setItem('astral.k055g.keep-mode.once','1');
          sessionStorage.setItem('astral.k055g.last-mode','draw');
        }""")
        page.reload()
        page.wait_for_function("window.AstralActorUiCamera01 && AstralBoard3D.getStatus().active && AstralBoard3D.getStatus().loaded && window.AstralToolMode")
        open_native_editor(page)
        reload=page.evaluate(STATE)
        assert reload["input"]["drawMode"]=="turn" and not reload["input"]["drawArmed"],reload["input"]
        assert reload["board"]["strokes"]==drawn["board"]["strokes"]
        # The real workspace is not replaced when a separate preset is opened.
        source_url=page.url
        saved=page.evaluate("localStorage.getItem('astral.3d.draft.02cl.v1')")
        page.locator("#astral-preset-toggle").click()
        page.locator("[data-category='all']").click()
        page.locator("[data-preset='vehicle']").click()
        page.locator("#astral-preset-open").click()
        page.wait_for_function("window.AstralPresetScope==='vehicle' && window.AstralPreviewStorageUI03b?.isolated && window.AstralActorUiCamera01 && AstralBoard3D.getStatus().loaded")
        assert page.evaluate("localStorage.getItem('astral.3d.draft.02cl.v1')")!=saved
        assert page.evaluate("!AstralActorUiCamera01.status().drawArmed")
        # No native vehicle was created by merely choosing a preset.
        assert page.evaluate("AstralUfoD17A.status().parts")==0
        page.wait_for_function("window.AstralPresetWorkspace?.status()?.preset==='vehicle' && window.AstralProjectLibraryD16ZK?.working()")
        identity=page.evaluate("AstralPresetWorkspace.status()")
        assert identity["name"] in ("Ajoneuvo · 3D","Vehicle · 3D") and identity["id"]
        assert page.evaluate("AstralProjectLibraryD16ZK.working()")=={"id":identity["id"],"name":identity["name"]}
        page.reload()
        page.wait_for_function("window.AstralPresetWorkspace?.status()?.preset==='vehicle' && window.AstralBoard3D?.getStatus().loaded")
        assert page.evaluate("AstralPresetWorkspace.status()")==identity
        assert page.evaluate("AstralUfoD17A.status().parts")==0
        page.locator("#astral-preset-toggle").click()
        page.locator("#astral-preset-back").click()
        page.wait_for_url(source_url)
        page.wait_for_function("window.AstralActorUiCamera01 && AstralBoard3D.getStatus().loaded")
        assert page.evaluate("localStorage.getItem('astral.3d.draft.02cl.v1')")==saved
        assert page.evaluate("!window.AstralPresetWorkspace")
        print("MENU-CORE02C3a PASS registered preset identity, reload and return to original workspace",flush=True)
        print("ACTOR-UI-PRESET01 PASS modal selection and isolated round trip",flush=True)
    else:
        page.evaluate("AstralAnimator.play()")
        page.wait_for_function("AstralAnimator.scene().playing")
        before=page.evaluate(STATE)
        p=points(page);x,y=p["x"],p["y"]
        touch(client,"touchStart",(x,y))
        touch(client,"touchMove",(x+40,y+20))
        touch(client,"touchEnd")
        stable(before,page.evaluate(STATE))
        page.evaluate("if(AstralAnimator.scene().playing)AstralAnimator.play()")
        # Follow the same real navigation controls as the reported phone test.
        original_ids=page.evaluate("AstralAnimator.scene().entries.map(e=>e.id)")
        page.locator("#astral-anim-draw").click()
        page.wait_for_function("!AstralAnimator.scene().enabled")
        assert not page.evaluate("AstralActorUiCamera01.status().drawArmed")
        return_button=page.locator("#astral-animate-switch")
        assert return_button.is_visible(), "Rabbit test return is hidden"
        assert "Pupujen testaus" in return_button.inner_text() or "Rabbit test" in return_button.inner_text()
        for selector in ("#astral-ufo-d17a","#astral-ufo-camera-d17o","#astral-d17s-circus"):
            assert not page.locator(selector).is_visible(), "Unrelated overlay obstructs editor: "+selector
        open_native_editor(page)
        assert page.evaluate("AstralToolMode.setMode('draw')")
        assert page.evaluate("AstralActorUiCamera01.status().drawAllowed")
        before_draw=page.evaluate(STATE)
        p=points(page);x,y=p["x"],p["y"]
        touch(client,"touchStart",(x,y))
        touch(client,"touchMove",(x+40,y+20))
        touch(client,"touchEnd")
        page.wait_for_timeout(120)
        assert page.evaluate(STATE)["board"]["strokes"]==before_draw["board"]["strokes"]+1
        # Each return path starts from its own isolated fixture. A top-button
        # failure must not mask a preset-path failure or vice versa.
        return_snapshot(page,"before-"+return_path)
        if return_path=="top":
            return_button.click()
        else:
            page.locator("#astral-preset-toggle").click()
            page.locator("[data-category='tests']").click()
            page.locator("[data-preset='rabbit']").click()
            page.locator("#astral-preset-open").click()
        return_snapshot(page,"immediate-"+return_path)
        try:
            page.wait_for_function("AstralAnimator.scene().enabled && AstralAnimator.scene().mode==='test'")
            page.evaluate("() => new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))")
        finally:
            after=return_snapshot(page,"settled-"+return_path)
        assert page.evaluate("AstralAnimator.scene().entries.map(e=>e.id)")==original_ids
        assert not page.evaluate("AstralActorUiCamera01.status().drawArmed")
        assert page.evaluate(STATE)["board"]["strokes"]==before_draw["board"]["strokes"]+1
        assert page.locator("#astral-rabbit-persistent-add").is_visible(),after
        plus=page.locator("#astral-rabbit-persistent-add button[data-rabbit-batch='1']")
        assert plus.is_enabled()
        assert after["presenting"] is False and not after["presentationClass"],after
        assert not after["scene"]["playing"],after
        plus.click()
        page.wait_for_function("n=>AstralAnimator.scene().entries.length===n+1",arg=len(original_ids))
        ids=page.evaluate("AstralAnimator.scene().entries.map(e=>e.id)")
        assert all(i in ids for i in original_ids) and len(set(ids))==len(ids),ids
        print("ACTOR-UI-RETURN01 PASS "+return_path+"; actor IDs preserved; actual +1",flush=True)
        # Explicit viewing remains a separate command and is still allowed
        # in the test context. Use the actual UI, never force a hidden click.
        page.locator("#astral-d16d-open").click()
        page.wait_for_function("AstralPresentationD16D.status().presenting && AstralAnimator.scene().playing")
        assert not page.locator("#astral-animation-dock").is_visible()
        page.locator("#astral-d16d-edit").click()
        page.wait_for_function("!AstralPresentationD16D.status().presenting")
        assert page.locator("#astral-rabbit-persistent-add").is_visible()
        assert page.evaluate("AstralAnimator.scene().entries.map(e=>e.id)")==ids
        print("STAB-RETURN02 PASS explicit presentation and edit "+return_path,flush=True)
    print("ACTOR-UI-CAMERA01 PASS "+("rabbit preview" if rabbit else "normal board"),flush=True)

# OWN01a: read-only runtime diagnostics on existing user-driven transitions.
# No production hooks or replacement event handlers. Attribute records are
# observations, not proof of the identity of the JavaScript writer.
OWN_INSTALL = """() => {
  const ids=['stage','astral-3d-canvas','menu-core01-bar','menu-core01-panel',
    'menu-core01-legacy-toggle','board-3d-choice','cz-top','cz-dock','k04w-desk',
    'k055j-bar','k04h-panel','astral-d16b-dialog','astral-preset-dialog',
    'astral-animation-dock','astral-anim-pane','astral-d16h-menu'];
  const watched=new Set(ids), changes=[],events=[];
  const keep=(a,x)=>{if(a.length===80)a.shift();a.push(x)};
  const observer=new MutationObserver(records=>{
    for(const r of records){
      const t=r.target;if(t!==document.body&&!watched.has(t.id))continue;
      const name=r.attributeName,after=t.getAttribute(name);
      if(r.oldValue===after)continue;
      keep(changes,{id:t===document.body?'body':t.id,attribute:name,
        before:r.oldValue,after});
    }
  });
  observer.observe(document.body,{subtree:true,attributes:true,attributeOldValue:true,
    attributeFilter:['class','id','hidden','style','inert','aria-expanded','aria-pressed','open','data-expanded']});
  const capture=e=>keep(events,{type:e.type,target:e.target.id||e.target.tagName,
    x:Math.round(e.clientX),y:Math.round(e.clientY),pointer:e.pointerType});
  for(const name of ['pointerdown','pointerup','pointercancel'])document.addEventListener(name,capture,true);
  window.__own01Audit={
    snapshot:()=>{
      const describe=id=>{
        const el=document.getElementById(id);if(!el)return null;
        const css=getComputedStyle(el),r=el.getBoundingClientRect();
        return {visible:!!el.getClientRects().length&&css.visibility!=='hidden',
          hidden:el.hidden,inert:!!el.inert,display:css.display,pointerEvents:css.pointerEvents,
          expanded:el.getAttribute('aria-expanded'),pressed:el.getAttribute('aria-pressed'),
          rect:[r.x,r.y,r.width,r.height].map(Math.round)};
      };
      const a=window.AstralAnimator?.scene?.();
      return {viewport:[innerWidth,innerHeight],body:document.body.className,
        menu:window.AstralMenuCore01?.status?.(),input:window.AstralActorUiCamera01?.status?.(),
        animation:a?{enabled:a.enabled,mode:a.mode,playing:a.playing}:null,
        nodes:Object.fromEntries(ids.map(id=>[id,describe(id)])),
        changes:changes.splice(0),events:events.splice(0)};
    },
    stop:()=>{observer.disconnect();for(const name of ['pointerdown','pointerup','pointercancel'])document.removeEventListener(name,capture,true)}
  };
}"""

def ownership_snapshot(page, label):
    data=page.evaluate("window.__own01Audit?.snapshot() || null")
    if data is not None:
        print("OWN01A "+label+" "+json.dumps(data,ensure_ascii=False),flush=True)
    return data


def ownership_layout(page):
    # Read the generated DOM and hit stacks without moving, hiding or
    # disabling any controls. Capture enough evidence to identify the actual
    # owner of space, including nodes portaled outside the stage.
    data=page.evaluate("""() => {
      const byId=id=>document.getElementById(id);
      const canvas=byId('astral-3d-canvas'),guard=byId('menu-core01-input-guard');
      const rect=el=>{const r=el.getBoundingClientRect();return [r.x,r.y,r.width,r.height]};
      const key=el=>el.id||el.tagName+'.'+String(el.className?.baseVal??el.className??'').slice(0,100);
      const describe=el=>{
        if(!el)return null;
        const s=getComputedStyle(el);
        return {key:key(el),parent:el.parentElement?key(el.parentElement):null,
          rect:rect(el),display:s.display,visibility:s.visibility,position:s.position,
          z:s.zIndex,pointerEvents:s.pointerEvents,inert:!!el.inert,
          inertAncestor:el.closest('[inert]')?.id||null,overflow:s.overflow,
          transform:s.transform,opacity:s.opacity,contain:s.contain,
          hidden:el.hidden,inline:el.getAttribute('style')};
      };
      const ancestry=el=>{const out=[];for(let p=el;p;p=p.parentElement)out.push(describe(p));return out};
      const r=canvas.getBoundingClientRect(),counts=new Map(),samples=new Map();
      for(let y=Math.max(0,r.top)+4;y<Math.min(innerHeight,r.bottom);y+=8)
        for(let x=Math.max(0,r.left)+4;x<Math.min(innerWidth,r.right);x+=8){
          const stack=document.elementsFromPoint(x,y),top=stack[0];
          if(!top)continue;
          const name=key(top);
          counts.set(name,(counts.get(name)||0)+1);
          if(!samples.has(name))samples.set(name,{x,y,stack:stack.slice(0,8).map(describe)});
        }
      const topHits=[...counts].sort((a,b)=>b[1]-a[1]).map(([key,count])=>({key,count,...samples.get(key)}));
      const ids=['stage','board-wrap','astral-3d-canvas','menu-core01-input-guard','cz-dock','cz-top',
        'board-3d-choice','k055j-bar','k055g-panel','k04w-desk','k04w-canvas',
        'astral-d16h-head','astral-d16h-menu','astral-d16d-open','astral-d16c-quick-toggle',
        'astral-d16b-launch','menu-core01-status','menu-core01-bar'];
      const rules=[];
      if(guard)for(const sheet of document.styleSheets){
        let list;try{list=sheet.cssRules}catch(e){continue}
        const visit=rs=>{for(const rule of rs){
          if(rule.selectorText&&rule.selectorText.includes('menu-core01-input-guard'))
            rules.push({sheet:sheet.ownerNode?.id||sheet.href||'inline',selector:rule.selectorText,
              matches:guard.matches(rule.selectorText),css:rule.style.cssText});
          if(rule.cssRules&&(!rule.conditionText||!rule.media||matchMedia(rule.conditionText).matches))visit(rule.cssRules);
        }};
        visit(list);
      }
      return {viewport:[innerWidth,innerHeight],bodyId:document.body.id,
        owner:document.body.dataset.menuCore01Owner,menu:AstralMenuCore01.status(),
        stageDockHeight:byId('stage').style.getPropertyValue('--dock-height'),
        canvasParents:ancestry(canvas),guardParents:ancestry(guard),
        nodes:Object.fromEntries(ids.map(id=>[id,describe(byId(id))])),
        guardRules:rules,hitCount:topHits.map(({key,count})=>({key,count})),
        hitSamples:topHits.slice(0,8)};
    }""")
    print("OWN01B4A layout evidence "+json.dumps(data,ensure_ascii=False),flush=True)
    return data


def exercise_root_labels(context):
    # Independent tab: resizing and locale checks must not change the active
    # regression world's camera, project or transaction.
    for lang in ("fi","en"):
        probe=context.new_page()
        errors=[]
        probe.on("pageerror",lambda e:errors.append(str(e)))
        try:
            probe.goto(ORIGIN+"/liitutaulu/?view=3d&menuCore=1&lang="+lang)
            probe.wait_for_function("window.AstralMenuCore01 && document.querySelectorAll('#menu-core01-bar button[data-root]').length===6")
            full="Esiasetukset" if lang=="fi" else "Presets"
            for w,h in ((320,640),(393,873),(873,393),(1440,900)):
                probe.set_viewport_size({"width":w,"height":h})
                probe.wait_for_function("document.getElementById('menu-core01-bar').clientWidth>0")
                # Allow the resize observer and layout to settle; do not wait
                # for the acceptance condition itself or hide a bad result.
                probe.evaluate("()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))")
                rows=probe.evaluate("""() => [...document.querySelectorAll('#menu-core01-bar button[data-root]')].map(b=>{
                  const s=b.querySelector('.menu-core01-root-label'),r=b.getBoundingClientRect(),range=document.createRange();
                  range.selectNodeContents(s);const rr=range.getBoundingClientRect();
                  return {id:b.dataset.root,label:s.textContent,full:b.getAttribute('aria-label'),width:r.width,height:r.height,top:r.top,
                    spanWidth:s.clientWidth,scrollWidth:s.scrollWidth,font:getComputedStyle(s).fontSize,textWidth:rr.width,
                    lines:range.getClientRects().length,fit:rr.left>=r.left-1&&rr.right<=r.right+1&&rr.top>=r.top-1&&rr.bottom<=r.bottom+1,
                    nowrap:getComputedStyle(s).whiteSpace==='nowrap'};
                })""")
                geometry=probe.evaluate("""()=>{const b=document.getElementById('menu-core01-bar');return {width:b.clientWidth,scrollWidth:b.scrollWidth,columns:getComputedStyle(b).gridTemplateColumns,layout:b.dataset.labelLayout,lang:document.documentElement.lang}}""")
                print("MENU-CORE02A2 ROOT LABEL MEASURE "+lang+" "+str((w,h))+" "+json.dumps({"bar":geometry,"rows":rows},ensure_ascii=False),flush=True)
                assert geometry["layout"]=="ready" and geometry["lang"]==lang,geometry
                assert len(rows)==6 and all(q["width"]>=44 and q["height"]>=44 and q["lines"]==1 and q["fit"] and q["nowrap"] and q["scrollWidth"]<=q["spanWidth"]+1 for q in rows),rows
                assert len({q["height"] for q in rows})==1 and len({q["top"] for q in rows})==1,rows
                preset=next(q for q in rows if q["id"]=="presets")
                assert preset["full"]==full and preset["label"] in (full,"Esiaset."),preset
                if w==1440: assert preset["label"]==full,preset
                print("MENU-CORE02A2 ROOT LABEL PASS "+lang+" "+str((w,h))+" "+json.dumps(rows,ensure_ascii=False),flush=True)
            assert not errors,errors
        finally:
            probe.close()


def exercise_release_reactor(page, context):
    # Actual generated reactor, real source mesh and embedded controller.
    # No fixture, no live external services, isolated browser context only.
    page.goto(ORIGIN+"/reaktori/", wait_until="domcontentloaded")
    page.wait_for_function("""() => {
        const a=window.AstralCP209Maintenance,b=window.AstralServiceGeometryBridge;
        return !!a && !!b && b.scene().some(o=>o.physical!==false && o.id==='coil' && o.mesh?.positions?.length);
    }""",timeout=90000)
    chosen=page.evaluate("""() => {
        const a=AstralCP209Maintenance,b=AstralServiceGeometryBridge;
        const initial=a.getStatus();
        if(initial.count!==0||initial.solverWrites!==0||!initial.oneOriginalCanvas)throw Error('initial reactor invariant');
        const ids=[...new Set(b.scene().filter(o=>o.physical!==false&&o.id==='coil'&&o.mesh?.positions?.length).map(o=>b.id(o)).filter(Boolean))];
        if(!ids.length)throw Error('no real coil geometry');
        const id=ids[0],result=a.open(id);
        if(!result?.ok)throw Error('real reactor maintenance open: '+JSON.stringify(result));
        const source=a.readDetachedPart();
        if(source.id!==id||!source.mesh.length||!source.mesh.every(m=>m.points.length&&m.faces.length))throw Error('empty real source');
        window.__releaseOriginalPart=JSON.stringify(source);
        return {id,geometry:source.geometryId,parts:source.mesh.length};
    }""")
    page.wait_for_function("AstralCPR2LTest.getStatus().transportReady && !document.getElementById('cp-r2l-transfer').disabled",timeout=90000)
    page.locator("#cp-r2l-transfer").click()
    page.wait_for_function("AstralCPR2LTest.getStatus().workspaceVisible && AstralCPR2LTest.getStatus().hasPending")
    frame=page.frame_locator("#cp-r4c-editor-frame")
    frame.locator("#cp-r2-inbox").get_by_role("button",name="Luo muokattava 3D-kopio",exact=True).click()
    frame.locator("#astral-maintenance-project-title").wait_for(state="visible",timeout=90000)
    page.wait_for_function("!AstralCPR2LTest.getStatus().hasPending")
    frame.locator("#cp-r4b-return-trigger").click()
    frame.locator("#cp-r3-return-button").click()
    page.wait_for_function("AstralCPR2LTest.getStatus().returnReceived && !AstralCPR2LTest.getStatus().embeddedWorkspace",timeout=90000)
    assert page.evaluate("JSON.stringify(AstralCP209Maintenance.readDetachedPart())===window.__releaseOriginalPart")
    assert page.evaluate("id=>{const s=AstralCP209Maintenance.getStatus();return s.slot?.id===id&&s.count===1&&s.solverWrites===0&&s.oneOriginalCanvas&&!s.renderDuplication}",chosen["id"])
    assert page.evaluate("id=>AstralCP209Maintenance.install(id)",chosen["id"])
    assert page.evaluate("AstralCP209Maintenance.getStatus().count===0 && AstralCP209Maintenance.getStatus().solverWrites===0")
    print("RELEASE-USER01 PASS actual reactor original coil, embedded editable copy, return ACK, unchanged original and released slot "+json.dumps(chosen),flush=True)


def exercise_canonical_maintenance_route(context):
    # The generated CP-R4c controller and CP-R2k module are real, while
    # the source slot and geometry are a synthetic read-only fixture.
    page=context.new_page()
    errors=[]
    page.on("pageerror",lambda e:errors.append(str(e)))
    fixture=ORIGIN+"/__maintenance-route-fixture?cpR2Test=1"
    page.route(fixture,lambda route:route.fulfill(content_type="text/html",body="""<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><html lang="fi"><body><section id="cp209-service-window"><button id="cp209-install">Test fixture: not installed</button></section></body></html>"""))
    try:
        page.goto(fixture)
        original=page.evaluate("""async ()=>{
            const part={id:'test-route-roller',geometryId:'test-route-geometry',mount:{matrix:[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1],coordinateSystem:'xyz',units:'source-model-units'},mesh:[{name:'test-mesh',points:[[0,0,0],[1,0,0],[0,1,0]],edges:[[0,1],[1,2],[2,0]],faces:[[0,1,2]]}],connections:[]};
            const slot={id:part.id,geometry:part.geometryId};
            const status={capacity:1,slot,detached:[slot],count:1,active:part.id,solverWrites:0};
            window.__routeFixture={popups:0,installs:0};
            window.open=()=>{window.__routeFixture.popups++;return null;};
            window.AstralCP209Maintenance=Object.freeze({
                getStatus:()=>structuredClone(status),readDetachedPart:()=>structuredClone(part),
                reopen:()=>({ok:true}),install:()=>{window.__routeFixture.installs++;throw Error('fixture: installation forbidden');}
            });
            await import('/cp-r2/transfer-reactor.mjs');
            const html=await (await fetch('/reaktori/')).text();
            const doc=new DOMParser().parseFromString(html,'text/html');
            const source=doc.getElementById('cp-r2l-mount-script');
            if(!source?.textContent)throw Error('missing real CP-R4c controller');
            const script=document.createElement('script');script.textContent=source.textContent;
            document.body.append(script);
            await import('/cp-r2/test-panel.mjs');
            return {part,status};
        }""")
        page.wait_for_function("AstralCPR2LTest.getStatus().transportReady && !document.getElementById('cp-r2l-transfer').disabled")
        assert not page.locator("#cp-r2-export-part").is_visible()
        assert page.locator("#cp-r2l-transfer").is_visible()
        assert page.locator("#cp-r2-test-transfer").is_visible()
        # Normal action, then explicitly cancel before importing.
        page.locator("#cp-r2l-transfer").click()
        page.wait_for_function("AstralCPR2LTest.getStatus().workspaceVisible && AstralCPR2LTest.getStatus().hasPending")
        frame=page.frame_locator("#cp-r4c-editor-frame")
        frame.locator("#cp-r2-inbox").wait_for(state="visible")
        first=page.evaluate("new URL(document.getElementById('cp-r4c-editor-frame').src).pathname")
        assert first=="/suunnittelupoyta/"
        page.locator("#cp-r4c-workspace-back").click()
        page.locator("#cp-r2l-cancel").click()
        page.wait_for_function("!AstralCPR2LTest.getStatus().embeddedWorkspace && !AstralCPR2LTest.getStatus().hasPending")
        assert page.evaluate("sessionStorage.getItem('astral.cp-r2.pending.v1')") is None
        # Diagnostic action, exact same existing controller and real importer.
        page.locator("#cp-r2-test-transfer").click()
        page.wait_for_function("AstralCPR2LTest.getStatus().workspaceVisible && AstralCPR2LTest.getStatus().hasPending")
        assert page.evaluate("new URL(document.getElementById('cp-r4c-editor-frame').src).pathname")==first
        assert page.locator("#cp-r4c-editor-frame").count()==1
        frame=page.frame_locator("#cp-r4c-editor-frame")
        frame.locator("#cp-r2-inbox").get_by_role("button",name="Luo muokattava 3D-kopio",exact=True).click()
        frame.locator("#astral-maintenance-project-title").wait_for(state="visible")
        assert frame.locator("#astral-maintenance-project-title").inner_text()=="Huolto – test-route-roller"
        page.wait_for_function("!AstralCPR2LTest.getStatus().hasPending")
        ticket_src=page.locator("#cp-r4c-editor-frame").get_attribute("src")
        page.locator("#cp-r4c-workspace-back").click()
        page.locator("#cp-r4c-resume").click()
        assert page.locator("#cp-r4c-editor-frame").get_attribute("src")==ticket_src
        assert frame.locator("#astral-maintenance-project-title").inner_text()=="Huolto – test-route-roller"
        # Native return controller and the actual parent CP-R4c ACK handler.
        frame.locator("#cp-r4b-return-trigger").click()
        frame.locator("#cp-r3-return-button").click()
        page.wait_for_function("AstralCPR2LTest.getStatus().returnReceived && !AstralCPR2LTest.getStatus().embeddedWorkspace")
        assert page.evaluate("AstralCP209Maintenance.getStatus()")==original["status"]
        assert page.evaluate("AstralCP209Maintenance.readDetachedPart()")==original["part"]
        assert page.evaluate("window.__routeFixture")=={"popups":0,"installs":0}
        assert not errors,errors
        print("ROUTE-OWNER01b PASS normal and diagnostic buttons use same real CP-R4c embedded controller; cancel, resume, import and return ACK; synthetic source",flush=True)
    finally:
        page.close()


def exercise_maintenance_identity(context):
    # Synthetic read-only CP209 fixture, actual production-format transport,
    # native importer, inspector, editor and return relay. No live reactor.
    page=context.new_page()
    errors=[]
    page.on("pageerror",lambda e:errors.append(str(e)))
    fixture=ORIGIN+"/__maintenance-fixture"
    page.route(fixture,lambda route:route.fulfill(content_type="text/html",body="<!doctype html><title>CP209 test fixture</title>"))
    ticket="cp209:menu-core02c4b-fixture-001"
    key="astral.menuCore02.maintenanceWorking.v1"
    try:
        page.goto(fixture)
        original=page.evaluate("""async ({ticket,key})=>{
            const {createOutboundTransfer}=await import('/cp-r2/astral-huolto-siirto-v1.mjs');
            const {stageTransfer}=await import('/cp-r2/transport.mjs');
            const part={id:'test-roller',geometryId:'test-geometry',mount:{matrix:[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1],coordinateSystem:'xyz',units:'source-model-units'},mesh:[{name:'test-mesh',points:[[0,0,0],[1,0,0],[0,1,0]],edges:[[0,1],[1,2],[2,0]],faces:[[0,1,2]]}],connections:[]};
            const slot={id:part.id,geometry:part.geometryId};
            const status={capacity:1,slot,detached:[slot],count:1,solverWrites:0};
            const transfer=createOutboundTransfer({status,component:part,ticketId:ticket});
            stageTransfer({transfer,storage:sessionStorage});
            localStorage.setItem(key,'original-workspace-sentinel');
            localStorage.setItem('astral.maintenance.test.sentinel','untouched');
            return {transfer,status};
        }""",arg={"ticket":ticket,"key":key})
        page.goto(ORIGIN+"/suunnittelupoyta/?view=3d&astral-transfer="+ticket)
        page.wait_for_function("window.AstralMaintenanceClean01?.active && window.AstralCPR2XYZImporter?.getStatus().ready && window.AstralCPR4BMenus")
        assert page.evaluate("k=>localStorage.getItem(k)",key) is None
        assert page.evaluate("!window.AstralMaintenanceWorkspace")
        page.locator("#cp-r2-inbox").get_by_role("button",name="Luo muokattava 3D-kopio",exact=True).click()
        page.wait_for_function("window.AstralMaintenanceWorkspace?.status()?.name==='Huolto – test-roller'")
        identity=page.evaluate("AstralMaintenanceWorkspace.status()")
        assert identity["partId"]=="test-roller" and identity["id"]
        assert page.title()==identity["name"]
        title=page.locator("#astral-maintenance-project-title")
        assert title.inner_text()==identity["name"]
        assert title.get_attribute("title")==identity["name"]
        # The existing header must not lose its native camera/view buttons.
        for w,h in ((393,873),(873,393)):
            page.set_viewport_size({"width":w,"height":h})
            page.evaluate("()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))")
            assert title.is_visible()
            assert title.bounding_box()["width"]>24
            assert page.evaluate("""()=>['f1-2d','f1-3d','f1-center'].every(id=>{const e=document.getElementById(id),r=e.getBoundingClientRect();return r.width>0&&r.left>=0&&r.right<=innerWidth+1&&document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)===e})""")
        page.set_viewport_size({"width":393,"height":873})
        assert page.evaluate("k=>JSON.parse(localStorage.getItem(k))",key)==identity
        assert page.evaluate("sessionStorage.getItem('astral.cp-r2.pending.v1')") is None
        assert page.evaluate("AstralCPR2XYZImporter.getStatus().oneCanvas")
        copied=page.evaluate("t=>AstralB2Bridge.exportProject().scene.objects.filter(o=>o.reactorCopy?.ticketId===t)",ticket)
        assert len(copied)==1 and copied[0]["reactorCopy"]["installationAuthorized"] is False
        # Real quick editor: translated copy, not a modified source fixture.
        page.locator("#cp-r4c1-move-plus").click()
        changed=page.evaluate("t=>AstralB2Bridge.exportProject().scene.objects.filter(o=>o.reactorCopy?.ticketId===t)",ticket)
        assert len(changed)==1 and changed[0]["points"]!=copied[0]["points"]
        assert changed[0]["edges"]==copied[0]["edges"]
        assert page.evaluate("AstralMaintenanceWorkspace.status()")==identity
        print("MENU-CORE02C4d PASS visible named maintenance header portrait/landscape, native editable XYZ copy",flush=True)
        # The existing return controller generates the request, no synthetic ACK.
        page.locator("#cp-r4b-return-trigger").click()
        page.locator("#cp-r3-return-button").click()
        request=page.wait_for_function("""t=>{const raw=localStorage.getItem('astral.cp-r3j.relay.v1.'+t+'.return');return raw?JSON.parse(raw).payload:false;}""",arg=ticket).json_value()
        assert request["origin"]=={"partId":"test-roller","geometryId":"test-geometry"}
        assert request["summary"]["geometryUnchanged"] is False
        assert page.evaluate("AstralMaintenanceWorkspace.status()")==identity
        page.goto(fixture)
        assert page.evaluate("k=>localStorage.getItem(k)",key)=="original-workspace-sentinel"
        assert page.evaluate("localStorage.getItem('astral.maintenance.test.sentinel')")=="untouched"
        proposal=page.evaluate("""async ({original,request})=>{
            const {acceptServiceReturn}=await import('/cp-r3/roundtrip-core.mjs');
            return acceptServiceReturn({transfer:original.transfer,request,currentServiceStatus:original.status});
        }""",arg={"original":original,"request":request})
        assert proposal["installationAuthorized"] is False and proposal["state"]=="requires-maintenance-review"
        assert not errors,errors
        print("MENU-CORE02C4c PASS real maintenance importer, named isolated copy, unchanged original and native return proposal; synthetic CP209 source",flush=True)
    finally:
        page.close()


def exercise_approved_skin(context, asset):
    # A5: opt-in real editor, not a stand-alone layout mock.
    isolated=context.browser.new_context(viewport={"width":393,"height":873},is_mobile=True,has_touch=True,device_scale_factor=1,locale="fi-FI")
    isolated.route("**/*",asset)
    probe=isolated.new_page()
    errors=[]
    probe.on("pageerror",lambda e:errors.append(str(e)))
    try:
        # Force the approved skin image to fail. The old artwork must remain
        # absent from first paint, even if the async skin never becomes active.
        blocked=isolated.new_page()
        try:
            requests=[]
            blocked.on("request",lambda req:requests.append(req.url))
            blocked.route("**/menu-core02-approved.webp",lambda route:route.abort())
            blocked.goto(ORIGIN+"/liitutaulu/?view=3d&menuCore=1&menuSkin=1")
            assert blocked.evaluate("document.documentElement.classList.contains('menu-core02-unified-entry')&&!document.getElementById('background')&&!window.AstralMenuCore02Skin?.status().active")
            assert not any(urlparse(url).path.endswith('/liitutaulu/tausta.webp') for url in requests),requests
            print("MENU-CORE02-FIRSTPAINT01 PASS no old artwork even with approved asset blocked",flush=True)
            response=blocked.request.get(ORIGIN+"/liitutaulu/tausta.webp")
            assert response.status==404,response.status
            assert not blocked.evaluate("document.documentElement.innerHTML.includes('menu-core02-legacy-artwork')")
            print("FIRSTPAINT03 PASS retired asset absent from distribution and restoration code absent",flush=True)
        finally:
            blocked.close()
        # MENU-BOOT01: an unrelated delayed resource must not hold the menu
        # and skin hostage to window.load. No test-only boot bypass.
        slow=isolated.new_page()
        held=[]
        try:
            slow.route("**/menu-boot01-held.png",lambda route:held.append(route))
            slow.add_init_script("""document.addEventListener('DOMContentLoaded',()=>{const im=new Image();im.src='/menu-boot01-held.png';document.body.append(im);},{once:true})""")
            slow.goto(ORIGIN+"/liitutaulu/?view=3d&menuCore=1&menuSkin=1",wait_until="domcontentloaded")
            try:
                slow.wait_for_function("window.AstralMenuCore01 && window.AstralMenuCore02Skin?.status().active")
            except Exception:
                print("MENU-BOOT01 startup diagnosis "+json.dumps(slow.evaluate("window.AstralMenuBoot01?.report()")),flush=True)
                raise
            assert held and slow.evaluate("document.readyState")!="complete"
            assert slow.evaluate("AstralMenuBoot01.report().menu && AstralMenuBoot01.report().skin")
            held.pop().abort()
            slow.wait_for_function("window.AstralBoard3D?.getStatus().loaded && !document.getElementById('menu-core02-startup-status')")
            print("MENU-BOOT01 PASS menu and skin before window load, startup status clears on ready",flush=True)
        finally:
            for route in held:
                route.abort()
            slow.close()
        probe.goto(ORIGIN+"/liitutaulu/?view=3d&menuCore=1&menuSkin=1")
        probe.wait_for_function("window.AstralMenuCore01 && window.AstralMenuCore02Skin?.status().active && window.AstralBoard3D?.getStatus().loaded")
        assert probe.evaluate("!document.getElementById('background')")
        probe.wait_for_function("window.AstralHouseAttachmentsD16C?.status?.().lastBoot")
        probe.wait_for_function("AstralMenuCore01.status().uiOwner==='canvas' && document.getElementById('menu-core01-legacy-toggle').hidden && document.getElementById('menu-core01-legacy-toggle').disabled && AstralMenuCore01.status().layoutPreference==='canvas'")
        # MENU-ORDER01: reorder the actual existing roots, no second toolbar.
        probe.set_viewport_size({"width":320,"height":640})
        roots=probe.locator("#menu-core01-bar button[data-root]")
        get_order=lambda: roots.evaluate_all("(nodes)=>nodes.map(b=>b.dataset.root)")
        original=get_order()
        assert len(original)==6 and len(set(original))==6
        assert roots.evaluate_all("(nodes)=>nodes.every(b=>b.querySelector('span').textContent===b.getAttribute('aria-label'))")
        probe.locator("#menu-core02-root-order-open").click()
        assert probe.locator("#menu-core02-root-order").evaluate("e=>e.open")
        first=original[0]
        probe.locator(f"[data-move-root='{first}'][data-move-dir='1']").click()
        expected=[original[1],original[0],*original[2:]]
        assert get_order()==expected
        probe.locator("#menu-core01-close").click()
        probe.reload()
        probe.wait_for_function("window.AstralMenuCore01 && AstralMenuCore02Skin.status().active && AstralBoard3D.getStatus().loaded")
        assert get_order()==expected
        # MENU-ORDER02: independent tab and fresh browser context with only
        # persisted origin storage restored, not sessionStorage or project state.
        other=isolated.new_page()
        try:
            other.goto(ORIGIN+"/liitutaulu/?view=3d&menuCore=1&menuSkin=1&lang=en")
            other.wait_for_function("window.AstralMenuCore01 && AstralMenuCore02Skin.status().active && AstralBoard3D.getStatus().loaded")
            assert other.evaluate("document.documentElement.lang")=="en"
            assert other.locator("#menu-core01-bar button[data-root]").evaluate_all("(nodes)=>nodes.map(b=>b.dataset.root)")==expected
            assert other.locator("[data-root='presets']").inner_text()=="Presets"
            other.locator("#menu-core02-root-order-open").click()
            assert other.locator("#menu-core02-root-order summary").inner_text()=="Reorder control panel"
            assert other.locator("#menu-core02-root-order").evaluate("e=>e.open")
            other.locator("#menu-core01-close").click()
        finally:
            other.close()
        persisted=isolated.storage_state()
        reopened=context.browser.new_context(viewport={"width":320,"height":640},is_mobile=True,has_touch=True,device_scale_factor=1,locale="fi-FI",storage_state=persisted)
        reopened.route("**/*",asset)
        try:
            tab=reopened.new_page()
            tab.goto(ORIGIN+"/liitutaulu/?view=3d&menuCore=1&menuSkin=1&lang=fi")
            tab.wait_for_function("window.AstralMenuCore01 && AstralMenuCore02Skin.status().active && AstralBoard3D.getStatus().loaded")
            assert tab.locator("#menu-core01-bar button[data-root]").evaluate_all("(nodes)=>nodes.map(b=>b.dataset.root)")==expected
            assert tab.locator("[data-root='presets']").inner_text()=="Esiasetukset"
            assert tab.evaluate("()=>{const b=document.getElementById('menu-core01-bar');return b.scrollWidth>b.clientWidth}")
            tab.locator("#menu-core01-bar").evaluate("(b)=>{b.scrollLeft=b.scrollWidth}")
            assert tab.locator("#menu-core01-bar").evaluate("(b)=>b.scrollLeft")>0
            assert tab.locator("#menu-core01-bar button[data-root]").evaluate_all("(nodes)=>nodes.map(b=>b.dataset.root)")==expected
        finally:
            reopened.close()
        print("MENU-ORDER02 PASS independent English tab, restored browser origin storage, full Finnish labels and horizontal scroll without reorder",flush=True)
        probe.locator("#menu-core02-root-order-open").click()
        assert probe.locator("#menu-core02-root-order").evaluate("e=>e.open")
        probe.locator("#menu-core02-root-defaults").click()
        assert get_order()==original
        probe.locator("#menu-core01-close").click()
        print("MENU-ORDER01 PASS full root labels, explicit reorder, reload persistence, restore defaults",flush=True)
        before=world_snapshot(probe)
        for w,h in ((393,873),(873,393),(320,568),(1280,720),(412,915),(850,307)):
            probe.set_viewport_size({"width":w,"height":h})
            probe.evaluate("()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))")
            data=probe.evaluate("""()=>{
                const $=id=>document.getElementById(id);
                const r=e=>{const b=e.getBoundingClientRect();return {left:b.left,top:b.top,right:b.right,bottom:b.bottom,width:b.width,height:b.height}};
                const frame=r($('menu-core02-frame')),wrap=r($('board-wrap')),canvas=r($('astral-3d-canvas')),header=r($('menu-core02-header'));
                const bw=parseFloat(getComputedStyle($('menu-core02-frame')).borderLeftWidth);
                const near=(a,b)=>Math.abs(a-b)<1.1;
                const borderMatch=near(wrap.left,frame.left+bw)&&near(wrap.right,frame.right-bw)&&near(wrap.top,frame.top+bw)&&near(wrap.bottom,frame.bottom-bw);
                const canvasMatch=['left','top','right','bottom'].every(k=>near(wrap[k],canvas[k]));
                const points=[[frame.left+bw/2,(wrap.top+wrap.bottom)/2],[frame.right-bw/2,(wrap.top+wrap.bottom)/2],[(wrap.left+wrap.right)/2,frame.top+bw/2],[(wrap.left+wrap.right)/2,frame.bottom-bw/2],[(header.left+header.right)/2,(header.top+header.bottom)/2]];
                const hits=points.map(([x,y])=>{const node=document.elementFromPoint(x,y);return {id:node?.id||'',inBoard:$('board-wrap').contains(node)}});
                return {active:window.AstralMenuCore02Skin.status().active,borderMatch,canvasMatch,frame,wrap,canvas,header,bw,hits,roots:document.querySelectorAll('#menu-core01-bar button[data-root]').length};
            }""")
            print("MENU-CORE02A5 native skin geometry "+str((w,h))+" "+json.dumps(data,ensure_ascii=False),flush=True)
            # A5c diagnostic, not yet acceptance: record which live controls
            # own each reserved header target and whether another control
            # intersects it. Do not mask conflicts by raising z-index.
            header_hits=probe.evaluate("""()=>{
                const $=id=>document.getElementById(id),stage=$('stage'),s=stage.getBoundingClientRect();
                const layout=window.AstralMenuCore02Skin.status().layout;
                const visible=e=>{const r=e.getBoundingClientRect(),c=getComputedStyle(e);return r.width>0&&r.height>0&&c.visibility==='visible'&&c.display!=='none'&&c.pointerEvents!=='none'&&!e.closest('[inert]')};
                const controls=[...stage.querySelectorAll('button,a[href],input,select,[role=button]')].filter(visible);
                const describe=e=>({id:e.id||'',label:(e.getAttribute('aria-label')||e.textContent||'').trim().slice(0,60)});
                const rect=r=>({left:r.left+s.left,top:r.top+s.top,right:r.left+s.left+r.width,bottom:r.top+s.top+r.height});
                const overlap=(a,b)=>a.left<b.right&&a.right>b.left&&a.top<b.bottom&&a.bottom>b.top;
                return ['left','title','right','rabbit','nose'].map(key=>{
                  const r=rect(layout[key]),points=[[.2,.25],[.5,.5],[.8,.75]];
                  return {target:key,hits:points.map(([u,v])=>{const e=document.elementFromPoint(r.left+(r.right-r.left)*u,r.top+(r.bottom-r.top)*v);return e?describe(e.closest('button,a,[role=button]')||e):null}),overlaps:controls.filter(e=>overlap(r,e.getBoundingClientRect())).map(describe)};
                });
            }""")
            print("MENU-CORE02A5c HEADER OWNERSHIP DIAGNOSTIC "+str((w,h))+" "+json.dumps(header_hits,ensure_ascii=False),flush=True)
            # RABBIT-MINI02: the owner key belongs to the observatory,
            # never to a hidden overlapping nose button in this editor.
            nose=next(t for t in header_hits if t["target"]=="nose")
            rabbit=next(t for t in header_hits if t["target"]=="rabbit")
            assert probe.locator("#nose").is_hidden() and probe.locator("#nose").is_disabled()
            assert all(hit and hit["id"]=="rabbit" for hit in nose["hits"]),nose
            assert all(hit and hit["id"]=="rabbit" for hit in rabbit["hits"]),rabbit
            if (w,h) in ((393,873),(873,393),(320,568)):
                probe.wait_for_function("window.AstralMiniView01 && AstralMenuCore01.status().uiOwner==='canvas'")
                # Tap the exact former key hit area, not an exposed edge.
                target=probe.evaluate("""()=>{const r=AstralMenuCore02Skin.status().layout.nose,s=document.getElementById('stage').getBoundingClientRect();return {x:s.left+r.left+r.width/2,y:s.top+r.top+r.height/2}}""")
                probe.touchscreen.tap(target["x"],target["y"])
                probe.wait_for_function("AstralMiniView01.status().open && AstralMiniView01.status().visible && !document.getElementById('key-dialog').open")
                probe.locator("#astral-mini-close").click()
                probe.wait_for_function("!AstralMiniView01.status().open && !document.getElementById('key-dialog').open")
                print("RABBIT-MINI02 PASS actual touch on former owner key centre opens only auxiliary view "+str((w,h)),flush=True)
            assert probe.locator("#cz-top").is_hidden()
            # E2e physical phone regression: old lower dock must not leak
            # through the new skin, including portrait. Shared controls fit.
            lower=probe.evaluate("""()=>{
              const $=id=>document.getElementById(id);
              const rect=e=>e.getBoundingClientRect();
              const stage=rect($('stage')),bar=rect($('menu-core01-bar'));
              const buttons=[...$('menu-core01-bar').querySelectorAll('button')].filter(e=>!e.hidden&&e.getClientRects().length);
              const retired=['cz-top','cz-dock','k055j-bar','board-3d-choice','astral-d16h-head','astral-d16h-menu','astral-close-menus','astral-preset-launcher','k04w-title','k04w-projects','k04w-edit'].map(id=>{const e=$(id);return {id,parent:e?.parentElement?.id||'',display:e?getComputedStyle(e).display:'absent',visible:!!e&&!!e.getClientRects().length&&getComputedStyle(e).visibility!=='hidden'}});
              const hidden=retired.every(e=>!e.visible);
              return {hidden,retired,stageBottom:stage.bottom,barTop:bar.top,barBottom:bar.bottom,viewport:innerHeight,statusHidden:getComputedStyle($('menu-core01-status')).display==='none',last:$('menu-core01-bar').lastElementChild.id,first:$('menu-core01-bar').firstElementChild.id,
                buttons:buttons.map(e=>{const r=rect(e);return {id:e.id,contained:r.top>=bar.top-1&&r.bottom<=bar.bottom+1,height:r.height,width:r.width,top:r.top,bg:getComputedStyle(e).backgroundColor}})};
            }""")
            print("MENU-CORE02E2e lower dock "+str((w,h))+" "+json.dumps(lower),flush=True)
            assert lower["hidden"] and lower["statusHidden"] and abs(lower["stageBottom"]-lower["barTop"])<=1 and lower["barBottom"]<=lower["viewport"]+1,lower
            assert lower["first"]=="menu-core02-root-order-open" and lower["last"]=="menu-core02-projection-toggle",lower
            assert all(x["contained"] and x["height"]>=43 and x["width"]>=44 for x in lower["buttons"]) and len({round(x["top"],1) for x in lower["buttons"]})==1,lower
            for button in ("#menu-core02-root-order-open","#menu-core02-quick-toggle","#menu-core02-projection-toggle"):
                target=probe.locator(button)
                target.scroll_into_view_if_needed()
                assert target.evaluate("e=>{const r=e.getBoundingClientRect();return e.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))}"),button
            probe.locator("#menu-core01-bar").evaluate("(b)=>b.scrollLeft=0")
            assert next(x for x in lower["buttons"] if x["id"]=="menu-core02-projection-toggle")["bg"]=="rgb(40, 70, 92)",lower
            # The approved new skin has no normal-use legacy selector.
            assert probe.locator("#menu-core01-legacy-toggle").is_hidden()
            assert probe.locator("#menu-core01-legacy-toggle").is_disabled()
            probe.evaluate("document.getElementById('menu-core01-legacy-toggle').click()")
            assert probe.evaluate("AstralMenuCore01.status().uiOwner==='canvas' && AstralMenuCore02Skin.status().active && !document.getElementById('astral-3d-canvas').inert")
            assert probe.locator("#cz-top").is_hidden()
            print("MENU-CORE02E2f legacy selector unavailable in approved skin PASS "+str((w,h)),flush=True)
            # OWN01-UNIFIED01a: model panel is a single explicit owner,
            # never a legacy header or a second global close button.
            probe.locator("[data-root='models']").click()
            probe.locator("[data-command='models.library']").click()
            probe.wait_for_function("!document.getElementById('k04h-panel').hidden && AstralMenuCore01.status().uiOwner==='native-panel' && document.getElementById('astral-3d-canvas').inert")
            assert probe.locator("#astral-d16h-head").is_hidden()
            assert probe.locator("#astral-close-menus").is_hidden()
            assert probe.locator("#k04w-title").is_hidden()
            assert not probe.locator("#menu-core01-panel").is_visible()
            probe.locator("#astral-d16z-model-close").click()
            probe.wait_for_function("document.getElementById('k04h-panel').hidden && AstralMenuCore01.status().uiOwner==='canvas' && !document.getElementById('astral-3d-canvas').inert")
            probe.locator("[data-root='models']").click()
            probe.locator("[data-command='models.library']").click()
            probe.wait_for_function("AstralMenuCore01.status().uiOwner==='native-panel'")
            probe.locator("[data-root='camera']").click()
            probe.wait_for_function("document.getElementById('k04h-panel').hidden && document.getElementById('menu-core01-panel').open")
            probe.wait_for_function("""()=>{const b=document.getElementById('menu-core01-close'),r=b.getBoundingClientRect();return b.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2))&&[...document.querySelectorAll('[data-menu-dismiss]')].every(e=>!e.getClientRects().length);}""")
            probe.locator("#menu-core01-close").click()
            probe.wait_for_function("AstralMenuCore01.status().uiOwner==='canvas' && !document.getElementById('astral-3d-canvas').inert")
            print("OWN01-UNIFIED01a PASS native model panel owner, retired launch chrome, close and handoff "+str((w,h)),flush=True)
            assert probe.evaluate("!window.AstralK04W && !document.getElementById('k04w-canvas') && !document.getElementById('k04w-desk') && !document.getElementById('k04w-clean-css')")
            print("OWN01-XYZ02 PASS no legacy workdesk initialized "+str((w,h)),flush=True)
            signature=probe.evaluate("""()=>{
                const a=document.getElementById('astral-board-observatory-signature'),r=a.getBoundingClientRect(),c=document.getElementById('board-wrap').getBoundingClientRect(),s=getComputedStyle(a);
                const hits=[.25,.5,.75].every(f=>a.contains(document.elementFromPoint(r.left+r.width*f,r.top+r.height/2)));
                const h=window.AstralMenuCore02Skin.status().layout,stage=document.getElementById('stage').getBoundingClientRect();
                return {count:document.querySelectorAll('#astral-board-observatory-signature').length,href:a.getAttribute('href'),opacity:Number(s.opacity),font:s.fontFamily,height:r.height,above:r.bottom<=c.top+.5,centered:Math.abs(r.left+r.width/2-stage.left-stage.width/2)<1,noRow:h.frame.top===h.header.height&&Math.abs(h.header.height-Math.max(h.image.height,88,102*h.scale))<.01,hit:hits};
            }""")
            assert signature["count"]==1 and signature["href"]=="/observatorio/" and 0<signature["opacity"]<1 and signature["height"]>0 and signature["above"] and signature["centered"] and signature["noRow"] and signature["hit"],signature
            print("MENU-CORE02-SIGNATURE01 PASS single translucent upper observatory link "+str((w,h)),flush=True)

            # B1: quick commands use the same coordinator, never a new editor.
            probe.locator("#menu-core02-quick-toggle").click()
            probe.wait_for_function("""()=>{const q=document.getElementById('menu-core02-quick'),s=document.getElementById('stage'),c=document.getElementById('board-wrap'),b=q.getBoundingClientRect();return !q.hidden&&b.height>=43&&q.parentElement.id==='menu-core01-bar'&&Math.abs(s.getBoundingClientRect().bottom-document.getElementById('menu-core01-bar').getBoundingClientRect().top)<=1&&c.getBoundingClientRect().height>=64&&AstralMenuCore02Skin.status().active}""")
            assert probe.locator("#menu-core02-quick button").count()==5
            for target in probe.locator("#menu-core02-quick button").all():
                target.scroll_into_view_if_needed()
                assert target.evaluate("b=>{const r=b.getBoundingClientRect(),e=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return r.width>=44&&r.height>=43&&(e===b||b.contains(e))}")
            probe.locator("[data-quick-command='draw']").click()
            probe.wait_for_function("AstralActorUiCamera01.status().drawAllowed")
            probe.locator("#menu-core02-quick-toggle").click()
            assert probe.locator("#menu-core02-quick").is_hidden()
            assert probe.evaluate("AstralActorUiCamera01.status().drawAllowed"),"collapse changed active tool"
            probe.locator("#menu-core02-quick-toggle").click()
            probe.locator("[data-quick-command='camera.free']").click()
            probe.wait_for_function("!AstralActorUiCamera01.status().drawArmed && AstralMenuCore01.status().uiOwner==='canvas'")
            probe.locator("#menu-core02-quick-toggle").click()
            probe.wait_for_function("document.getElementById('menu-core02-quick').hidden && AstralMenuCore02Skin.status().active")
            assert world_snapshot(probe)==before,"quick toolbar changed world without drawing"
            print("MENU-CORE02B1 quick toolbar draw/collapse/camera PASS "+str((w,h)),flush=True)

            # C1: every reserved header button must really own its hit area.
            for slot,command in (("left","edit.draw"),("title","project.library"),("right","presets.library")):
                button=probe.locator("#menu-core02-"+slot)
                assert button.is_visible()
                assert button.evaluate("""b=>{const r=b.getBoundingClientRect();return r.width>=44&&r.height>=44&&[[.2,.25],[.5,.5],[.8,.75]].every(([u,v])=>{const e=document.elementFromPoint(r.left+r.width*u,r.top+r.height*v);return e===b||b.contains(e)})}"""),slot
                button.click()
                assert probe.locator("#menu-core01-panel").is_visible()
                assert probe.evaluate("!document.getElementById('stage').inert && document.getElementById('astral-3d-canvas').inert")
                assert probe.locator("[data-command='"+command+"']").is_visible()
                assert probe.locator("#menu-core02-config").is_visible()
                probe.locator("#menu-core01-close").click()
                assert not probe.locator("#menu-core01-panel").is_visible()
                assert not probe.evaluate("document.getElementById('stage').inert")
                # Actual touch on the same header button must close the panel.
                button.tap()
                probe.wait_for_function("document.getElementById('menu-core01-panel').open && document.getElementById('astral-3d-canvas').inert")
                button.tap()
                probe.wait_for_function("!document.getElementById('menu-core01-panel').open && !document.getElementById('astral-3d-canvas').inert")
            # Five shared roots toggle; the preset root directly opens the native catalog.
            # Switching A to Muokkaa must still distinguish the two openers.
            for root in ("camera","edit","models","animate","project"):
                opener=probe.locator("[data-root='"+root+"']")
                opener.tap()
                probe.wait_for_function("document.getElementById('menu-core01-panel').open && document.getElementById('astral-3d-canvas').inert")
                opener.tap()
                probe.wait_for_function("!document.getElementById('menu-core01-panel').open && !document.getElementById('astral-3d-canvas').inert")
            preset_before=world_snapshot(probe)
            preset_camera=probe.evaluate("AstralBoard3D.getStatus().camera")
            probe.locator("[data-root='presets']").tap()
            probe.locator("#astral-preset-dialog").wait_for(state="visible")
            assert not probe.locator("#menu-core01-panel").is_visible()
            assert probe.locator("dialog[open]").count()==1
            assert probe.locator("#astral-preset-close").is_visible()
            probe.locator("#astral-preset-close").tap()
            probe.wait_for_function("!document.getElementById('astral-preset-dialog').open && !document.getElementById('astral-3d-canvas').inert")
            assert world_snapshot(probe)==preset_before
            assert probe.evaluate("AstralBoard3D.getStatus().camera")==preset_camera
            print("PRESET-DIRECT01 PASS one actual catalog, one close, unchanged world "+str((w,h)),flush=True)
            probe.locator("#menu-core02-left").tap()
            probe.locator("[data-root='edit']").tap()
            assert probe.locator("#menu-core01-panel").is_visible()
            assert not probe.locator("#menu-core02-config").is_visible()
            probe.locator("#menu-core02-right").tap()
            assert probe.locator("#menu-core02-config").is_visible()
            assert probe.locator("#menu-core01-panel").is_visible()
            # Find a genuinely exposed part of the drawing area, not the panel.
            point=probe.wait_for_function("""()=>{const b=document.getElementById('board-wrap'),r=b.getBoundingClientRect();for(let y=r.top+8;y<r.bottom-4;y+=8)for(let x=r.left+8;x<r.right-4;x+=8){const e=document.elementFromPoint(x,y);if(e&&b.contains(e)&&!e.closest('button,input,select,dialog'))return {x,y};}return false;}""",timeout=5000).json_value()
            camera_before=probe.evaluate("AstralBoard3D.getStatus().camera")
            dismiss_world=world_snapshot(probe)
            probe.touchscreen.tap(point["x"],point["y"])
            probe.wait_for_function("!document.getElementById('menu-core01-panel').open && !document.getElementById('astral-3d-canvas').inert")
            assert probe.evaluate("AstralBoard3D.getStatus().camera")==camera_before
            assert world_snapshot(probe)==dismiss_world
            print("OWN01-DISMISS01a PASS same header/root, different opener, actual canvas touch, unchanged camera/world "+str((w,h)),flush=True)
            # Rakenne shares the exact panel and toolbar registry, not a floating dialog.
            structure=probe.locator("#menu-core02-structure")
            assert structure.is_visible()
            rect=structure.bounding_box()
            brect=probe.locator("#menu-core02-right").bounding_box()
            assert rect["width"]>=44 and rect["height"]>=44 and rect["y"]+rect["height"]<=brect["y"]+.1
            structure.tap()
            assert probe.locator("#menu-core01-panel").is_visible()
            assert probe.locator("[data-command='edit.group']").is_visible()
            assert probe.locator("#menu-core02-config").is_visible()
            assert probe.locator("dialog[open]").count()==1
            probe.locator("#menu-core02-left").tap()
            assert probe.locator("#menu-core01-panel").is_visible()
            assert probe.locator("#menu-core02-left").get_attribute("aria-expanded")=="true"
            structure.tap()
            assert structure.get_attribute("aria-expanded")=="true"
            structure.tap()
            probe.wait_for_function("!document.getElementById('menu-core01-panel').open && !document.getElementById('astral-3d-canvas').inert")
            assert world_snapshot(probe)==dismiss_world
            if (w,h)==(393,873):
                structure.click(delay=650)
                assert probe.locator("#menu-core02-command-add").is_visible()
                profile=probe.evaluate("AstralMenuCore01.workspaceProfile()")
                assert "edit.group" in profile["toolbars"]["structure"]
                legacy=json.loads(json.dumps(profile))
                del legacy["toolbars"]["structure"]
                del legacy["toolbars"]["names"]["structure"]
                normalized=probe.evaluate("p=>AstralMenuCore01.validateWorkspaceProfile(p)",legacy)
                assert normalized["toolbars"]["structure"]==profile["toolbars"]["structure"]
                structure.tap()
                probe.wait_for_function("!document.getElementById('menu-core01-panel').open")
            print("MAINT-SUB01c1 PASS structure header, shared panel, 44px geometry, toolbar settings and unchanged world "+str((w,h)),flush=True)
            views=probe.locator("#menu-core02-views")
            a_rect=probe.locator("#menu-core02-left").bounding_box()
            v_rect=views.bounding_box()
            assert v_rect["width"]>=44 and v_rect["height"]>=44 and v_rect["y"]+v_rect["height"]<=a_rect["y"]+.1
            views.tap()
            assert probe.locator("#menu-core02-view-layers").is_visible()
            assert probe.locator("dialog[open]").count()==1
            views.tap()
            probe.wait_for_function("!document.getElementById('menu-core01-panel').open")
            assert world_snapshot(probe)==dismiss_world
            if (w,h)==(393,873):
                # Long press opens the same settings, without executing a command.
                probe.locator("#menu-core02-right").click(delay=650)
                assert probe.locator("#menu-core02-command-add").is_visible()
                assert "Pitkä painallus" in probe.locator("#menu-core02-gesture-help").inner_text()
                # Native UI preference import validates schema before confirmation; no world writes.
                profile=probe.evaluate("AstralMenuCore01.workspaceProfile()")
                assert profile["schema"]=="astral.workspace.preferences" and profile["version"]==1
                probe.locator("#menu-core02-profile summary").click()
                before_profile_world=world_snapshot(probe)
                invalid={**profile,"strokes":[]}
                probe.locator("#menu-core02-profile-file").set_input_files({"name":"invalid.json","mimeType":"application/json","buffer":json.dumps(invalid).encode()})
                probe.wait_for_function("document.getElementById('menu-core02-profile-status').textContent.includes('ei ole kelvollinen')")
                assert not probe.locator("#menu-core02-profile-confirm").is_visible()
                changed_profile={**profile,"hints":False}
                probe.locator("#menu-core02-profile-file").set_input_files({"name":"workspace.json","mimeType":"application/json","buffer":json.dumps(changed_profile).encode()})
                probe.locator("#menu-core02-profile-confirm").wait_for(state="visible")
                assert probe.evaluate("AstralMenuCore01.workspaceProfile()")==profile
                probe.locator("#menu-core02-profile-confirm").click()
                assert probe.evaluate("AstralMenuCore01.workspaceProfile().hints")==False
                assert world_snapshot(probe)==before_profile_world
                probe.locator("#menu-core02-hints-toggle").check()
                print("UI-WORKSPACE03a PASS invalid file rejected, valid file confirmed, no project mutations",flush=True)
                probe.locator("#menu-core02-hints-toggle").uncheck()
                probe.locator("#menu-core02-command-search").fill("kiertokeskus")
                assert "camera.pivot" in probe.locator("#menu-core02-command-add").locator("option").evaluate_all("(xs)=>xs.map(x=>x.value)")
                for keyword in ("keskipiste","keskus","XYZ"):
                    probe.locator("#menu-core02-command-search").fill(keyword)
                    assert "camera.pivot" in probe.locator("#menu-core02-command-add").locator("option").evaluate_all("(xs)=>xs.map(x=>x.value)")
                probe.locator("#menu-core02-command-search").fill("")
                probe.locator("#menu-core02-config-done").click()
                assert probe.locator("#menu-core02-gesture-hint").count()==0
                probe.locator("#menu-core02-config").click()
                assert not probe.locator("#menu-core02-hints-toggle").is_checked()
                probe.locator("#menu-core02-hints-toggle").check()
                assert probe.evaluate("""()=>{const ids=[...document.querySelectorAll('[data-description-for]')].map(e=>e.dataset.descriptionFor).concat([...document.getElementById('menu-core02-command-add').options].map(e=>e.value));return new Set(ids).size===41&&ids.every(id=>AstralMenuCore01.commandDescription(id).length>10)}""")
                probe.locator("#menu-core02-command-add").select_option("camera.pivot")
                assert "XYZ" in probe.locator("#menu-core02-command-preview").inner_text()
                assert "Valitse hahmo" in probe.locator("[data-description-for='animate.route']").inner_text()
                probe.locator("#menu-core02-command-add").select_option("camera.reset")
                probe.locator("#menu-core02-add").click()
                probe.locator("#menu-core02-config-done").click()
                assert probe.locator("[data-command='camera.reset']").is_visible()
                saved_camera=probe.evaluate("AstralBoard3D.getStatus().camera")
                probe.locator("[data-command='camera.reset']").click(delay=650)
                assert probe.locator("#menu-core01-info").get_attribute("data-tool-help")=="camera.reset"
                assert probe.locator("#menu-core01-panel").is_visible()
                assert probe.evaluate("AstralBoard3D.getStatus().camera")==saved_camera
                probe.locator("#menu-core01-close").click()
                probe.locator("#menu-core02-left").click()
                assert probe.locator("[data-command='camera.reset']").count()==0
                probe.locator("#menu-core01-close").click()
                probe.locator("#menu-core02-right").click()
                assert probe.locator("[data-command='camera.reset']").is_visible()
                probe.locator("#menu-core02-config").click()
                probe.locator("#menu-core02-defaults").click()
                probe.locator("#menu-core02-config-done").click()
                assert probe.locator("[data-command='camera.reset']").count()==0
                probe.locator("#menu-core02-config").click()
                probe.locator("[data-name-for='camera.views']").fill("Oma näkymä")
                probe.locator("[data-rename-for='camera.views']").click()
                probe.locator("#menu-core02-config-done").click()
                assert probe.locator("[data-command='camera.views']").inner_text()=="Oma näkymä"
                assert probe.locator("[data-command='camera.views']").get_attribute("aria-description")
                probe.locator("#menu-core01-close").click()
            assert world_snapshot(probe)==before,"header menus changed world without command selection"
            print("MENU-CORE02C1 shared header hit and menu ownership PASS "+str((w,h)),flush=True)




            assert data["active"] and data["borderMatch"] and data["canvasMatch"] and data["roots"]==6,data
            assert data["wrap"]["width"]>=100 and data["wrap"]["height"]>=64,data
            assert all(not hit["inBoard"] for hit in data["hits"]),data
        assert world_snapshot(probe)==before,"skin resize changed world"
        probe.set_viewport_size({"width":393,"height":873})
        probe.reload()
        probe.wait_for_function("window.AstralMenuCore01 && window.AstralMenuCore02Skin?.status().active && window.AstralBoard3D?.getStatus().loaded && AstralMenuCore01.status().uiOwner==='canvas'")
        probe.locator("#menu-core02-right").click()
        assert probe.locator("[data-command='camera.views']").inner_text()=="Oma näkymä"
        probe.locator("#menu-core02-config").click()
        ids=probe.evaluate("""()=>[...document.querySelectorAll('[data-description-for]')].map(e=>e.dataset.descriptionFor).concat([...document.getElementById('menu-core02-command-add').options].map(e=>e.value))""")
        assert len(set(ids))==41
        fi=probe.evaluate("ids=>Object.fromEntries(ids.map(id=>[id,AstralMenuCore01.commandDescription(id)]))",ids)
        probe.locator("#menu-core01-close").click()
        # Real supported language entry, same isolated workspace and preferences.
        probe.goto(ORIGIN+"/liitutaulu/?view=3d&menuCore=1&menuSkin=1&lang=en")
        probe.wait_for_function("window.AstralMenuCore01 && window.AstralMenuCore02Skin?.status().active && window.AstralBoard3D?.getStatus().loaded && AstralMenuCore01.status().uiOwner==='canvas'")
        assert probe.evaluate("document.documentElement.lang")== "en"
        assert probe.locator("#menu-core02-title").inner_text()=="Chalkboard"
        en=probe.evaluate("ids=>Object.fromEntries(ids.map(id=>[id,AstralMenuCore01.commandDescription(id)]))",ids)
        assert all(en[id] and en[id]!=fi[id] for id in ids)
        probe.locator("#menu-core02-right").click()
        assert probe.locator("[data-command='camera.views']").inner_text()=="Oma näkymä"
        assert probe.locator("#menu-core02-config").inner_text()=="Edit toolbar"
        probe.locator("#menu-core02-config").click()
        assert "Select a character" in probe.locator("[data-description-for='animate.route']").inner_text()
        assert probe.locator("#menu-core02-add").inner_text()=="Add"
        assert probe.locator("#menu-core02-defaults").inner_text()=="Restore defaults"
        probe.locator("#menu-core02-defaults").click()
        probe.locator("#menu-core02-config-done").click()
        assert probe.locator("[data-command='camera.views']").inner_text()!="Oma näkymä"
        probe.locator("#menu-core01-close").click()
        print("CMD-DESC01 PASS 41 FI/EN descriptions, English controls, long press, original command ID, custom name, reload, language switch and reset",flush=True)

        # C2: native library creates the first named snapshot, then the active
        # title follows the working identity, not subsequent Save As names.
        probe.wait_for_function("window.AstralProjectLibraryD16ZK?.newProject && !AstralProjectLibraryD16ZK.busy()")
        assert probe.evaluate("AstralProjectLibraryD16ZK.working()") is None
        invalid=probe.evaluate("""async()=>[await AstralProjectLibraryD16ZK.newProject('   ',true),await AstralProjectLibraryD16ZK.newProject('a'.repeat(57),true),await AstralProjectLibraryD16ZK.newProject('testi',false)]""")
        assert all(not x["ok"] for x in invalid),invalid
        assert probe.evaluate("AstralProjectLibraryD16ZK.working()") is None
        probe.locator("#menu-core02-title").click()
        probe.locator("[data-command='project.library']").click()
        probe.locator("#astral-d16zk-project-name").fill("testi")
        probe.on("dialog",lambda d:d.accept())
        probe.locator("#menu-core02-new-project").click()
        probe.wait_for_function("window.AstralProjectLibraryD16ZK?.working()?.name==='testi' && document.getElementById('menu-core02-title')?.textContent==='testi' && window.AstralBoard3D?.getStatus().loaded")
        identity=probe.evaluate("AstralProjectLibraryD16ZK.working()")
        assert probe.evaluate("async id=>(await AstralProjectLibraryD16ZK.get(id)).name",identity["id"])=="testi"
        saved=probe.evaluate("""async()=>[await AstralProjectLibraryD16ZK.save('testi1'),await AstralProjectLibraryD16ZK.save('testi2')]""")
        assert all(x["ok"] for x in saved),saved
        assert len({identity["id"],saved[0]["id"],saved[1]["id"]})==3
        assert probe.evaluate("AstralProjectLibraryD16ZK.working()")==identity
        assert probe.locator("#menu-core02-title").inner_text()=="testi"
        probe.goto(ORIGIN+"/liitutaulu/?view=3d&menuCore=1&menuSkin=1&lang=fi")
        probe.wait_for_function("window.AstralMenuCore01 && window.AstralMenuCore02Skin?.status().active && window.AstralBoard3D?.getStatus().loaded && document.getElementById('menu-core02-title')?.textContent==='testi'")
        assert probe.evaluate("AstralProjectLibraryD16ZK.working()")==identity
        opened=probe.evaluate("async id=>await AstralProjectLibraryD16ZK.open(id,true)",saved[0]["id"])
        assert opened["ok"],opened
        probe.reload()
        probe.wait_for_function("window.AstralProjectLibraryD16ZK?.working()?.name==='testi1' && document.getElementById('menu-core02-title')?.textContent==='testi1'")
        assert probe.evaluate("AstralProjectLibraryD16ZK.working().id")==saved[0]["id"]
        assert probe.evaluate("async id=>(await AstralProjectLibraryD16ZK.get(id)).name",saved[1]["id"])=="testi2"
        print("MENU-CORE02C2 PASS native create, distinct Save As snapshots, title across language/reload/open, invalid names",flush=True)
        # E2d ordinary named project: same real editor, quick toggle and persisted XYZ.
        probe.set_viewport_size({"width":393,"height":873})
        probe.wait_for_function("window.AstralProjectionE2 && AstralMenuCore01.status().uiOwner==='canvas'")
        ordinary_original=world_snapshot(probe)
        ordinary_identity=probe.evaluate("AstralProjectLibraryD16ZK.working()")
        probe.locator("#menu-core02-projection-toggle").click()
        probe.wait_for_function("AstralProjectionE2.status().active && AstralProjectionE2.status().editable")
        probe.locator("[data-root='camera']").click()
        probe.locator("[data-command='camera.views']").click()
        probe.locator("[data-projection='top']").click()
        probe.wait_for_function("AstralProjectionE2.status().direction==='top' && !document.getElementById('astral-3d-canvas').inert")
        probe.locator("[data-root='camera']").click()
        probe.locator("[data-command='camera.views']").click()
        probe.locator("#astral-e2-depth").fill("0.6")
        probe.locator("#astral-e2-depth").press("Tab")
        probe.wait_for_function("AstralProjectionE2.status().depth===.6")
        probe.get_by_role("button",name="Sulje valikko",exact=True).click()
        probe.locator("[data-root='edit']").click()
        probe.locator("[data-command='edit.line']").click()
        probe.wait_for_function("AstralActorUiCamera01.status().drawAllowed")
        # A restored named project must never re-enable the old clean-desk
        # canvas over the native XYZ surface, in either projection.
        probe.wait_for_function("""()=>{const c=document.getElementById('astral-3d-canvas');return !window.AstralK04W&&!document.getElementById('k04w-canvas')&&!document.getElementById('k04w-desk')&&!document.getElementById('k04w-clean-css')&&c&&!c.inert&&getComputedStyle(c).pointerEvents==='auto';}""")
        print("OWN01-XYZ01 PASS restored named project: retired clean-desk canvas, native XYZ input owner",flush=True)
        ordinary_client=isolated.new_cdp_session(probe)
        try:
            p=straight_gesture(probe);x,y=p["x"],p["y"]
        except Exception:
            print("OWN01-DISMISS01 2D INPUT DIAGNOSTIC "+json.dumps(probe.evaluate("""()=>{
                const c=document.getElementById('astral-3d-canvas'),r=c.getBoundingClientRect();
                const describe=e=>{if(!e)return null;const s=getComputedStyle(e),b=e.getBoundingClientRect();return {id:e.id,tag:e.tagName,cls:String(e.className),inert:e.inert,inertAncestor:e.closest('[inert]')?.id||null,display:s.display,visibility:s.visibility,pointer:s.pointerEvents,rect:[b.x,b.y,b.width,b.height]}};
                const hits={};for(let y=r.top+8;y<r.bottom-8;y+=12)for(let x=r.left+8;x<r.right-8;x+=12){const e=document.elementFromPoint(x,y),k=e?.id||e?.tagName||'none';if(!hits[k])hits[k]={count:0,element:describe(e),stack:document.elementsFromPoint(x,y).slice(0,5).map(describe)};hits[k].count++;}
                return {owner:AstralMenuCore01.status(),input:AstralActorUiCamera01.status(),projection:AstralProjectionE2.status(),canvas:describe(c),stage:describe(document.getElementById('stage')),panel:describe(document.getElementById('menu-core01-panel')),hits};
            }"""),ensure_ascii=False),flush=True)
            raise
        touch(ordinary_client,"touchStart",(x,y))
        touch(ordinary_client,"touchMove",(x+35,y))
        touch(ordinary_client,"touchMove",(x+70,y))
        touch(ordinary_client,"touchEnd")
        probe.wait_for_function("n=>AstralBoard3D.getStatus().strokes===n+1",arg=ordinary_original["strokes"])
        probe.locator("#menu-core01-done").click()
        line=probe.evaluate("JSON.parse(localStorage.getItem('astral.3d.draft.02cl.v1')).strokes.at(-1)")
        assert all(abs(q[1]-.6)<1e-5 for q in line["points"]),line
        drawn_world=world_snapshot(probe)
        # Camera-only gestures must never create a stroke or modify the draft.
        before_proj=probe.evaluate("AstralProjectionE2.status()")
        p=straight_gesture(probe);x,y=p["x"],p["y"]
        touch(ordinary_client,"touchStart",(x,y))
        touch(ordinary_client,"touchMove",(x+35,y))
        touch(ordinary_client,"touchEnd")
        assert probe.evaluate("AstralProjectionE2.status().focus")!=before_proj["focus"]
        assert world_snapshot(probe)==drawn_world
        before_zoom=probe.evaluate("AstralProjectionE2.status().zoom")
        probe.locator("[data-root='camera']").click()
        probe.locator("[data-command='camera.zoomIn']").click()
        probe.wait_for_function("z=>AstralProjectionE2.status().zoom>z",arg=before_zoom)
        probe.locator("#menu-core02-projection-toggle").click()
        probe.wait_for_function("!AstralProjectionE2.status().active")
        assert world_snapshot(probe)==drawn_world
        probe.locator("#menu-core02-projection-toggle").click()
        probe.wait_for_function("AstralProjectionE2.status().direction==='top' && AstralProjectionE2.status().active")
        assert world_snapshot(probe)==drawn_world
        probe.locator("#menu-core02-title").click()
        probe.locator("[data-command='project.save']").click()
        probe.locator("#astral-d16zk-project-name").fill("E2d XYZ")
        probe.locator("#astral-d16zk-save").click()
        probe.wait_for_function("async()=>!AstralProjectLibraryD16ZK.busy() && (await AstralProjectLibraryD16ZK.list()).some(p=>p.name==='E2d XYZ')")
        project_id=probe.evaluate("async()=> (await AstralProjectLibraryD16ZK.list()).find(p=>p.name==='E2d XYZ').id")
        assert probe.evaluate("AstralProjectLibraryD16ZK.working()")==ordinary_identity
        probe.locator("#menu-core01-project-close").click()
        result=probe.evaluate("async id=>await AstralProjectLibraryD16ZK.open(id,true)",project_id)
        assert result["ok"],result
        probe.reload()
        probe.wait_for_function("AstralProjectLibraryD16ZK.working()?.name==='E2d XYZ' && AstralBoard3D.getStatus().loaded")
        assert probe.evaluate("JSON.parse(localStorage.getItem('astral.3d.draft.02cl.v1')).strokes.at(-1)")==line
        probe.set_viewport_size({"width":873,"height":393})
        probe.locator("#menu-core02-projection-toggle").click()
        probe.wait_for_function("AstralProjectionE2.status().active && AstralProjectionE2.status().editable")
        assert probe.evaluate("JSON.parse(localStorage.getItem('astral.3d.draft.02cl.v1')).strokes.at(-1)")==line
        # Restore the original named parent so the existing preset isolation tests retain their fixture.
        restored=probe.evaluate("async id=>await AstralProjectLibraryD16ZK.open(id,true)",ordinary_identity["id"])
        assert restored["ok"],restored
        probe.reload()
        probe.set_viewport_size({"width":393,"height":873})
        probe.wait_for_function("AstralProjectLibraryD16ZK.working()?.name==='testi1' && AstralBoard3D.getStatus().loaded")
        assert world_snapshot(probe)==ordinary_original
        print("MENU-CORE02E2d PASS named project, real 2D XYZ touch, camera pan/zoom, quick toggle, save/open/reload, original preserved",flush=True)

        # TEST-DICE-NATIVE01a: build the cube wireframe using visible editor
        # commands and real touch events. Read-only projections locate XYZ
        # endpoints; no direct stroke insertion, storage writes or preset load.
        probe.locator("#menu-core02-title").click()
        probe.locator("[data-command='project.library']").click()
        probe.locator("#astral-d16zk-project-name").fill("Noppa – oma luontitesti")
        probe.locator("#menu-core02-new-project").click()
        probe.wait_for_function("window.AstralProjectLibraryD16ZK?.working()?.name==='Noppa – oma luontitesti' && window.AstralBoard3D?.getStatus()?.loaded && window.AstralMenuCore01?.status()?.uiOwner==='canvas'")
        assert probe.evaluate("AstralBoard3D.getStatus().strokes")==0
        def project_row(project_id):
            library=probe.locator("#astral-d16zk-project-library")
            library.wait_for(state="visible",timeout=5000)
            row=library.locator('[data-project-id="'+project_id+'"]')
            try:
                row.wait_for(state="visible",timeout=5000)
            except PlaywrightTimeoutError:
                print("PROJECT-LIST01 diagnostic "+str(probe.evaluate("""async()=>({items:await AstralProjectLibraryD16ZK.list(),panel:document.getElementById('astral-d16zk-project-library')?.outerHTML.slice(0,600),rows:document.getElementById('astral-d16zk-list')?.innerText,status:document.getElementById('astral-d16zk-status')?.textContent,owner:AstralMenuCore01.status().uiOwner})""")),flush=True)
                raise
            return row
        def wait_saved_project(name):
            # Playwright's wait_for_function treats an async Promise itself
            # as truthy. Poll the resolved library value instead.
            for _ in range(100):
                entry=probe.evaluate("async name=>{const lib=AstralProjectLibraryD16ZK;if(lib.busy())return null;return (await lib.list()).find(p=>p.name===name)||null}",name)
                if entry:
                    return entry["id"]
                probe.wait_for_timeout(50)
            raise AssertionError(("Project save/import not confirmed",name,probe.evaluate("async()=>({items:await AstralProjectLibraryD16ZK.list(),status:document.getElementById('astral-d16zk-status')?.textContent})")))
        def verify_temporary_save(name):
            project_id=wait_saved_project(name)
            packet=probe.evaluate("async id=>await AstralProjectLibraryD16ZK.get(id)",project_id)
            assert packet["name"]==name and packet["state"]["astral.3d.draft.02cl.v1"]
            assert json.loads(packet["state"]["astral.3d.draft.02cl.v1"])["strokes"]==probe.evaluate("JSON.parse(localStorage.getItem('astral.3d.draft.02cl.v1')).strokes")
            # These are disposable test snapshots in a fresh browser context,
            # not user data. Preserve other named projects and the working draft.
            project_row(project_id).get_by_role("button",name="Poista",exact=True).click()
            for _ in range(100):
                if probe.evaluate("async id=>!(await AstralProjectLibraryD16ZK.list()).some(p=>p.id===id)",project_id):
                    break
                probe.wait_for_timeout(50)
            else:
                raise AssertionError(("Temporary test snapshot was not removed",name,project_id))
            print("PROJECT-LIST01 verified saved temporary snapshot "+name,flush=True)
        native_client=isolated.new_cdp_session(probe)
        half=.4
        expected=[]
        def native_depth(direction,depth):
            probe.locator("[data-root='camera']").click()
            probe.locator("[data-command='camera.views']").click()
            probe.locator("[data-projection='"+direction+"']").click()
            probe.wait_for_function("d=>AstralProjectionE2.status().active && AstralProjectionE2.status().direction===d",arg=direction)
            probe.locator("[data-root='camera']").click()
            probe.locator("[data-command='camera.views']").click()
            field=probe.locator("#astral-e2-depth")
            field.fill(str(depth))
            field.press("Tab")
            probe.wait_for_function("d=>Math.abs(AstralProjectionE2.status().depth-d)<1e-6",arg=depth)
            probe.get_by_role("button",name="Sulje valikko",exact=True).click()
            probe.wait_for_function("AstralMenuCore01.status().uiOwner==='canvas'")
        def native_edge(a,b):
            probe.locator("[data-root='edit']").click()
            probe.locator("[data-command='edit.line']").click()
            probe.wait_for_function("AstralActorUiCamera01.status().drawAllowed")
            endpoints=probe.wait_for_function("""qs=>{const c=document.getElementById('astral-3d-canvas'),p=qs.map(q=>AstralProjectionE2.project(q));return p.every(v=>v&&Number.isFinite(v.x)&&Number.isFinite(v.y)&&document.elementFromPoint(v.x,v.y)===c)?p:false;}""",arg=[a,b],timeout=5000).json_value()
            p,q=endpoints
            touch(native_client,"touchStart",(p["x"],p["y"]))
            touch(native_client,"touchMove",((p["x"]+q["x"])/2,(p["y"]+q["y"])/2))
            touch(native_client,"touchMove",(q["x"],q["y"]))
            touch(native_client,"touchEnd")
            expected.append([a,b])
            probe.wait_for_function("n=>AstralBoard3D.getStatus().strokes===n",arg=len(expected))
            probe.locator("#menu-core01-done").click()
        for z in (-half,half):
            native_depth("front",z)
            corners=[[-half,-half,z],[half,-half,z],[half,half,z],[-half,half,z]]
            for i in range(4):
                native_edge(corners[i],corners[(i+1)%4])
        for y in (-half,half):
            native_depth("top",y)
            for x in (-half,half):
                native_edge([x,y,-half],[x,y,half])
        actual=probe.evaluate("JSON.parse(localStorage.getItem('astral.3d.draft.02cl.v1')).strokes.map(s=>s.points)")
        assert len(actual)==12 and all(len(s)==2 for s in actual),actual
        for edge,wanted in zip(actual,expected):
            for point,target in zip(edge,wanted):
                assert max(abs(v-w) for v,w in zip(point,target))<.025,(point,target)
        probe.locator("#menu-core02-projection-toggle").click()
        probe.wait_for_function("!AstralProjectionE2.status().active")
        assert probe.evaluate("JSON.parse(localStorage.getItem('astral.3d.draft.02cl.v1')).strokes.map(s=>s.points)")==actual
        probe.locator("#menu-core02-title").click()
        probe.locator("[data-command='project.save']").click()
        probe.locator("#astral-d16zk-project-name").fill("Noppa – 12 XYZ-särmää")
        probe.locator("#astral-d16zk-save").click()
        verify_temporary_save("Noppa – 12 XYZ-särmää")
        probe.locator("#menu-core01-project-close").click()
        print("TEST-DICE-NATIVE01a PASS 12 cube edges from blank named project using actual UI touch, XYZ projection and save; reference untouched",flush=True)
        # TEST-DICE-NATIVE01c: draw 21 closed pip outlines with real freehand
        # touches on the six absolute XYZ planes. The test only reads geometry.
        import math
        pip_patterns={
            1:[(0,0)],
            2:[(-1,-1),(1,1)],
            3:[(-1,-1),(0,0),(1,1)],
            4:[(-1,-1),(-1,1),(1,-1),(1,1)],
            5:[(-1,-1),(-1,1),(0,0),(1,-1),(1,1)],
            6:[(-1,-1),(-1,0),(-1,1),(1,-1),(1,0),(1,1)]
        }
        # The same numbering/orientation as the immutable reference fixture.
        pip_faces=[
            ("front",1,2,1,(1,0,0),(0,1,0)),
            ("back",6,2,-1,(-1,0,0),(0,1,0)),
            ("left",2,0,-1,(0,0,1),(0,1,0)),
            ("right",5,0,1,(0,0,-1),(0,1,0)),
            ("top",3,1,1,(1,0,0),(0,0,-1)),
            ("bottom",4,1,-1,(1,0,0),(0,0,1))
        ]
        def native_color(value):
            if probe.evaluate("AstralProjectionE2.status().active"):
                probe.locator("#menu-core02-projection-toggle").click()
                probe.wait_for_function("!AstralProjectionE2.status().active")
            probe.locator("[data-root='edit']").click()
            probe.locator("[data-command='edit.native']").click()
            tools=probe.locator("#cz-panel")
            tools.wait_for(state="visible")
            probe.locator("#cz-color").fill(value)
            tools.get_by_role("button",name="Sulje",exact=True).first.click()
            probe.wait_for_function("AstralMenuCore01.status().uiOwner==='canvas'")
        native_color("#17232f")
        pip_expected=[]
        for direction,value,axis,sign,u,v in pip_faces:
            depth=sign*.41
            native_depth(direction,depth)
            for px,py in pip_patterns[value]:
                center=[.192*(px*u[k]+py*v[k]) for k in range(3)]
                center[axis]=depth
                radius=.0512
                ring=[[center[k]+radius*(math.cos(i*math.tau/16)*u[k]+math.sin(i*math.tau/16)*v[k]) for k in range(3)] for i in range(17)]
                probe.locator("[data-root='edit']").click()
                probe.locator("[data-command='edit.free']").click()
                probe.wait_for_function("AstralActorUiCamera01.status().drawAllowed && AstralBoard3D.getStatus().shapeTool==='free'")
                projected=probe.wait_for_function("""qs=>{const c=document.getElementById('astral-3d-canvas'),p=qs.map(q=>AstralProjectionE2.project(q));return p.every(v=>v&&Number.isFinite(v.x)&&Number.isFinite(v.y)&&document.elementFromPoint(v.x,v.y)===c)?p:false;}""",arg=ring,timeout=5000).json_value()
                touch(native_client,"touchStart",(projected[0]["x"],projected[0]["y"]))
                for point in projected[1:]:
                    touch(native_client,"touchMove",(point["x"],point["y"]))
                touch(native_client,"touchEnd")
                pip_expected.append((center,axis,radius))
                probe.wait_for_function("n=>AstralBoard3D.getStatus().strokes===n",arg=12+len(pip_expected))
                probe.locator("#menu-core01-done").click()
        with_pips=probe.evaluate("JSON.parse(localStorage.getItem('astral.3d.draft.02cl.v1')).strokes.map(s=>s.points)")
        assert len(pip_expected)==21 and len(with_pips)==33 and with_pips[:12]==actual
        for ring,(center,axis,radius) in zip(with_pips[12:],pip_expected):
            assert len(ring)>=8,ring
            assert math.dist(ring[0],ring[-1])<.025,ring
            assert all(abs(q[axis]-center[axis])<1e-5 and abs(math.dist(q,center)-radius)<.025 for q in ring),(center,ring)
        probe.locator("#menu-core02-projection-toggle").click()
        probe.wait_for_function("!AstralProjectionE2.status().active")
        assert probe.evaluate("JSON.parse(localStorage.getItem('astral.3d.draft.02cl.v1')).strokes.map(s=>s.points)")==with_pips
        probe.locator("#menu-core02-title").click()
        probe.locator("[data-command='project.save']").click()
        probe.locator("#astral-d16zk-project-name").fill("Noppa – 21 silmäpistettä")
        probe.locator("#astral-d16zk-save").click()
        verify_temporary_save("Noppa – 21 silmäpistettä")
        probe.locator("#menu-core01-project-close").click()
        print("TEST-DICE-NATIVE01c PASS 21 native freehand pip outlines, six XYZ face planes, preserved edges, save",flush=True)
        # TEST-DICE-NATIVE01d: create six face contours and three shared-corner
        # marks with the same touch tool; apply the general native surface action.
        def native_contour(points,count):
            probe.locator("[data-root='edit']").click()
            probe.locator("[data-command='edit.free']").click()
            probe.wait_for_function("AstralActorUiCamera01.status().drawAllowed && AstralBoard3D.getStatus().shapeTool==='free'")
            projected=probe.wait_for_function("""qs=>{const c=document.getElementById('astral-3d-canvas'),p=qs.map(q=>AstralProjectionE2.project(q));return p.every(v=>v&&Number.isFinite(v.x)&&Number.isFinite(v.y)&&document.elementFromPoint(v.x,v.y)===c)?p:false;}""",arg=points,timeout=5000).json_value()
            touch(native_client,"touchStart",(projected[0]["x"],projected[0]["y"]))
            for point in projected[1:]:
                touch(native_client,"touchMove",(point["x"],point["y"]))
            touch(native_client,"touchEnd")
            probe.wait_for_function("n=>AstralBoard3D.getStatus().strokes===n",arg=count)
            probe.locator("#menu-core01-done").click()
        native_color("#f1e7d2")
        count=33
        for direction,value,axis,sign,u,v in pip_faces:
            native_depth(direction,sign*half)
            def on_face(x,y,depth):
                q=[x*u[k]+y*v[k] for k in range(3)]
                q[axis]=depth
                return q
            ring=[on_face(x,y,sign*half) for x,y in [(-half,-half),(half,-half),(half,half),(-half,half),(-half,-half)]]
            count+=1
            native_contour(ring,count)
        native_color("#e35e36")
        for direction,value,axis,sign,u,v in pip_faces:
            if sign!=1:
                continue
            native_depth(direction,.42)
            sx=sum(u);sy=sum(v)
            coords=[(.385*sx,.385*sy),(.27*sx,.385*sy),(.385*sx,.27*sy),(.385*sx,.385*sy)]
            count+=1
            native_contour([on_face(x,y,.42) for x,y in coords],count)
        assert count==42
        probe.locator("#menu-core02-projection-toggle").click()
        probe.wait_for_function("!AstralProjectionE2.status().active")
        unfilled=probe.evaluate("JSON.parse(localStorage.getItem('astral.3d.draft.02cl.v1')).strokes")
        probe.locator("[data-root='edit']").click()
        probe.locator("[data-command='edit.native']").click()
        tools=probe.locator("#cz-panel")
        tools.wait_for(state="visible")
        probe.locator("#cz-fill-closed-contours").click()
        filled=probe.evaluate("JSON.parse(localStorage.getItem('astral.3d.draft.02cl.v1')).strokes")
        assert len(filled)==42 and [s["points"] for s in filled]==[s["points"] for s in unfilled]
        assert all(not s.get("skin") for s in filled[:12])
        assert all(s.get("skin",{}).get("layout")=="faces" and s["skin"]["faces"] for s in filled[12:]),[(i,s.get("skin")) for i,s in enumerate(filled)]
        assert all(s["color"]=="#17232f" for s in filled[12:33])
        assert all(s["color"]=="#f1e7d2" for s in filled[33:39])
        assert all(s["color"]=="#e35e36" for s in filled[39:])
        assert probe.evaluate("JSON.parse(localStorage.getItem('astral.3d.draft.02cl.v1')).strokes.slice(12).every(s=>AstralSkin.polygons(s).length>0)")
        tools.get_by_role("button",name="Sulje",exact=True).first.click()
        probe.wait_for_function("AstralMenuCore01.status().uiOwner==='canvas'")
        probe.locator("[data-root='edit']").click()
        probe.locator("[data-command='edit.undo']").click()
        assert probe.evaluate("JSON.parse(localStorage.getItem('astral.3d.draft.02cl.v1')).strokes")==unfilled
        probe.locator("[data-root='edit']").click()
        probe.locator("[data-command='edit.redo']").click()
        assert probe.evaluate("JSON.parse(localStorage.getItem('astral.3d.draft.02cl.v1')).strokes")==filled
        probe.locator("#menu-core02-title").click()
        probe.locator("[data-command='project.save']").click()
        probe.locator("#astral-d16zk-project-name").fill("Noppa – pinnat ja kulmamerkintä")
        probe.locator("#astral-d16zk-save").click()
        verify_temporary_save("Noppa – pinnat ja kulmamerkintä")
        probe.locator("#menu-core01-project-close").click()
        print("TEST-DICE-NATIVE01d PASS native six faces, 21 filled pips, three corner marks, color, surface undo/redo and save",flush=True)
        def native_same_point(actual,wanted):
            assert len(actual)==len(wanted)==3 and all(abs(a-b)<1e-5 for a,b in zip(actual,wanted)),(actual,wanted)
        # TEST-DICE-NATIVE01e: group the actual user-authored parts with
        # the existing N3 controls, then transform the same group via K055N.
        probe.locator("[data-root='edit']").click()
        probe.locator("[data-command='edit.group']").click()
        group=probe.locator("#astral-group-dialog")
        group.wait_for(state="visible")
        pick=group.locator("#cz-n3-object")
        pick.select_option("0")
        group.get_by_role("button",name="Luo ryhmä",exact=True).click()
        gid=probe.evaluate("JSON.parse(localStorage.getItem('astral.3d.draft.02cl.v1')).strokes[0]._n3")
        assert gid and gid.startswith("n3-"),gid
        for index in range(1,42):
            pick.select_option(str(index))
            assert group.locator("#cz-n3-group").input_value()==gid
            group.get_by_role("button",name="Lisää valittu",exact=True).click()
        grouped=probe.evaluate("JSON.parse(localStorage.getItem('astral.3d.draft.02cl.v1')).strokes")
        assert len(grouped)==42 and all(s.get("_n3")==gid for s in grouped)
        assert [s["points"] for s in grouped]==[s["points"] for s in filled]
        assert [s.get("skin") for s in grouped]==[s.get("skin") for s in filled]
        actor=probe.evaluate("id=>AstralAnimationBridge.entities().find(e=>e.id==='group:'+id)",gid)
        assert actor and actor["count"]==42,actor
        # Derive the exact world-space bounding centre from the authored points.
        pts=[p for s in grouped for p in s["points"]]
        pivot=[(min(q[k] for q in pts)+max(q[k] for q in pts))/2 for k in range(3)]
        assert all(abs(v)<.025 for v in pivot),pivot
        group.locator("#cz-n3-pivot").select_option("center")
        details=group.locator("#k055n-transform")
        if not details.evaluate("el=>el.open"):
            details.locator("summary").click()
        group.locator("#k055n-dx").fill("0")
        group.locator("#k055n-dy").fill("0")
        group.locator("#k055n-dz").fill("0")
        group.locator("#k055n-axis").select_option("z")
        group.locator("#k055n-degrees").fill("90")
        group.locator("#k055n-scale").fill("150")
        group.locator("#k055n-preview").click()
        probe.wait_for_function("AstralK055NScene.status().active")
        status=probe.evaluate("AstralK055NScene.status()")
        assert status["count"]==42,status
        native_same_point(status["pivot"],pivot)
        assert probe.evaluate("JSON.parse(localStorage.getItem('astral.3d.draft.02cl.v1')).strokes")==grouped
        group.locator("#k055n-cancel").click()
        probe.wait_for_function("!AstralK055NScene.status().active")
        assert probe.evaluate("JSON.parse(localStorage.getItem('astral.3d.draft.02cl.v1')).strokes")==grouped
        # Repeat via visible controls and commit; one undo restores all parts.
        group.locator("#k055n-dx").fill("0")
        group.locator("#k055n-dy").fill("0")
        group.locator("#k055n-dz").fill("0")
        group.locator("#k055n-axis").select_option("z")
        group.locator("#k055n-degrees").fill("90")
        group.locator("#k055n-scale").fill("150")
        group.locator("#k055n-preview").click()
        probe.wait_for_function("AstralK055NScene.status().active")
        group.locator("#k055n-apply").click()
        probe.wait_for_function("!AstralK055NScene.status().active")
        transformed=probe.evaluate("JSON.parse(localStorage.getItem('astral.3d.draft.02cl.v1')).strokes")
        assert len(transformed)==42 and all(s.get("_n3")==gid for s in transformed)
        for before,after in zip(grouped,transformed):
            assert before.get("skin")==after.get("skin") and before["color"]==after["color"]
            for p,q in zip(before["points"],after["points"]):
                x,y,z=[(p[k]-pivot[k])*1.5 for k in range(3)]
                native_same_point(q,[pivot[0]-y,pivot[1]+x,pivot[2]+z])
        group.get_by_role("button",name="Sulje",exact=True).first.click()
        probe.wait_for_function("AstralMenuCore01.status().uiOwner==='canvas'")
        probe.locator("[data-root='edit']").click()
        probe.locator("[data-command='edit.undo']").click()
        assert probe.evaluate("JSON.parse(localStorage.getItem('astral.3d.draft.02cl.v1')).strokes")==grouped
        probe.locator("[data-root='edit']").click()
        probe.locator("[data-command='edit.redo']").click()
        assert probe.evaluate("JSON.parse(localStorage.getItem('astral.3d.draft.02cl.v1')).strokes")==transformed
        probe.locator("[data-root='edit']").click()
        probe.locator("[data-command='edit.undo']").click()
        assert probe.evaluate("JSON.parse(localStorage.getItem('astral.3d.draft.02cl.v1')).strokes")==grouped
        probe.locator("#menu-core02-title").click()
        probe.locator("[data-command='project.save']").click()
        probe.locator("#astral-d16zk-project-name").fill("Noppa – yhtenäinen ryhmä")
        probe.locator("#astral-d16zk-save").click()
        verify_temporary_save("Noppa – yhtenäinen ryhmä")
        probe.locator("#menu-core01-project-close").click()
        print("TEST-DICE-NATIVE01e PASS 42 native parts grouped through visible N3 controls, bounding pivot, 90-degree rotation, 150% scaling, skin preservation, preview/cancel/undo/redo and save",flush=True)
        # N3-PIVOT01: use the actual actor/placement UI, not direct scene
        # injection, and compare the animated edge centre with the N3 pivot.
        assert gid.startswith("n3-xyz-"),gid
        edge_center=[sum(p[k] for p in grouped[0]["points"])/len(grouped[0]["points"]) for k in range(3)]
        mean_parts=[sum(sum(p[k] for p in s["points"])/len(s["points"]) for s in grouped)/42 for k in range(3)]
        assert math.dist(mean_parts,pivot)>1e-4,(mean_parts,pivot)
        probe.locator("[data-root='animate']").click()
        probe.locator("[data-command='animate.workspace']").click()
        probe.wait_for_function("AstralAnimator.scene().enabled && !AstralAnimator.scene().playing")
        probe.locator("#astral-anim-tab-actors").click()
        probe.locator("[data-actor-id='group:"+gid+"']").click()
        probe.wait_for_function("id=>AstralAnimator.scene().entries.some(e=>e.id===id)",arg="group:"+gid)
        probe.locator("#astral-anim-tab-actors").click()
        probe.get_by_role("button",name="Kaikki työkalut",exact=True).click()
        probe.locator("#astral-anim-pane").get_by_role("button",name="Sijoita",exact=True).click()
        probe.locator("#astral-place-axis").select_option("Z")
        for _ in range(6):
            probe.locator("#astral-anim-pane").get_by_role("button",name="+15°",exact=True).click()
        probe.wait_for_function("id=>AstralAnimator.scene().entries.some(e=>e.id===id && e.rotation[2]===90)",arg="group:"+gid)
        animated=probe.evaluate("id=>AstralAnimationBridge.partCenters(id)[0].point","group:"+gid)
        x,y,z=[edge_center[k]-pivot[k] for k in range(3)]
        native_same_point(animated,[pivot[0]-y,pivot[1]+x,pivot[2]+z])
        assert probe.evaluate("JSON.parse(localStorage.getItem('astral.3d.draft.02cl.v1')).strokes")==grouped
        probe.locator("#astral-anim-pane").get_by_role("button",name="Peruuta",exact=True).click()
        probe.locator("[data-root='animate']").click()
        probe.locator("[data-command='animate.workspace']").click()
        probe.wait_for_function("!AstralAnimator.scene().enabled")
        assert probe.evaluate("JSON.parse(localStorage.getItem('astral.3d.draft.02cl.v1')).strokes")==grouped
        print("N3-PIVOT01 PASS newly authored group animation shares the geometric centre of N3, real actor and placement controls, original surfaces unchanged",flush=True)
        # TEST-DICE-NATIVE01f: draw a real three-point XYZ route for the
        # authored group using the native point tool and depth buttons.
        probe.locator("[data-root='animate']").click()
        probe.locator("[data-command='animate.route']").click()
        probe.wait_for_function("AstralAnimator.scene().enabled && AstralAnimator.scene().mode==='route'")
        pane=probe.locator("#astral-anim-pane")
        pane.get_by_role("button",name="+ Uusi reitti",exact=True).click()
        pane.get_by_role("button",name="Piste",exact=True).click()
        rid=probe.evaluate("AstralRoutesD07a.status().selectedId")
        assert rid
        route_expected=[]
        for i,(dx,dy) in enumerate([(0,0),(40,20),(70,40)]):
            if i:
                pane.get_by_role("button",name="Z +",exact=True).click()
            origin=globals()['points'](probe)
            x,y=origin["x"]+dx,origin["y"]+dy
            depth=probe.evaluate("AstralRoutesD07a.status().drawZ")
            world=probe.evaluate("args=>AstralAnimationBridge.screenWorld(...args)",[x,y,depth])
            assert world and abs(world[2]-depth)<1e-5,world
            route_expected.append(world)
            touch(native_client,"touchStart",(x,y))
            touch(native_client,"touchEnd")
            probe.wait_for_function("a=>AstralRoutesD07a.get(a[0]).points.length===a[1]",arg=[rid,i+1])
        route=probe.evaluate("id=>AstralRoutesD07a.get(id)",rid)
        assert route["ownerId"]=="group:"+gid
        for p,q in zip(route["points"],route_expected):
            assert math.dist(p["xyz"],q)<.025,(p,q)
        assert len(set(p["xyz"][2] for p in route["points"]))==3
        assert probe.evaluate("JSON.parse(localStorage.getItem('astral.3d.draft.02cl.v1')).strokes")==grouped
        pane.get_by_role("button",name="Kamera",exact=True).click()
        pane.locator("#astral-route-follow-choice").select_option(rid)
        pane.get_by_role("button",name="Seuraa reittiä",exact=True).click()
        if pane.get_by_role("button",name="Suunta: kulkusuunta",exact=True).count():
            pane.get_by_role("button",name="Suunta: kulkusuunta",exact=True).click()
        probe.wait_for_function("id=>AstralAnimator.scene().entries.some(e=>e.routeId===id && e.followRoute && e.turnWithPath===false)",arg=rid)
        pane.locator("#astral-route-follow-duration").fill("12")
        probe.locator("[data-root='animate']").click()
        probe.locator("[data-command='animate.tracks']").click()
        probe.wait_for_function("AstralAnimator.scene().mode==='tracks'")
        for time,point in [(0,route["points"][0]["xyz"]),(12,route["points"][-1]["xyz"])]:
            probe.locator("#astral-anim-time").fill(str(time))
            probe.wait_for_function("t=>Math.abs(AstralAnimator.scene().time-t)<1e-6",arg=time)
            observed=probe.evaluate("id=>AstralAnimationBridge.partCenters(id)[0].point","group:"+gid)
            wanted=[point[k]+edge_center[k]-pivot[k] for k in range(3)]
            assert math.dist(observed,wanted)<.025,(observed,wanted)
        probe.locator("#astral-anim-stop").click()
        probe.locator("[data-root='animate']").click()
        probe.locator("[data-command='animate.workspace']").click()
        probe.wait_for_function("!AstralAnimator.scene().enabled")
        assert probe.evaluate("JSON.parse(localStorage.getItem('astral.3d.draft.02cl.v1')).strokes")==grouped
        probe.locator("#menu-core02-title").click()
        probe.locator("[data-command='project.save']").click()
        probe.locator("#astral-d16zk-project-name").fill("Noppa – oma XYZ-reitti")
        probe.locator("#astral-d16zk-save").click()
        verify_temporary_save("Noppa – oma XYZ-reitti")
        probe.locator("#menu-core01-project-close").click()
        print("TEST-DICE-NATIVE01f PASS three native touch route points at distinct Z depths, route following with fixed orientation, timeline seek and save",flush=True)
        # TEST-DICE-NATIVE01g: author the complete shared timeline and rigid
        # keyframes through visible controls, never inject animation data.
        probe.locator("[data-root='animate']").click()
        probe.locator("[data-command='animate.sequence']").click()
        probe.wait_for_function("AstralAnimator.scene().mode==='sequence'")
        pane=probe.locator("#astral-anim-pane")
        pane.get_by_role("button",name="＋ Uusi jakso",exact=True).click()
        for _ in range(5):
            pane.get_by_role("button",name="＋ Lisää 5 s jakso",exact=True).click()
        probe.wait_for_function("AstralAnimator.scene().timeline.sections.reduce((n,s)=>n+s.duration,0)===30")
        probe.locator("[data-root='animate']").click()
        probe.locator("[data-command='animate.tracks']").click()
        probe.wait_for_function("AstralAnimator.scene().mode==='tracks'")
        keys=[
            (0,[0,0,0],1),(12,[0,0,0],1),
            (14,[90,0,0],1),(15,[0,0,0],1),
            (16,[0,90,0],1),(17,[0,0,0],1),
            (18,[0,0,90],1),(19,[0,0,0],1),
            (21,[45,45,45],1),(24,[0,0,0],1),
            (26,[0,0,0],1.5),(28,[0,0,0],.5),(30,[0,0,0],1)
        ]
        for at,angles,factor in keys:
            probe.locator("#astral-posekey-time").fill(str(at))
            for axis,angle in zip("xyz",angles):
                probe.locator("#astral-posekey-"+axis).fill(str(angle))
            probe.locator("#astral-posekey-scale").fill(str(int(factor*100)))
            probe.locator("#astral-posekey-save").click()
            probe.wait_for_function("a=>AstralAnimator.scene().entries.find(e=>e.id===a[0])?.poseKeys?.some(k=>k.at===a[1] && k.scale===a[2] && k.rotation.every((v,i)=>v===a[3][i]))",arg=["group:"+gid,at,factor,angles])
        expected_keys=[{"at":at,"rotation":angles,"scale":factor} for at,angles,factor in keys]
        assert probe.evaluate("id=>AstralAnimator.scene().entries.find(e=>e.id===id).poseKeys","group:"+gid)==expected_keys
        def verify_pose(time,angles,factor):
            probe.locator("#astral-anim-time").fill(str(time))
            probe.wait_for_function("t=>Math.abs(AstralAnimator.scene().time-t)<1e-6",arg=time)
            q=[(edge_center[k]-pivot[k])*factor for k in range(3)]
            for axis,degrees in enumerate(angles):
                u,v=(axis+1)%3,(axis+2)%3
                c,s=math.cos(math.radians(degrees)),math.sin(math.radians(degrees))
                q[u],q[v]=c*q[u]-s*q[v],s*q[u]+c*q[v]
            target=route["points"][-1]["xyz"]
            observed=probe.evaluate("id=>AstralAnimationBridge.partCenters(id)[0].point","group:"+gid)
            assert math.dist(observed,[target[k]+q[k] for k in range(3)])<.025,(time,observed,q,target)
        for at,angles,factor in keys[1:]:
            verify_pose(at,angles,factor)
        verify_pose(13,[45,0,0],1)
        verify_pose(27,[0,0,0],1)
        probe.locator("#astral-anim-stop").click()
        probe.locator("#astral-anim-play").click()
        probe.wait_for_function("AstralAnimator.scene().playing && AstralAnimator.scene().time>.15")
        probe.locator("#astral-anim-play").click()
        probe.wait_for_function("!AstralAnimator.scene().playing")
        paused=probe.evaluate("AstralAnimator.scene().time")
        probe.wait_for_timeout(250)
        assert probe.evaluate("AstralAnimator.scene().time")==paused
        probe.locator("#astral-anim-stop").click()
        probe.wait_for_function("!AstralAnimator.scene().playing && AstralAnimator.scene().time===0")
        probe.locator("[data-root='animate']").click()
        probe.locator("[data-command='animate.workspace']").click()
        probe.wait_for_function("!AstralAnimator.scene().enabled")
        assert probe.evaluate("JSON.parse(localStorage.getItem('astral.3d.draft.02cl.v1')).strokes")==grouped
        probe.locator("#menu-core02-title").click()
        probe.locator("[data-command='project.save']").click()
        probe.locator("#astral-d16zk-project-name").fill("Noppa – oma 30 s animaatio")
        probe.locator("#astral-d16zk-save").click()
        native_doc_id=wait_saved_project("Noppa – oma 30 s animaatio")
        probe.locator("#menu-core01-project-close").click()
        print("TEST-DICE-NATIVE01g PASS 30s timeline, 13 authored rigid pose keys, XYZ and combined rotations, interpolated scale, seek/play/pause/stop, save and unchanged source",flush=True)
        # Reopen the exact user-authored snapshot through the visible library.
        # Export the real saved packet; no synthetic geometry is used.
        probe.locator("#menu-core02-title").click()
        probe.locator("[data-command='project.library']").click()
        native_name="Noppa – oma 30 s animaatio"
        native_row=project_row(native_doc_id)
        with probe.expect_download() as downloaded:
            native_row.get_by_role("button",name="JSON",exact=True).click()
        artifact_dir=Path("artifacts/dice")
        artifact_dir.mkdir(parents=True,exist_ok=True)
        native_path=artifact_dir/"noppa-oma-30s.json"
        downloaded.value.save_as(native_path)
        native_packet=json.loads(native_path.read_text(encoding="utf-8"))
        with probe.expect_navigation():
            native_row.get_by_role("button",name="Avaa",exact=True).click()
        probe.wait_for_function("window.AstralProjectLibraryD16ZK?.working()?.name==='Noppa – oma 30 s animaatio' && window.AstralBoard3D?.getStatus()?.loaded && window.AstralAnimator?.scene()?.entries?.length===1")
        assert probe.evaluate("JSON.parse(localStorage.getItem('astral.3d.draft.02cl.v1')).strokes")==grouped
        assert probe.evaluate("id=>AstralAnimator.scene().entries.find(e=>e.id===id).poseKeys","group:"+gid)==expected_keys
        assert probe.evaluate("id=>AstralRoutesD07a.get(id)",rid)==route
        assert probe.evaluate("AstralAnimator.scene().timeline.sections.reduce((n,s)=>n+s.duration,0)")==30
        for viewport in ({"width":873,"height":393},{"width":393,"height":873}):
            probe.set_viewport_size(viewport)
            probe.locator("[data-root='animate']").click()
            probe.locator("[data-command='animate.tracks']").click()
            probe.wait_for_function("AstralAnimator.scene().enabled && AstralAnimator.scene().mode==='tracks'")
            verify_pose(21,[45,45,45],1)
            verify_pose(26,[0,0,0],1.5)
            probe.locator("#astral-anim-stop").click()
            probe.locator("[data-root='animate']").click()
            probe.locator("[data-command='animate.workspace']").click()
            probe.wait_for_function("!AstralAnimator.scene().enabled")
            assert probe.evaluate("JSON.parse(localStorage.getItem('astral.3d.draft.02cl.v1')).strokes")==grouped
        print("TEST-DICE-NATIVE01h PASS reopened real saved project, exact group/route/keyframes, portrait/landscape animation, native JSON export",flush=True)
        # Restore the parent with the existing library mechanism; the new
        # cube remains a separate named snapshot, never the reference dice.
        restored=probe.evaluate("async id=>await AstralProjectLibraryD16ZK.open(id,true)",ordinary_identity["id"])
        assert restored["ok"],restored
        probe.reload()
        probe.wait_for_function("AstralProjectLibraryD16ZK.working()?.name==='testi1' && AstralBoard3D.getStatus().loaded")
        assert world_snapshot(probe)==ordinary_original


        # C3b: same real menu/skin on an isolated preset. Retain the named
        # parent workspace and its snapshots; no automatic object insertion.
        probe.wait_for_function("window.AstralMenuCore01?.status().uiOwner==='canvas' && window.AstralMenuCore02Skin?.status().active")
        source_url=probe.url
        source_identity=probe.evaluate("AstralProjectLibraryD16ZK.working()")
        source_draft=probe.evaluate("localStorage.getItem('astral.3d.draft.02cl.v1')")
        probe.locator("#menu-core02-right").click()
        probe.locator("[data-command='presets.library']").click()
        assert set(probe.locator("#astral-preset-list button:not([disabled])").evaluate_all("bs=>bs.map(b=>b.dataset.preset)"))=={"circus","vehicle","dice","dice-dual","ufo","house","shark","dry","rabbit"}
        assert probe.locator("[data-preset='dice']").is_visible()
        assert probe.locator("[data-preset='adventure']").is_disabled()
        probe.locator("[data-preset='vehicle']").click()
        probe.locator("#astral-preset-open").click()
        probe.wait_for_function("""()=>window.AstralPresetScope==='vehicle'&&window.AstralPreviewStorageUI03b?.isolated&&window.AstralMenuCore01?.status().uiOwner==='canvas'&&window.AstralMenuCore02Skin?.status().active&&window.AstralPresetWorkspace?.status()?.preset==='vehicle'""")
        probe.wait_for_function("document.getElementById('menu-core02-title')?.textContent==='Ajoneuvo · 3D'")
        identity=probe.evaluate("AstralPresetWorkspace.status()")
        assert identity["id"]!=source_identity["id"]
        assert probe.evaluate("AstralProjectLibraryD16ZK.working()")=={"id":identity["id"],"name":identity["name"]}
        assert probe.evaluate("localStorage.getItem('astral.menuCore02.activeProject.v1')") is None
        assert probe.evaluate("AstralUfoD17A.status().parts")==0
        assert probe.locator("#menu-core01-bar button[data-root]").count()==6
        probe.set_viewport_size({"width":873,"height":393})
        probe.locator("#menu-core02-right").click()
        assert probe.locator("#menu-core01-panel").is_visible()
        probe.locator("[data-command='presets.library']").click()
        assert probe.locator("#astral-preset-dialog").is_visible()
        probe.locator("#astral-preset-back").click()
        probe.wait_for_url(source_url)
        probe.wait_for_function("window.AstralMenuCore01?.status().uiOwner==='canvas' && window.AstralMenuCore02Skin?.status().active && window.AstralBoard3D?.getStatus().loaded")
        assert probe.evaluate("AstralProjectLibraryD16ZK.working()")==source_identity
        assert probe.evaluate("localStorage.getItem('astral.3d.draft.02cl.v1')")==source_draft
        assert probe.locator("#menu-core02-title").inner_text()=="testi1"
        print("MENU-CORE02C3b PASS vehicle skin, portrait/landscape menus, isolated name and safe named workspace return",flush=True)
        # TEST-DICE01b: the same shared menu opens a named, isolated copy.
        probe.set_viewport_size({"width":393,"height":873})
        probe.locator("#menu-core02-right").click()
        probe.locator("[data-command='presets.library']").click()
        probe.locator("[data-preset='dice']").click()
        probe.locator("#astral-preset-open").click()
        probe.wait_for_function("window.AstralPresetScope==='dice' && window.AstralPresetWorkspace?.status()?.preset==='dice' && window.AstralBoard3D?.getStatus().loaded && window.AstralMenuCore02Skin?.status().active")
        dice_identity=probe.evaluate("AstralPresetWorkspace.status()")
        assert dice_identity["id"]!=source_identity["id"]
        # One user action must open the real fixture and advance the native clock.
        probe.wait_for_function("window.AstralBoard3D?.getStatus().loaded && AstralBoard3D.getStatus().strokes===25 && window.AstralPresetWorkspace?.status()?.preset==='dice' && AstralAnimator.scene().playing && AstralAnimator.scene().time>0.15 && !new URLSearchParams(location.search).has('diceLaunch')")
        assert probe.evaluate("AstralMenuCore02Skin.status().active && !AstralPresentationD16D.status().presenting")
        assert probe.evaluate("AstralAnimator.scene().timeline.sections.reduce((n,s)=>n+s.duration,0)")==30
        assert probe.locator("#menu-core01-bar").is_visible()
        probe.locator("#astral-anim-stop").click()
        probe.wait_for_function("!AstralAnimator.scene().playing && AstralAnimator.scene().time===0")
        probe.locator("[data-root='animate']").click()
        probe.locator("[data-command='animate.workspace']").click()
        probe.wait_for_function("!AstralAnimator.scene().enabled")
        terrain=probe.evaluate("AstralDiceTerrain01.status()")
        assert terrain["active"] and len(terrain["faces"])==64,terrain
        assert sum(1 for f in terrain["faces"] if f["c"][0]>.5)==32,terrain
        assert all(len(f["v"])==4 and all(abs(p[1]+.62)<1e-8 for p in f["v"]) for f in terrain["faces"]),terrain
        print("DICE-TERRAIN01 PASS 64 actual native XYZ ground cells, 32 light and 32 dark",flush=True)
        print("TEST-DICE01e PASS one visible preset launch, real 25-part scene, 30s playback, no legacy presentation",flush=True)
        assert probe.evaluate("AstralPresetWorkspace.status()")==dice_identity
        dice=probe.evaluate("AstralAnimationBridge.entities()")
        assert len(dice)==1 and dice[0]["count"]==25,dice
        assert dice[0]["id"]=="group:n3-dice-"+dice_identity["id"]
        reference_packet=probe.evaluate("async id=>await AstralProjectLibraryD16ZK.get(id)",dice_identity["id"])
        assert reference_packet and reference_packet["state"]

        draft=probe.evaluate("JSON.parse(localStorage.getItem('astral.3d.draft.02cl.v1'))")
        assert len(draft["strokes"])==25 and all(s["skin"]["faces"] for s in draft["strokes"])
        assert any(p["id"]==dice_identity["id"] for p in probe.evaluate("AstralProjectLibraryD16ZK.list()"))
        probe.reload()
        probe.wait_for_function("window.AstralBoard3D?.getStatus().loaded && AstralBoard3D.getStatus().strokes===25 && window.AstralMenuCore02Skin?.status().active")
        assert probe.evaluate("AstralAnimationBridge.entities()")==dice
        assert not probe.evaluate("AstralAnimator.scene().playing || new URLSearchParams(location.search).has('diceLaunch')")
        # TEST-DICE01c: the persisted native track shares the existing player.
        probe.wait_for_function("window.AstralAnimator?.scene().entries.length===1 && window.AstralRoutesD07a?.get('route:dice')?.interpolation==='linear'")
        actor_id=dice[0]["id"]
        scene=probe.evaluate("AstralAnimator.scene()")
        assert scene["entries"][0]["id"]==actor_id and scene["entries"][0]["followRoute"]
        route=probe.evaluate("AstralRoutesD07a.get('route:dice')")
        expected=[[-1.6,0,0],[1.6,0,0],[1.6,1.6,0],[1.6,1.6,1.6],[-1.6,0,-1.6],[-1.6,0,0]]
        assert [p["xyz"] for p in route["points"]]==expected
        assert [p["at"] for p in route["points"]]==[0,2,4,6,9,12]
        before_animation=probe.evaluate("localStorage.getItem('astral.3d.draft.02cl.v1')")
        probe.locator("[data-root='animate']").click()
        probe.locator("[data-command='animate.workspace']").click()
        probe.wait_for_function("AstralAnimator.scene().enabled && !AstralAnimator.scene().playing")
        def body_center():
            return probe.evaluate("id=>AstralAnimationBridge.partCenters(id).find(p=>p.name==='dice-body').point",actor_id)
        def same_point(actual,wanted):
            assert all(abs(a-b)<1e-5 for a,b in zip(actual,wanted)),(actual,wanted)
        for t,xyz in zip([0,2,4,6,9,12],expected):
            probe.evaluate("t=>AstralAnimator.previewAt(t)",t)
            same_point(body_center(),xyz)
        for t,xyz in ((1,[0,0,0]),(3,[1.6,.8,0]),(5,[1.6,1.6,.8])):
            probe.evaluate("t=>AstralAnimator.previewAt(t)",t)
            same_point(body_center(),xyz)
        # VIEW-LAYERS01e3b: actual touch on a rendered route marker, not a direct picker call.
        probe.evaluate("AstralAnimator.previewAt(3)")
        route_snapshot=probe.evaluate("AstralProjectLibraryD16ZK.snapshot()")
        probe.locator("#menu-core02-views").click()
        probe.locator("[data-view-layer='plannedRoutes']").check()
        probe.locator("#menu-core02-route-scope").select_option("all")
        probe.locator("[data-view-layer='whole']").uncheck()
        stats=probe.evaluate("AstralViewLayers01.plannedRouteStatus()")
        assert stats["paths"]==1 and stats["markers"]>=3 and stats["faces"]>0,stats
        probe.locator("#menu-core02-route-fit").click()
        fit_pose=probe.evaluate("AstralFreeCam01.status()")
        assert abs(fit_pose["yaw"]+math.pi/6)<1e-8 and abs(fit_pose["pitch"]-math.pi/6)<1e-8,fit_pose
        assert abs(fit_pose["roll"])<1e-8
        assert probe.evaluate("AstralAnimator.scene().time")==3
        assert probe.evaluate("AstralProjectLibraryD16ZK.snapshot()")==route_snapshot
        probe.locator("#menu-core02-views").click()
        probe.wait_for_function("!document.getElementById('menu-core01-panel').open")
        # Capture actual visibility/ownership without bypassing the touch test.
        print("VIEW-LAYERS01e3c hit diagnostic "+json.dumps(probe.evaluate("""() => {
          const c=document.getElementById('astral-3d-canvas'),rect=e=>e?.getBoundingClientRect().toJSON();
          const describe=e=>e?{id:e.id,tag:e.tagName,inert:e.inert,pointerEvents:getComputedStyle(e).pointerEvents}:null;
          return {owner:AstralMenuCore01.status(),scene:{mode:AstralAnimator.scene().mode,playing:AstralAnimator.scene().playing,time:AstralAnimator.scene().time},
            camera:AstralBoard3D.getStatus().camera,canvas:rect(c),canvasState:describe(c),
            panel:rect(document.getElementById('menu-core01-panel')),viewport:[innerWidth,innerHeight],
            flags:AstralViewLayers01.state(),markers:AstralViewLayers01.plannedRouteMarkers().map(m=>{
              const p=AstralAnimationBridge.project(m.point);
              return {role:m.role,time:m.time,xyz:m.point,projected:p,
                hit:p&&Number.isFinite(p.x)&&Number.isFinite(p.y)?describe(document.elementFromPoint(p.x,p.y)):null,
                stack:p&&Number.isFinite(p.x)&&Number.isFinite(p.y)?document.elementsFromPoint(p.x,p.y).slice(0,5).map(describe):[]};
            })};
        }""")),flush=True)
        guide_hit=probe.wait_for_function("""() => {
          const c=document.getElementById('astral-3d-canvas');
          for(const m of AstralViewLayers01.plannedRouteMarkers()){
            if(m.role!=='sample'||m.time<.1||m.time>=11.9||Math.abs(m.time-3)<.1)continue;
            const p=AstralAnimationBridge.project(m.point);
            if(p&&Number.isFinite(p.x)&&Number.isFinite(p.y)&&document.elementFromPoint(p.x,p.y)===c)
              return {id:m.id,time:m.time,point:m.point,x:p.x,y:p.y};
          }return false;
        }""",timeout=5000).json_value()
        camera_before_guide=probe.evaluate("AstralBoard3D.getStatus().camera")
        probe.touchscreen.tap(guide_hit["x"],guide_hit["y"])
        probe.wait_for_function("document.getElementById('menu-core01-panel').open && AstralViewLayers01.guideChoices().length>0")
        assert probe.evaluate("AstralBoard3D.getStatus().camera")==camera_before_guide
        choices=probe.evaluate("AstralViewLayers01.guideChoices()")
        assert guide_hit["id"] in [m["id"] for m in choices],(guide_hit,choices)
        if len(choices)>1:
            probe.locator("#menu-core02-guide-choice").select_option(guide_hit["id"])
        assert probe.evaluate("AstralViewLayers01.selectedGuide().id")==guide_hit["id"]
        assert abs(probe.evaluate("AstralAnimator.scene().time")-guide_hit["time"])<1e-7
        same_point(body_center(),guide_hit["point"])
        assert probe.evaluate("AstralProjectLibraryD16ZK.snapshot()")==route_snapshot
        probe.locator("#menu-core02-views-reset").click()
        assert probe.evaluate("AstralViewLayers01.plannedRouteStatus()")=={"paths":0,"markers":0,"faces":0}
        assert probe.evaluate("AstralViewLayers01.selectedGuide()")==None
        probe.locator("#menu-core02-views").click()
        assert probe.evaluate("AstralProjectLibraryD16ZK.snapshot()")==route_snapshot
        print("VIEW-LAYERS01e3b PASS visible native planned path, real touch marker, overlap choice, native playhead and unchanged project",flush=True)
        # VIEW-LAYERS01f4c: actual auxiliary fit and native route marker touch.
        aux_main=probe.evaluate("AstralViewLayers01.viewportState('main')")
        aux_camera=probe.evaluate("AstralBoard3D.getStatus().camera")
        assert probe.evaluate("AstralMiniView01.toggle(true)")
        probe.wait_for_function("AstralMiniView01.status().visible")
        probe.locator("#menu-core02-views").click()
        probe.locator("#menu-core02-view-target").select_option("aux")
        probe.locator("[data-view-layer='plannedRoutes']").check()
        probe.locator("#menu-core02-route-scope").select_option("all")
        probe.locator("[data-view-layer='whole']").uncheck()
        probe.locator("#menu-core02-route-fit").click()
        probe.locator("#menu-core02-views").click()
        probe.wait_for_function("AstralMiniView01.status().visible && AstralViewLayers01.auxiliaryPass()?.routes?.planned===1")
        aux_hit=probe.wait_for_function("""() => {
          const s=document.getElementById('astral-mini-surface'),r=s.getBoundingClientRect();
          const markers=AstralViewLayers01.auxiliaryGuideMarkers();
          if(!markers.length || !markers.every(m=>{const p=AstralMiniView01.project(m.point);return p&&p.x>=r.left&&p.x<=r.right&&p.y>=r.top&&p.y<=r.bottom;}))return false;
          for(const m of markers){
            if(m.role!=='sample'||m.time<.1||m.time>=11.9||Math.abs(m.time-AstralAnimator.scene().time)<.1)continue;
            const p=AstralMiniView01.project(m.point);
            if(p&&document.elementFromPoint(p.x,p.y)===s)return {id:m.id,time:m.time,point:m.point,x:p.x,y:p.y};
          }return false;
        }""",timeout=7000).json_value()
        assert probe.evaluate("AstralBoard3D.getStatus().camera")==aux_camera
        # RELEASE-USER01: advanced auxiliary guide interaction is deferred.
        # Keep the actual auxiliary render/fit test above and prove a tap does
        # not change the native playhead or open the deferred guide panel.
        time_before_aux=probe.evaluate("AstralAnimator.scene().time")
        probe.touchscreen.tap(aux_hit["x"],aux_hit["y"])
        probe.evaluate("()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))")
        assert probe.evaluate("AstralViewLayers01.guideChoicesAux()")==[]
        assert probe.evaluate("AstralViewLayers01.selectedGuideAux()") is None
        assert not probe.evaluate("AstralViewLayers01.seekGuideAux()")
        assert probe.evaluate("AstralAnimator.scene().time")==time_before_aux
        assert not probe.evaluate("document.getElementById('menu-core01-panel').open")
        probe.locator("#menu-core02-views").click()
        probe.locator("#menu-core02-view-target").select_option("aux")
        assert probe.locator("[data-view-layer='interactiveGuides']").count()==0
        assert probe.locator("#menu-core02-maintenance-comparison").count()==0
        assert probe.evaluate("AstralViewLayers01.viewportState('main')")==aux_main
        assert probe.evaluate("AstralBoard3D.getStatus().camera")==aux_camera
        assert probe.evaluate("AstralProjectLibraryD16ZK.snapshot()")==route_snapshot
        probe.locator("#menu-core02-views-reset").click()
        probe.locator("#menu-core02-view-target").select_option("main")
        probe.locator("#menu-core02-views").click()
        assert probe.evaluate("AstralMiniView01.toggle(false)")
        print("RELEASE-USER01 PASS auxiliary route fit retained; deferred auxiliary guide touch/seek disabled, main camera/project and reset retained",flush=True)
        # VIEW-LAYERS01e4b: actual native playback, not synthetic samples or direct layer injection.
        probe.locator("#astral-anim-stop").click()
        trace_snapshot=probe.evaluate("AstralProjectLibraryD16ZK.snapshot()")
        probe.locator("#menu-core02-views").click()
        probe.locator("[data-view-layer='actualRoutes']").check()
        probe.locator("#menu-core02-route-scope").select_option("all")
        assert probe.evaluate("AstralViewLayers01.actualRouteStatus()")=={"paths":0,"faces":0,"samples":0}
        probe.locator("#menu-core02-views").click()
        probe.locator("#astral-anim-play").click()
        probe.wait_for_function("AstralAnimator.scene().playing && AstralViewLayers01.actualRouteStatus().faces>0 && AstralViewLayers01.actualRouteStatus().samples>=4",timeout=12000)
        probe.locator("#astral-anim-play").click()
        probe.wait_for_function("!AstralAnimator.scene().playing")
        trails=probe.evaluate("AstralViewLayers01.actualRoutePaths()")
        actual=next(p for p in trails if p["ownerId"]==actor_id and p["partId"] is None)
        assert len(actual["samples"])>=2 and len(actual["samples"])<=121,actual
        assert all(b["time"]>a["time"] for a,b in zip(actual["samples"],actual["samples"][1:])),actual
        assert any(math.dist(a["point"],b["point"])>1e-5 for a,b in zip(actual["samples"],actual["samples"][1:])),actual
        for sample in actual["samples"][:4]:
            probe.evaluate("t=>AstralAnimator.previewAt(t)",sample["time"])
            same_point(probe.evaluate("id=>AstralAnimationBridge.actorFrameCenter(id)",actor_id),sample["point"])
        probe.evaluate("AstralAnimator.previewAt(5)")
        assert probe.evaluate("AstralViewLayers01.actualRoutePaths()")==trails
        assert probe.evaluate("AstralProjectLibraryD16ZK.snapshot()")==trace_snapshot
        probe.locator("#menu-core02-views").click()
        probe.locator("#menu-core02-views-reset").click()
        assert probe.evaluate("AstralViewLayers01.actualRouteStatus()")=={"paths":0,"faces":0,"samples":0}
        probe.locator("#menu-core02-views").click()
        assert probe.evaluate("AstralProjectLibraryD16ZK.snapshot()")==trace_snapshot
        print("VIEW-LAYERS01e4b PASS real native playback trace, measured actor XYZ, seek does not add samples, reset and exact project snapshot",flush=True)
        # TEST-DICE01d: use measured native part centers, not screenshots.
        assert scene["timeline"]["sections"][0]["duration"]==12
        assert sum(s["duration"] for s in scene["timeline"]["sections"])==30
        assert len(scene["entries"][0]["poseKeys"])==13
        def front_pip():
            return probe.evaluate("id=>AstralAnimationBridge.partCenters(id).find(p=>p.name==='dice-front-pip-1').point",actor_id)
        probe.evaluate("AstralAnimator.previewAt(12)")
        base=front_pip()
        delta=[base[k]-expected[0][k] for k in range(3)]
        assert abs(delta[2]-.4024)<1e-5,delta
        for t,offset in ((14,[0,-delta[2],0]),(16,[delta[2],0,0]),(18,[0,0,delta[2]]),(21,[delta[2]*(.5+.5*2**-.5),delta[2]*(.5*2**-.5-.5),delta[2]*.5])):
            probe.evaluate("t=>AstralAnimator.previewAt(t)",t)
            same_point(body_center(),expected[0])
            same_point(front_pip(),[expected[0][k]+offset[k] for k in range(3)])
        for t,scale in ((24,1),(26,1.5),(28,.5),(30,1)):
            probe.evaluate("t=>AstralAnimator.previewAt(t)",t)
            same_point(body_center(),expected[0])
            same_point(front_pip(),[expected[0][k]+delta[k]*scale for k in range(3)])
        # Reverse seeking must produce exactly the same geometry.
        probe.evaluate("AstralAnimator.previewAt(14)")
        same_point(front_pip(),[expected[0][0],-delta[2],0])
        print("TEST-DICE01d PASS independent XYZ turns, combined turn, scale, reverse seek on shared 30s clock",flush=True)
        for width,height in ((393,873),(873,393)):
            probe.set_viewport_size({"width":width,"height":height})
            probe.locator("#astral-anim-stop").click()
            same_point(body_center(),expected[0])
            probe.locator("#astral-anim-play").click()
            probe.wait_for_function("AstralAnimator.scene().playing && AstralAnimator.scene().time>0.15")
            probe.locator("#astral-anim-play").click()
            probe.wait_for_function("!AstralAnimator.scene().playing")
            paused=probe.evaluate("AstralAnimator.scene().time")
            probe.wait_for_timeout(200)
            assert probe.evaluate("AstralAnimator.scene().time")==paused
            probe.locator("#astral-anim-stop").click()
            assert probe.evaluate("AstralAnimator.scene().time")==0
            same_point(body_center(),expected[0])
        # E2a: real native shader/CPU projection and menu controls during playback.
        probe.set_viewport_size({"width":393,"height":873})
        probe.locator("#astral-anim-stop").click()
        perspective=probe.evaluate("AstralBoard3D.getStatus().camera")
        probe.locator("#astral-anim-play").click()
        probe.wait_for_function("AstralAnimator.scene().playing && AstralAnimator.scene().time>0.1")
        def select_projection(direction):
            probe.locator("[data-root='camera']").click()
            probe.locator("[data-command='camera.views']").click()
            probe.locator("[data-projection='"+direction+"']").click()
            probe.wait_for_function("document.getElementById('astral-architect-panel-d14n').hidden")
        last_time=probe.evaluate("AstralAnimator.scene().time")
        for direction,normal in (("front",[0,0,1]),("back",[0,0,-1]),("left",[-1,0,0]),("right",[1,0,0]),("top",[0,1,0]),("bottom",[0,-1,0])):
            select_projection(direction)
            probe.wait_for_function("d=>AstralProjectionE2.status().active && AstralProjectionE2.status().direction===d && AstralProjectionE2.gpu()?.active===1",arg=direction)
            probe.wait_for_function("document.getElementById('astral-3d-canvas').inert")
            values=probe.evaluate("""n=>{const P=AstralProjectionE2, a=P.project([0,0,0]), b=P.project(n),g=P.gpu();return {a,b,g,scene:AstralAnimator.scene()}}""",normal)
            assert values["scene"]["playing"] and values["scene"]["time"]>=last_time,values["scene"]
            last_time=values["scene"]["time"]
            same_point(values["g"]["normal"],normal)
            assert abs(values["a"]["x"]-values["b"]["x"])<1e-5 and abs(values["a"]["y"]-values["b"]["y"])<1e-5
            assert abs(values["b"]["depth"]-values["a"]["depth"]-1)<1e-5
        probe.set_viewport_size({"width":873,"height":393})
        probe.locator("[data-root='camera']").click()
        probe.locator("[data-command='camera.views']").click()
        probe.locator("[data-projection-roll='1']").click()
        probe.wait_for_function("AstralProjectionE2.status().roll===1 && AstralProjectionE2.gpu()?.active===1")
        assert probe.evaluate("AstralAnimator.scene().playing")
        select_projection("3d")
        probe.wait_for_function("!AstralProjectionE2.status().active && !document.getElementById('astral-3d-canvas').inert")
        assert probe.evaluate("AstralAnimator.scene().playing && AstralAnimator.scene().time>0")
        assert probe.evaluate("AstralBoard3D.getStatus().camera")==perspective
        probe.locator("#astral-anim-stop").click()
        print("MENU-CORE02E2a PASS six native GPU/CPU orthographic views, live clock, 90 degree roll, restored perspective",flush=True)
        probe.locator("[data-root='animate']").click()
        probe.locator("[data-command='animate.workspace']").click()
        probe.wait_for_function("!AstralAnimator.scene().enabled && AstralMenuCore01.status().uiOwner==='canvas'")
        assert probe.evaluate("localStorage.getItem('astral.3d.draft.02cl.v1')")==before_animation
        assert probe.evaluate("AstralAnimationBridge.entities()")==dice
        assert probe.evaluate("AstralRoutesD07a.get('route:dice')")==route
        print("TEST-DICE01c PASS native XYZ route points, straight segments, one shared player, pause/stop, portrait/landscape, unchanged draft",flush=True)
        # F/G: actual existing rabbit opener; same canvas, opposite projection and shared A/B picker.
        probe.set_viewport_size({"width":393,"height":873})
        probe.wait_for_function("window.AstralMiniView01 && AstralMenuCore01.status().uiOwner==='canvas'")
        main_camera=probe.evaluate("AstralBoard3D.getStatus().camera")
        mini_geometry=probe.evaluate("JSON.parse(localStorage.getItem('astral.3d.draft.02cl.v1')).strokes.map(s=>s.points)")
        # Existing legacy canvases may coexist; opening the auxiliary viewport must
        # neither create nor replace any canvas, including the native WebGL canvas.
        canvas_before=probe.evaluate("""()=>{window.__miniCanvasBaseline=Array.from(document.querySelectorAll('canvas'));return window.__miniCanvasBaseline.map(c=>c.id);}""")
        assert "astral-3d-canvas" in canvas_before,canvas_before
        rabbit_hit=probe.evaluate("""()=>{const b=document.getElementById('rabbit'),r=b.getBoundingClientRect();for(const u of [.2,.8,.1,.9])for(const v of [.5,.25,.75]){const x=r.left+u*r.width,y=r.top+v*r.height;if(document.elementFromPoint(x,y)===b)return {x,y};}return null;}""")
        assert rabbit_hit,"rabbit body must have an exposed real hit area distinct from the existing key"
        probe.mouse.click(rabbit_hit["x"],rabbit_hit["y"])
        probe.wait_for_function("AstralMiniView01.status().visible && AstralMiniView01.status().rendered>0")
        assert probe.evaluate("AstralMiniView01.status().mode")== "2d"
        canvas_after=probe.evaluate("""()=>{const current=Array.from(document.querySelectorAll('canvas')),before=window.__miniCanvasBaseline;return {ids:current.map(c=>c.id),same:current.length===before.length&&current.every((c,i)=>c===before[i]),native:document.querySelectorAll('#astral-3d-canvas').length,aux:document.querySelectorAll('#astral-mini-view01 canvas').length};}""")
        assert canvas_after["same"] and canvas_after["native"]==1 and canvas_after["aux"]==0,(canvas_before,canvas_after)
        probe.evaluate("delete window.__miniCanvasBaseline")
        for direction in ("front","back","left","right","top","bottom"):
            probe.locator("#astral-mini-directions").click()
            probe.locator("[data-mini-direction='"+direction+"']").click()
            probe.wait_for_function("d=>AstralMiniView01.status().direction===d",arg=direction)
            assert probe.evaluate("AstralBoard3D.getStatus().camera")==main_camera
        probe.locator("#astral-mini-swap").click()
        probe.wait_for_function("AstralProjectionE2.status().active && AstralMiniView01.status().mode==='3d' && AstralMiniView01.status().lastPass?.mode==='3d'")
        assert probe.evaluate("AstralProjectionE2.gpu().active")==1
        probe.locator("#astral-mini-swap").click()
        probe.wait_for_function("!AstralProjectionE2.status().active && AstralMiniView01.status().lastPass?.mode==='2d'")
        assert probe.evaluate("AstralBoard3D.getStatus().camera")==main_camera
        # A/B use native arming and exact same stable source geometry.
        probe.locator("#astral-mini-directions").click()
        probe.locator("[data-mini-direction='front']").click()
        probe.locator("#astral-mini-anchor-A").click()
        probe.wait_for_function("AstralChalkboardB13C.state().selecting==='A'")
        assert not probe.evaluate("AstralActorUiCamera01.status().drawArmed"),"A/B picking must not arm freehand drawing"
        target=probe.evaluate("""pts=>{const surface=document.getElementById('astral-mini-surface');for(const q of pts){const p=AstralMiniView01.project(q);if(p&&Number.isFinite(p.x)&&Number.isFinite(p.y)&&document.elementFromPoint(p.x,p.y)===surface)return p;}return null;}""",[q for stroke in mini_geometry for q in (stroke[0],stroke[-1]) if stroke])
        assert target,"an actual XYZ endpoint must be reachable inside the auxiliary surface"
        probe.mouse.click(target["x"],target["y"])
        if probe.locator("[data-mini-candidate]").count():
            probe.locator("[data-mini-candidate]").first.click()
        probe.wait_for_function("AstralChalkboardB13C.state().A?.locked")
        assert probe.evaluate("AstralChalkboardB13C.state().A.uid")
        anchor_a=probe.evaluate("AstralChalkboardB13C.state().A")
        # Arm B from the auxiliary controls and choose an exposed native XYZ point in the main view.
        probe.locator("#astral-mini-anchor-B").click()
        probe.wait_for_function("AstralChalkboardB13C.state().selecting==='B'")
        assert not probe.evaluate("AstralActorUiCamera01.status().drawArmed"),"A/B picking must not arm freehand drawing"
        main_hit=probe.evaluate("""()=>{const pts=JSON.parse(localStorage.getItem('astral.3d.draft.02cl.v1')).strokes.flatMap(s=>s.points),a=AstralChalkboardB13C.state().A.point,c=document.getElementById('astral-3d-canvas');for(const q of pts){if(Math.hypot(...q.map((v,i)=>v-a[i]))<.18)continue;const p=AstralAnimationBridge.project(q);if(Number.isFinite(p.x)&&Number.isFinite(p.y)&&document.elementFromPoint(p.x,p.y)===c)return p;}return null;}""")
        assert main_hit,"a second dice point must be exposed in the main viewport"
        probe.mouse.click(main_hit["x"],main_hit["y"])
        probe.wait_for_function("AstralChalkboardB13C.state().ready")
        assert probe.evaluate("AstralChalkboardB13C.state().A")==anchor_a
        assert probe.evaluate("AstralChalkboardB13C.state().B.uid")
        assert probe.evaluate("JSON.parse(localStorage.getItem('astral.3d.draft.02cl.v1')).strokes.map(s=>s.points)")==mini_geometry
        probe.locator("#astral-mini-close").click()
        probe.wait_for_function("!AstralMiniView01.status().visible")
        rendered=probe.evaluate("AstralMiniView01.status().rendered")
        probe.wait_for_timeout(120)
        assert probe.evaluate("AstralMiniView01.status().rendered")==rendered
        print("MINI-VIEW01 F/G PASS shared native canvas, six views, swap, A from auxiliary and B from main, closed idle",flush=True)
        # Native pointer gestures with free camera, outside the geometry; the same draft is untouched.
        probe.locator("[data-root='camera']").click()
        probe.locator("[data-command='camera.free']").click()
        probe.wait_for_function("AstralFreeCam01.status().ready")
        p=straight_gesture(probe);x,y=p["x"],p["y"]
        before=probe.evaluate("AstralFreeCam01.status()")
        probe.mouse.move(x,y);probe.mouse.down();probe.mouse.move(x+55,y,steps=6);probe.mouse.up()
        after=probe.evaluate("AstralFreeCam01.status()")
        assert after["basis"]!=before["basis"]
        assert all(abs(a-b)<1e-6 for a,b in zip(after["eye"],before["eye"])),(before,after)
        p=straight_gesture(probe);x,y=p["x"],p["y"]
        probe.mouse.move(x+30,y)
        for _ in range(10):probe.mouse.wheel(0,500)
        probe.wait_for_function("p=>Math.hypot(...AstralFreeCam01.status().eye.map((v,i)=>v-p[i]))>12",arg=after["eye"])
        assert probe.evaluate("JSON.parse(localStorage.getItem('astral.3d.draft.02cl.v1')).strokes.map(s=>s.points)")==mini_geometry
        probe.locator("[data-root='camera']").click()
        probe.locator("[data-command='camera.reset']").click()
        probe.wait_for_function("Math.abs(AstralFreeCam01.status().roll)<1e-7")
        print("FREECAM01b PASS native pointer orientation at fixed eye, travel beyond geometry and reset",flush=True)
        # CAMERA-SET01: real menu preferences and locked horizon with an
        # asymmetric two-finger gesture. Test the classifier with read-only
        # calls as well, then verify the actual input path.
        probe.locator("[data-root='camera']").click()
        probe.locator("#astral-camera-settings summary").click()
        assert probe.locator("#astral-camera-mode").input_value()=="free"
        assert probe.locator("#astral-camera-horizon").is_checked()
        assert probe.locator("#astral-camera-pan").get_attribute("max")=="1000"
        assert probe.evaluate("AstralFreeCam01.settings().pan")==250
        probe.locator("#astral-camera-pan").fill("750")
        assert probe.evaluate("AstralFreeCam01.settings().pan")==750
        probe.locator("#astral-camera-pan").fill("125")
        assert probe.evaluate("AstralFreeCam01.settings().pan")==125
        probe.locator("#astral-camera-mode").select_option("orbit")
        assert probe.evaluate("AstralFreeCam01.settings().mode")=="orbit"
        probe.locator("#astral-camera-defaults").click()
        probe.locator("#menu-core01-close").click()
        probe.locator("[data-root='camera']").click()
        probe.locator("[data-command='camera.free']").click()
        probe.wait_for_function("AstralFreeCam01.status().ready")
        c=probe.locator("#astral-3d-canvas").bounding_box()
        x,y=c["x"]+c["width"]*.5,c["y"]+c["height"]*.5
        pc=isolated.new_cdp_session(probe)
        def pair(kind,pts):
            pc.send("Input.dispatchTouchEvent",{"type":kind,"touchPoints":[{"x":a,"y":b,"id":i+1} for i,(a,b) in enumerate(pts)]})
        before=probe.evaluate("AstralFreeCam01.status()")
        pair("touchStart",[(x-40,y),(x+40,y)])
        for k in range(1,7):
            pair("touchMove",[(x-40+4*k,y+7*k),(x+40+4*k,y+7*k+1.5*k)])
        pair("touchEnd",[])
        after=probe.evaluate("AstralFreeCam01.status()")
        assert math.dist(before["eye"],after["eye"])>.02,(before,after)
        assert abs(after["roll"])<1e-8 and abs(after["yaw"]-before["yaw"])<1e-7 and abs(after["pitch"]-before["pitch"])<1e-7
        assert abs(sum((after["eye"][i]-before["eye"][i])*before["basis"]["back"][i] for i in range(3)))<1e-6
        probe.locator("[data-root='camera']").click()
        probe.locator("[data-command='camera.reset']").click()
        print("CAMERA-SET01 PASS free locked horizon default, actual settings, asymmetric two-finger translation without rotation or dolly",flush=True)


        # E2b: actual touch strokes, not direct geometry insertion, in the same XYZ draft.
        probe.set_viewport_size({"width":393,"height":873})
        edit_client=context.new_cdp_session(probe)
        def command(root,cmd):
            probe.locator("[data-root='"+root+"']").click()
            probe.locator("[data-command='"+cmd+"']").click()
        for direction,axis in (("front",2),("back",2),("left",0),("right",0),("top",1),("bottom",1)):
            select_projection(direction)
            probe.wait_for_function("AstralProjectionE2.status().editable && !document.getElementById('astral-3d-canvas').inert")
            assert probe.evaluate("AstralProjectionE2.setDepth(.75)")
            prior=probe.evaluate("JSON.parse(localStorage.getItem('astral.3d.draft.02cl.v1')).strokes")
            command("edit","edit.line")
            probe.wait_for_function("AstralActorUiCamera01.status().drawAllowed && AstralBoard3D.getStatus().shapeTool==='line'")
            p=straight_gesture(probe);x,y=p["x"],p["y"]
            start=probe.evaluate("([x,y])=>AstralProjectionE2.unproject(x,y)",[x,y])
            finish=probe.evaluate("([x,y])=>AstralProjectionE2.unproject(x,y)",[x+70,y])
            touch(edit_client,"touchStart",(x,y))
            touch(edit_client,"touchMove",(x+35,y))
            touch(edit_client,"touchMove",(x+70,y))
            touch(edit_client,"touchEnd")
            probe.wait_for_function("n=>AstralBoard3D.getStatus().strokes===n",arg=len(prior)+1)
            saved=probe.evaluate("JSON.parse(localStorage.getItem('astral.3d.draft.02cl.v1')).strokes")
            line=saved[-1]["points"]
            assert len(line)==2 and all(abs(q[axis]-.75)<1e-5 for q in line),(direction,line)
            same_point(line[0],start)
            same_point(line[1],finish)
            probe.locator("#menu-core01-done").click()
            command("edit","edit.undo")
            probe.wait_for_function("n=>AstralBoard3D.getStatus().strokes===n",arg=len(prior))
            command("edit","edit.redo")
            probe.wait_for_function("n=>AstralBoard3D.getStatus().strokes===n",arg=len(prior)+1)
            assert probe.evaluate("JSON.parse(localStorage.getItem('astral.3d.draft.02cl.v1')).strokes")[-1]["points"]==line
            command("edit","edit.undo")
            probe.wait_for_function("n=>AstralBoard3D.getStatus().strokes===n",arg=len(prior))
        select_projection("3d")
        probe.wait_for_function("!AstralProjectionE2.status().active")
        assert probe.evaluate("AstralAnimationBridge.entities()")==dice
        print("MENU-CORE02E2b PASS six real orthographic touch strokes, absolute XYZ depth, shared undo/redo, restored 3D",flush=True)
        # E2c: select/magnet/transform/erase one actual freehand stroke;
        # use existing native commands, not a second editor or direct insertion.
        for width,height,direction,axis in ((393,873,"front",2),(873,393,"top",1)):
            probe.set_viewport_size({"width":width,"height":height})
            select_projection(direction)
            probe.wait_for_function("AstralProjectionE2.status().editable && !document.getElementById('astral-3d-canvas').inert")
            command("camera","camera.views")
            depth=probe.locator("#astral-e2-depth")
            depth.wait_for(state="visible")
            depth.fill("0.85")
            depth.press("Tab")
            probe.wait_for_function("AstralProjectionE2.status().depth===.85")
            probe.get_by_role("button",name="Sulje valikko",exact=True).click()
            probe.wait_for_function("document.getElementById('astral-architect-panel-d14n').hidden")
            initial=probe.evaluate("JSON.parse(localStorage.getItem('astral.3d.draft.02cl.v1')).strokes.map(s=>s.points)")
            command("edit","edit.free")
            probe.wait_for_function("AstralActorUiCamera01.status().drawAllowed && AstralBoard3D.getStatus().shapeTool==='free'")
            # Locate an unobstructed area away from all projected die geometry.
            spot=probe.wait_for_function("""() => {
              const c=document.getElementById('astral-3d-canvas'),r=c.getBoundingClientRect();
              const pts=JSON.parse(localStorage.getItem('astral.3d.draft.02cl.v1')).strokes.flatMap(s=>s.points).map(p=>AstralProjectionE2.project(p));
              const minX=Math.min(...pts.map(p=>p.x)),maxX=Math.max(...pts.map(p=>p.x)),minY=Math.min(...pts.map(p=>p.y)),maxY=Math.max(...pts.map(p=>p.y));
              for(let y=r.top+35;y<r.bottom-65;y+=12)for(let x=r.left+35;x<r.right-110;x+=12){
                if(!(y<minY-40||y>maxY+40||x+70<minX-40||x>maxX+40))continue;
                if([0,20,40,60,70].every(dx=>[0,12,25].every(dy=>document.elementFromPoint(x+dx,y+dy)===c)))return {x,y};
              }
              return false;
            }""",timeout=5000).json_value()
            x,y=spot["x"],spot["y"]
            touch(edit_client,"touchStart",(x,y))
            touch(edit_client,"touchMove",(x+25,y+12))
            touch(edit_client,"touchMove",(x+50,y+25))
            touch(edit_client,"touchMove",(x+70,y+25))
            touch(edit_client,"touchEnd")
            probe.wait_for_function("n=>AstralBoard3D.getStatus().strokes===n+1",arg=len(initial))
            points=probe.evaluate("JSON.parse(localStorage.getItem('astral.3d.draft.02cl.v1')).strokes.at(-1).points")
            assert len(points)>=3 and all(abs(q[axis]-.85)<1e-5 for q in points),points
            probe.locator("#menu-core01-done").click()
            command("edit","edit.magnet")
            probe.wait_for_function("AstralChalkboardB13A.state().selecting && !document.getElementById('astral-3d-canvas').inert")
            # Actual endpoint touch; all die geometry is more than one magnet radius away.
            touch(edit_client,"touchStart",(x,y))
            touch(edit_client,"touchEnd")
            probe.wait_for_function("!AstralChalkboardB13A.state().selecting && AstralChalkboardB13A.state().point?.length===3")
            same_point(probe.evaluate("AstralChalkboardB13A.state().point"),points[0])
            assert probe.evaluate("JSON.parse(localStorage.getItem('astral.3d.draft.02cl.v1')).strokes.map(s=>s.points)")==initial+[points]
            command("edit","edit.select")
            probe.wait_for_function("AstralK055PSelection.status().armed && !document.getElementById('astral-3d-canvas').inert")
            touch(edit_client,"touchStart",(x,y))
            touch(edit_client,"touchEnd")
            group=probe.locator("#astral-group-dialog")
            group.wait_for(state="visible")
            assert probe.evaluate("AstralK055PSelection.status().selectedObject")==len(initial)
            group.get_by_role("button",name="Sulje",exact=True).first.click()
            probe.wait_for_function("AstralMenuCore01.status().uiOwner==='canvas'")
            command("edit","edit.transform")
            group.wait_for(state="visible")
            probe.locator("#k055n-dx").fill("0.2")
            probe.locator("#k055n-dy").fill("0")
            probe.locator("#k055n-dz").fill("0")
            probe.locator("#k055n-preview").click()
            probe.wait_for_function("AstralK055NScene.status().active")
            assert probe.evaluate("JSON.parse(localStorage.getItem('astral.3d.draft.02cl.v1')).strokes.at(-1).points")==points
            probe.locator("#k055n-apply").click()
            probe.wait_for_function("!AstralK055NScene.status().active")
            moved=probe.evaluate("JSON.parse(localStorage.getItem('astral.3d.draft.02cl.v1')).strokes.at(-1).points")
            for old,new in zip(points,moved):
                same_point(new,[old[0]+.2,old[1],old[2]])
            group.get_by_role("button",name="Sulje",exact=True).first.click()
            probe.wait_for_function("AstralMenuCore01.status().uiOwner==='canvas'")
            select_projection("3d")
            probe.wait_for_function("!AstralProjectionE2.status().active")
            assert probe.evaluate("JSON.parse(localStorage.getItem('astral.3d.draft.02cl.v1')).strokes.at(-1).points")==moved
            command("edit","edit.undo")
            assert probe.evaluate("JSON.parse(localStorage.getItem('astral.3d.draft.02cl.v1')).strokes.at(-1).points")==points
            command("edit","edit.redo")
            assert probe.evaluate("JSON.parse(localStorage.getItem('astral.3d.draft.02cl.v1')).strokes.at(-1).points")==moved
            command("edit","edit.undo")
            select_projection(direction)
            command("edit","edit.erase")
            probe.wait_for_function("AstralActorUiCamera01.status().drawAllowed && AstralBoard3D.getStatus().shapeTool==='erase'")
            # Keep the original endpoint requirement. Resolve the current projection
            # after layout settles and diagnose any remaining pointer owner.
            probe.evaluate("()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))")
            print("E2c ERASE HIT "+json.dumps(probe.evaluate("""q=>{
              const p=AstralProjectionE2.project(q),el=document.elementFromPoint(p.x,p.y),r=document.getElementById('astral-3d-canvas').getBoundingClientRect();
              return {p,hit:el?{id:el.id,cls:el.className,tag:el.tagName,pointer:getComputedStyle(el).pointerEvents}:null,
                rect:[r.left,r.top,r.right,r.bottom],projection:AstralProjectionE2.status(),input:AstralActorUiCamera01.status(),owner:AstralMenuCore01.status().uiOwner};
            }""",points[0])),flush=True)
            target=probe.wait_for_function("""q=>{
              const p=AstralProjectionE2.project(q);
              return p&&document.elementFromPoint(p.x,p.y)===document.getElementById('astral-3d-canvas')?p:false;
            }""",arg=points[0],timeout=5000).json_value()
            touch(edit_client,"touchStart",(target["x"],target["y"]))
            touch(edit_client,"touchEnd")
            probe.wait_for_function("n=>AstralBoard3D.getStatus().strokes===n",arg=len(initial))
            probe.locator("#menu-core01-done").click()
            assert probe.evaluate("JSON.parse(localStorage.getItem('astral.3d.draft.02cl.v1')).strokes.map(s=>s.points)")==initial
            command("edit","edit.undo")
            assert probe.evaluate("JSON.parse(localStorage.getItem('astral.3d.draft.02cl.v1')).strokes.at(-1).points")==points
            command("edit","edit.redo")
            probe.wait_for_function("n=>AstralBoard3D.getStatus().strokes===n",arg=len(initial))
            select_projection("3d")
            assert probe.evaluate("AstralAnimationBridge.entities()")==dice
        print("MENU-CORE02E2c PASS real freehand, magnet, selection, transform, cross-view undo/redo, erasure, portrait and landscape",flush=True)
        probe.set_viewport_size({"width":393,"height":873})
        probe.locator("#menu-core02-right").click()
        probe.locator("[data-command='presets.library']").click()
        probe.locator("#astral-preset-open").click()
        probe.wait_for_function("!document.getElementById('astral-preset-dialog').open && AstralAnimator.scene().playing && AstralAnimator.scene().time>0.15")
        assert probe.evaluate("AstralBoard3D.getStatus().strokes")==25
        assert probe.evaluate("AstralMenuCore02Skin.status().active && !AstralPresentationD16D.status().presenting")
        probe.locator("#astral-anim-stop").click()
        probe.locator("[data-root='animate']").click()
        probe.locator("[data-command='animate.workspace']").click()
        probe.wait_for_function("!AstralAnimator.scene().enabled")
        probe.locator("#menu-core02-right").click()
        probe.locator("[data-command='presets.library']").click()
        probe.locator("#astral-preset-back").click()
        probe.wait_for_url(source_url)
        probe.wait_for_function("window.AstralMenuCore02Skin?.status().active && window.AstralBoard3D?.getStatus().loaded")
        assert probe.evaluate("AstralProjectLibraryD16ZK.working()")==source_identity
        assert probe.evaluate("localStorage.getItem('astral.3d.draft.02cl.v1')")==source_draft
        print("TEST-DICE01b PASS saved native XYZ working copy, single N3 group, reload, repeat and safe return",flush=True)


        # DICE-DUAL01: compose COPIES of the two independently saved projects.
        # This is a separate QA packet, not a shortcut for the native creation
        # test. No source project or reference fixture is changed.
        dual=json.loads(json.dumps(native_packet))
        dual["name"]="Noppalauta – kaksi noppaa"
        draft_key="astral.3d.draft.02cl.v1"
        scene_key="astral.animation.scene.d05a.v1"
        nd=json.loads(dual["state"][draft_key])
        ns=json.loads(dual["state"][scene_key])
        rd=json.loads(reference_packet["state"][draft_key])
        rs=json.loads(reference_packet["state"][scene_key])
        assert len(nd["strokes"])==42 and len(rd["strokes"])==25
        assert len(ns["entries"])==len(rs["entries"])==1
        assert ns["entries"][0]["id"]!=rs["entries"][0]["id"]
        assert {r["id"] for r in ns["routes"]}.isdisjoint(r["id"] for r in rs["routes"])
        for st in nd["strokes"]:
            st["actorName"]="Testinoppa"
        for st in rd["strokes"]:
            st["actorName"]="Vertailunoppa"
            st["points"]=[[p[0],p[1],p[2]-3.2] for p in st["points"]]
        for r in rs["routes"]:
            for point in r["points"]:
                point["xyz"][2]-=3.2
        rs["entries"][0]["routeSeconds"]=9
        nd["strokes"].extend(rd["strokes"])
        ns["entries"].extend(rs["entries"])
        ns["routes"].extend(rs["routes"])
        dual["state"][draft_key]=json.dumps(nd,separators=(",",":"))
        dual["state"][scene_key]=json.dumps(ns,separators=(",",":"))
        # Import using the normal project library; then open and export it
        # exactly as the user would. The current parent stays recoverable.
        probe.locator("#menu-core02-title").click()
        with probe.expect_file_chooser() as chooser:
            probe.locator("[data-command='project.import']").click()
        chooser.value.set_files({"name":"noppalauta-kaksi-noppaa.json","mimeType":"application/json","buffer":json.dumps(dual).encode("utf-8")})
        dual_id=wait_saved_project(dual["name"])
        dual_row=project_row(dual_id)
        with probe.expect_download() as downloaded:
            dual_row.get_by_role("button",name="JSON",exact=True).click()
        downloaded.value.save_as(artifact_dir/"noppalauta-kaksi-noppaa.json")
        with probe.expect_navigation():
            dual_row.get_by_role("button",name="Avaa",exact=True).click()
        probe.wait_for_function("window.AstralProjectLibraryD16ZK?.working()?.name==='Noppalauta – kaksi noppaa' && window.AstralBoard3D?.getStatus()?.loaded && window.AstralAnimator?.scene()?.entries?.length===2")
        # The dual board is a preview-only opt-in in the ordinary isolated editor.
        # The original dice preset and user projects have no new terrain by default.
        probe.goto(source_url+"&diceBoard=1")
        probe.wait_for_function("window.AstralProjectLibraryD16ZK?.working()?.name==='Noppalauta – kaksi noppaa' && window.AstralBoard3D?.getStatus()?.loaded && window.AstralMenuCore02Skin?.status()?.active && window.AstralDiceTerrain01?.status()?.faces?.length===64")
        terrain=probe.evaluate("AstralDiceTerrain01.status()")
        assert terrain["active"] and terrain["dual"] and len(terrain["faces"])==64
        assert sum(1 for f in terrain["faces"] if f["c"][0]>.5)==32
        vertices=[p for f in terrain["faces"] for p in f["v"]]
        for r in ns["routes"]:
            for point in r["points"]:
                for k in (0,2):
                    assert min(v[k] for v in vertices)<=point["xyz"][k]<=max(v[k] for v in vertices),(r["id"],point)
        actors=probe.evaluate("AstralAnimationBridge.entities()")
        assert {a["id"]:a["count"] for a in actors}=={"group:"+gid:42,actor_id:25},actors
        assert probe.evaluate("AstralBoard3D.getStatus().strokes")==67
        assert probe.evaluate("AstralAnimator.scene().timeline.sections.reduce((n,s)=>n+s.duration,0)")==30
        for viewport in ({"width":393,"height":873},{"width":873,"height":393}):
            probe.set_viewport_size(viewport)
            probe.locator("[data-root='animate']").click()
            probe.locator("[data-command='animate.tracks']").click()
            probe.wait_for_function("AstralAnimator.scene().enabled && AstralAnimator.scene().mode==='tracks'")
            for time in (0,9,12,21,30):
                probe.locator("#astral-anim-time").fill(str(time))
                probe.wait_for_function("t=>Math.abs(AstralAnimator.scene().time-t)<1e-6",arg=time)
                native_center=probe.evaluate("id=>AstralAnimationBridge.partCenters(id)[0].point","group:"+gid)
                ref_center=probe.evaluate("id=>AstralAnimationBridge.partCenters(id).find(p=>p.name==='dice-body').point",actor_id)
                assert math.dist(native_center,ref_center)>.65,(time,native_center,ref_center)
                if time in (0,12,30):
                    authored_route=next(r for r in ns["routes"] if r["id"]==rid)
                    want=authored_route["points"][0 if time==0 else -1]["xyz"]
                    native_same_point(native_center,[want[k]+edge_center[k]-pivot[k] for k in range(3)])
                if time in (0,9,12,30):
                    want=rs["routes"][0]["points"][0 if time==0 else -1]["xyz"]
                    native_same_point(ref_center,want)
            probe.locator("#astral-anim-stop").click()
            probe.locator("[data-root='animate']").click()
            probe.locator("[data-command='animate.workspace']").click()
            probe.wait_for_function("!AstralAnimator.scene().enabled")
        # Both independent groups must be reachable through the SAME mini
        # viewport, using actual controls and actual XYZ magnet endpoints.
        probe.set_viewport_size({"width":393,"height":873})
        probe.wait_for_function("window.AstralMiniView01 && AstralMenuCore01.status().uiOwner==='canvas'")
        dual_geometry=probe.evaluate("JSON.parse(localStorage.getItem('astral.3d.draft.02cl.v1')).strokes")
        original_canvas=probe.evaluate("()=>{window.__dualCanvas=document.getElementById('astral-3d-canvas');return document.querySelectorAll('canvas').length}")
        rabbit_hit=probe.evaluate("""()=>{const b=document.getElementById('rabbit'),r=b.getBoundingClientRect();for(const u of [.2,.8,.1,.9])for(const v of [.5,.25,.75]){const x=r.left+u*r.width,y=r.top+v*r.height;if(document.elementFromPoint(x,y)===b)return {x,y};}return null;}""")
        assert rabbit_hit
        probe.mouse.click(rabbit_hit["x"],rabbit_hit["y"])
        probe.wait_for_function("AstralMiniView01.status().visible && AstralMiniView01.status().rendered>0")
        probe.locator("#astral-mini-directions").click()
        probe.locator("[data-mini-direction='top']").click()
        probe.wait_for_function("AstralMiniView01.status().direction==='top'")
        for name,group_id in (("A",gid),("B",actor_id.removeprefix("group:"))):
            model_points=[q for st in dual_geometry if st["_n3"]==group_id for q in (st["points"][0],st["points"][-1])]
            assert model_points
            probe.locator("#astral-mini-anchor-"+name).click()
            probe.wait_for_function("n=>AstralChalkboardB13C.state().selecting===n",arg=name)
            target=probe.evaluate("""pts=>{const surface=document.getElementById('astral-mini-surface');for(const q of pts){const p=AstralMiniView01.project(q);if(p&&Number.isFinite(p.x)&&Number.isFinite(p.y)&&document.elementFromPoint(p.x,p.y)===surface)return p;}return null;}""",model_points)
            assert target,(name,group_id)
            probe.mouse.click(target["x"],target["y"])
            if probe.locator("[data-mini-candidate]").count():
                probe.locator("[data-mini-candidate]").first.click()
            probe.wait_for_function("n=>AstralChalkboardB13C.state()[n]?.locked",arg=name)
            point=probe.evaluate("n=>AstralChalkboardB13C.state()[n].point",name)
            assert min(q[2] for q in model_points)-.02<=point[2]<=max(q[2] for q in model_points)+.02,(name,group_id,point)
        assert probe.evaluate("AstralChalkboardB13C.state().ready")
        anchors_before=probe.evaluate("()=>{const s=AstralChalkboardB13C.state();return [s.A,s.B]}")
        probe.locator("#astral-mini-swap").click()
        probe.wait_for_function("AstralProjectionE2.status().active && AstralMiniView01.status().mode==='3d'")
        assert probe.evaluate("()=>{const s=AstralChalkboardB13C.state();return [s.A,s.B]}")==anchors_before
        probe.locator("#astral-mini-swap").click()
        probe.wait_for_function("!AstralProjectionE2.status().active && AstralMiniView01.status().mode==='2d'")
        assert probe.evaluate("document.getElementById('astral-3d-canvas')===window.__dualCanvas && !document.querySelector('#astral-mini-view01 canvas')")
        assert probe.evaluate("document.querySelectorAll('canvas').length")==original_canvas
        probe.locator("#astral-mini-close").click()
        probe.wait_for_function("!AstralMiniView01.status().visible")
        after_geometry=probe.evaluate("JSON.parse(localStorage.getItem('astral.3d.draft.02cl.v1')).strokes")
        # A/B intentionally persists native UID, vertex lock and canonical
        # snap metadata. Every other field (points, faces, group, color,
        # width, etc.) must remain EXACTLY identical.
        snap_metadata={"_b13cUID","_b13c6","_b13c7"}
        def geometric_fields(st):
            return {k:v for k,v in st.items() if k not in snap_metadata}
        assert len(after_geometry)==len(dual_geometry)==67
        for index,(before,after) in enumerate(zip(dual_geometry,after_geometry)):
            assert geometric_fields(before)==geometric_fields(after),("unexpected geometry change",index,[k for k in set(before)|set(after) if k not in snap_metadata and before.get(k)!=after.get(k)])
            if before.get("_b13cUID"):
                assert after.get("_b13cUID")==before["_b13cUID"]
            for field,locks in (("_b13c6","unlocked"),("_b13c7","unlockedRoles")):
                assert after.get(field,{}).get(locks,[])==before.get(field,{}).get(locks,[])
        for selected,group_id in zip(anchors_before,(gid,actor_id.removeprefix("group:"))):
            sources=[s for s in after_geometry if s.get("_b13cUID")==selected["uid"]]
            assert len(sources)==1 and sources[0]["_n3"]==group_id,(selected,group_id)
        assert probe.evaluate("AstralAnimator.scene().entries.map(e=>({id:e.id,routeId:e.routeId,poseKeys:e.poseKeys}))")==[{k:e[k] for k in ("id","routeId","poseKeys")} for e in ns["entries"]]

        print("DICE-DUAL02 PASS 64 widened matte native checkerboard cells, both routes covered, actual A/B anchors on separate dice, shared projection swap and canvas",flush=True)
        saved_native=probe.evaluate("async id=>await AstralProjectLibraryD16ZK.get(id)",native_doc_id)
        assert {k:v for k,v in saved_native.items() if k!="id"}==native_packet
        restored=probe.evaluate("async id=>await AstralProjectLibraryD16ZK.open(id,true)",source_identity["id"])
        assert restored["ok"],restored
        probe.goto(source_url)
        probe.wait_for_function("window.AstralProjectLibraryD16ZK?.working()?.name==='testi1' && window.AstralBoard3D?.getStatus()?.loaded")
        assert probe.evaluate("localStorage.getItem('astral.3d.draft.02cl.v1')")==source_draft
        probe.set_viewport_size({"width":393,"height":873})
        print("DICE-DUAL01 PASS 67 parts, two independent groups/routes/pose tracks, one 30s clock, 9s and 12s routes, portrait/landscape, separate exported project, originals preserved",flush=True)
        # DICE-DUAL-PRESET01: choose the actual new visible preset and start
        # it in the isolated context without importing files on the phone.
        probe.locator("#menu-core02-right").click()
        probe.locator("[data-command='presets.library']").click()
        probe.locator("[data-preset='dice-dual']").click()
        action=probe.locator("#astral-preset-open")
        action.click()
        try:
            probe.wait_for_function("window.AstralPresetWorkspace?.status()?.preset==='dice-dual' && window.AstralBoard3D?.getStatus()?.strokes===67 && window.AstralAnimator?.scene()?.playing && AstralAnimator.scene().time>.15 && !new URLSearchParams(location.search).has('diceLaunch')")
        except Exception:
            print("DICE-DUAL-PRESET01 launch diagnostics "+json.dumps(probe.evaluate("""()=>({url:location.href,preset:window.AstralPresetWorkspace?.status?.(),board:window.AstralBoard3D?.getStatus?.(),message:document.getElementById('astral-preset-status')?.textContent,dialog:document.getElementById('astral-preset-dialog')?.open,scene:window.AstralAnimator?.scene?.(),routes:window.AstralRoutesD07a?.list?.(),entities:window.AstralAnimationBridge?.entities?.()})"""),ensure_ascii=False),flush=True)
            raise
        assert probe.evaluate("AstralRoutesD07a.list().length===2 && AstralAnimator.scene().entries.every(e=>AstralRoutesD07a.get(e.routeId)?.ownerId===e.id)")
        assert probe.evaluate("AstralAnimationBridge.entities().map(e=>e.count).sort((a,b)=>a-b)")==[25,42]
        assert probe.evaluate("AstralDiceTerrain01.status().dual && AstralDiceTerrain01.status().faces.length===64")
        assert probe.evaluate("AstralAnimator.scene().entries.length===2 && AstralAnimator.scene().timeline.sections.reduce((n,s)=>n+s.duration,0)===30")
        # CAMERA-PERF01: same real dual preset, actual touches, four cases.
        # Absolute timings are diagnostic (runner/GPU not physical phone).
        # Require camera movement and real measurements, not a fabricated FPS target.
        probe.locator("#astral-anim-stop").click()
        perf_client=isolated.new_cdp_session(probe)
        for playing,aux in ((False,False),(False,True),(True,False),(True,True)):
            if probe.evaluate("AstralAnimator.scene().playing")!=playing:
                probe.locator("#astral-anim-play").click()
            probe.wait_for_function("v=>AstralAnimator.scene().playing===v",arg=playing)
            if probe.evaluate("AstralMiniView01.status().open")!=aux:
                probe.locator("#rabbit").click()
            probe.wait_for_function("v=>AstralMiniView01.status().visible===v",arg=aux)
            probe.wait_for_function("AstralFreeCam01.status().ready")
            pos=straight_gesture(probe)
            x,y=pos["x"],pos["y"]
            before=probe.evaluate("AstralFreeCam01.status()")
            clock_before=probe.evaluate("AstralAnimator.scene().time")
            probe.evaluate("AstralCameraPerf01.begin()")
            touch(perf_client,"touchStart",(x,y))
            for k in range(1,7):
                touch(perf_client,"touchMove",(x+k*9,y))
                probe.wait_for_timeout(45)
            touch(perf_client,"touchEnd")
            probe.wait_for_timeout(230)
            data=probe.evaluate("AstralCameraPerf01.end()")
            after=probe.evaluate("AstralFreeCam01.status()")
            clock_after=probe.evaluate("AstralAnimator.scene().time")
            assert abs(after["yaw"]-before["yaw"])>.02 and abs(after["roll"])<1e-8,(before,after)
            assert data["inputs"]>=1 and data["draw"]["count"]>=1 and data["response"]["count"]>=1,data
            # The program is already warm in every case; repeated draws must not
            # repeatedly ask WebGL for identical locations.
            assert data["shaderLookups"]<=24,data
            if playing:
                assert data["build"]["count"]>=1 and clock_after>clock_before,(data,clock_before,clock_after)
            else:
                assert abs(clock_after-clock_before)<1e-7
            print("CAMERA-PERF01 MEASURE "+json.dumps({"playing":playing,"aux":aux,**data}),flush=True)
        probe.locator("#astral-mini-close").click()
        print("CAMERA-PERF01 PASS all four actual touch/animation states",flush=True)
        probe.locator("#astral-anim-stop").click()
        probe.locator("[data-root='animate']").click()
        probe.locator("[data-command='animate.workspace']").click()
        probe.wait_for_function("!AstralAnimator.scene().enabled")
        probe.locator("#menu-core02-right").click()
        probe.locator("[data-command='presets.library']").click()
        probe.locator("#astral-preset-back").click()
        probe.wait_for_url(source_url)
        probe.wait_for_function("window.AstralMenuCore01?.status().uiOwner==='canvas' && window.AstralBoard3D?.getStatus()?.loaded")
        assert probe.evaluate("AstralProjectLibraryD16ZK.working()")==source_identity
        assert probe.evaluate("localStorage.getItem('astral.3d.draft.02cl.v1')")==source_draft
        print("DICE-DUAL-PRESET01 PASS visible preset launches 67 saved parts, two actors, 30s clock, wide board and unchanged parent",flush=True)
        # C3c: enter the three separately bootstrapped native test routes
        # through the same shared menu. Check actual native startup before
        # any user drawing, and return without touching the parent project.
        identities=set()
        for preset,name in (("rabbit","Pupujen testaus"),("shark","Haiallas"),("dry","Maastokokeilu")):
            probe.set_viewport_size({"width":393,"height":873})
            probe.locator("#menu-core02-right").click()
            probe.locator("[data-command='presets.library']").click()
            probe.locator("[data-preset='"+preset+"']").click()
            probe.locator("#astral-preset-open").click()
            probe.wait_for_function("""p=>window.AstralPreviewStorageUI03b?.isolated&&window.AstralMenuCore01&&window.AstralMenuCore02Skin?.status().active&&window.AstralBoard3D?.getStatus().loaded&&window.AstralPresetWorkspace?.status()?.preset===p""",arg=preset)
            probe.wait_for_function("n=>document.getElementById('menu-core02-title')?.textContent===n",arg=name)
            meta=probe.evaluate("AstralPresetWorkspace.status()")
            assert meta["id"]!=source_identity["id"] and meta["id"] not in identities
            identities.add(meta["id"])
            assert probe.evaluate("localStorage.getItem('astral.menuCore02.activeProject.v1')") is None
            if preset=="rabbit":
                probe.wait_for_function("window.AstralRabbitTerrainMode==='dry' && AstralAnimator.scene().mode==='test'")
                added=probe.evaluate("AstralAnimator.addRabbitLoadBatch(1)")
                assert added["added"]==1,added
                probe.evaluate("AstralAnimator.exit()")
            elif preset=="dry":
                probe.wait_for_function("window.AstralTerrainD14B && AstralTerrainD14B.status().water===false && window.AstralDrySiteNative02")
            else:
                assert probe.evaluate("['uiTest','sharkTest','placeTest'].every(k=>new URLSearchParams(location.search).get(k)==='1')")
                assert probe.evaluate("!window.AstralRabbitTerrainMode")
            # Native scene exits and shared modal handoffs must release ownership.
            probe.wait_for_function("['canvas','native-tool'].includes(AstralMenuCore01.status().uiOwner)")
            probe.set_viewport_size({"width":873,"height":393})
            probe.locator("#menu-core02-right").click()
            assert probe.locator("#menu-core01-panel").is_visible()
            probe.locator("[data-command='presets.library']").click()
            assert probe.locator("#astral-preset-dialog").is_visible()
            probe.locator("#astral-preset-back").click()
            probe.wait_for_url(source_url)
            probe.wait_for_function("window.AstralMenuCore01?.status().uiOwner==='canvas' && window.AstralMenuCore02Skin?.status().active && window.AstralBoard3D?.getStatus().loaded")
            assert probe.evaluate("AstralProjectLibraryD16ZK.working()")==source_identity
            assert probe.evaluate("localStorage.getItem('astral.3d.draft.02cl.v1')")==source_draft
            print("MENU-CORE02C3c PASS "+preset+" isolated named skin and parent return",flush=True)

        # C3d: remaining named presets must actually launch through the
        # shared UI, not just carry the query flags. Preserve native engines.
        for preset,name,ready in (
            ("house","Taikurin talo","window.AstralWizardStarterD16K?.status().last?.ok && AstralWizardStarterD16K.status().rooms>=17"),
            ("circus","Sirkusesitys","window.AstralAnimator?.scene()?.entries?.some(e=>e.cityRole==='dragon'&&e.circusOrbit) && window.AstralCampfire?.config()?.enabled && window.AstralTentD08c1?.state()?.enabled"),
            ("ufo","UFO:n noutoesitys","window.AstralUfoD17A?.status().fullShow && AstralUfoD17A.status().roofLinked && AstralUfoD17A.status().parts>0"),
        ):
            probe.set_viewport_size({"width":393,"height":873})
            probe.locator("#menu-core02-right").click()
            probe.locator("[data-command='presets.library']").click()
            probe.locator("[data-preset='"+preset+"']").click()
            probe.locator("#astral-preset-open").click()
            probe.wait_for_function("""p=>window.AstralPresetScope===p&&window.AstralPreviewStorageUI03b?.isolated&&window.AstralMenuCore02Skin?.status().active&&window.AstralMenuCore01?.status().uiOwner==='canvas'&&window.AstralBoard3D?.getStatus().loaded&&window.AstralPresetWorkspace?.status()?.preset===p""",arg=preset)
            probe.wait_for_function("n=>document.getElementById('menu-core02-title')?.textContent===n",arg=name)
            meta=probe.evaluate("AstralPresetWorkspace.status()")
            assert meta["id"]!=source_identity["id"] and meta["id"] not in identities
            identities.add(meta["id"])
            probe.locator("#menu-core02-right").click()
            probe.locator("[data-command='presets.library']").click()
            assert probe.locator("#astral-preset-open").inner_text()=="Käynnistä"
            probe.locator("#astral-preset-open").click()
            try:
                probe.locator("#astral-preset-dialog").wait_for(state="hidden",timeout=60000)
                probe.wait_for_function(ready,timeout=20000)
            except PlaywrightTimeoutError:
                print("C3d launch failed "+preset+" "+json.dumps(probe.evaluate("""()=>({message:document.getElementById('astral-preset-status')?.textContent,owner:window.AstralMenuCore01?.status(),house:window.AstralWizardStarterD16K?.status(),ufo:window.AstralUfoD17A?.status(),actors:window.AstralAnimator?.scene()?.entries?.length})"""),ensure_ascii=False),flush=True)
                raise
            if preset=="circus":
                probe.evaluate("()=>{if(AstralAnimator.scene().playing)AstralAnimator.play();if(AstralPresentationD16D?.status().presenting)AstralPresentationD16D.edit();AstralAnimator.exit();}")
            elif preset=="ufo":
                probe.evaluate("AstralUfoD17A.stop(false)")
                assert not probe.evaluate("AstralUfoD17A.transportActive()")
            probe.wait_for_function("['canvas','native-tool'].includes(AstralMenuCore01.status().uiOwner) && window.AstralMenuCore02Skin?.status().active")
            probe.set_viewport_size({"width":873,"height":393})
            probe.locator("#menu-core02-right").click()
            probe.locator("[data-command='presets.library']").click()
            probe.locator("#astral-preset-back").click()
            probe.wait_for_url(source_url)
            probe.wait_for_function("window.AstralMenuCore01?.status().uiOwner==='canvas' && window.AstralMenuCore02Skin?.status().active && window.AstralBoard3D?.getStatus().loaded")
            assert probe.evaluate("AstralProjectLibraryD16ZK.working()")==source_identity
            assert probe.evaluate("localStorage.getItem('astral.3d.draft.02cl.v1')")==source_draft
            print("MENU-CORE02C3d PASS "+preset+" native launch, shared skin and safe parent return",flush=True)




        # Direct public links must start the native scene inside the same shell.
        for preset,ready in (
            ("house","window.AstralWizardStarterD16K?.status().last?.ok && AstralWizardStarterD16K.status().rooms>=17"),
            ("ufo","window.AstralUfoD17A?.status().fullShow && AstralUfoD17A.status().roofLinked && AstralUfoD17A.status().parts>0"),
        ):
            direct=isolated.new_page()
            try:
                direct.goto(ORIGIN+"/liitutaulu/?"+urlencode({"view":"3d","menuCore":"1","menuSkin":"1","astralPreset":preset,"sceneLaunch":"1","presetReturn":"/liitutaulu/?view=3d&menuCore=1&menuSkin=1"}))
                direct.wait_for_function(ready,timeout=90000)
                direct.wait_for_function("!document.getElementById('astral-preset-dialog').open && AstralMenuCore02Skin.status().active && !new URLSearchParams(location.search).has('sceneLaunch')",timeout=60000)
                assert direct.evaluate("!document.getElementById('background') && document.getElementById('menu-core01-bar').lastElementChild.id==='menu-core02-projection-toggle'")
                assert direct.evaluate("AstralPreviewStorageUI03b.isolated")
                if preset=="ufo":
                    direct.evaluate("AstralUfoD17A.stop(false)")
                print("PUBLIC-SCENE-ROUTES01 PASS direct "+preset+" native scene and unified shell",flush=True)
            finally:
                direct.close()

        # Reuse the native shark-tested placement transaction in an ordinary isolated board.
        actor_place=isolated.new_page()
        try:
            actor_place.goto(ORIGIN+"/liitutaulu/?view=3d&menuCore=1&menuSkin=1")
            actor_place.wait_for_function("window.AstralMenuCore01?.status().uiOwner==='canvas' && window.AstralMenuCore02Skin?.status().active && window.AstralBoard3D?.getStatus().loaded")
            api="AstralPlace01Native"
            initial=world_snapshot(actor_place)
            catalog=actor_place.evaluate(api+".characterCatalog()")
            assert set(x["id"] for x in catalog if x["ready"]) >= {"rabbit","assistant","magician","dragon","shark"},catalog
            # Verify that each advertised native factory actually creates a reversible preview.
            for kind in ("assistant","magician","dragon","shark"):
                assert actor_place.evaluate("kind=>AstralPlace01Native.startCharacter(kind)",kind),kind
                assert actor_place.evaluate(api+".set(0,0,'absolute',0)"),kind
                model=actor_place.evaluate(api+".characterPreview()")
                assert model and model["kind"]==kind and model["parts"]>0,model
                assert world_snapshot(actor_place)==initial
                assert actor_place.evaluate(api+".cancel()")
                assert world_snapshot(actor_place)==initial
            print("UI-WORKSPACE03g PASS five catalog factories and reversible native previews",flush=True)
            # New independent native cat; no legacy scene replacement.
            assert any(x["id"]=="cat" and x["ready"] for x in catalog),catalog
            assert actor_place.evaluate(api+".startCharacter('cat')")
            assert actor_place.evaluate(api+".set(-2,0,'absolute',0)")
            assert actor_place.evaluate(api+".characterPreview().parts")==23
            assert world_snapshot(actor_place)==initial
            assert actor_place.evaluate(api+".cancel()")
            assert world_snapshot(actor_place)==initial
            print("UI-WORKSPACE03h PASS reconstructed cat native preview and cancel",flush=True)
            assert actor_place.evaluate(api+".startCharacter('rabbit')")
            assert actor_place.evaluate(api+".set(0,0,'absolute',0)")
            assert actor_place.evaluate(api+".transform([0,45,0],0.7)")
            preview=actor_place.evaluate(api+".characterPreview()")
            assert preview and preview["parts"]>0 and abs(preview["bounds"]["min"][1])<1e-6,preview
            assert actor_place.evaluate("AstralActorUiCamera01.status().placement")
            assert world_snapshot(actor_place)==initial
            assert actor_place.evaluate(api+".cancel()")
            assert actor_place.evaluate(api+".status()") is None
            assert world_snapshot(actor_place)==initial
            placed_ids=[]
            for x in (-0.8,0.8):
                before_ids=set(actor_place.evaluate("AstralAnimationBridge.entities().map(e=>e.id)"))
                assert actor_place.evaluate(api+".startCharacter('rabbit')")
                assert actor_place.evaluate("(x)=>AstralPlace01Native.set(x,0,'absolute',0)",x)
                assert actor_place.evaluate(api+".commit()")
                assert actor_place.evaluate(api+".status()") is None
                new_ids=set(actor_place.evaluate("AstralAnimationBridge.entities().map(e=>e.id)"))-before_ids
                assert len(new_ids)==1,new_ids
                new_id=next(iter(new_ids))
                assert actor_place.evaluate("AstralAnimationBridge.selection()?.id")==new_id,"newly committed character must become the actual native selection"
                placed_ids.append(new_id)
            actors=actor_place.evaluate("""()=>AstralAnimationBridge.entities().filter(e=>e.name==='Pupu')""")
            assert len(actors)==2 and actors[0]["id"]!=actors[1]["id"],actors
            assert not actor_place.evaluate("AstralActorUiCamera01.status().placement")
            actor_place.locator("[data-root='camera']").click()
            actor_place.locator("[data-command='camera.find']").click()
            picker=actor_place.locator("#astral-viewer-drawer-d14f")
            picker.wait_for(state="visible")
            options=picker.locator("#astral-viewer-select-d14f option").evaluate_all("(xs)=>xs.map(x=>x.value)")
            assert all(a["id"] in options for a in actors),options
            assert picker.locator("#astral-viewer-select-d14f").input_value()==placed_ids[-1],"picker must retain the most recently placed character"
            # Two identically named static rabbits must remain independently focusable.
            # Exercise the actual common menu, not a direct camera or selection API.
            before_focus=world_snapshot(actor_place)
            previous_camera=actor_place.evaluate("AstralBoard3D.getStatus().camera")
            for target in placed_ids:
                picker.locator("#astral-viewer-select-d14f").select_option(target)
                picker.locator("#astral-viewer-focus-character").click()
                picker.wait_for(state="hidden")
                assert actor_place.evaluate("AstralAnimationBridge.selection()?.id")==target,target
                focused_camera=actor_place.evaluate("AstralBoard3D.getStatus().camera")
                assert focused_camera["focus"]!=previous_camera["focus"],"focus did not move to the requested character"
                assert world_snapshot(actor_place)==before_focus,"focusing must not modify the saved world"
                previous_camera=focused_camera
                actor_place.locator("[data-root='camera']").click()
                actor_place.locator("[data-command='camera.find']").click()
                picker.wait_for(state="visible")
            print("UI-WORKSPACE03e PASS automatic native selection and independent static character focus",flush=True)
            # Static actors must use actual native XYZ geometry without animation entries.
            assert not set(placed_ids).intersection(actor_place.evaluate("AstralAnimator.scene().entries.map(e=>e.id)"))
            scene_time=actor_place.evaluate("AstralAnimator.scene().time")
            positions={}
            for target in placed_ids:
                for mode,label in (("follow","Seuraa"),("eyes","Silmistä")):
                    picker.locator("#astral-viewer-select-d14f").select_option(target)
                    picker.get_by_role("button",name=label,exact=True).click()
                    picker.wait_for(state="hidden")
                    actor_place.wait_for_function(
                        """v=>{const s=AstralViewModesD14A.status();return s.mode===v.mode&&s.target===v.id&&Array.isArray(s.eye)&&s.eye.length===3&&s.eye.every(Number.isFinite)}""",
                        arg={"mode":mode,"id":target},timeout=5000)
                    view=actor_place.evaluate("AstralViewModesD14A.status()")
                    center=actor_place.evaluate("id=>AstralAnimationBridge.actorCenter(id)",target)
                    assert sum((a-b)**2 for a,b in zip(view["eye"],center))<4,view
                    native_camera=actor_place.evaluate("AstralBoard3D.getStatus().camera")
                    assert native_camera["travel"] and all(abs(a-b)<1e-5 for a,b in zip(native_camera["eye"],view["eye"])),(native_camera,view)
                    positions[(target,mode)]=view["eye"]
                    assert world_snapshot(actor_place)==before_focus
                    assert actor_place.evaluate("AstralAnimator.scene().time")==scene_time
                    actor_place.locator("[data-root='camera']").click()
                    actor_place.locator("[data-command='camera.find']").click()
                    picker.wait_for(state="visible")
                assert sum((a-b)**2 for a,b in zip(positions[(target,"follow")],positions[(target,"eyes")]))>.01
            for mode in ("follow","eyes"):
                assert sum((a-b)**2 for a,b in zip(positions[(placed_ids[0],mode)],positions[(placed_ids[1],mode)]))>.25
            picker.get_by_role("button",name="Vapaa",exact=True).click()
            picker.wait_for(state="hidden")
            assert actor_place.evaluate("AstralViewModesD14A.status().mode")=="free"
            assert world_snapshot(actor_place)==before_focus
            assert actor_place.evaluate("AstralAnimator.scene().time")==scene_time
            actor_place.locator("[data-root='camera']").click()
            actor_place.locator("[data-command='camera.find']").click()
            picker.wait_for(state="visible")
            print("UI-WORKSPACE03f PASS distinct static actor follow and eye camera, free mode and unchanged world/clock",flush=True)
            picker.locator("#astral-viewer-add-character").click()
            picker.locator("[data-character-kind='rabbit']").click()
            actor_place.locator("#menu-core02-character-placement").wait_for(state="visible")
            assert not picker.is_visible()
            assert not actor_place.locator("[data-root='camera']").is_visible()
            assert actor_place.evaluate("""()=>{const bar=document.getElementById('menu-core01-bar');return [...bar.children].filter(e=>e.getClientRects().length&&getComputedStyle(e).display!=='none').map(e=>e.id).join('')==='menu-core02-character-placement'}"""),"ordinary dock controls must not remain beside placement row"
            assert actor_place.evaluate(api+".characterStatus()") is not None
            before_cancel=world_snapshot(actor_place)
            actor_place.locator("#menu-core02-place-x").fill("0.3")
            actor_place.locator("#menu-core02-place-x").press("Tab")
            assert abs(actor_place.evaluate(api+".characterStatus().x")-0.3)<1e-6
            rotation_before=actor_place.evaluate(api+".characterPreview().bounds")
            for field,value in (("angleX",30),("angle",45),("angleZ",-25)):
                control=actor_place.locator("#menu-core02-place-"+field)
                control.fill(str(value))
                control.press("Tab")
            assert actor_place.evaluate(api+".characterStatus().angles")==[30,45,-25]
            rotated=actor_place.evaluate(api+".characterPreview()")
            assert rotated and rotated["bounds"]!=rotation_before,rotated
            assert world_snapshot(actor_place)==before_cancel
            assert actor_place.evaluate("""()=>{const r=document.getElementById('menu-core02-character-placement');return getComputedStyle(r).flexWrap==='nowrap'&&r.scrollWidth>=r.clientWidth}""")
            actor_place.locator("#menu-core02-place-cancel").click()
            print("UI-WORKSPACE03g PASS actual XYZ rotation controls, preview and cancel",flush=True)
            assert world_snapshot(actor_place)==before_cancel
            assert not actor_place.locator("#menu-core02-character-placement").is_visible()
            assert actor_place.locator("[data-root='camera']").is_visible()
            print("UI-WORKSPACE03c PASS common picker lists static actors, add opens same native placement, controls and cancel",flush=True)
            # Overlapping a committed actor must not create another group or change its draft.
            before_overlap=world_snapshot(actor_place)
            assert actor_place.evaluate(api+".startCharacter('rabbit')")
            assert actor_place.evaluate(api+".set(-0.8,0,'absolute',0)")
            assert actor_place.evaluate(api+".characterPreview().overlap")
            assert not actor_place.evaluate(api+".commit()")
            assert world_snapshot(actor_place)==before_overlap
            actor_place.evaluate(api+".cancel()")
            assert actor_place.evaluate(api+".startCharacter('shark')")
            assert actor_place.evaluate(api+".set(0,2,'ground',0)")
            ground=actor_place.evaluate(api+".characterPreview()")
            assert ground and ground["parts"]==14 and abs(ground["clearance"])<1e-6 and not ground["overlap"],ground
            assert actor_place.evaluate(api+".commit()")
            assert len(actor_place.evaluate("AstralAnimationBridge.entities().filter(e=>e.name==='Hai')"))==1
            # Open through common catalog, test actual native pointer tap at a visible
            # intersection on the absolute Y plane. No API invocation of pick().
            actor_place.locator("[data-root='camera']").click()
            actor_place.locator("[data-command='camera.free']").click()
            actor_place.wait_for_function("AstralFreeCam01.status().ready")
            actor_place.locator("[data-root='camera']").click()
            actor_place.locator("[data-command='camera.find']").click()
            picker.locator("#astral-viewer-add-character").click()
            picker.locator("[data-character-kind='rabbit']").click()
            actor_place.locator("#menu-core02-character-placement").wait_for(state="visible")
            actor_place.locator("#menu-core02-place-mode").select_option("absolute")
            actor_place.wait_for_function("AstralFreeCam01.status().ready")
            point=actor_place.evaluate("""()=>{const c=document.getElementById('astral-3d-canvas'),r=c.getBoundingClientRect(),s=AstralPlace01Native.characterStatus();for(let iy=2;iy<=8;iy++)for(let ix=2;ix<=8;ix++){const x=Math.round(r.left+r.width*ix/10),y=Math.round(r.top+r.height*iy/10);if(document.elementFromPoint(x,y)!==c)continue;const ray=AstralFreeCam01.ray(x,y),t=-ray.eye[1]/ray.dir[1];if(!Number.isFinite(t)||t<=0)continue;const q=ray.eye.map((v,k)=>v+t*ray.dir[k]);if(Math.abs(q[0])<4&&Math.abs(q[2])<4&&Math.hypot(q[0]-s.x,q[2]-s.z)>.15)return {x,y,q};}return null;}""")
            assert point,"no visible placement plane intersection"
            before_touch=world_snapshot(actor_place)
            actor_place.touchscreen.tap(point["x"],point["y"])
            actor_place.wait_for_function("q=>{const s=AstralPlace01Native.characterStatus();return s.result&&Math.hypot(s.x-q[0],s.z-q[2])<.05;}",arg=point["q"],timeout=5000)
            assert world_snapshot(actor_place)==before_touch
            actor_place.locator("#menu-core02-place-cancel").click()
            assert world_snapshot(actor_place)==before_touch
            print("UI-WORKSPACE03d PASS overlap rejection, native shark ground contact, actual touch placement and cancel",flush=True)
            print("UI-WORKSPACE03b PASS native preview/cancel, two independently committed rabbit groups, original editor",flush=True)
            # Commit two cats with distinct groups and preserve the existing scene.
            before_cat=world_snapshot(actor_place)
            cat_ids=[]
            for x in (-3,3):
                assert actor_place.evaluate(api+".startCharacter('cat')")
                assert actor_place.evaluate("x=>AstralPlace01Native.set(x,0,'absolute',0)",x)
                assert actor_place.evaluate(api+".commit()")
                selected=actor_place.evaluate("AstralAnimationBridge.selection()")
                assert selected["count"]==23,selected
                cat_ids.append(selected["id"])
            assert len(set(cat_ids))==2
            cat_parts=actor_place.evaluate("ids=>ids.flatMap(id=>AstralAnimationBridge.actorParts(id).map(p=>p.sourceId))",cat_ids)
            assert len(cat_parts)==46 and len(set(cat_parts))==46,cat_parts
            for cid in cat_ids:
                assert actor_place.evaluate("id=>AstralAnimationBridge.selectActor(id)&&AstralAnimationBridge.selection()?.id===id",cid),cid
            assert world_snapshot(actor_place)["strokes"]==before_cat["strokes"]+46
            assert actor_place.evaluate("ids=>ids.every(id=>AstralAnimationBridge.resolve(id)?.count===23)",cat_ids)
            print("UI-WORKSPACE03h PASS two independent committed cats",flush=True)
            # Exercise the actual resolver with all 298 original UFO parts in one group.
            large=actor_place.evaluate("""()=>{
                const original=window.AstralDragonParts, made=AstralUfoD17A.makeParts(), group='n3-capacity-test-'+crypto.randomUUID();
                const parts=made.list.map((p,i)=>({...p,_n3:group,sourceId:group+'-'+i,actorName:'Capacity test'}));
                try{window.AstralDragonParts=()=>parts;if(!window.astralInsertDragon())return null;}
                finally{window.AstralDragonParts=original;}
                const id='group:'+group,actor=AstralAnimationBridge.resolve(id);
                return {count:parts.length,resolved:actor?.count,selected:AstralAnimationBridge.selectActor(id),selection:AstralAnimationBridge.selection()?.id,id};
            }""")
            assert large and large["count"]>=298 and large["resolved"]==large["count"] and large["selected"] and large["selection"]==large["id"],large
            print("UI-WORKSPACE03h PASS complete original UFO geometry as one selectable capacity-test group",flush=True)
        finally:
            actor_place.close()

        exercise_maintenance_identity(isolated)
        exercise_canonical_maintenance_route(isolated)
        assert not errors,errors
        print("MENU-CORE02A5 PASS six real editor viewport sizes; same native canvas, frame outside hits, unchanged world",flush=True)
    finally:
        isolated.close()


def exercise_pilot(page, context, draw, asset):
    guard_failed=False
    page.goto(ORIGIN+"/liitutaulu/?view=3d&menuCore=1")
    try:
        page.wait_for_function("window.AstralMenuCore01 && window.AstralPreviewStorageUI03b?.isolated && window.AstralBoard3D?.getStatus().loaded && AstralBoard3D.getStatus().active")
    except PlaywrightTimeoutError:
        print("MENU-CORE01D startup "+json.dumps(page.evaluate("""() => ({
            url: location.href, ready: document.readyState,
            pilot: window.AstralMenuCorePilot ?? null,
            isolated: !!window.AstralPreviewStorageUI03b?.isolated,
            policy: !!window.AstralQuickPolicyUI02a?.menuTransition,
            menu: !!window.AstralMenuCore01, bar: !!document.getElementById('menu-core01-bar'),
            board: window.AstralBoard3D?.getStatus?.() || null,
            body: document.body.id,
            scripts: [...document.scripts].filter(s=>/ui01c|ui02a-policy/.test(s.src)).map(s=>s.src)
        })""")),flush=True)
        raise
    page.wait_for_function("!document.querySelector('[data-root=camera]').disabled")
    # Wait for the real legacy initializer, not an arbitrary sleep or a
    # changed baseline that would hide automatic scene insertion.
    page.wait_for_function("window.AstralHouseAttachmentsD16C?.status?.().lastBoot")
    boot=page.evaluate("AstralHouseAttachmentsD16C.status().lastBoot")
    assert boot=={"ok":False,"reason":"explicit-preset-required"},boot
    before=page.evaluate(STATE)
    assert before["board"]["strokes"]==0 and before["board"]["undoCount"]==0,before["board"]
    assert page.evaluate("AstralAnimator.scene().entries.length")==0
    print("MENU-CORE01E empty workspace startup PASS "+json.dumps(boot),flush=True)
    page.evaluate(OWN_INSTALL)
    ownership_snapshot(page,"startup")
    assert page.locator("#menu-core01-bar button[data-root]").count()==6
    page.wait_for_function("!document.querySelector('[data-root=models]').disabled && !document.querySelector('[data-root=animate]').disabled")
    assert not page.locator("#menu-core01-panel").is_visible()
    # The pilot has reserved layout space; it is not painted over the stage.
    assert page.evaluate("document.getElementById('stage').getBoundingClientRect().bottom <= document.getElementById('menu-core01-status').getBoundingClientRect().top + 1")
    assert not page.evaluate("document.getElementById('stage').inert")
    page.locator("[data-root='camera']").click()
    assert page.locator("#menu-core01-panel").is_visible()
    assert page.evaluate("document.getElementById('stage').inert")
    ownership_snapshot(page,"shared-camera-panel")
    page.locator("[data-root='camera']").click()
    assert not page.locator("#menu-core01-panel").is_visible()
    assert not page.evaluate("document.getElementById('stage').inert")
    stable(before,page.evaluate(STATE))
    page.locator("[data-root='camera']").click()
    assert page.locator("#menu-core01-panel").is_visible()
    page.locator("[data-root='edit']").click()
    assert page.locator("#menu-core01-panel").is_visible()
    assert page.locator("[data-root='edit']").get_attribute("aria-expanded")=="true"
    assert page.locator("[data-root='camera']").get_attribute("aria-expanded")=="false"
    assert not page.evaluate("AstralActorUiCamera01.status().drawArmed")
    page.locator("#menu-core01-close").click()
    stable(before,page.evaluate(STATE))
    if draw:
        # Cover the remaining connected commands on a genuinely empty board.
        # Choosing an edit mode is separate from changing geometry.
        empty=page.evaluate(STATE)
        page.locator("[data-root='edit']").click()
        page.locator("[data-command='edit.draw']").click()
        page.wait_for_function("AstralActorUiCamera01.status().drawAllowed")
        assert page.evaluate(STATE)["draft"]==empty["draft"]
        assert not page.locator("#menu-core01-panel").is_visible()
        page.locator("[data-root='camera']").click()
        page.locator("[data-command='camera.free']").click()
        stable(empty,page.evaluate(STATE))
        page.locator("[data-root='edit']").click()
        page.locator("[data-command='edit.line']").click()
        page.wait_for_function("AstralActorUiCamera01.status().drawAllowed && AstralBoard3D.getStatus().shapeTool==='line'")
        client=context.new_cdp_session(page)
        p=straight_gesture(page);x,y=p["x"],p["y"]
        touch(client,"touchStart",(x,y))
        touch(client,"touchMove",(x+35,y))
        touch(client,"touchMove",(x+70,y))
        touch(client,"touchEnd")
        page.wait_for_function("AstralBoard3D.getStatus().strokes===1")
        drawn=page.evaluate(STATE)
        assert len(drawn["draft"])==1 and len(drawn["draft"][0]["points"])==2,drawn["draft"]
        page.locator("#menu-core01-done").click()
        page.locator("[data-root='edit']").click()
        page.locator("[data-command='edit.erase']").click()
        page.wait_for_function("AstralActorUiCamera01.status().drawAllowed && AstralBoard3D.getStatus().shapeTool==='erase'")
        page.wait_for_function("([x,y])=>document.elementFromPoint(x,y)===document.getElementById('astral-3d-canvas')",arg=[x+35,y],timeout=3000)
        touch(client,"touchStart",(x+35,y))
        touch(client,"touchEnd")
        page.wait_for_function("AstralBoard3D.getStatus().strokes===0")
        page.locator("[data-root='camera']").click()
        page.locator("[data-command='camera.free']").click()
        erased=page.evaluate(STATE)
        assert erased["draft"]==empty["draft"] and erased["routes"]==empty["routes"]
        assert not erased["input"]["drawArmed"]
        assert not page.evaluate("document.getElementById('stage').inert")
        # Existing freehand test now starts with an empty geometry again.
        short_landscape=page.evaluate("matchMedia('(orientation:landscape) and (max-height:600px)').matches")
        legacy_ids=["cz-top","board-3d-choice","cz-dock","k055j-bar","k04w-desk"]
        assert not page.evaluate("document.body.classList.contains('menu-core01-drawing')")
        page.locator("[data-root='edit']").click()
        page.locator("[data-command='edit.free']").click()
        assert not page.locator("#menu-core01-panel").is_visible()
        assert page.evaluate("AstralActorUiCamera01.status().drawAllowed")
        assert page.evaluate("document.body.classList.contains('menu-core01-drawing')")
        ownership_snapshot(page,"freehand-owner")
        assert page.locator("#menu-core01-done").is_visible()
        assert page.locator("#menu-core01-bar").is_visible()
        if short_landscape:
            visibility=page.evaluate("ids=>Object.fromEntries(ids.map(id=>[id,!!document.getElementById(id)?.getClientRects().length]))",legacy_ids)
            assert not any(visibility.values()),visibility
            assert page.locator("#astral-3d-canvas").is_visible()
            print("MENU-CORE01M2 landscape drawing overlays cleared "+json.dumps(visibility),flush=True)
        started=page.evaluate(STATE)
        client=context.new_cdp_session(page)
        p=points(page);x,y=p["x"],p["y"]
        touch(client,"touchStart",(x,y))
        touch(client,"touchMove",(x+40,y+20))
        touch(client,"touchMove",(x+70,y+40))
        touch(client,"touchEnd")
        page.wait_for_timeout(150)
        assert page.evaluate(STATE)["board"]["strokes"]==started["board"]["strokes"]+1
        page.locator("#menu-core01-done").click()
        idle=page.evaluate(STATE)
        assert not idle["input"]["drawArmed"]
        assert not page.evaluate("document.body.classList.contains('menu-core01-drawing')")
        if short_landscape:
            assert page.evaluate("document.body.classList.contains('menu-core01-canvas-focus')")
            assert not page.locator("#board-3d-choice").is_visible(),"legacy overlays returned over the camera"
            assert page.locator("#menu-core01-legacy-toggle").is_enabled()
        p=points(page);x,y=p["x"],p["y"]
        touch(client,"touchStart",(x,y))
        touch(client,"touchMove",(x+40,y+20))
        touch(client,"touchEnd")
        after=page.evaluate(STATE)
        stable(idle,after)
        assert idle["board"]["camera"]["eye"]!=after["board"]["camera"]["eye"],"pilot return to camera did not orbit"
        ownership_snapshot(page,"camera-after-freehand")
        if short_landscape:
            saved=world_snapshot(page)
            toggle=page.locator("#menu-core01-legacy-toggle")
            assert toggle.get_attribute("aria-pressed")=="false"
            toggle.click()
            assert toggle.get_attribute("aria-pressed")=="true"
            assert page.locator("#board-3d-choice").is_visible()
            ownership_snapshot(page,"legacy-selector-open")
            # The dock ResizeObserver changes the canvas bounds after the
            # toggle. Measure only after the actual dock height and layout
            # agree, and require the observed events to hit the same surface.
            page.wait_for_function("""() => {
              const stage=document.getElementById('stage'),dock=document.getElementById('cz-dock');
              const stored=parseFloat(stage.style.getPropertyValue('--dock-height'));
              const actual=dock.getBoundingClientRect().height;
              return AstralMenuCore01.status().uiOwner==='legacy-selector' &&
                document.getElementById('astral-3d-canvas').inert &&
                actual>0 && Math.abs(stored-actual)<0.5;
            }""",timeout=3000)
            page.evaluate("() => new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))")
            layout=page.evaluate("""() => {
              const dock=document.getElementById('cz-dock'),r=dock.getBoundingClientRect();
              const status=document.getElementById('menu-core01-status').getBoundingClientRect();
              return {dockBottom:r.bottom,dockHeight:r.height,statusTop:status.top,
                inlineBottom:dock.style.bottom,priority:dock.style.getPropertyPriority('bottom'),
                reserved:AstralMenuCore01.dockBottomReserve(),native:AstralK055L.status()};
            }""")
            print("OWN01B3 native dock reservation "+json.dumps(layout),flush=True)
            assert layout["dockHeight"]>0 and layout["dockBottom"]<=layout["statusTop"]+1,layout
            assert layout["reserved"]>0 and float(layout["inlineBottom"].removesuffix("px"))>=layout["reserved"],layout
            assert layout["priority"]=="important",layout
            ownership_layout(page)
            hit=page.evaluate("""() => {
              const c=document.getElementById('astral-3d-canvas'),wrap=document.getElementById('menu-core01-input-guard'),r=c.getBoundingClientRect();
              for(let y=Math.max(0,r.top)+12;y<Math.min(innerHeight,r.bottom)-12;y+=4)
                for(let x=Math.max(0,r.left)+12;x+40<Math.min(innerWidth,r.right)-12;x+=4){
                  if([0,5,10,15,20,25,30,35,40].every(dx=>[0,-4,4].every(dy=>document.elementFromPoint(x+dx,y+dy)===wrap)))
                    return {x,y,target:wrap.id,rect:[r.x,r.y,r.width,r.height]};
                }
              return null;
            }""")
            if hit is None:
                # The exact same mandatory acceptance gate remains red.
                # Continue independent checks from this unchanged state so
                # a single missing hit target cannot hide downstream failures.
                guard_failed=True
                print("OWN01B4A FAIL no exposed neutral input guard segment after layout settles; continuing independent checks",flush=True)
                assert world_snapshot(page)==saved
                assert page.evaluate("AstralMenuCore01.status().uiOwner==='legacy-selector' && document.getElementById('astral-3d-canvas').inert")
            else:
                ownership_snapshot(page,"legacy-selector-before-actual-probe")
                old=page.evaluate(STATE)
                old_scene=page.evaluate("AstralAnimator.scene()")
                touch(client,"touchStart",(hit["x"],hit["y"]))
                touch(client,"touchMove",(hit["x"]+40,hit["y"]))
                touch(client,"touchEnd")
                new=page.evaluate(STATE)
                stable(old,new)
                assert old["board"]["camera"]==new["board"]["camera"],"legacy selector leaked camera input"
                assert page.evaluate("AstralAnimator.scene()")==old_scene,"blocked gesture changed animation scene"
                assert world_snapshot(page)==saved
                observed=ownership_snapshot(page,"legacy-selector-after-probe")
                actual=[e for e in observed["events"] if e["pointer"]=="touch" and e["type"] in ("pointerdown","pointerup")]
                assert [e["type"] for e in actual]==["pointerdown","pointerup"],actual
                assert all(e["target"]=="menu-core01-input-guard" for e in actual),actual
                print("OWN01B2 verified actual neutral guard touch "+json.dumps({"hit":hit,"actual":actual}),flush=True)
            toggle.click()
            assert toggle.get_attribute("aria-pressed")=="false"
            assert not page.locator("#board-3d-choice").is_visible()
            page.wait_for_function("AstralMenuCore01.status().uiOwner==='canvas' && !document.getElementById('astral-3d-canvas').inert")
            assert not page.locator("#menu-core01-input-guard").is_visible()
            ownership_snapshot(page,"legacy-selector-closed")
            old=page.evaluate(STATE)
            p=points(page);x,y=p["x"],p["y"]
            touch(client,"touchStart",(x,y))
            touch(client,"touchMove",(x+40,y+20))
            touch(client,"touchEnd")
            new=page.evaluate(STATE)
            stable(old,new)
            assert old["board"]["camera"]["eye"]!=new["board"]["camera"]["eye"],"camera did not regain input"
            stable(after,new)
            assert world_snapshot(page)==saved
            # Rotating with the selector open must not leave the canvas inert.
            toggle.click()
            assert page.evaluate("document.getElementById('astral-3d-canvas').inert")
            page.set_viewport_size({"width":412,"height":915})
            page.wait_for_function("!document.getElementById('astral-3d-canvas').inert && AstralMenuCore01.status().uiOwner==='canvas'")
            page.set_viewport_size({"width":915,"height":412})
            page.wait_for_function("!document.getElementById('astral-3d-canvas').inert && document.body.classList.contains('menu-core01-canvas-focus')")
            assert world_snapshot(page)==saved
            # Explicit native handoff through the real legacy drawer.
            # Opening the drawer alone must not release canvas ownership.
            toggle.click()
            assert page.evaluate("document.getElementById('astral-3d-canvas').inert")
            drawer=page.locator("#b5-dock-toggle")
            if drawer.get_attribute("aria-expanded")!="true":
                drawer.click()
            page.wait_for_function("document.getElementById('astral-3d-canvas').inert && AstralMenuCore01.status().uiOwner==='legacy-selector'")
            page.evaluate("() => new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))")
            reopened=page.evaluate("""() => {
              const dock=document.getElementById('cz-dock'),r=dock.getBoundingClientRect();
              return {bottom:r.bottom,statusTop:document.getElementById('menu-core01-status').getBoundingClientRect().top,
                inlineBottom:parseFloat(dock.style.bottom),reserve:AstralMenuCore01.dockBottomReserve()};
            }""")
            print("OWN01B3 native drawer reservation "+json.dumps(reopened),flush=True)
            assert reopened["bottom"]<=reopened["statusTop"]+1 and reopened["inlineBottom"]>=reopened["reserve"]>0,reopened
            assert not page.evaluate("AstralActorUiCamera01.status().drawArmed")
            page.locator("#b5-3d-erase").click()
            page.wait_for_function("AstralActorUiCamera01.status().drawAllowed && AstralBoard3D.getStatus().shapeTool==='erase' && AstralMenuCore01.status().uiOwner==='native-tool' && !document.getElementById('astral-3d-canvas').inert")
            assert page.locator("#menu-core01-done").is_visible()
            assert not page.locator("#menu-core01-input-guard").is_visible()
            assert world_snapshot(page)==saved
            ownership_snapshot(page,"legacy-native-eraser-handoff")
            page.locator("#menu-core01-done").click()
            page.wait_for_function("AstralMenuCore01.status().uiOwner==='canvas' && !AstralActorUiCamera01.status().drawArmed && !document.getElementById('astral-3d-canvas').inert")
            assert world_snapshot(page)==saved
            print("OWN01B1 PASS real legacy tool handoff and return",flush=True)
            if not guard_failed:
                print("OWN01B PASS blocked legacy input, restored orbit and orientation release",flush=True)
            else:
                print("OWN01B4A independent native handoff and camera return passed; guard acceptance remains FAIL",flush=True)
            print("MENU-CORE01M3 PASS shared canvas draw/idle and reversible legacy controls",flush=True)
    # Existing shared commands need their own acceptance checks; a green
    # aggregate navigation case alone is not evidence that every command works.
    if draw:
        saved=world_snapshot(page)
        idle=page.evaluate(STATE)
        zoom=page.evaluate("AstralTerrainNativeD14C.camera().zoom")
        page.locator("[data-root='camera']").click()
        page.locator("[data-command='camera.zoomIn']").click()
        page.wait_for_function("before => AstralTerrainNativeD14C.camera().zoom > before",arg=zoom)
        enlarged=page.evaluate("AstralTerrainNativeD14C.camera().zoom")
        assert not page.locator("#menu-core01-panel").is_visible()
        stable(idle,page.evaluate(STATE))
        page.locator("[data-root='camera']").click()
        page.locator("[data-command='camera.zoomOut']").click()
        page.wait_for_function("before => AstralTerrainNativeD14C.camera().zoom < before",arg=enlarged)
        assert abs(page.evaluate("AstralTerrainNativeD14C.camera().zoom")-zoom)<1e-6
        stable(idle,page.evaluate(STATE))
        page.locator("[data-root='edit']").click()
        page.locator("[data-command='edit.undo']").click()
        page.wait_for_function("n => AstralBoard3D.getStatus().strokes === n-1",arg=idle["board"]["strokes"])
        assert not page.evaluate("AstralActorUiCamera01.status().drawArmed")
        assert page.evaluate(STATE)["routes"]==idle["routes"]
        page.locator("[data-root='edit']").click()
        page.locator("[data-command='edit.redo']").click()
        page.wait_for_function("n => AstralBoard3D.getStatus().strokes === n",arg=idle["board"]["strokes"])
        restored=page.evaluate(STATE)
        assert restored["draft"]==idle["draft"],"redo did not restore original XYZ drawing"
        assert not restored["input"]["drawArmed"]
        assert not page.evaluate("document.getElementById('stage').inert")
        assert world_snapshot(page)==saved,"zoom or undo/redo changed saved world"
        print("MENU-CORE01L PASS zoom and edit history commands "+str(page.viewport_size),flush=True)
        # Reset uses the native camera reset without creating a new plane.
        saved=world_snapshot(page)
        idle=page.evaluate(STATE)
        page.locator("[data-root='camera']").click()
        page.locator("[data-command='camera.zoomIn']").click()
        page.wait_for_function("AstralTerrainNativeD14C.camera().zoom>1")
        page.locator("[data-root='camera']").click()
        page.locator("[data-command='camera.reset']").click()
        camera=page.evaluate("AstralTerrainNativeD14C.camera()")
        # CAMERA-DEFAULT01: shared 30-degree perspective and automatic fit.
        assert abs(camera["zoom"]-1)<1e-6 and abs(camera["yaw"]+math.pi/6)<1e-6 and abs(camera["pitch"]-math.pi/6)<1e-6,camera
        assert math.isfinite(camera["distance"]) and camera["distance"]>0,camera
        assert len(camera["focus"])==3 and all(math.isfinite(v) for v in camera["focus"]),camera
        stable(idle,page.evaluate(STATE))
        assert world_snapshot(page)==saved
        print("MENU-CORE01M PASS native draw line erase free camera and reset "+str(page.viewport_size),flush=True)
    # Delegate to the existing preset catalog, with one panel at a time.
    page.wait_for_function("!document.querySelector('[data-root=presets]').disabled")
    saved=world_snapshot(page)
    idle=page.evaluate(STATE)
    source_url=page.url
    page.locator("[data-root='presets']").click()
    assert page.locator("#menu-core01-panel").is_visible()
    page.locator("[data-command='presets.library']").click()
    assert not page.locator("#menu-core01-panel").is_visible()
    assert page.locator("#astral-preset-dialog").is_visible()
    assert page.locator("dialog[open]").count()==1
    assert not page.evaluate("document.getElementById('stage').inert")
    page.locator("[data-category='tests']").click()
    page.locator("[data-preset='vehicle']").click()
    assert page.url==source_url
    assert world_snapshot(page)==saved
    page.locator("#astral-preset-close").click()
    stable(idle,page.evaluate(STATE))
    assert world_snapshot(page)==saved
    # Test the real isolated return route in portrait, with a saved drawing.
    if page.viewport_size["height"]>page.viewport_size["width"]:
        page.locator("[data-root='presets']").click()
        page.locator("[data-command='presets.library']").click()
        page.locator("[data-category='tests']").click()
        page.locator("[data-preset='vehicle']").click()
        page.locator("#astral-preset-open").click()
        page.wait_for_function("window.AstralPresetScope==='vehicle' && window.AstralPreviewStorageUI03b?.isolated && window.AstralBoard3D?.getStatus().loaded")
        assert page.evaluate("AstralUfoD17A.status().parts")==0
        page.locator("#astral-preset-toggle").click()
        page.locator("#astral-preset-back").click()
        page.wait_for_url(source_url)
        page.wait_for_function("window.AstralMenuCore01 && window.AstralBoard3D?.getStatus().loaded && AstralHouseAttachmentsD16C?.status?.().lastBoot")
        assert world_snapshot(page)==saved,"preset return changed pilot world"
        assert not page.evaluate("AstralActorUiCamera01.status().drawArmed")
    print("MENU-CORE01G PASS native preset catalog and safe return "+str(page.viewport_size),flush=True)
    # First native commands under the two remaining roots. Navigation itself
    # must not create objects, select an edit tool, or start playback.
    before=world_snapshot(page)
    idle=page.evaluate(STATE)
    page.locator("[data-root='models']").click()
    assert page.locator("#menu-core01-panel").is_visible()
    assert world_snapshot(page)==before
    page.locator("[data-command='models.rooms']").click()
    assert page.locator("#astral-d16b-dialog").is_visible()
    assert not page.locator("#menu-core01-panel").is_visible()
    assert page.locator("dialog[open]").count()==1
    assert page.locator("#astral-d16b-dialog .astral-d16b-row").count()>0
    def rooms_state():
        return page.evaluate("""() => {
            const d=document.getElementById('astral-d16b-dialog'),b=document.getElementById('astral-d16b-close');
            return {open:d.open,display:getComputedStyle(d).display,rect:d.getBoundingClientRect().toJSON(),
                close:b?.outerHTML,dialogs:[...document.querySelectorAll('dialog[open]')].map(e=>e.id)};
        }""")
    print("MENU-CORE01H1 rooms before close "+json.dumps(rooms_state()),flush=True)
    page.locator("#astral-d16b-close").click()
    print("MENU-CORE01H1 rooms after close "+json.dumps(rooms_state()),flush=True)
    page.wait_for_function("!document.getElementById('astral-d16b-dialog').open")
    page.locator("#astral-d16b-dialog").wait_for(state="hidden")
    assert not page.locator("#astral-d16b-dialog").is_visible()
    assert page.locator("dialog[open]").count()==0
    assert not page.evaluate("document.getElementById('stage').inert")
    stable(idle,page.evaluate(STATE))
    assert world_snapshot(page)==before
    page.locator("[data-root='animate']").click()
    assert page.locator("#menu-core01-panel").is_visible()
    assert not page.evaluate("AstralAnimator.scene().enabled")
    assert world_snapshot(page)==before
    page.locator("[data-command='animate.workspace']").click()
    page.wait_for_function("AstralAnimator.scene().enabled")
    assert page.locator("#astral-animation-dock").is_visible()
    assert not page.locator("#menu-core01-panel").is_visible()
    assert not page.evaluate("AstralAnimator.scene().playing")
    page.locator("[data-root='animate']").click()
    page.locator("[data-command='animate.workspace']").click()
    page.wait_for_function("!AstralAnimator.scene().enabled")
    assert not page.locator("#astral-animation-dock").is_visible()
    assert not page.evaluate("document.getElementById('stage').inert")
    stable(idle,page.evaluate(STATE))
    assert world_snapshot(page)==before,"native animation workspace changed saved world"
    ownership_snapshot(page,"animation-workspace-exited")
    print("MENU-CORE01H PASS native models and animation workspace "+str(page.viewport_size),flush=True)
    # Native library handoffs must not modify the world or start playback.
    before=world_snapshot(page)
    scene=page.evaluate("AstralAnimator.scene()")
    outfit=page.evaluate("AstralAssistantOutfitD16S.status().style")
    page.locator("[data-root='models']").click()
    page.locator("[data-command='models.outfits']").click()
    page.wait_for_function("AstralMenuCore01.status().uiOwner==='native-panel' && document.getElementById('astral-3d-canvas').inert")
    clothes=page.locator("#astral-d16s-panel")
    clothes.wait_for(state="visible")
    assert page.locator("#astral-d16s-themes button").count()>1
    assert not page.locator("#menu-core01-panel").is_visible()
    assert page.evaluate("AstralAssistantOutfitD16S.status().style")==outfit
    assert page.evaluate("AstralAnimator.scene()")==scene
    assert world_snapshot(page)==before
    clothes.get_by_role("button",name="Sulje",exact=True).click()
    page.wait_for_function("document.getElementById('astral-d16s-panel').hidden && AstralMenuCore01.status().uiOwner==='canvas' && !document.getElementById('astral-3d-canvas').inert")
    page.locator("[data-root='models']").click()
    page.locator("[data-command='models.outfits']").click()
    page.wait_for_function("AstralMenuCore01.status().uiOwner==='native-panel'")
    page.locator("[data-root='animate']").click()
    assert not clothes.is_visible()
    assert page.locator("#menu-core01-panel").is_visible()
    page.locator("[data-command='animate.browser']").click()
    motions=page.locator("#astral-d16r-panel")
    motions.wait_for(state="visible")
    page.wait_for_function("AstralAnimationBrowserD16R.status().open && AstralMenuCore01.status().uiOwner==='native-panel' && document.getElementById('astral-3d-canvas').inert")
    assert page.locator("#astral-d16r-search").is_visible()
    assert not clothes.is_visible() and not page.locator("#menu-core01-panel").is_visible()
    assert page.evaluate("AstralAnimator.scene()")==scene
    assert page.evaluate("AstralAssistantOutfitD16S.status().style")==outfit
    motions.get_by_role("button",name="Sulje",exact=True).click()
    page.wait_for_function("!AstralAnimationBrowserD16R.status().open && AstralMenuCore01.status().uiOwner==='canvas' && !document.getElementById('astral-3d-canvas').inert")
    assert world_snapshot(page)==before
    assert page.evaluate("AstralAnimator.scene()")==scene
    stable(idle,page.evaluate(STATE))
    print("MENU-CORE01N PASS outfits and motions native ownership "+str(page.viewport_size),flush=True)
    # D14n and D14f are the original camera controls, not another camera.
    before=world_snapshot(page)
    scene=page.evaluate("AstralAnimator.scene()")
    cam=page.evaluate("AstralBoard3D.getStatus().camera")
    arch=page.evaluate("AstralArchitectD14N.status()")
    page.locator("[data-root='camera']").click()
    page.locator("[data-command='camera.views']").click()
    views=page.locator("#astral-architect-panel-d14n")
    views.wait_for(state="visible")
    page.wait_for_function("AstralMenuCore01.status().uiOwner==='native-panel' && document.getElementById('astral-3d-canvas').inert")
    assert page.evaluate("AstralBoard3D.getStatus().camera")==cam
    assert page.evaluate("AstralArchitectD14N.status()")==arch
    assert not page.locator("#menu-core01-panel").is_visible()
    page.locator("[data-root='camera']").click()
    assert not views.is_visible()
    page.locator("[data-command='camera.find']").click()
    finder=page.locator("#astral-viewer-drawer-d14f")
    finder.wait_for(state="visible")
    page.wait_for_function("AstralMenuCore01.status().uiOwner==='native-panel' && document.getElementById('astral-3d-canvas').inert")
    assert page.locator("#astral-viewer-select-d14f").is_visible()
    assert not views.is_visible() and not page.locator("#menu-core01-panel").is_visible()
    assert page.evaluate("AstralBoard3D.getStatus().camera")==cam
    assert page.evaluate("AstralAnimator.scene()")==scene
    page.locator("#astral-viewer-close-d14f").click()
    page.wait_for_function("document.getElementById('astral-viewer-drawer-d14f').hidden && AstralMenuCore01.status().uiOwner==='canvas' && !document.getElementById('astral-3d-canvas').inert")
    assert world_snapshot(page)==before
    page.locator("[data-root='camera']").click()
    page.locator("[data-command='camera.views']").click()
    views.wait_for(state="visible")
    views.get_by_role("button",name="Etu",exact=True).click()
    page.wait_for_function("AstralArchitectD14N.status().enabled && AstralArchitectD14N.status().view==='front'")
    assert page.evaluate("AstralBoard3D.getStatus().camera")!=cam
    assert world_snapshot(page)==before
    views.get_by_role("button",name="Poistu tarkastelusta",exact=True).click()
    page.wait_for_function("!AstralArchitectD14N.status().enabled && document.getElementById('astral-architect-panel-d14n').hidden && AstralMenuCore01.status().uiOwner==='canvas' && !document.getElementById('astral-3d-canvas').inert")
    page.locator("[data-root='camera']").click()
    page.locator("[data-command='camera.free']").click()
    assert page.evaluate("AstralAnimator.scene()")==scene
    assert world_snapshot(page)==before
    stable(idle,page.evaluate(STATE))
    print("MENU-CORE01O PASS native camera views and finder ownership "+str(page.viewport_size),flush=True)
    # T: synthetic permission outcomes and native orientation events; real
    # device permissions and hardware calibration are separate acceptance.
    before=world_snapshot(page)
    idle=page.evaluate(STATE)
    page.evaluate("""() => {
      const D=window.DeviceOrientationEvent;
      if(!D)throw Error('DeviceOrientationEvent missing');
      window.__gyroPermissionOriginal=Object.getOwnPropertyDescriptor(D,'requestPermission');
      window.__gyroPermissionCalls=0;
      Object.defineProperty(D,'requestPermission',{configurable:true,value:()=>{window.__gyroPermissionCalls++;return Promise.resolve('denied')}});
    }""")
    page.locator("[data-root='camera']").click()
    assert page.evaluate("window.__gyroPermissionCalls")==0
    page.locator("[data-command='camera.gyro']").click()
    page.wait_for_function("window.__gyroPermissionCalls===1 && !AstralMenuGyro.status().pending")
    assert not page.evaluate("AstralMenuGyro.status().enabled")
    stable(idle,page.evaluate(STATE))
    assert world_snapshot(page)==before
    page.evaluate("""() => {
      Object.defineProperty(DeviceOrientationEvent,'requestPermission',{configurable:true,value:()=>{window.__gyroPermissionCalls++;return Promise.resolve('granted')}});
      dispatchEvent(new DeviceOrientationEvent('deviceorientation',{beta:0,gamma:0}));
    }""")
    page.locator("[data-root='camera']").click()
    page.locator("[data-command='camera.gyro']").click()
    page.wait_for_function("AstralMenuGyro.status().enabled && !AstralMenuGyro.status().pending")
    assert page.evaluate("AstralBoard3D.getStatus().gyroEnabled")
    assert page.locator("#menu-core01-done").is_visible()
    camera=page.evaluate("AstralTerrainNativeD14C.camera()")
    page.evaluate("dispatchEvent(new DeviceOrientationEvent('deviceorientation',{beta:18,gamma:27}))")
    page.wait_for_function("v=>Math.abs(AstralTerrainNativeD14C.camera().yaw-v.yaw)+Math.abs(AstralTerrainNativeD14C.camera().pitch-v.pitch)>0.01",arg=camera)
    assert world_snapshot(page)==before
    page.locator("#menu-core01-done").click()
    page.wait_for_function("!AstralMenuGyro.status().enabled && !AstralMenuGyro.status().pending")
    stable(idle,page.evaluate(STATE))
    assert world_snapshot(page)==before
    camera=page.evaluate("AstralTerrainNativeD14C.camera()")
    page.evaluate("dispatchEvent(new DeviceOrientationEvent('deviceorientation',{beta:-15,gamma:-22}))")
    assert page.evaluate("AstralTerrainNativeD14C.camera()")==camera
    page.evaluate("""() => Object.defineProperty(DeviceOrientationEvent,'requestPermission',{configurable:true,value:()=>new Promise(resolve=>{window.__gyroResolve=resolve})})""")
    page.locator("[data-root='camera']").click()
    page.locator("[data-command='camera.gyro']").click()
    page.wait_for_function("AstralMenuGyro.status().pending && typeof window.__gyroResolve==='function'")
    page.locator("#menu-core01-done").click()
    page.wait_for_function("!AstralMenuGyro.status().pending")
    page.evaluate("window.__gyroResolve('granted')")
    page.evaluate("""async () => {await Promise.resolve();await Promise.resolve();
      const d=window.__gyroPermissionOriginal;
      if(d)Object.defineProperty(DeviceOrientationEvent,'requestPermission',d);
      else delete DeviceOrientationEvent.requestPermission;
      delete window.__gyroResolve;delete window.__gyroPermissionOriginal;delete window.__gyroPermissionCalls;
    }""")
    assert not page.evaluate("AstralMenuGyro.status().enabled || AstralMenuGyro.status().pending")
    stable(idle,page.evaluate(STATE))
    assert world_snapshot(page)==before
    page.locator("[data-root='camera']").click()
    page.locator("[data-command='camera.reset']").click()
    print("MENU-CORE01T PASS synthetic sensor permission, orientation and stale grant cancellation "+str(page.viewport_size),flush=True)
    # U: opening character view never auto-selects an actor or changes the camera.
    before=world_snapshot(page)
    idle=page.evaluate(STATE)
    view=page.evaluate("AstralViewModesD14A.status()")
    page.locator("[data-root='camera']").click()
    page.locator("[data-command='camera.eyes']").click()
    viewer=page.locator("#astral-viewer-drawer-d14f")
    viewer.wait_for(state="visible")
    page.wait_for_function("AstralMenuCore01.status().uiOwner==='native-panel' && document.getElementById('astral-3d-canvas').inert")
    assert page.evaluate("AstralViewModesD14A.status()")==view
    viewer.locator("#astral-viewer-close-d14f").click()
    page.wait_for_function("!document.getElementById('astral-3d-canvas').inert && AstralMenuCore01.status().uiOwner==='canvas'")
    stable(idle,page.evaluate(STATE))
    assert world_snapshot(page)==before
    # Native detailed tools and light settings are panels, not draw modes.
    before=world_snapshot(page)
    scene=page.evaluate("AstralAnimator.scene()")
    light_before=page.evaluate("AstralDayNightD14I.status()")
    page.locator("[data-root='edit']").click()
    page.locator("[data-command='edit.native']").click()
    tools=page.locator("#cz-panel")
    tools.wait_for(state="visible")
    page.wait_for_function("AstralMenuCore01.status().uiOwner==='native-panel' && document.getElementById('astral-3d-canvas').inert")
    assert page.locator("#cz-color").is_visible()
    assert not page.evaluate("AstralActorUiCamera01.status().drawArmed")
    assert world_snapshot(page)==before
    assert page.locator("#astral-close-menus").is_hidden(), "Native panel owns its close action"
    tools.get_by_role("button",name="Sulje",exact=True).first.click()
    page.wait_for_function("document.getElementById('cz-panel').hidden && AstralMenuCore01.status().uiOwner==='canvas' && !document.getElementById('astral-3d-canvas').inert")
    page.locator("[data-root='edit']").click()
    page.locator("[data-command='edit.native']").click()
    tools.wait_for(state="visible")
    page.locator("[data-root='edit']").click()
    assert not tools.is_visible()
    page.locator("[data-command='edit.light']").click()
    lighting=page.locator("#astral-light-panel-d14i")
    lighting.wait_for(state="visible")
    page.wait_for_function("AstralMenuCore01.status().uiOwner==='native-panel' && document.getElementById('astral-3d-canvas').inert")
    assert not tools.is_visible() and not page.locator("#menu-core01-panel").is_visible()
    assert page.evaluate("AstralDayNightD14I.status()")==light_before
    slider=lighting.locator("input[type=range]")
    hour=float(slider.input_value())
    # Real keyboard input on the native range; choose a legal next step.
    key="ArrowLeft" if hour>=23.75 else "ArrowRight"
    reverse="ArrowRight" if key=="ArrowLeft" else "ArrowLeft"
    slider.press(key)
    changed=page.evaluate("AstralDayNightD14I.status()")
    assert abs(changed["hour"]-hour)==0.25,changed
    slider.press(reverse)
    assert page.evaluate("AstralDayNightD14I.status().hour")==hour
    lighting.get_by_role("button",name="Sulje",exact=True).click()
    page.wait_for_function("document.getElementById('astral-light-panel-d14i').hidden && AstralMenuCore01.status().uiOwner==='canvas' && !document.getElementById('astral-3d-canvas').inert")
    assert world_snapshot(page)==before
    assert page.evaluate("AstralAnimator.scene()")==scene
    stable(idle,page.evaluate(STATE))
    print("MENU-CORE01P PASS native editing and light controls "+str(page.viewport_size),flush=True)
    # Q: the native group dialog and explicit pick are different owners.
    before=world_snapshot(page)
    idle=page.evaluate(STATE)
    assert idle["draft"],"Q requires the real existing XYZ drawing"
    page.locator("[data-root='edit']").click()
    assert not page.evaluate("AstralK055PSelection.status().armed")
    page.locator("[data-command='edit.group']").click()
    group=page.locator("#astral-group-dialog")
    group.wait_for(state="visible")
    page.wait_for_function("AstralMenuCore01.status().uiOwner==='native-modal'")
    assert page.locator("dialog[open]").count()==1
    assert not page.locator("#menu-core01-panel").is_visible()
    assert not page.evaluate("AstralK055PSelection.status().armed")
    group.get_by_role("button",name="Sulje",exact=True).first.click()
    page.wait_for_function("!document.getElementById('astral-group-dialog').open && AstralMenuCore01.status().uiOwner==='canvas'")
    assert world_snapshot(page)==before
    # Cancel an armed selection without touching the model.
    page.locator("[data-root='edit']").click()
    page.locator("[data-command='edit.select']").click()
    page.wait_for_function("AstralK055PSelection.status().armed && AstralMenuCore01.status().uiOwner==='native-tool' && !document.getElementById('astral-3d-canvas').inert")
    assert not page.evaluate("AstralActorUiCamera01.status().drawArmed")
    assert page.locator("#menu-core01-done").is_visible()
    page.locator("[data-root='camera']").click()
    assert not page.locator("#menu-core01-panel").is_visible()
    assert page.evaluate("AstralK055PSelection.status().armed")
    page.locator("#menu-core01-done").click()
    page.wait_for_function("!AstralK055PSelection.status().armed && AstralMenuCore01.status().uiOwner==='canvas'")
    assert world_snapshot(page)==before
    # Project actual saved XYZ segments with the native read-only projection.
    # Require an exposed canvas point and deliver a real touch, not selectHit().
    page.locator("[data-root='edit']").click()
    page.locator("[data-command='edit.select']").click()
    page.wait_for_function("AstralK055PSelection.status().armed && !document.getElementById('astral-3d-canvas').inert")
    hit=page.wait_for_function("""() => {
      const c=document.getElementById('astral-3d-canvas');
      const strokes=JSON.parse(localStorage.getItem('astral.3d.draft.02cl.v1')||'null')?.strokes||[];
      for(let index=0;index<strokes.length;index++){
        const pts=strokes[index].points||[];
        for(let i=1;i<pts.length;i++)for(const f of [.5,.25,.75,0,1]){
          const xyz=pts[i-1].map((v,k)=>v+(pts[i][k]-v)*f);
          const p=AstralAnimationBridge.project(xyz);
          if(Number.isFinite(p.x)&&Number.isFinite(p.y)&&p.depth<3.52&&document.elementFromPoint(p.x,p.y)===c)
            return {x:p.x,y:p.y,index};
        }
      }
      return false;
    }""",timeout=3000).json_value()
    client=context.new_cdp_session(page)
    touch(client,"touchStart",(hit["x"],hit["y"]))
    touch(client,"touchEnd")
    group.wait_for(state="visible")
    page.wait_for_function("!AstralK055PSelection.status().armed && AstralMenuCore01.status().uiOwner==='native-modal'")
    picked=page.evaluate("AstralK055PSelection.status()")
    assert picked["hasObject"] and picked["selectedObject"]==hit["index"],(picked,hit)
    group.get_by_role("button",name="Sulje",exact=True).first.click()
    page.wait_for_function("AstralMenuCore01.status().uiOwner==='canvas' && !document.getElementById('astral-3d-canvas').inert")
    stable(idle,page.evaluate(STATE))
    assert world_snapshot(page)==before
    assert not page.evaluate("AstralK055PSelection.status().armed")
    print("MENU-CORE01Q PASS native group, explicit pick/cancel and real XYZ touch "+str(page.viewport_size),flush=True)
    # R: a magnet point is an explicit pick, never permission to draw.
    before=world_snapshot(page)
    idle=page.evaluate(STATE)
    page.locator("[data-root='edit']").click()
    assert not page.evaluate("AstralChalkboardB13A.state().selecting")
    page.locator("[data-command='edit.magnet']").click()
    page.wait_for_function("AstralChalkboardB13A.state().selecting && AstralMenuCore01.status().uiOwner==='native-tool'")
    assert not page.evaluate("AstralActorUiCamera01.status().drawArmed || AstralActorUiCamera01.status().drawAllowed")
    assert page.evaluate(STATE)["board"]["planes"]==idle["board"]["planes"],"magnet entry created drawing plane"
    assert world_snapshot(page)==before,"magnet entry changed saved world"
    assert page.locator("#menu-core01-done").is_visible()
    page.locator("[data-root='camera']").click()
    assert not page.locator("#menu-core01-panel").is_visible()
    page.locator("#menu-core01-done").click()
    page.wait_for_function("!AstralChalkboardB13A.state().selecting && AstralMenuCore01.status().uiOwner==='canvas'")
    stable(idle,page.evaluate(STATE))
    assert world_snapshot(page)==before
    page.locator("[data-root='edit']").click()
    page.locator("[data-command='edit.magnet']").click()
    page.wait_for_function("AstralChalkboardB13A.state().selecting && !document.getElementById('astral-3d-canvas').inert")
    hit=page.wait_for_function("""() => {
      const c=document.getElementById('astral-3d-canvas');
      const strokes=JSON.parse(localStorage.getItem('astral.3d.draft.02cl.v1')||'null')?.strokes||[];
      for(const s of strokes){
        const pts=s.points||[];
        for(let i=1;i<pts.length;i++)for(const f of [.5,.35,.65,.2,.8,0,1]){
          const p=AstralAnimationBridge.project(pts[i-1].map((v,k)=>v+(pts[i][k]-v)*f));
          if(Number.isFinite(p.x)&&Number.isFinite(p.y)&&p.depth<3.52&&document.elementFromPoint(p.x,p.y)===c)
            return {x:p.x,y:p.y};
        }
      }
      return false;
    }""",timeout=3000).json_value()
    client=context.new_cdp_session(page)
    touch(client,"touchStart",(hit["x"],hit["y"]))
    touch(client,"touchEnd")
    page.wait_for_function("!AstralChalkboardB13A.state().selecting && AstralChalkboardB13A.state().point?.length===3 && AstralMenuCore01.status().uiOwner==='canvas'")
    assert not page.evaluate("AstralActorUiCamera01.status().drawArmed || AstralActorUiCamera01.status().drawAllowed")
    stable(idle,page.evaluate(STATE))
    assert world_snapshot(page)==before
    print("MENU-CORE01R PASS magnet touch, cancel and camera ownership "+str(page.viewport_size),flush=True)
    # Transform reuses the already-selected native object and K055N transaction.
    page.locator("[data-root='edit']").click()
    page.locator("[data-command='edit.transform']").click()
    group=page.locator("#astral-group-dialog")
    group.wait_for(state="visible")
    page.wait_for_function("AstralMenuCore01.status().uiOwner==='native-modal' && AstralK055NUI.status().open")
    assert not page.evaluate("AstralK055NScene.status().active")
    assert page.locator("dialog[open]").count()==1
    assert world_snapshot(page)==before
    page.locator("#k055n-dx").fill("0.2")
    page.locator("#k055n-preview").click()
    page.wait_for_function("AstralK055NScene.status().active && AstralMenuCore01.status().transaction")
    assert world_snapshot(page)==before,"uncommitted transform changed saved world"
    assert page.evaluate(STATE)["board"]["undoCount"]==idle["board"]["undoCount"]
    page.locator("#k055n-cancel").click()
    page.wait_for_function("!AstralK055NScene.status().active")
    stable(idle,page.evaluate(STATE))
    assert world_snapshot(page)==before
    page.locator("#k055n-preview").click()
    page.wait_for_function("AstralK055NScene.status().active")
    group.get_by_role("button",name="Sulje",exact=True).first.click()
    page.wait_for_function("!AstralK055NScene.status().active && AstralMenuCore01.status().uiOwner==='canvas'")
    stable(idle,page.evaluate(STATE))
    assert world_snapshot(page)==before
    print("MENU-CORE01R PASS native XYZ preview, cancel and close rollback "+str(page.viewport_size),flush=True)
    # S: use the native joint settings and existing close action.
    before=world_snapshot(page)
    idle=page.evaluate(STATE)
    page.locator("[data-root='edit']").click()
    page.locator("[data-command='edit.joints']").click()
    detail=page.locator("#k055g-panel")
    detail.wait_for(state="visible")
    page.locator("#k055g-joints").wait_for(state="visible")
    page.wait_for_function("AstralToolMode.getMode()==='joints' && AstralMenuCore01.status().uiOwner==='native-tool-panel'")
    assert page.locator("#k055g-angle").is_visible()
    assert not page.evaluate("AstralActorUiCamera01.status().drawArmed")
    assert world_snapshot(page)==before
    page.locator("#k055j-detail-close").click()
    page.wait_for_function("AstralToolMode.getMode()==='select' && AstralMenuCore01.status().uiOwner==='canvas'")
    stable(idle,page.evaluate(STATE))
    assert world_snapshot(page)==before
    # Create a second real XYZ stroke for the native explosion preview.
    page.locator("[data-root='edit']").click()
    page.locator("[data-command='edit.line']").click()
    page.wait_for_function("AstralActorUiCamera01.status().drawAllowed")
    client=context.new_cdp_session(page)
    p=straight_gesture(page);x,y=p["x"],p["y"]
    touch(client,"touchStart",(x,y))
    touch(client,"touchMove",(x+35,y))
    touch(client,"touchMove",(x+70,y))
    touch(client,"touchEnd")
    page.wait_for_function("n=>AstralBoard3D.getStatus().strokes===n+1",arg=idle["board"]["strokes"])
    page.locator("#menu-core01-done").click()
    fixture=world_snapshot(page)
    baseline=page.evaluate(STATE)
    page.locator("[data-root='edit']").click()
    page.locator("[data-command='edit.explode']").click()
    detail.wait_for(state="visible")
    page.locator("#k055g-explode").wait_for(state="visible")
    page.wait_for_function("AstralToolMode.getMode()==='explode' && AstralMenuCore01.status().uiOwner==='native-tool-panel' && document.getElementById('astral-3d-canvas').inert")
    assert not page.evaluate("AstralK055MScene.status().previewActive")
    assert world_snapshot(page)==fixture
    slider=detail.locator("#k055g-explode input[type=range]")
    key="ArrowLeft" if float(slider.input_value())>=100 else "ArrowRight"
    slider.press(key)
    page.wait_for_function("AstralK055MScene.status().previewActive && AstralK055MScene.status().last?.count>=2 && AstralMenuCore01.status().transaction")
    assert world_snapshot(page)==fixture
    assert page.evaluate(STATE)["board"]["undoCount"]==baseline["board"]["undoCount"]
    page.locator("[data-root='camera']").click()
    assert not page.locator("#menu-core01-panel").is_visible()
    assert page.evaluate("AstralK055MScene.status().previewActive")
    page.locator("#k055m-cancel").click()
    page.wait_for_function("!AstralK055MScene.status().previewActive")
    assert world_snapshot(page)==fixture
    slider.press("ArrowRight" if float(slider.input_value())<100 else "ArrowLeft")
    page.wait_for_function("AstralK055MScene.status().previewActive && AstralK055MScene.status().last?.count>=2")
    page.locator("#k055j-detail-close").click()
    page.wait_for_function("!AstralK055MScene.status().previewActive && AstralToolMode.getMode()==='select' && AstralMenuCore01.status().uiOwner==='canvas' && !document.getElementById('astral-3d-canvas').inert")
    stable(baseline,page.evaluate(STATE))
    assert world_snapshot(page)==fixture
    page.locator("[data-root='edit']").click()
    page.locator("[data-command='edit.undo']").click()
    page.wait_for_function("n=>AstralBoard3D.getStatus().strokes===n",arg=idle["board"]["strokes"])
    # Undo restores all saved content except the deliberately monotonic
    # allocator high-water mark. B13C restore must never reuse a retired UID.
    # Do not normalize geometry, planes, actual IDs, links or A/B anchors.
    def assert_fixture_removed():
        restored=world_snapshot(page)
        expected=json.loads(json.dumps(before))
        old_uid=before["draft"]["anchors3d"]["nextUid"]
        allocated_uid=fixture["draft"]["anchors3d"]["nextUid"]
        actual_uid=restored["draft"]["anchors3d"]["nextUid"]
        assert allocated_uid==old_uid+1 and actual_uid==allocated_uid, (old_uid,allocated_uid,actual_uid)
        expected["draft"]["anchors3d"]["nextUid"]=allocated_uid
        differences=[k for k in expected if expected[k]!=restored[k]]
        if differences:
            print("MENU-CORE01S1 restore diff "+json.dumps({
                "worldKeys":differences,
                "draftKeys":[k for k in expected["draft"] if expected["draft"][k]!=restored["draft"].get(k)],
                "expected":expected,"actual":restored
            },ensure_ascii=False),flush=True)
        assert restored==expected,"Undo changed more than the UID allocator high-water mark"
        stable(idle,page.evaluate(STATE))
    assert_fixture_removed()
    page.locator("[data-root='edit']").click()
    page.locator("[data-command='edit.redo']").click()
    page.wait_for_function("n=>AstralBoard3D.getStatus().strokes===n",arg=baseline["board"]["strokes"])
    assert world_snapshot(page)==fixture,"Redo changed the original fixture IDs or saved world"
    stable(baseline,page.evaluate(STATE))
    page.locator("[data-root='edit']").click()
    page.locator("[data-command='edit.undo']").click()
    page.wait_for_function("n=>AstralBoard3D.getStatus().strokes===n",arg=idle["board"]["strokes"])
    assert_fixture_removed()
    print("MENU-CORE01S1 PASS exact undo/redo world and monotonic UID allocator "+str(page.viewport_size),flush=True)
    print("MENU-CORE01S PASS native joints settings and exploded preview ownership "+str(page.viewport_size),flush=True)
    # Timeline command opens the existing workspace when it is inactive.
    scene=page.evaluate("AstralAnimator.scene()")
    before=world_snapshot(page)
    page.locator("[data-root='animate']").click()
    assert not page.evaluate("AstralAnimator.scene().enabled")
    page.locator("[data-command='animate.tracks']").click()
    page.wait_for_function("AstralAnimator.scene().enabled && AstralAnimator.scene().mode==='tracks'")
    assert page.locator("#astral-anim-pane").is_visible()
    assert page.locator("#astral-anim-tab-tracks").get_attribute("aria-pressed")=="true"
    assert not page.locator("#menu-core01-panel").is_visible()
    assert not page.evaluate("AstralAnimator.scene().playing")
    page.locator("[data-root='animate']").click()
    page.locator("[data-command='animate.sequence']").click()
    page.wait_for_function("AstralAnimator.scene().enabled && AstralAnimator.scene().mode==='sequence'")
    assert page.locator("#astral-anim-tab-sequence").get_attribute("aria-pressed")=="true"
    assert page.locator("#astral-anim-pane").is_visible()
    assert not page.locator("#menu-core01-panel").is_visible()
    after=page.evaluate("AstralAnimator.scene()")
    assert not after["playing"]
    assert after["entries"]==scene["entries"] and after["timeline"]==scene["timeline"],(scene,after)
    page.locator("[data-root='animate']").click()
    page.locator("[data-command='animate.workspace']").click()
    page.wait_for_function("!AstralAnimator.scene().enabled")
    assert not page.locator("#astral-animation-dock").is_visible()
    assert world_snapshot(page)==before,"timeline navigation changed saved world"
    assert not page.evaluate("document.getElementById('stage').inert")
    stable(idle,page.evaluate(STATE))
    print("MENU-CORE01I PASS native timeline and sequence handoffs "+str(page.viewport_size),flush=True)
    # Starter library is the existing K04h owner, not a second catalog.
    before=world_snapshot(page)
    idle=page.evaluate(STATE)
    assert idle["draft"],"starter cancellation needs existing work"
    page.locator("[data-root='models']").click()
    page.locator("[data-command='models.library']").click()
    library=page.locator("#k04h-panel")
    library.wait_for(state="visible")
    assert not page.locator("#menu-core01-panel").is_visible()
    assert not page.evaluate("document.getElementById('stage').inert")
    assert page.locator("#k04h-toggle").get_attribute("aria-expanded")=="true"
    # D16Z intentionally hides old starter cards until its native details
    # summary is opened; exercise the real compact-to-expanded user path.
    more=page.locator("#astral-d16z-more-models")
    more.wait_for(state="visible")
    if not more.evaluate("(e) => e.open"):
        assert not page.locator("#k04h-start").is_visible()
        more.locator("summary").click()
    page.wait_for_function("document.getElementById('k04h-panel').dataset.expanded==='true'")
    page.locator("#k04h-start").wait_for(state="visible")
    print("MENU-CORE01K1 native expanded library "+str(page.viewport_size),flush=True)
    prompts=[]
    def dismiss_model(dialog):
        prompts.append(dialog.type)
        dialog.dismiss()
    page.once("dialog",dismiss_model)
    url=page.url
    page.locator("#k04h-start").click()
    assert prompts==["confirm"],prompts
    assert page.url==url
    assert world_snapshot(page)==before,"cancelled template changed saved world"
    page.locator("#menu-core01-model-close").click()
    library.wait_for(state="hidden")
    assert page.locator("#k04h-toggle").get_attribute("aria-expanded")=="false"
    page.locator("[data-root='models']").click()
    page.locator("[data-command='models.library']").click()
    library.wait_for(state="visible")
    if more.evaluate("(e) => e.open"):
        more.locator("summary").click()
    page.wait_for_function("document.getElementById('k04h-panel').dataset.expanded==='false'")
    assert not page.locator("#k04h-start").is_visible()
    page.locator("#astral-d16z-model-close").click()
    library.wait_for(state="hidden")
    page.locator("[data-root='models']").click()
    page.locator("[data-command='models.library']").click()
    library.wait_for(state="visible")
    page.locator("[data-root='camera']").click()
    assert not library.is_visible()
    assert page.locator("#menu-core01-panel").is_visible()
    assert page.evaluate("document.getElementById('stage').inert")
    page.locator("#menu-core01-close").click()
    assert not page.evaluate("document.getElementById('stage').inert")
    stable(idle,page.evaluate(STATE))
    assert world_snapshot(page)==before
    print("MENU-CORE01K PASS starter model catalog and cancelled replacement "+str(page.viewport_size),flush=True)
    # Native route editor owns touch only after an explicit tool selection.
    initial_routes=page.evaluate("AstralRoutesD07a.serialize()")
    page.locator("[data-root='animate']").click()
    page.locator("[data-command='animate.route']").click()
    page.wait_for_function("AstralAnimator.scene().mode==='route' && AstralAnimator.scene().enabled")
    assert page.evaluate("AstralRoutesD07a.status().mode")=="camera"
    assert page.evaluate("AstralRoutesD07a.serialize()")==initial_routes
    assert not page.evaluate("AstralAnimator.scene().playing")
    # Real XYZ actor as a controlled fixture; route creation and mode changes
    # below use the actual native UI rather than simulated state.
    fixture=page.evaluate("""() => {
        const a=AstralAnimationBridge.insertCharacter(AstralCity.rabbit(false),'Reittitesti');
        if(!a?.id||!AstralAnimator.addExisting(a.id))return null;
        return a.id;
    }""")
    assert fixture,"native route actor fixture missing"
    # U: select a real existing character using the original viewer controls.
    before=world_snapshot(page)
    idle=page.evaluate(STATE)
    page.locator("[data-root='camera']").click()
    page.locator("[data-command='camera.eyes']").click()
    viewer=page.locator("#astral-viewer-drawer-d14f")
    viewer.wait_for(state="visible")
    viewer.locator("#astral-viewer-select-d14f").select_option(fixture)
    viewer.get_by_role("button",name="Silmistä",exact=True).click()
    page.wait_for_function("id=>AstralViewModesD14A.status().mode==='eyes' && AstralViewModesD14A.status().target===id && AstralViewModesD14A.status().eye?.length===3",arg=fixture)
    assert not viewer.is_visible()
    assert not page.evaluate("AstralAnimator.scene().playing || AstralActorUiCamera01.status().drawArmed")
    assert world_snapshot(page)==before
    page.locator("#menu-core01-done").click()
    page.wait_for_function("AstralViewModesD14A.mode()==='free' && !document.getElementById('astral-3d-canvas').inert")
    stable(idle,page.evaluate(STATE))
    assert world_snapshot(page)==before
    page.locator("[data-root='camera']").click()
    page.locator("[data-command='camera.reset']").click()
    print("MENU-CORE01U PASS native character eyes, actual XYZ frame and release "+str(page.viewport_size),flush=True)
    # V: presentation is an explicit handoff to the native D16D viewer.
    # It must not be started by opening the common animation menu alone.
    before=world_snapshot(page)
    idle=page.evaluate(STATE)
    scene=page.evaluate("AstralAnimator.scene()")
    page.locator("[data-root='animate']").click()
    assert not page.evaluate("AstralPresentationD16D.status().presenting || AstralAnimator.scene().playing")
    page.locator("[data-command='animate.presentation']").click()
    page.wait_for_function("AstralPresentationD16D.status().presenting && AstralAnimator.scene().playing && AstralMenuCore01.status().uiOwner==='native-presentation'")
    assert page.locator("#astral-d16d-mini").is_visible()
    assert not page.locator("#menu-core01-bar").is_visible()
    assert not page.locator("#astral-animation-dock").is_visible()
    assert not page.evaluate("AstralActorUiCamera01.status().drawArmed || document.getElementById('stage').inert")
    page.wait_for_function("AstralAnimator.scene().time>0.1")
    page.locator("#astral-d16d-play").click()
    page.wait_for_function("!AstralAnimator.scene().playing && AstralPresentationD16D.status().presenting")
    paused=page.evaluate("AstralAnimator.scene().time")
    assert paused>0
    page.wait_for_timeout(200)
    assert page.evaluate("AstralAnimator.scene().time")==paused
    page.locator("#astral-d16d-play").click()
    page.wait_for_function("AstralAnimator.scene().playing")
    page.locator("#astral-d16d-stop").click()
    page.wait_for_function("!AstralAnimator.scene().playing && AstralAnimator.scene().time===0 && AstralPresentationD16D.status().presenting")
    assert float(page.locator("#astral-d16d-range").input_value())==0
    page.locator("#astral-d16d-play").click()
    page.wait_for_function("AstralAnimator.scene().playing && AstralAnimator.scene().time>0.1")
    before_return=page.evaluate("AstralAnimator.scene().time")
    page.locator("#astral-d16d-edit").click()
    page.wait_for_function("!AstralPresentationD16D.status().presenting && AstralAnimator.scene().playing && AstralMenuCore01.status().uiOwner==='native-workspace'")
    assert page.locator("#menu-core01-bar").is_visible()
    assert not page.locator("#astral-d16d-mini").is_visible()
    assert page.locator("#astral-animation-dock").is_visible()
    assert page.evaluate("AstralAnimator.scene().time")>=before_return
    # FULLSCREEN01c: native browser fullscreen is independent of D16D.
    # Run the actual command, not a synthetic API invocation.
    if page.evaluate("document.fullscreenEnabled && typeof document.documentElement.requestFullscreen==='function'"):
        fullscreen_before=world_snapshot(page)
        clock_before=page.evaluate("AstralAnimator.scene().time")
        page.locator("[data-root='camera']").click()
        page.locator("[data-command='camera.fullscreen']").click()
        page.wait_for_function("document.fullscreenElement===document.documentElement")
        # fullscreenchange is dispatched asynchronously after fullscreenElement changes.
        page.locator("#menu-core02-fullscreen-close").wait_for(state="visible",timeout=5000)
        assert page.locator("#menu-core02-fullscreen-close").is_visible()
        assert page.evaluate("AstralAnimator.scene().playing && !AstralPresentationD16D.status().presenting")
        page.locator("#menu-core02-fullscreen-close").click()
        page.wait_for_function("!document.fullscreenElement && document.getElementById('menu-core02-fullscreen-close').hidden")
        assert page.evaluate("AstralAnimator.scene().playing && AstralAnimator.scene().time")>=clock_before
        assert world_snapshot(page)==fullscreen_before
        print("FULLSCREEN01c PASS native enter/close while playing "+str(page.viewport_size),flush=True)
    else:
        page.locator("[data-root='camera']").click()
        assert page.locator("[data-command='camera.fullscreen']").is_disabled()
        page.locator("#menu-core01-close").click()
        assert page.evaluate("AstralAnimator.scene().playing")
        print("FULLSCREEN01c native API unavailable; ordinary workspace preserved "+str(page.viewport_size),flush=True)
    # The native editing transport, not navigation, must pause playback.
    page.locator("#astral-anim-play").click()
    page.wait_for_function("!AstralAnimator.scene().playing")
    assert page.evaluate("AstralAnimator.scene().time")>=before_return
    page.locator("#astral-anim-play").click()
    page.wait_for_function("AstralAnimator.scene().playing")
    page.locator("#astral-anim-stop").click()
    page.wait_for_function("!AstralAnimator.scene().playing && AstralAnimator.scene().time===0 && !AstralPresentationD16D.status().presenting")
    assert float(page.locator("#astral-anim-time").input_value())==0
    page.locator("#astral-anim-play").click()
    page.wait_for_function("AstralAnimator.scene().playing && AstralAnimator.scene().time>0.1")
    page.locator("#astral-anim-play").click()
    page.wait_for_function("!AstralAnimator.scene().playing")
    after=page.evaluate("AstralAnimator.scene()")
    assert after["entries"]==scene["entries"] and after["timeline"]==scene["timeline"],(scene,after)
    assert world_snapshot(page)==before,"Presentation changed saved world"
    stable(idle,page.evaluate(STATE))
    print("FULLSCREEN01b PASS native presentation and editing pause/stop/restart, view-only return, unchanged world "+str(page.viewport_size),flush=True)
    page.locator("[data-root='animate']").click()
    page.locator("[data-command='animate.route']").click()
    page.wait_for_function("AstralAnimator.scene().mode==='route'")
    pane=page.locator("#astral-anim-pane")
    pane.get_by_role("button",name="+ Uusi reitti",exact=True).click()
    page.wait_for_function("AstralRoutesD07a.status().count>0")
    created=page.evaluate("AstralRoutesD07a.get()")
    assert created["ownerId"]==fixture and not created["points"],created
    pane.get_by_role("button",name="Piste",exact=True).click()
    page.wait_for_function("AstralRoutesD07a.status().mode==='point' && AstralMenuCore01.status().transaction")
    assert not page.evaluate("AstralActorUiCamera01.status().drawArmed")
    page.wait_for_function("document.getElementById('menu-core01-state').textContent==='Reitti · Piste'")
    before=page.evaluate(STATE)
    page.locator("[data-root='camera']").click()
    assert not page.locator("#menu-core01-panel").is_visible()
    assert not page.evaluate("document.getElementById('stage').inert")
    assert page.evaluate("AstralRoutesD07a.status().mode")=="point"
    assert page.evaluate("AstralRoutesD07a.serialize()")==before["routes"]
    if page.viewport_size["height"]>page.viewport_size["width"]:
        client=context.new_cdp_session(page)
        p=points(page);x,y=p["x"],p["y"]
        touch(client,"touchStart",(x,y))
        touch(client,"touchEnd")
        page.wait_for_function("AstralRoutesD07a.get().points.length===1")
        assert page.evaluate(STATE)["draft"]==before["draft"],"route point created drawing"
        assert page.evaluate(STATE)["board"]["strokes"]==before["board"]["strokes"]
    route_saved=page.evaluate("AstralRoutesD07a.serialize()")
    pane.get_by_role("button",name="Kamera",exact=True).click()
    page.wait_for_function("AstralRoutesD07a.status().mode==='camera' && !AstralMenuCore01.status().transaction")
    page.locator("[data-root='animate']").click()
    page.locator("[data-command='animate.tracks']").click()
    page.wait_for_function("AstralAnimator.scene().mode==='tracks'")
    assert page.evaluate("AstralRoutesD07a.serialize()")==route_saved,"route lost on navigation"
    assert not page.evaluate("AstralActorUiCamera01.status().drawArmed")
    assert not page.evaluate("document.getElementById('stage').inert")
    ownership_snapshot(page,"route-owner-released")
    page.evaluate("window.__own01Audit?.stop()")
    print("MENU-CORE01J PASS route ownership and native camera return "+str(page.viewport_size),flush=True)
    # W: the browser chooser is invoked by the shared command; genuine ZIP
    # bytes exercise the native mesh parser and isolated local print library.
    import io
    import zipfile
    page.locator("[data-root='animate']").click()
    page.locator("[data-command='animate.workspace']").click()
    page.wait_for_function("!AstralAnimator.scene().enabled")
    before=world_snapshot(page)
    idle=page.evaluate(STATE)
    initial=page.evaluate("Astral3MFD12.status()")
    page.locator("[data-root='models']").click()
    with page.expect_file_chooser() as cancelled:
        page.locator("[data-command='models.import3mf']").click()
    cancelled.value.set_files([])
    assert page.evaluate("Astral3MFD12.status()")==initial
    assert world_snapshot(page)==before
    stable(idle,page.evaluate(STATE))
    page.locator("[data-root='models']").click()
    with page.expect_file_chooser() as invalid:
        page.locator("[data-command='models.import3mf']").click()
    invalid.value.set_files({"name":"invalid.3mf","mimeType":"application/zip","buffer":b"invalid"})
    page.wait_for_function("!AstralMenuImport3MF.status().busy && AstralMenuImport3MF.status().result!==null")
    rejected=page.evaluate("AstralMenuImport3MF.status().result")
    print("MENU-CORE01W1 invalid archive "+json.dumps(rejected,ensure_ascii=False),flush=True)
    assert rejected["ok"] is False and "3MF-tiedoston koko ei kelpaa" in rejected.get("error",""),rejected
    assert page.evaluate("typeof window.fflate?.unzipSync==='function'"),"Local ZIP reader did not load"
    assert page.evaluate("Astral3MFD12.status()")==initial
    assert world_snapshot(page)==before
    stable(idle,page.evaluate(STATE))
    mesh="""<?xml version="1.0" encoding="UTF-8"?>
    <model unit="millimeter" xmlns="http://schemas.microsoft.com/3dmanufacturing/core/2015/02">
    <resources><object id="1" type="model" name="Testitetraedri"><mesh>
    <vertices><vertex x="0" y="0" z="0"/><vertex x="10" y="0" z="0"/>
    <vertex x="0" y="10" z="0"/><vertex x="0" y="0" z="10"/></vertices>
    <triangles><triangle v1="0" v2="2" v3="1"/><triangle v1="0" v2="1" v3="3"/>
    <triangle v1="0" v2="3" v3="2"/><triangle v1="1" v2="2" v3="3"/></triangles>
    </mesh></object></resources><build><item objectid="1"/></build></model>"""
    archive=io.BytesIO()
    with zipfile.ZipFile(archive,"w",compression=zipfile.ZIP_DEFLATED) as z:
        z.writestr("3D/3dmodel.model",mesh)
        z.writestr("[Content_Types].xml",'<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="model" ContentType="application/vnd.ms-package.3dmanufacturing-3dmodel+xml"/></Types>')
        z.writestr("_rels/.rels",'<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rel0" Type="http://schemas.microsoft.com/3dmanufacturing/2013/01/3dmodel" Target="/3D/3dmodel.model"/></Relationships>')
    page.locator("[data-root='models']").click()
    with page.expect_file_chooser() as chosen:
        page.locator("[data-command='models.import3mf']").click()
    chosen.value.set_files({"name":"tetraedri.3mf","mimeType":"application/zip","buffer":archive.getvalue()})
    try:
        page.wait_for_function("!AstralMenuImport3MF.status().busy && AstralMenuImport3MF.status().result!==null")
    finally:
        print("MENU-CORE01W1 import outcome "+json.dumps(page.evaluate("""() => ({
            import:AstralMenuImport3MF.status(),mesh:Astral3MFD12.status(),
            zipReady:typeof window.fflate?.unzipSync==='function',
            notice:document.getElementById('astral-3mf-status')?.textContent,
            board:AstralBoard3D.getStatus(),
            library:document.getElementById('astral-assembly-select')?.options.length
        })"""),ensure_ascii=False),flush=True)
    result=page.evaluate("AstralMenuImport3MF.status().result")
    assert result["ok"] is True,result
    page.wait_for_function("!document.getElementById('astral-3d-canvas').inert")
    assert result["parts"]==1 and result["triangles"]==4 and result["dimensionsMM"]==[10,10,10],result
    after=world_snapshot(page)
    assert after["strokes"]==before["strokes"]+1
    assert after["draft"]["strokes"][:-1]==before["draft"]["strokes"]
    assert after["draft"]["strokes"][-1]["_3mf"]["key"]==result["key"]
    assert after["actors"]==before["actors"] and after["routes"]==before["routes"]
    assert page.evaluate(STATE)["board"]["undoCount"]==idle["board"]["undoCount"]+1
    assert not page.evaluate("AstralActorUiCamera01.status().drawArmed || document.getElementById('astral-3d-canvas').inert")
    print("MENU-CORE01W PASS native chooser, invalid archive, exact four-triangle import "+str(page.viewport_size),flush=True)
    # B: exact original mesh and an assembly dependency, not just its wireframe.
    assembly=page.evaluate("""async () => {
        const positions=[0,0,0, 0,10,0, 10,0,0, 0,0,0, 10,0,0, 0,0,10,
          0,0,0, 0,0,10, 0,10,0, 10,0,0, 0,10,0, 0,0,10];
        const make=(key,extra={})=>({schema:'ASTRAL_REACTOR_PART_V1',key,id:key,label:key,group:'test',
          complete:true,meshCount:1,sourceMeshCount:1,copiedTriangles:4,sourceTriangles:4,
          mmPerWorldUnit:1,meshes:[{id:key,positions:Float64Array.from(positions),triangleCount:4,sourceTriangleCount:4}],...extra});
        const source=make('project-test-base'),support=make('project-test-support',{supportFor:source.key,supportOnly:true});
        await AstralPrintLibraryD12.importParts([source,support]);
        const preview=AstralPuzzleV1.preview(support);
        preview.plane=Astral3MFEditorD12.planeId();
        if(!Astral3MFEditorD12.addParts([preview]))throw Error('assembly fixture failed');
        return {source:source.key,support:support.key,positions};
    }""")
    # PROJECT-STORE01A: real saved project -> independent tab/device storage.
    note_key="astral.liitutaulu.note.v1"
    page.evaluate("k=>localStorage.setItem(k,'Projektin muistiinpano')",note_key)
    saved=page.evaluate("AstralProjectLibraryD16ZK.save('3MF-siirtotesti')")
    assert saved["ok"],saved
    packet=page.evaluate("id=>AstralProjectLibraryD16ZK.get(id)",saved["id"])
    key=result["key"]
    assert packet["registryVersion"]==1 and packet["state"][note_key]=="Projektin muistiinpano"
    by_key={p["key"]:p for p in packet["resources"]["assembly"]}
    assert set(by_key)=={assembly["source"],assembly["support"]},by_key
    assert by_key[assembly["support"]]["supportFor"]==assembly["source"]
    for part in by_key.values():
        assert part["meshes"][0]["positions"]==assembly["positions"]
    assert packet["resources"]["threeMF"][key]==page.evaluate("k=>localStorage.getItem('astral.3mf.archive.d12.'+k)",key)
    assert packet["state"]["astral.3d.draft.02cl.v1"]==page.evaluate("localStorage.getItem('astral.3d.draft.02cl.v1')")
    second=context.browser.new_context(viewport=page.viewport_size,is_mobile=True,has_touch=True,device_scale_factor=1,locale="fi-FI")
    second.route("**/*",asset)
    target=second.new_page()
    target.set_default_timeout(20000)
    try:
        target.goto(ORIGIN+"/liitutaulu/?view=3d&menuCore=1")
        target.wait_for_function("window.AstralMenuCore01 && window.AstralProjectLibraryD16ZK && AstralBoard3D.getStatus().loaded")
        assert target.evaluate("Astral3MFD12.status().storedModelKeys")==0
        bad=json.loads(json.dumps(packet))
        bad["resources"]["threeMF"]={}
        initial=world_snapshot(target)
        failed=target.evaluate("p=>AstralProjectLibraryD16ZK.importPacket(p)",bad)
        assert not failed["ok"] and "3mf-resource" in failed["reason"],failed
        assert world_snapshot(target)==initial
        assert target.evaluate("async()=> (await AstralProjectLibraryD16ZK.list()).length")==0
        bad=json.loads(json.dumps(packet))
        bad["resources"]["assembly"]=[p for p in bad["resources"]["assembly"] if p["key"]!=assembly["source"]]
        failed=target.evaluate("p=>AstralProjectLibraryD16ZK.importPacket(p)",bad)
        assert not failed["ok"] and "missing-assembly-resource" in failed["reason"],failed
        assert world_snapshot(target)==initial
        assert target.evaluate("async()=> (await AstralProjectLibraryD16ZK.list()).length")==0
        imported=target.evaluate("p=>AstralProjectLibraryD16ZK.importPacket(p)",packet)
        assert imported["ok"],imported
        assert world_snapshot(target)==initial
        opened=target.evaluate("id=>AstralProjectLibraryD16ZK.open(id,true)",imported["id"])
        assert opened["ok"],opened
        assert target.evaluate("k=>localStorage.getItem(k)",note_key)==packet["state"][note_key]
        assert target.evaluate("k=>localStorage.getItem('astral.3mf.archive.d12.'+k)",key)==packet["resources"]["threeMF"][key]
        assert target.evaluate("localStorage.getItem('astral.3d.draft.02cl.v1')")==packet["state"]["astral.3d.draft.02cl.v1"]
        target.reload()
        target.wait_for_function("k=>window.Astral3MFD12?.hasData(k) && AstralBoard3D.getStatus().loaded",arg=key)
        target.wait_for_function("k=>Array.from(document.getElementById('astral-assembly-select')?.options||[]).some(o=>o.value==='3mf:'+k+':0')",arg=key)
        metric=target.evaluate("k=>Astral3MFD12.metric({_3mf:{key:k,part:0}})",key)
        assert metric["originalDimensions"]==[10,10,10],metric
        assert target.evaluate("k=>Astral3MFEditorD12.proxies().some(p=>p._3mf.key===k)",key)
        restored=target.evaluate("""async keys=>{
            const parts=await AstralPrintLibraryD12.readProjectParts();
            return parts.filter(p=>keys.includes(p.key)).map(p=>({...p,meshes:p.meshes.map(m=>({...m,positions:Array.from(m.positions)}))}));
        }""",[assembly["source"],assembly["support"]])
        assert {p["key"]:p for p in restored}==by_key
        print("PROJECT-STORE01B PASS exact assembly meshes and support dependency on independent browser "+str(page.viewport_size),flush=True)
        print("PROJECT-STORE01A PASS independent browser resource restore and derived print mesh "+str(page.viewport_size),flush=True)
    finally:
        second.close()
    # C: a packet exceeding localStorage capacity belongs in IndexedDB.
    large=page.evaluate("""async id=>{
        const lib=AstralProjectLibraryD16ZK,doc=await lib.get(id);
        const mesh=doc.resources.assembly.find(p=>p.supportOnly).meshes[0];
        mesh.positions=Array.from({length:360000},(_,i)=>(i+1)/100003);
        mesh.triangleCount=mesh.sourceTriangleCount=40000;
        const support=doc.resources.assembly.find(p=>p.supportOnly);
        support.copiedTriangles=support.sourceTriangles=40000;
        doc.name='Suuri projektipaketti';
        const bytes=new Blob([JSON.stringify(doc)]).size;
        const saved=await lib.importPacket(doc);
        if(!saved.ok)return {saved,bytes};
        const restored=await lib.get(saved.id),part=restored.resources.assembly.find(p=>p.supportOnly);
        return {saved,bytes,length:part.meshes[0].positions.length,exact:part.meshes[0].positions.every((v,i)=>v===mesh.positions[i]),
          legacyStored:localStorage.getItem('astral.project.library.d16zk.item.'+saved.id)!==null};
    }""",saved["id"])
    assert large["saved"]["ok"] and large["bytes"]>5*1024*1024,large
    assert large["length"]==360000 and large["exact"] and not large["legacyStored"],large
    page.reload()
    page.wait_for_function("window.AstralProjectLibraryD16ZK && AstralBoard3D.getStatus().loaded")
    assert page.evaluate("async id=>(await AstralProjectLibraryD16ZK.get(id)).resources.assembly.find(p=>p.supportOnly).meshes[0].positions.length",large["saved"]["id"])==360000
    # Legacy migration: populate native tab storage before preview storage
    # installs its facade, then verify deletion cannot resurrect old rows.
    legacy={"schema":packet["schema"],"name":"Vanha projekti","created":packet["created"],"state":{k:None for k in ["astral.3d.draft.02cl.v1","astral.animation.scene.d05a.v1","astral.d16l.character.v1","astral.liitutaulu.local-draft.v1","astral.liitutaulu.luonnos2d.v1","astral.liitutaulu.xyz-objects.v1"]}}
    legacy["state"]["astral.3d.draft.02cl.v1"]=json.dumps({"version":1,"planes":[{"id":1,"yaw":0,"pitch":0}],"strokes":[]})
    old_id="legacy-test-01"
    third=context.browser.new_context(viewport=page.viewport_size,is_mobile=True,has_touch=True,device_scale_factor=1,locale="fi-FI")
    third.route("**/*",asset)
    old_index=json.dumps({"version":1,"items":[{"id":old_id,"name":legacy["name"],"created":legacy["created"]}]})
    seed={"astral.project.library.d16zk.index.v1":old_index,"astral.project.library.d16zk.item."+old_id:json.dumps(legacy)}
    third.add_init_script("(()=>{const entries="+json.dumps(seed)+";for(const [k,v] of Object.entries(entries)){const n='__astral.menuCore01.preview.v1:local:'+k;if(sessionStorage.getItem(n)===null)sessionStorage.setItem(n,v);}})()")
    old_page=third.new_page()
    old_page.set_default_timeout(20000)
    try:
        old_page.goto(ORIGIN+"/liitutaulu/?view=3d&menuCore=1")
        old_page.wait_for_function("window.AstralProjectLibraryD16ZK && AstralBoard3D.getStatus().loaded")
        assert old_page.evaluate("async id=>(await AstralProjectLibraryD16ZK.get(id)).name",old_id)==legacy["name"]
        assert old_page.evaluate("id=>localStorage.getItem('astral.project.library.d16zk.item.'+id)",old_id)==json.dumps(legacy)
        assert old_page.evaluate("id=>AstralProjectLibraryD16ZK.remove(id,true)",old_id)["ok"]
        old_page.reload()
        old_page.wait_for_function("window.AstralProjectLibraryD16ZK && AstralBoard3D.getStatus().loaded")
        assert old_page.evaluate("async()=> (await AstralProjectLibraryD16ZK.list()).length")==0
    finally:
        third.close()
    print("PROJECT-STORE01C PASS >5MiB IndexedDB packet, reload and preserved legacy migration "+str(page.viewport_size),flush=True)
    # X: all five project commands through the shared menu, native controls,
    # actual file chooser and confirmed clear/recover (not API-only shortcuts).
    page.wait_for_function("!document.querySelector('[data-root=project]').disabled")
    if page.evaluate("AstralAnimator.scene().enabled"):
        page.locator("[data-root='animate']").click()
        page.locator("[data-command='animate.workspace']").click()
        page.wait_for_function("!AstralAnimator.scene().enabled")
    before=world_snapshot(page)
    page.locator("[data-root='project']").click()
    assert page.locator("[data-command^='project.']").count()==5
    page.locator("[data-command='project.library']").click()
    native=page.locator("#astral-d16zk-project-library")
    native.wait_for(state="visible")
    page.wait_for_function("AstralMenuCore01.status().uiOwner==='native-panel' && document.getElementById('astral-3d-canvas').inert")
    assert world_snapshot(page)==before
    page.locator("#menu-core01-project-close").click()
    native.wait_for(state="hidden")
    page.locator("[data-root='project']").click()
    page.locator("[data-command='project.save']").click()
    page.locator("#astral-d16zk-project-name").fill("Valikkotallennus")
    page.locator("#astral-d16zk-save").click()
    page.wait_for_function("async()=>!AstralProjectLibraryD16ZK.busy() && (await AstralProjectLibraryD16ZK.list()).some(p=>p.name==='Valikkotallennus')")
    assert world_snapshot(page)==before
    # SAVEAS01: save a second named snapshot through the same native dialog.
    # The first snapshot and active XYZ world must remain unchanged.
    first=page.evaluate("async()=>{const l=AstralProjectLibraryD16ZK;const p=(await l.list()).find(p=>p.name==='Valikkotallennus');return {id:p.id,doc:await l.get(p.id)}}")
    assert first["id"] and first["doc"]
    page.locator("#menu-core01-project-close").click()
    native.wait_for(state="hidden")
    page.locator("[data-root='project']").click()
    page.locator("[data-command='project.save']").click()
    page.locator("#astral-d16zk-project-name").fill("Valikkotallennus1")
    page.locator("#astral-d16zk-save").click()
    page.wait_for_function("async()=>!AstralProjectLibraryD16ZK.busy() && (await AstralProjectLibraryD16ZK.list()).some(p=>p.name==='Valikkotallennus1')")
    second=page.evaluate("async()=>{const l=AstralProjectLibraryD16ZK;const p=(await l.list()).find(p=>p.name==='Valikkotallennus1');return {id:p.id,doc:await l.get(p.id)}}")
    assert second["id"]!=first["id"] and second["doc"]
    assert page.evaluate("id=>AstralProjectLibraryD16ZK.get(id)",first["id"])==first["doc"]
    assert world_snapshot(page)==before
    print("SAVEAS01 native project menu: distinct snapshots, original preserved, unchanged world",flush=True)
    page.locator("#menu-core01-project-close").click()
    page.locator("[data-root='project']").click()
    with page.expect_file_chooser() as chooser:
        page.locator("[data-command='project.import']").click()
    chooser.value.set_files({"name":"valikko.json","mimeType":"application/json","buffer":json.dumps(packet).encode()})
    page.wait_for_function("async()=>!AstralProjectLibraryD16ZK.busy() && (await AstralProjectLibraryD16ZK.list()).length===5")
    assert world_snapshot(page)==before
    page.locator("#menu-core01-project-close").click()
    page.locator("[data-root='project']").click()
    page.locator("[data-command='project.clear']").click()
    page.locator("#k054-dialog").wait_for(state="visible")
    page.locator("#k054-cancel").click()
    assert world_snapshot(page)==before
    page.locator("[data-root='project']").click()
    page.locator("[data-command='project.clear']").click()
    with page.expect_navigation():
        page.locator("#k054-skip").click()
    page.wait_for_function("window.AstralMenuCore01 && AstralBoard3D.getStatus().loaded")
    assert page.evaluate("AstralBoard3D.getStatus().strokes")==0
    assert page.evaluate("AstralAnimator.scene().entries.length")==0
    assert page.evaluate("async()=> (await AstralProjectLibraryD16ZK.list()).length")==5
    page.locator("[data-root='project']").click()
    page.once("dialog",lambda dialog:dialog.dismiss())
    page.locator("[data-command='project.recover']").click()
    assert page.evaluate("AstralBoard3D.getStatus().strokes")==0
    page.locator("#menu-core01-project-close").click()
    page.locator("[data-root='project']").click()
    page.once("dialog",lambda dialog:dialog.accept())
    with page.expect_navigation():
        page.locator("[data-command='project.recover']").click()
    page.wait_for_function("window.AstralMenuCore01 && AstralBoard3D.getStatus().loaded")
    page.wait_for_function("k=>Astral3MFD12.hasData(k)",arg=key)
    assert page.evaluate("AstralBoard3D.getStatus().strokes")==before["strokes"]
    assert page.evaluate("AstralAnimator.scene().entries.map(e=>e.id)")==before["actors"]
    assert page.evaluate("AstralRoutesD07a.serialize()")==before["routes"]
    print("MENU-CORE01X PASS all five project menu commands, safe clear and full recovery "+str(page.viewport_size),flush=True)
    assert not guard_failed,"OWN01B4A mandatory guard hit acceptance failed; see layout evidence and independent checks"
    if page.viewport_size["width"]<page.viewport_size["height"]:
        exercise_root_labels(context)
        exercise_approved_skin(context, asset)
    print("MENU-CORE01C pilot PASS "+str(page.viewport_size),flush=True)


def exercise_rig_native(page, context):
    """RIG01c5b: real generated editor with an isolated synthetic native rig.
    Fixture setup uses the existing draft format; edits use visible controls.
    No production project or sätkyukko model is changed.
    """
    group = "n3-rig-ci"
    def part(name, ident, parent, pts, **settings):
        return {"plane":1,"shape":"line","name":name,"color":"#f5e1b4","width":3,
                "_n3":group,"sourceId":ident,"points":pts,
                "jointRig":{"id":ident,"parent":parent,"pivotIndex":0,**settings}}
    strokes = [
        part("Testiroottori","rig-root",None,[[-.7,0,0],[0,0,0],[.7,0,0]]),
        part("Testiliuku","rig-child","rig-root",[[.7,0,0],[1.2,0,0]],slideLimits={"x":[-1,1]})
    ]
    draft = {"version":1,"planes":[{"id":1,"yaw":0,"pitch":0}],"strokes":strokes}
    actor = "group:"+group
    scene = {"version":1,"entries":[{"id":actor,"clip":"idle","start":0,"position":[0,0,0],"rotation":[0,0,0],"jointTracks":[]}]}
    # Use the same portable project import/open transaction as the editor.
    # Raw pre-boot scene seeding can be cleared by ordinary workspace startup.
    page.goto(ORIGIN+"/liitutaulu/?view=3d&menuCore=1&menuSkin=1&lang=fi")
    page.wait_for_function("window.AstralProjectLibraryD16ZK && window.AstralMenuCore02Skin?.status().active && window.AstralBoard3D?.getStatus().loaded")
    template=page.evaluate("""async()=>{
      const lib=AstralProjectLibraryD16ZK,saved=await lib.save('RIG CI pohja');
      if(!saved.ok)throw Error(JSON.stringify(saved));
      return await lib.get(saved.id);
    }""")
    template["name"]="RIG CI nivelmalli"
    # The native editor hydrates stable magnet IDs/anchors on open and writes
    # them on the next geometry save. Seed the canonical native metadata in
    # this synthetic fixture before import, so the strict original-draft
    # comparison measures placement, not deferred legacy migration.
    draft["strokes"]=page.evaluate("""parts=>parts.map((p,i)=>{
      const uid='rig-ci-anchor-'+i;
      const anchors=AstralMagnetXYZB13C7.path(p.points,{dotTolerance:.006,closeTolerance:.006});
      return {...p,_b13cUID:uid,_b13c6:{version:1,objectId:uid,unlocked:[]},
        _b13c7:{version:1,objectId:uid,kind:p.shape,anchors:anchors.map(a=>({role:a.role,point:a.point.slice(),locked:true})),unlockedRoles:[]}};
    })""",draft["strokes"])
    template["state"]["astral.3d.draft.02cl.v1"]=json.dumps(draft)
    template["state"]["astral.animation.scene.d05a.v1"]=json.dumps(scene)
    imported=page.evaluate("p=>AstralProjectLibraryD16ZK.importPacket(p)",template)
    assert imported["ok"],imported
    opened=page.evaluate("id=>AstralProjectLibraryD16ZK.open(id,true)",imported["id"])
    assert opened["ok"],opened
    page.reload()
    page.wait_for_function("window.AstralMenuCore02Skin?.status().active && window.AstralBoard3D?.getStatus().loaded && window.AstralAnimator?.scene().entries.length===1")
    fixture=page.evaluate("""id=>({entities:AstralAnimationBridge.entities(),resolved:AstralAnimationBridge.resolve(id),parts:AstralAnimationBridge.rigParts(id),draft:JSON.parse(localStorage.getItem('astral.3d.draft.02cl.v1')||'null')?.strokes?.map(s=>({id:s.sourceId,group:s._n3,rig:s.jointRig})),working:AstralProjectLibraryD16ZK.working()})""",actor)
    print("RIG01c5b fixture "+json.dumps(fixture),flush=True)
    assert len(fixture["parts"])==2 and all(p["jointRig"] for p in fixture["parts"]),fixture
    assert {p["sourceId"] for p in fixture["parts"]}=={"rig-root","rig-child"},fixture
    before=page.evaluate("JSON.parse(localStorage.getItem('astral.3d.draft.02cl.v1')).strokes")
    page.evaluate("id=>{AstralAnimator.enter();return AstralAnimator.addExisting(id);}",actor)
    page.wait_for_function("AstralAnimator.scene().mode==='tracks'")
    pane=page.locator("#astral-anim-pane")
    pane.get_by_role("button",name="Sisäinen liike",exact=True).click()
    page.wait_for_function("AstralAnimator.scene().mode==='motion'")
    pane.get_by_text("Mekaaniset nivelkanavat",exact=True).click()
    pane.get_by_label("Osa",exact=True).select_option("rig-root")
    pane.get_by_label("Akseli",exact=True).select_option("z")
    pane.get_by_label("Nopeus °/s",exact=True).fill("90")
    pane.get_by_role("button",name="Esikatsele",exact=True).click()
    assert page.evaluate("AstralAnimator.scene().entries[0].mechanismTracks||[]")==[]
    pane.get_by_role("button",name="Vahvista liike",exact=True).click()
    page.wait_for_function("AstralAnimator.scene().entries[0].mechanismTracks?.some(t=>t.partId==='rig-root'&&t.rate===90)")
    def reopen():
        pane.get_by_text("Mekaaniset nivelkanavat",exact=True).click()
    reopen()
    pane.get_by_label("Osa",exact=True).select_option("rig-child")
    pane.get_by_label("Liiketyyppi",exact=True).select_option("slide")
    pane.get_by_label("Akseli",exact=True).select_option("x")
    pane.get_by_label("Loppusiirtymä XYZ",exact=True).fill("1")
    pane.get_by_role("button",name="Vahvista liike",exact=True).click()
    page.wait_for_function("AstralAnimator.scene().entries[0].mechanismTracks.length===2")
    reopen()
    pane.get_by_label("Osa",exact=True).select_option("rig-root")
    pane.get_by_text("Nivelpiste ja liikerajat",exact=True).click()
    pane.get_by_label("Nivelpisteen indeksi",exact=True).fill("1")
    pane.get_by_role("button",name="Esikatsele nivelasetukset",exact=True).click()
    assert page.evaluate("AstralAnimator.scene().entries[0].rigOverrides||[]")==[]
    pane.get_by_role("button",name="Vahvista nivelasetukset",exact=True).click()
    page.wait_for_function("AstralAnimator.scene().entries[0].rigOverrides?.[0]?.pivotIndex===1")
    pane.get_by_role("button",name="↶ Kumoa nivelmuutos",exact=True).click()
    assert page.evaluate("AstralAnimator.scene().entries[0].rigOverrides||[]")==[]
    pane.get_by_role("button",name="↷ Tee uudelleen",exact=True).click()
    assert page.evaluate("AstralAnimator.scene().entries[0].rigOverrides[0].pivotIndex")==1
    # Seek the common scene clock, not a second animation engine.
    page.evaluate("AstralAnimator.previewAt(0)")
    # Real touch in both viewports. No test-only picking entry point.
    reopen()
    pane.get_by_text("Nivelpiste ja liikerajat",exact=True).click()
    pivot=pane.get_by_label("Nivelpisteen indeksi",exact=True)
    assert pivot.input_value()=="1"
    initial_scene=page.evaluate("AstralAnimator.scene().entries[0]")
    def pick_vertex(viewport):
        pane.get_by_role("button",name="Valitse magneetilla",exact=True).click()
        page.wait_for_function("AstralJointD07f.status().armed",timeout=5000)
        point=page.evaluate("""([id,viewport])=>{
          const surface=document.getElementById(viewport==='aux'?'astral-mini-surface':'astral-3d-canvas');
          for(const index of [0,2]){
            const xyz=AstralAnimationBridge.rigPivotPoint(id,'rig-root',index);
            const p=viewport==='aux'?AstralMiniView01.project(xyz):AstralAnimationBridge.project(xyz);
            if(p&&Number.isFinite(p.x)&&Number.isFinite(p.y)&&document.elementFromPoint(p.x,p.y)===surface)return {x:p.x,y:p.y,index};
          }
          return null;
        }""",[actor,viewport])
        assert point,{"viewport":viewport,"mini":page.evaluate("AstralMiniView01.status()"),"camera":page.evaluate("AstralBoard3D.getStatus().camera")}
        camera=page.evaluate("AstralBoard3D.getStatus().camera")
        mini_before=page.evaluate("""id=>AstralMiniView01.status().visible?AstralMiniView01.project(AstralAnimationBridge.rigPivotPoint(id,'rig-root',0)):null""",actor)
        page.touchscreen.tap(point["x"],point["y"])
        page.wait_for_function("!AstralJointD07f.status().armed",timeout=5000)
        page.wait_for_function("i=>AstralJointD07g.status()?.index===i",arg=point["index"],timeout=5000)
        assert pivot.input_value()==str(point["index"])
        assert page.evaluate("AstralJointD07g.status().partId")=="rig-root"
        assert page.evaluate("AstralAnimator.scene().entries[0]")==initial_scene
        assert page.evaluate("AstralBoard3D.getStatus().camera")==camera
        assert page.evaluate("""id=>AstralMiniView01.status().visible?AstralMiniView01.project(AstralAnimationBridge.rigPivotPoint(id,'rig-root',0)):null""",actor)==mini_before
        assert not page.evaluate("AstralActorUiCamera01.status().drawArmed")
        assert page.evaluate("JSON.parse(localStorage.getItem('astral.3d.draft.02cl.v1')).strokes")==before
        pane.get_by_role("button",name="Peruuta magneettivalinta",exact=True).click()
        assert pivot.input_value()=="1"
        assert page.evaluate("AstralJointD07g.status()") is None
        print("RIG01c5c actual touch "+viewport+" "+json.dumps(point),flush=True)
    pick_vertex("main")
    rabbit_hit=page.evaluate("""()=>{const b=document.getElementById('rabbit'),r=b.getBoundingClientRect();for(const u of [.2,.8,.1,.9])for(const v of [.5,.25,.75]){const x=r.left+u*r.width,y=r.top+v*r.height;if(document.elementFromPoint(x,y)===b)return {x,y};}return null;}""")
    assert rabbit_hit,"auxiliary opener must be reachable"
    page.touchscreen.tap(rabbit_hit["x"],rabbit_hit["y"])
    page.wait_for_function("AstralMiniView01.status().visible && AstralMiniView01.status().rendered>0",timeout=5000)
    page.locator("#astral-mini-directions").click()
    page.locator("[data-mini-direction='front']").click()
    pick_vertex("aux")
    page.locator("#astral-mini-close").click()
    assert not page.evaluate("AstralMiniView01.status().visible")
    print("RIG01c5c PASS actual main/auxiliary touch, native marker, cancel, unchanged camera and source",flush=True)
    start=page.evaluate("id=>AstralAnimationBridge.partCenters(id)",actor)
    page.evaluate("AstralAnimator.previewAt(1)")
    moved=page.evaluate("id=>AstralAnimationBridge.partCenters(id)",actor)
    assert start!=moved,(start,moved)
    page.evaluate("AstralAnimator.previewAt(0)")
    assert page.evaluate("id=>AstralAnimationBridge.partCenters(id)",actor)==start
    assert page.evaluate("JSON.parse(localStorage.getItem('astral.3d.draft.02cl.v1')).strokes")==before
    saved=page.evaluate("JSON.parse(localStorage.getItem('astral.animation.scene.d05a.v1')).entries[0]")
    page.evaluate("AstralAnimator.exit()")
    page.reload()
    page.wait_for_function("window.AstralAnimator?.scene().entries[0]?.rigOverrides?.[0]?.pivotIndex===1")
    after=page.evaluate("AstralAnimator.scene().entries[0]")
    assert after["mechanismTracks"]==saved["mechanismTracks"]
    assert after["rigOverrides"]==saved["rigOverrides"]
    assert page.evaluate("JSON.parse(localStorage.getItem('astral.3d.draft.02cl.v1')).strokes")==before
    print("RIG01c5b PASS generated browser native rig, visible spin/slide/pivot edits, preview/history, shared seek and reload",flush=True)
    # Independent native Da Vinci actors, using the existing placement path.
    page.wait_for_function("window.AstralPlace01Native && window.AstralMenuCore02Skin?.status().active")
    assert page.evaluate("AstralPlace01Native.characterCatalog().some(p=>p.id==='puppet'&&p.ready)")
    api="AstralPlace01Native"
    original=page.evaluate("JSON.parse(localStorage.getItem('astral.3d.draft.02cl.v1')).strokes")
    assert page.evaluate(api+".startCharacter('puppet')")
    assert page.evaluate(api+".set(-2.5,0,'absolute',0)")
    assert page.evaluate(api+".characterPreview().parts")==11
    assert page.evaluate("JSON.parse(localStorage.getItem('astral.3d.draft.02cl.v1')).strokes")==original
    assert page.evaluate(api+".cancel()")
    assert page.evaluate("JSON.parse(localStorage.getItem('astral.3d.draft.02cl.v1')).strokes")==original
    for x in (-2.5,2.5):
        assert page.evaluate(api+".startCharacter('puppet')")
        assert page.evaluate("x=>AstralPlace01Native.set(x,0,'absolute',0)",x)
        assert page.evaluate(api+".characterPreview().parts")==11
        assert page.evaluate(api+".commit()")
    actors=page.evaluate("""()=>AstralAnimationBridge.entities().filter(e=>e.name==='Sätkyukko').map(e=>({id:e.id,parts:AstralAnimationBridge.rigParts(e.id)}))""")
    assert len(actors)==2 and actors[0]["id"]!=actors[1]["id"],actors
    assert all(len(a["parts"])==11 and all(p["jointRig"] for p in a["parts"]) for a in actors),actors
    assert len({p["sourceId"] for a in actors for p in a["parts"]})==22
    draft=page.evaluate("JSON.parse(localStorage.getItem('astral.3d.draft.02cl.v1')).strokes")
    # Preserve the full original prefix, including all stable anchor data.
    # A failure now reports exact changed fields rather than a bare assertion.
    if draft[:len(original)]!=original:
        changes=[]
        for i,(before_part,after_part) in enumerate(zip(original,draft)):
            for key in sorted(set(before_part)|set(after_part)):
                if key not in before_part or key not in after_part or before_part[key]!=after_part[key]:
                    changes.append({"part":i,"key":key,"before":before_part.get(key),"after":after_part.get(key)})
        print("RIG01d1 source differences "+json.dumps(changes),flush=True)
    assert draft[:len(original)]==original
    assert len(draft)==len(original)+22
    assert all(not p.get("k04oPuppet") and p["puppetSurface"]["asset"]=="vitruvian-man.webp" for p in draft[len(original):])
    page.reload()
    page.wait_for_function("window.AstralBoard3D?.getStatus().loaded && window.AstralMenuCore02Skin?.status().active")
    assert page.evaluate("JSON.parse(localStorage.getItem('astral.3d.draft.02cl.v1')).strokes")==draft
    print("RIG01d1 PASS native preview/cancel, two independently placed 11-part Da Vinci rigs and reload; original texture coordinates retained",flush=True)
    page.wait_for_function("window.AstralPuppetTexture01?.status().ready && AstralPuppetTexture01.status().faces>0",timeout=15000)
    texture=page.evaluate("AstralPuppetTexture01.status()")
    expected=sum(len(p["skin"]["faces"]) for p in draft[len(original):])
    assert texture["faces"]==expected and texture["frames"]>0 and texture["width"]>0 and texture["height"]>0,texture
    assert not texture["failed"],texture
    # The existing second viewport draws the same native buffer and shader.
    assert page.evaluate("AstralMiniView01.toggle(true)")
    page.wait_for_function("AstralMiniView01.status().visible && AstralMiniView01.status().rendered>0")
    assert page.evaluate("AstralPuppetTexture01.status().ready")
    assert page.evaluate("AstralMiniView01.toggle(false)")
    assert page.evaluate("JSON.parse(localStorage.getItem('astral.3d.draft.02cl.v1')).strokes")==draft
    print("RIG01d2 PASS bundled Da Vinci image uploaded to native WebGL, shared viewport, original XYZ/UV retained "+json.dumps(texture),flush=True)
    # VIEW-LAYERS01f3b: actual owned menu and independent native draw batches.
    both_before=page.evaluate("AstralProjectLibraryD16ZK.snapshot()")
    both_main=page.evaluate("AstralViewLayers01.viewportState('main')")
    both_camera=page.evaluate("AstralBoard3D.getStatus().camera")
    page.locator("#menu-core02-views").click()
    target=page.locator("#menu-core02-view-target")
    target.select_option("aux")
    page.locator("[data-view-layer='whole']").uncheck()
    page.locator("[data-view-layer='bones']").check()
    page.locator("[data-view-layer='joints']").check()
    assert page.evaluate("AstralViewLayers01.viewportState('main')")==both_main
    assert page.evaluate("!AstralViewLayers01.viewportState('aux').whole && AstralViewLayers01.viewportState('aux').bones")
    target.select_option("main")
    assert page.locator("[data-view-layer='whole']").is_checked()==both_main["whole"]
    target.select_option("aux")
    assert not page.locator("[data-view-layer='whole']").is_checked()
    page.locator("#menu-core02-views").click()
    assert page.evaluate("AstralMiniView01.toggle(true)")
    page.wait_for_function("AstralMiniView01.status().visible && AstralViewLayers01.auxiliaryPass()?.shared===false && AstralViewLayers01.auxiliaryPass().flags.whole===false",timeout=10000)
    both_pass=page.evaluate("AstralViewLayers01.auxiliaryPass()")
    assert both_pass["markers"]>0 and both_pass["faces"]==0 and both_pass["vertices"]>0,both_pass
    assert page.evaluate("AstralViewLayers01.viewportState('main')")==both_main
    assert page.evaluate("AstralBoard3D.getStatus().camera")==both_camera
    assert page.evaluate("AstralProjectLibraryD16ZK.snapshot()")==both_before
    assert page.evaluate("!document.querySelector('#astral-mini-view01 canvas')")
    assert page.evaluate("AstralMiniView01.toggle(false)")
    page.locator("#menu-core02-views").click()
    page.locator("#menu-core02-view-target").select_option("aux")
    page.locator("#menu-core02-views-reset").click()
    assert page.evaluate("AstralViewLayers01.viewportState('aux')")==page.evaluate("AstralViewLayers01.viewportDefaults()")
    page.locator("#menu-core02-view-target").select_option("main")
    page.locator("#menu-core02-views").click()
    assert page.evaluate("AstralViewLayers01.viewportState('main')")==both_main
    assert page.evaluate("AstralProjectLibraryD16ZK.snapshot()")==both_before
    print("VIEW-LAYERS01f3b PASS real viewport target controls, separate native batch, shared canvas, exact camera/project and independent reset",flush=True)
    # Original UFO native group, no legacy singleton binding.
    original=page.evaluate("JSON.parse(localStorage.getItem('astral.3d.draft.02cl.v1')).strokes")
    legacy=page.evaluate("AstralUfoTransportD17D.crafts().map(c=>c.id)")
    assert page.evaluate(api+".characterCatalog().some(p=>p.id==='ufo'&&p.ready)")
    assert page.evaluate(api+".startCharacter('ufo')")
    assert page.evaluate(api+".set(0,3,'absolute',0)")
    assert page.evaluate(api+".characterPreview().parts")==298
    assert page.evaluate(api+".cancel()")
    assert page.evaluate("JSON.parse(localStorage.getItem('astral.3d.draft.02cl.v1')).strokes")==original
    assert page.evaluate(api+".startCharacter('ufo')")
    assert page.evaluate(api+".set(0,3,'absolute',0)")
    assert page.evaluate(api+".commit()")
    ufo=page.evaluate("AstralAnimationBridge.entities().find(e=>e.name==='UFO'&&e.count===298)")
    assert ufo,ufo
    parts=page.evaluate("id=>AstralAnimationBridge.rigParts(id)",ufo["id"])
    assert len(parts)==298 and all(p["jointRig"] for p in parts)
    assert page.evaluate("AstralUfoTransportD17D.crafts().map(c=>c.id)")==legacy
    saved_ufo=page.evaluate("JSON.parse(localStorage.getItem('astral.3d.draft.02cl.v1')).strokes")
    assert saved_ufo[:len(original)]==original
    assert len(saved_ufo)==len(original)+298
    rotor=next(p for p in saved_ufo[len(original):] if p["ufoGroup"]=="rotor")
    assert rotor["jointRig"]["pivotIndex"]==len(rotor["points"])-1
    assert all(max(edge)<rotor["jointRig"]["pivotIndex"] for edge in rotor["edges"])
    result=page.evaluate("""([id,rotor])=>{
      const p=AstralAnimationBridge.rigParts(id),before=JSON.stringify(p);
      const entry={mechanismTracks:[{partId:rotor,kind:'spin',axis:'y',rate:90,phase:0,start:0,space:'local'}]};
      const moved=JSON.parse(before),out=AstralJointD07f.pose(moved,entry,1);
      const changed=moved.filter((x,i)=>JSON.stringify(x.points)!==JSON.stringify(p[i].points)).map(x=>x.sourceId);
      return {ok:out.ok,changed,unchanged:JSON.stringify(AstralAnimationBridge.rigParts(id))===before};
    }""",[ufo["id"],rotor["sourceId"]])
    expected={p["sourceId"] for p in saved_ufo[len(original):] if p["ufoGroup"]=="rotor"}
    assert result["ok"] and result["unchanged"] and set(result["changed"])==expected,result
    page.reload()
    page.wait_for_function("window.AstralBoard3D?.getStatus().loaded && window.AstralMenuCore02Skin?.status().active")
    assert page.evaluate("JSON.parse(localStorage.getItem('astral.3d.draft.02cl.v1')).strokes")==saved_ufo
    print("RIG01e1 PASS native UFO placement/cancel, 298 parts, shared rotor pose, legacy isolation, original draft and reload",flush=True)
    # Use the visible shared mechanism controls on the real 298-part UFO.
    legs=[p for p in saved_ufo[len(original):] if p["ufoGroup"]=="landing"]
    struts=[p for p in legs if p["jointRig"].get("slideLimits")]
    assert len(struts)==4 and len(legs)==8
    for i in range(4):
        assert legs[2*i+1]["jointRig"]["parent"]==struts[i]["jointRig"]["id"]
        assert struts[i]["jointRig"]["slideLimits"]["y"]==[0,.12]
    assert page.evaluate("id=>{AstralAnimator.enter();return AstralAnimator.addExisting(id);}",ufo["id"])
    page.wait_for_function("AstralAnimator.scene().mode==='tracks'")
    pane.get_by_role("button",name="Sisäinen liike",exact=True).click()
    page.wait_for_function("AstralAnimator.scene().mode==='motion'")
    reopen()
    pane.get_by_label("Osa",exact=True).select_option(rotor["sourceId"])
    pane.get_by_label("Akseli",exact=True).select_option("y")
    pane.get_by_label("Nopeus °/s",exact=True).fill("90")
    pane.get_by_role("button",name="Vahvista liike",exact=True).click()
    page.wait_for_function("id=>AstralAnimator.scene().entries.find(e=>e.id===id)?.mechanismTracks?.length===1",arg=ufo["id"])
    reopen()
    pane.get_by_label("Osa",exact=True).select_option(struts[0]["sourceId"])
    pane.get_by_label("Liiketyyppi",exact=True).select_option("slide")
    pane.get_by_label("Akseli",exact=True).select_option("y")
    pane.get_by_label("Loppusiirtymä XYZ",exact=True).fill("0.12")
    pane.get_by_role("button",name="Esikatsele",exact=True).click()
    assert page.evaluate("id=>AstralAnimator.scene().entries.find(e=>e.id===id).mechanismTracks.length",ufo["id"])==1
    pane.get_by_role("button",name="Vahvista liike",exact=True).click()
    page.wait_for_function("id=>AstralAnimator.scene().entries.find(e=>e.id===id)?.mechanismTracks?.length===2",arg=ufo["id"])
    # The native point API samples actual posed XYZ for this late-index part.
    def pivot_at(p):
        return page.evaluate("([id,part])=>AstralAnimationBridge.rigPivotPoint(id,part,0)",[ufo["id"],p["sourceId"]])
    # Also verify stationary hull in world coordinates, not only relative leg motion.
    hull=next(p for p in saved_ufo[len(original):] if p["ufoGroup"]=="hull")
    page.evaluate("AstralAnimator.previewAt(0)")
    hull_base=pivot_at(hull)
    bases=[pivot_at(p) for p in legs]
    assert all(v and len(v)==3 for v in bases),bases
    page.evaluate("AstralAnimator.previewAt(1)")
    moved=[pivot_at(p) for p in legs]
    assert pivot_at(hull)==hull_base,{"hull_before":hull_base,"hull_after":pivot_at(hull)}
    for i,(before,after) in enumerate(zip(bases,moved)):
        assert all(abs(a-b-(.06 if i<2 and k==1 else 0))<1e-6 for k,(b,a) in enumerate(zip(before,after))),[i,before,after]
    page.evaluate("AstralAnimator.previewAt(0)")
    assert [pivot_at(p) for p in legs]==bases
    saved_scene=page.evaluate("id=>AstralAnimator.scene().entries.find(e=>e.id===id)",ufo["id"])
    assert page.evaluate("JSON.parse(localStorage.getItem('astral.3d.draft.02cl.v1')).strokes")==saved_ufo
    page.evaluate("AstralAnimator.exit()")
    page.reload()
    page.wait_for_function("id=>window.AstralAnimator?.scene().entries.find(e=>e.id===id)?.mechanismTracks?.length===2",arg=ufo["id"])
    assert page.evaluate("id=>AstralAnimator.scene().entries.find(e=>e.id===id).mechanismTracks",ufo["id"])==saved_scene["mechanismTracks"]
    assert page.evaluate("JSON.parse(localStorage.getItem('astral.3d.draft.02cl.v1')).strokes")==saved_ufo
    print("RIG01e2 PASS visible UFO rotor and independent landing slide, common seek, scene reload and immutable baseline",flush=True)
    def service_snapshot_diff(stage, expected, actual):
        # Synthetic CI fixture only: report structural paths, never storage values.
        def paths(a, b, path="$", depth=0):
            if a == b and type(a) is type(b):
                return []
            if depth >= 8 or type(a) is not type(b):
                return [path]
            if isinstance(a, dict):
                out=[]
                for k in sorted(a.keys() | b.keys()):
                    p=path+"."+str(k)
                    out.extend([p] if k not in a or k not in b else paths(a[k],b[k],p,depth+1))
                    if len(out)>=12:
                        break
                return out[:12]
            if isinstance(a,list):
                out=[path+".length"] if len(a)!=len(b) else []
                for i,(x,y) in enumerate(zip(a,b)):
                    out.extend(paths(x,y,path+"["+str(i)+"]",depth+1))
                    if len(out)>=12:
                        break
                return out[:12]
            return [path]
        differences={}
        for key in sorted(expected.keys() | actual.keys()):
            if key not in expected or key not in actual:
                differences[key]=["missing-key"]
                continue
            x,y=expected[key],actual[key]
            if x==y:
                continue
            try:
                p=paths(json.loads(x),json.loads(y))
                differences[key]=p or ["serialization-only"]
            except (TypeError,ValueError):
                differences[key]=["presence-or-non-json"]
        print("MAINT-SUB01a DIAG "+stage+" "+json.dumps(differences,ensure_ascii=True),flush=True)
    # A service packet must contain ONLY the selected rotor and its own motion.
    before_service=page.evaluate("AstralProjectLibraryD16ZK.snapshot()")
    work=page.evaluate("id=>AstralProjectLibraryD16ZK.prepareUfoService(id,'rotor')",ufo["id"])
    assert work["ok"],work
    assert len(work["sourceIds"])==52 and len(work["boundary"])==1
    assert page.evaluate("AstralProjectLibraryD16ZK.snapshot()")==before_service
    sub=json.loads(work["packet"]["state"]["astral.3d.draft.02cl.v1"])
    subscene=json.loads(work["packet"]["state"]["astral.animation.scene.d05a.v1"])
    assert len(sub["strokes"])==52 and all(p["ufoGroup"]=="rotor" for p in sub["strokes"])
    assert len(subscene["entries"])==1 and len(subscene["entries"][0]["mechanismTracks"])==1
    assert all(v is None for k,v in work["packet"]["state"].items() if k not in ("astral.3d.draft.02cl.v1","astral.animation.scene.d05a.v1"))
    parent=page.evaluate("AstralProjectLibraryD16ZK.save('RIG CI huollon lähde')")
    assert parent["ok"],parent
    saved_parent_state=page.evaluate("async id=>(await AstralProjectLibraryD16ZK.get(id)).state",parent["id"])
    service_snapshot_diff("saved-parent",before_service,saved_parent_state)
    isolated=page.evaluate("p=>AstralProjectLibraryD16ZK.importPacket(p)",work["packet"])
    assert isolated["ok"],isolated
    assert page.evaluate("id=>AstralProjectLibraryD16ZK.open(id,true)",isolated["id"])["ok"]
    page.reload()
    page.wait_for_function("window.AstralBoard3D?.getStatus().loaded && window.AstralMenuCore02Skin?.status().active")
    parts=page.evaluate("id=>AstralAnimationBridge.rigParts(id)",work["workingActor"])
    assert len(parts)==52 and len(page.evaluate("AstralAnimationBridge.entities()"))==1
    assert page.evaluate("id=>AstralAnimator.scene().entries.find(e=>e.id===id).mechanismTracks.length",work["workingActor"])==1
    assert page.evaluate("id=>{AstralAnimator.enter();return AstralAnimator.addExisting(id);}",work["workingActor"])
    page.evaluate("AstralAnimator.previewAt(0)")
    probe=next(p for p in sub["strokes"] if p["sourceId"]==rotor["sourceId"])
    def sample_rotor():
        return page.evaluate("([id,p])=>AstralAnimationBridge.rigPivotPoint(id,p,0)",[work["workingActor"],probe["sourceId"]])
    p0=sample_rotor()
    page.evaluate("AstralAnimator.previewAt(1)")
    assert sample_rotor()!=p0
    page.evaluate("AstralAnimator.previewAt(0)")
    assert sample_rotor()==p0
    page.evaluate("AstralAnimator.exit()")
    assert page.evaluate("id=>AstralProjectLibraryD16ZK.open(id,true)",parent["id"])["ok"]
    opened_parent_state=page.evaluate("AstralProjectLibraryD16ZK.snapshot()")
    service_snapshot_diff("after-open",saved_parent_state,opened_parent_state)
    page.reload()
    page.wait_for_function("window.AstralBoard3D?.getStatus().loaded && window.AstralMenuCore02Skin?.status().active")
    restored_parent_state=page.evaluate("AstralProjectLibraryD16ZK.snapshot()")
    service_snapshot_diff("after-reload",opened_parent_state,restored_parent_state)
    service_snapshot_diff("end-to-end",before_service,restored_parent_state)
    assert restored_parent_state==before_service
    print("MAINT-SUB01a PASS isolated 52-part rotor workspace, shared clock test and source project restored unchanged",flush=True)

    # MAINT-SUB01b2: exercise the exact shared IndexedDB factory in Chromium.
    # An independent synthetic scope never touches the active rig project.
    factory_path=Path(__file__).resolve().parents[1]/"experiments"/"SCENE-CLOCK01"/"project-packets.mjs"
    factory=factory_path.read_text(encoding="utf-8").replace("export function createProjectPackets","function createProjectPackets",1)
    scope=page.evaluate("()=>crypto.randomUUID()")
    run_ticket_test="""async scope=>{
      const create=FACTORY;
      const session={getItem:()=>scope,setItem:()=>{throw Error('unexpected scope change')}};
      const storage={getItem:()=>null};
      const make=()=>create(indexedDB,storage,session,true,()=>[],'ci-item-','ci-recovery',16);
      const store=make(),check=(ok,label)=>{if(!ok)throw Error(label);};
      const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
      const reject=async(fn,label)=>{
        let reason='';try{await fn();}catch(e){reason=String(e.message);}
        check(reason.includes(label),'expected '+label+' got '+reason);
      };
      const packet=name=>({name,created:'2026-12-01T00:00:00Z',state:{fixture:name}});
      const root=packet('root'),motor=packet('motor'),rotor=packet('rotor'),leaf=packet('leaf');
      for(const [id,p] of [['root-ci',root],['motor-ci',motor],['rotor-ci',rotor],['leaf-ci',leaf]])await store.add(id,p);
      const ticket=(id,parentId,workId)=>({id,parentId,workId,origin:[1,2,3],sourceActor:'group:'+parentId,
        workingActor:'group:'+workId,sourceIds:['source-1'],boundary:[{joint:'test-boundary'}]});
      const a=ticket('ticket-a','root-ci','motor-ci'),b=ticket('ticket-b','motor-ci','rotor-ci'),c=ticket('ticket-c','rotor-ci','leaf-ci');
      check(eq(await store.maintenancePath(),{version:1,revision:0,levels:[]}),'initial');
      const p1=await store.changeMaintenancePath(0,[a]);
      check(p1.revision===1&&eq(p1.levels,[a]),'enter root');
      const p2=await store.changeMaintenancePath(1,[a,b,c]);
      check(p2.revision===2&&eq(p2.levels,[a,b,c]),'nested path');
      await reject(()=>store.changeMaintenancePath(1,[a]),'maintenance-path-conflict');
      await reject(()=>store.changeMaintenancePath(2,[a,{...b,parentId:'root-ci'}]),'maintenance-parent-mismatch');
      await reject(()=>store.changeMaintenancePath(2,[a,{...b,workId:'root-ci'}]),'maintenance-cycle');
      await reject(()=>store.changeMaintenancePath(2,[a,{...b,workId:'missing-ci'}]),'maintenance-packet-missing');
      for(const id of ['root-ci','motor-ci','rotor-ci','leaf-ci'])await reject(()=>store.remove(id),'maintenance-packet-in-use');
      check(eq(await store.maintenancePath(),p2),'rejected writes preserve path');
      return p2;
    }""".replace("FACTORY","("+factory+")",1)
    nested=page.evaluate(run_ticket_test,scope)
    assert nested["revision"]==2 and len(nested["levels"])==3
    page.reload()
    page.wait_for_function("window.AstralBoard3D?.getStatus().loaded && window.AstralMenuCore02Skin?.status().active")
    verify_ticket_test="""async ([scope,expected])=>{
      const create=FACTORY,store=create(indexedDB,{getItem:()=>null},
        {getItem:()=>scope},true,()=>[],'ci-item-','ci-recovery',16);
      const check=(ok,label)=>{if(!ok)throw Error(label);},eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
      const actual=await store.maintenancePath();
      check(eq(actual,expected),'reload persistence');
      const shorter=await store.changeMaintenancePath(actual.revision,actual.levels.slice(0,-1));
      check(shorter.revision===3&&shorter.levels.length===2,'one-level pop');
      await store.remove('leaf-ci');
      check((await store.get('motor-ci')).doc.state.fixture==='motor','parent unchanged');
      check((await store.get('root-ci')).doc.state.fixture==='root','root unchanged');
      const empty=await store.changeMaintenancePath(shorter.revision,[]);
      check(empty.revision===4&&empty.levels.length===0,'clear path metadata');
      check((await store.get('root-ci')).doc.state.fixture==='root','root still unchanged');
      return true;
    }""".replace("FACTORY","("+factory+")",1)
    assert page.evaluate(verify_ticket_test,[scope,nested])
    assert page.evaluate("AstralProjectLibraryD16ZK.snapshot()")==before_service
    print("MAINT-SUB01b2 PASS nested IndexedDB tickets, reload, stale revision, cycle, missing packet, deletion guard and path shortening",flush=True)

    # MAINT-SUB01b4: same production factory, real IDB transactions.
    # Return a child into its immediate parent, retain root and work packets.
    transaction_test="""async scope=>{
      const create=FACTORY;
      const store=create(indexedDB,{getItem:()=>null},{getItem:()=>scope},true,()=>[],'ci-item-','ci-recovery',16);
      const check=(ok,label)=>{if(!ok)throw Error(label);},eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
      const reject=async(fn,label)=>{
        let reason='';try{await fn();}catch(e){reason=String(e.message);}
        check(reason.includes(label),'expected '+label+' got '+reason);
      };
      const a={id:'return-a',parentId:'root-ci',workId:'motor-ci',origin:[1,2,3],sourceActor:'group:root-ci',workingActor:'group:motor-ci',sourceIds:['source-1'],boundary:[]};
      const b={...a,id:'return-b',parentId:'motor-ci',workId:'rotor-ci',sourceActor:'group:motor-ci',workingActor:'group:rotor-ci'};
      const current=await store.maintenancePath();
      const path=await store.changeMaintenancePath(current.revision,[a,b]);
      const root=(await store.get('root-ci')).doc,motor=(await store.get('motor-ci')).doc,rotor=(await store.get('rotor-ci')).doc;
      const candidate={...motor,state:{...motor.state,returned:'rotor edit'}};
      await reject(()=>store.commitMaintenanceReturn(path.revision-1,b.id,motor,rotor,candidate),'maintenance-path-conflict');
      await reject(()=>store.commitMaintenanceReturn(path.revision,a.id,motor,rotor,candidate),'maintenance-ticket-not-active');
      await reject(()=>store.commitMaintenanceReturn(path.revision,b.id,{...motor,state:{stale:true}},rotor,candidate),'maintenance-parent-conflict');
      await reject(()=>store.commitMaintenanceReturn(path.revision,b.id,motor,{...rotor,state:{stale:true}},candidate),'maintenance-work-conflict');
      await reject(()=>store.commitMaintenanceReturn(path.revision,b.id,motor,rotor,{...candidate,name:'wrong name'}),'return-packet-identity');
      check(eq((await store.get('motor-ci')).doc,motor)&&eq(await store.maintenancePath(),path),'failed returns preserve parent and path');
      check(await store.maintenanceReturnStatus()===null,'no failed-return journal');
      const committed=await store.commitMaintenanceReturn(path.revision,b.id,motor,rotor,candidate);
      check(committed.path.levels.length===1&&committed.path.levels[0].id===a.id,'one-level return');
      check(eq((await store.get('root-ci')).doc,root),'root unchanged');
      check(eq((await store.get('motor-ci')).doc,candidate),'immediate parent committed');
      check(eq((await store.get('rotor-ci')).doc,rotor),'work packet retained');
      const pending=await store.maintenanceReturnStatus();
      check(pending.status==='pending'&&eq(pending.previousParent,motor)&&eq(pending.previousPath,path),'durable recovery journal');
      await reject(()=>store.changeMaintenancePath(committed.path.revision,[]),'maintenance-return-pending');
      await reject(()=>store.remove('rotor-ci'),'maintenance-return-pending');
      await reject(()=>store.confirmMaintenanceReturn(committed.path.revision,b.id,'root-ci'),'maintenance-ack-conflict');
      return {committed,pending,root,candidate,rotor};
    }""".replace("FACTORY","("+factory+")",1)
    returned=page.evaluate(transaction_test,scope)
    page.reload()
    page.wait_for_function("window.AstralBoard3D?.getStatus().loaded && window.AstralMenuCore02Skin?.status().active")
    verify_return="""async ([scope,result])=>{
      const create=FACTORY;
      const store=create(indexedDB,{getItem:()=>null},{getItem:()=>scope},true,()=>[],'ci-item-','ci-recovery',16);
      const check=(ok,label)=>{if(!ok)throw Error(label);},eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
      const p=await store.maintenancePath(),j=await store.maintenanceReturnStatus();
      check(eq(p,result.committed.path)&&eq(j,result.pending),'return and recovery survive reload');
      check(eq((await store.get('motor-ci')).doc,result.candidate),'parent persists');
      check(eq((await store.get('root-ci')).doc,result.root),'root persists');
      check(await store.confirmMaintenanceReturn(p.revision,j.ticketId,j.parentId),'ack');
      check(await store.confirmMaintenanceReturn(p.revision,j.ticketId,j.parentId),'idempotent ack');
      check((await store.maintenanceReturnStatus()).status==='applied','applied journal');
      const top=p.levels[0],root=(await store.get('root-ci')).doc,motor=(await store.get('motor-ci')).doc;
      const next={...root,state:{...root.state,returned:motor.state.returned}};
      const last=await store.commitMaintenanceReturn(p.revision,top.id,root,motor,next);
      check(last.path.levels.length===0&&last.parentId==='root-ci','outer return');
      check(eq((await store.get('root-ci')).doc,next),'root updated on outer return only');
      check(await store.confirmMaintenanceReturn(last.path.revision,last.ticketId,last.parentId),'final ack');
      return true;
    }""".replace("FACTORY","("+factory+")",1)
    assert page.evaluate(verify_return,[scope,returned])
    assert page.evaluate("AstralProjectLibraryD16ZK.snapshot()")==before_service
    print("MAINT-SUB01b4 PASS atomic immediate-parent return, exact packet CAS, durable reload journal, acknowledgement, outer return and unchanged active project",flush=True)

    # MAINT-SUB01b7a: independent storage fixture, no live editor entry yet.
    entry_test="""async scope=>{
      const create=FACTORY;
      const store=create(indexedDB,{getItem:()=>null},{getItem:()=>scope},true,()=>[],'ci-item-','ci-recovery',16);
      const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b),check=(v,label)=>{if(!v)throw Error(label);};
      const reject=async(fn,label)=>{let reason='';try{await fn();}catch(e){reason=String(e.message);}check(reason.includes(label),'expected '+label+' got '+reason);};
      const path=await store.maintenancePath(),root=(await store.get('root-ci')).doc;
      const edited={...root,state:{...root.state,unfinished:'saved before entry'}};
      const work={name:'child',created:'2026-12-01T00:00:00Z',state:{fixture:'child'}};
      const ticket={id:'entry-ci',parentId:'root-ci',workId:'entry-work-ci',origin:[1,2,3],sourceActor:'group:root-ci',workingActor:'group:entry-work-ci',sourceIds:['source-1'],boundary:[]};
      await reject(()=>store.commitMaintenanceEntry(path.revision-1,ticket,root,edited,work),'maintenance-path-conflict');
      await reject(()=>store.commitMaintenanceEntry(path.revision,ticket,{...root,state:{}},edited,work),'maintenance-parent-conflict');
      check(eq(await store.maintenancePath(),path)&&eq((await store.get('root-ci')).doc,root),'failed entry unchanged');
      const result=await store.commitMaintenanceEntry(path.revision,ticket,root,edited,work);
      check(eq((await store.get('root-ci')).doc,edited)&&eq((await store.get(ticket.workId)).doc,work),'atomic parent and work');
      check(result.path.levels.length===1&&result.path.levels[0].id===ticket.id,'entry appended');
      const j=await store.maintenanceReturnStatus();
      check(j.direction==='enter'&&j.status==='pending'&&eq(j.previousParent,root),'entry journal');
      await reject(()=>store.confirmMaintenanceReturn(result.path.revision,ticket.id,ticket.parentId),'maintenance-ack-conflict');
      await reject(()=>store.changeMaintenancePath(result.path.revision,[]),'maintenance-return-pending');
      return {result,edited,work,j};
    }""".replace("FACTORY","("+factory+")",1)
    entry_result=page.evaluate(entry_test,scope)
    page.reload()
    page.wait_for_function("window.AstralBoard3D?.getStatus().loaded && window.AstralMenuCore02Skin?.status().active")
    verify_entry="""async ([scope,result])=>{
      const create=FACTORY,store=create(indexedDB,{getItem:()=>null},{getItem:()=>scope},true,()=>[],'ci-item-','ci-recovery',16);
      const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b),check=(v,label)=>{if(!v)throw Error(label);};
      check(eq(await store.maintenanceReturnStatus(),result.j)&&eq(await store.maintenancePath(),result.result.path),'entry survives reload');
      check(eq((await store.get('root-ci')).doc,result.edited)&&eq((await store.get('entry-work-ci')).doc,result.work),'packets survive');
      const p=result.result.path,j=result.j;
      check(await store.confirmMaintenanceEntry(p.revision,j.ticketId,j.workId),'entry ack');
      check(await store.confirmMaintenanceEntry(p.revision,j.ticketId,j.workId),'idempotent ack');
      const nested={id:'entry-nested-ci',parentId:'entry-work-ci',workId:'entry-leaf-ci',origin:[0,0,0],sourceActor:'group:entry-work-ci',workingActor:'group:entry-leaf-ci',sourceIds:['source-1'],boundary:[]};
      const next={...result.work,state:{fixture:'unfinished child'}},leaf={...result.work,name:'leaf'};
      const added=await store.commitMaintenanceEntry(p.revision,nested,result.work,next,leaf);
      check(added.path.levels.length===2&&eq((await store.get('root-ci')).doc,result.edited),'nested entry leaves root intact');
      check(eq((await store.get('entry-work-ci')).doc,next)&&eq((await store.get('entry-leaf-ci')).doc,leaf),'nested packets');
      check(await store.confirmMaintenanceEntry(added.path.revision,nested.id,nested.workId),'nested ack');
      check(eq(await store.maintenanceBaseline(j.ticketId),result.work),'outer baseline immutable after nested entry');
      check(eq(await store.maintenanceBaseline(nested.id),leaf),'inner baseline');
      const merged={...next,state:{fixture:'child after nested return'}};
      const returned=await store.commitMaintenanceReturn(added.path.revision,nested.id,next,leaf,merged);
      check(await store.confirmMaintenanceReturn(returned.path.revision,nested.id,nested.parentId),'nested return ack');
      check(eq(await store.maintenanceBaseline(j.ticketId),result.work),'outer baseline immutable after nested return');
      check(eq((await store.get(nested.parentId)).doc,merged),'outer current work updated');
      const outer=await store.commitMaintenanceReturn(returned.path.revision,j.ticketId,result.edited,merged,result.edited);
      check(await store.confirmMaintenanceReturn(outer.path.revision,j.ticketId,j.parentId),'outer return ack');
      check((await store.maintenancePath()).levels.length===0,'all levels returned');
      return true;
    }""".replace("FACTORY","("+factory+")",1)
    assert page.evaluate(verify_entry,[scope,entry_result])
    assert page.evaluate("AstralProjectLibraryD16ZK.snapshot()")==before_service
    print("MAINT-SUB01b7a PASS atomic entry, unfinished parent, durable journal, separate acknowledgement, nested child and unchanged live project",flush=True)
    print("MAINT-SUB01b8a PASS immutable outer baseline across nested entry and return, current work updated, all levels returned",flush=True)

    # MAINT-SUB01b5b: use the actual editor library and its own database.
    # Fixture staging alone uses the storage factory; resume and acknowledge
    # run through the production library. No visible return button exists yet.
    assert page.evaluate("id=>AstralProjectLibraryD16ZK.open(id,true)",isolated["id"])["ok"]
    page.reload()
    page.wait_for_function("window.AstralBoard3D?.getStatus().loaded && window.AstralMenuCore02Skin?.status().active")
    stage_live_return="""async ([parentId,workId,w,partId])=>{
      const create=FACTORY,lib=AstralProjectLibraryD16ZK;
      const store=create(indexedDB,localStorage,sessionStorage,!!window.AstralPreviewStorageUI03b?.isolated,()=>[],'ci-unused-','ci-unused-recovery',16);
      const check=(ok,label)=>{if(!ok)throw Error(label);},eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
      check(lib.working().id===workId,'isolated live project');
      const parent=(await store.get(parentId)).doc,child=(await store.get(workId)).doc;
      const key='astral.3d.draft.02cl.v1',draft=JSON.parse(parent.state[key]);
      check(draft.strokes.some(p=>p.sourceId===partId),'source rotor present');
      const original=JSON.stringify(parent);
      const target=draft.strokes.find(p=>p.sourceId===partId);
      target.color=target.color==='#123456'?'#654321':'#123456';
      const candidate={...parent,state:{...parent.state,[key]:JSON.stringify(draft)}};
      const current=await store.maintenancePath();
      check(!current.levels.length,'empty live path');
      const ticket={id:'return-live-ci',parentId,workId,origin:w.origin,sourceActor:w.sourceActor,workingActor:w.workingActor,sourceIds:w.sourceIds,boundary:w.boundary};
      const path=await store.changeMaintenancePath(current.revision,[ticket]);
      const result=await store.commitMaintenanceReturn(path.revision,ticket.id,parent,child,candidate);
      check(result.pending&&result.path.levels.length===0,'journal staged');
      check(JSON.stringify(parent)===original,'fixture source not mutated');
      check(eq(await lib.maintenanceReturnStatus(),await store.maintenanceReturnStatus()),'actual shared library scope');
      check(lib.working().id===workId,'live child remains before resume');
      return {state:candidate.state,parentId,workId,partId,color:target.color};
    }""".replace("FACTORY","("+factory+")",1)
    expected=page.evaluate(stage_live_return,[parent["id"],isolated["id"],work,probe["sourceId"]])
    # Manual guards remain covered by b5a and the verified b5b checkpoint.
    blocked=page.evaluate("id=>AstralProjectLibraryD16ZK.open(id,true)",parent["id"])
    assert not blocked["ok"] and "maintenance-return-pending" in blocked["reason"],blocked
    assert not page.evaluate("AstralProjectLibraryD16ZK.acknowledgeMaintenanceReturn()")["ok"]
    # Reload after the durable commit, before any manual restore call.
    # Startup must restore and reload once, then acknowledge the exact parent.
    page.reload()
    page.wait_for_function("['applied','blocked','idle','inactive'].includes(window.AstralProjectLibraryD16ZK?.maintenanceStartupStatus().phase)",timeout=30000)
    startup=page.evaluate("AstralProjectLibraryD16ZK.maintenanceStartupStatus()")
    print("MAINT-SUB01b5c DIAG startup "+json.dumps(startup),flush=True)
    assert startup["phase"]=="applied",startup
    assert page.evaluate("AstralProjectLibraryD16ZK.working().id")==expected["parentId"]
    actual=page.evaluate("AstralProjectLibraryD16ZK.snapshot()")
    service_snapshot_diff("b5c-auto-reload",expected["state"],actual)
    assert actual==expected["state"]
    assert page.evaluate("id=>AstralAnimationBridge.rigParts(id).length",ufo["id"])==298
    assert page.evaluate("async()=> (await AstralProjectLibraryD16ZK.maintenanceReturnStatus()).status")=="applied"
    assert page.evaluate("id=>AstralProjectLibraryD16ZK.open(id,true)",parent["id"])["ok"]
    print("MAINT-SUB01b5c PASS automatic startup resume, actual UFO parent, blocked open, reload and exact acknowledgement",flush=True)

    # MAINT-SUB01b6b: stage a fresh real rotor packet and path, then exercise
    # the production return API. The color edit is injected into the native
    # persisted draft as a controlled fixture, not a visible touch test.
    page.reload()
    page.wait_for_function("window.AstralBoard3D?.getStatus().loaded && window.AstralMenuCore02Skin?.status().active")
    fresh=page.evaluate("id=>AstralProjectLibraryD16ZK.prepareUfoService(id,'rotor')",ufo["id"])
    assert fresh["ok"],fresh
    imported=page.evaluate("p=>AstralProjectLibraryD16ZK.importPacket(p)",fresh["packet"])
    assert imported["ok"],imported
    assert page.evaluate("id=>AstralProjectLibraryD16ZK.open(id,true)",imported["id"])["ok"]
    page.reload()
    page.wait_for_function("window.AstralBoard3D?.getStatus().loaded && window.AstralMenuCore02Skin?.status().active")
    stage_native="""async ([parentId,workId,w,partId])=>{
      const create=FACTORY,lib=AstralProjectLibraryD16ZK;
      const store=create(indexedDB,localStorage,sessionStorage,!!window.AstralPreviewStorageUI03b?.isolated,()=>[],'ci-unused-','ci-unused-recovery',16);
      const check=(ok,label)=>{if(!ok)throw Error(label);},eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
      const parent=(await store.get(parentId)).doc,baseline=(await store.get(workId)).doc;
      const key='astral.3d.draft.02cl.v1';
      check(eq(lib.snapshot(),baseline.state),'baseline live copy');
      const p=await store.maintenancePath(),ticket={id:'return-native-ci',parentId,workId,origin:w.origin,sourceActor:w.sourceActor,workingActor:w.workingActor,sourceIds:w.sourceIds,boundary:w.boundary};
      check(!p.levels.length,'empty path');
      const path=await store.changeMaintenancePath(p.revision,[ticket]);
      const draft=JSON.parse(baseline.state[key]),target=draft.strokes.find(x=>x.sourceId===partId);
      check(!!target,'target exists');
      target.color=target.color==='#2468ac'?'#13579b':'#2468ac';
      const nextParent=JSON.parse(parent.state[key]);
      nextParent.strokes.find(x=>x.sourceId===partId&&'group:'+x._n3===w.sourceActor).color=target.color;
      const expectedParent={...parent.state,[key]:JSON.stringify(nextParent)};
      const expectedWork={...baseline.state,[key]:JSON.stringify(draft)};
      const denied=await lib.returnMaintenanceNative(false);
      check(!denied.ok&&denied.reason==='approval-required','approval');
      // Deliberately change an unsupported field; rejection must preserve both packets and path.
      const bad=JSON.parse(JSON.stringify(draft));bad.strokes.pop();
      localStorage.setItem(key,JSON.stringify(bad));
      const rejected=await lib.returnMaintenanceNative(true);
      check(!rejected.ok,'unsupported topology rejected');
      check(eq((await store.get(parentId)).doc,parent)&&eq((await store.get(workId)).doc,baseline)&&eq(await store.maintenancePath(),path),'rejected return is atomic');
      localStorage.setItem(key,expectedWork[key]);
      const returned=await lib.returnMaintenanceNative(true);
      check(returned.ok&&returned.pending&&returned.needsReload,JSON.stringify(returned));
      const journal=await store.maintenanceReturnStatus();
      check(journal.status==='pending'&&eq(journal.previousWork,baseline)&&eq(journal.previousParent,parent),'original packets retained');
      check(eq((await store.get(workId)).doc.state,expectedWork),'edited work persisted');
      check(eq((await store.get(parentId)).doc.state,expectedParent),'exact changed parent');
      check((await store.maintenancePath()).levels.length===0,'path popped');
      return {parentId,workId,state:expectedParent,partId,color:target.color};
    }""".replace("FACTORY","("+factory+")",1)
    native_expected=page.evaluate(stage_native,[parent["id"],imported["id"],fresh,probe["sourceId"]])
    page.reload()
    page.wait_for_function("['applied','blocked','idle','inactive'].includes(window.AstralProjectLibraryD16ZK?.maintenanceStartupStatus().phase)",timeout=30000)
    native_startup=page.evaluate("AstralProjectLibraryD16ZK.maintenanceStartupStatus()")
    print("MAINT-SUB01b6b DIAG "+json.dumps(native_startup),flush=True)
    assert native_startup["phase"]=="applied",native_startup
    assert page.evaluate("AstralProjectLibraryD16ZK.working().id")==native_expected["parentId"]
    actual=page.evaluate("AstralProjectLibraryD16ZK.snapshot()")
    service_snapshot_diff("b6b-native-return",native_expected["state"],actual)
    assert actual==native_expected["state"]
    assert page.evaluate("id=>AstralAnimationBridge.rigParts(id).length",ufo["id"])==298
    print("MAINT-SUB01b6b PASS actual native return API, rejected topology, atomic edited work and exact parent after startup recovery",flush=True)

    # MAINT-SUB01b7c: both transition APIs, real packets, no fixture-created
    # ticket or packet. The controlled color edits exercise persisted native
    # geometry; physical touch/UI acceptance remains a separate test.
    cycle_setup="""async ([actor,partId])=>{
      const lib=AstralProjectLibraryD16ZK,key='astral.3d.draft.02cl.v1';
      const original=lib.snapshot(),draft=JSON.parse(original[key]);
      const sibling=draft.strokes.find(x=>'group:'+x._n3===actor&&!x.ufoGroup?.includes('rotor'));
      if(!sibling||sibling.sourceId===partId)throw Error('parent sibling fixture missing');
      sibling.color=sibling.color==='#3579ac'?'#7531ca':'#3579ac';
      const expected={...original,[key]:JSON.stringify(draft)};
      localStorage.setItem(key,expected[key]);
      const denied=await lib.enterUfoMaintenance(actor,'rotor',false);
      if(denied.ok||denied.reason!=='approval-required')throw Error('entry approval');
      const parentId=lib.working().id,entered=await lib.enterUfoMaintenance(actor,'rotor',true);
      if(!entered.ok||!entered.pending||!entered.needsReload)throw Error(JSON.stringify(entered));
      const journal=await lib.maintenanceReturnStatus();
      if(journal.direction!=='enter'||journal.status!=='pending'||journal.parentId!==parentId||journal.workId!==entered.workId)throw Error('entry journal');
      if(lib.working().id!==parentId||JSON.stringify(lib.snapshot())!==JSON.stringify(expected))throw Error('live parent changed');
      return {parentId,workId:entered.workId,ticketId:entered.ticketId,state:expected,siblingId:sibling.sourceId,partId};
    }"""
    cycle=page.evaluate(cycle_setup,[ufo["id"],probe["sourceId"]])
    page.reload()
    page.wait_for_function("['applied','blocked','idle','inactive'].includes(window.AstralProjectLibraryD16ZK?.maintenanceStartupStatus().phase)",timeout=30000)
    entry_start=page.evaluate("AstralProjectLibraryD16ZK.maintenanceStartupStatus()")
    print("MAINT-SUB01b7c DIAG entry "+json.dumps(entry_start),flush=True)
    assert entry_start["phase"]=="applied",entry_start
    assert page.evaluate("AstralProjectLibraryD16ZK.working().id")==cycle["workId"]
    cycle_return="""async ([cycle,actor])=>{
      const lib=AstralProjectLibraryD16ZK,key='astral.3d.draft.02cl.v1';
      const j=await lib.maintenanceReturnStatus();
      if(j.direction!=='enter'||j.status!=='applied'||j.ticketId!==cycle.ticketId)throw Error('entry not acknowledged');
      const child=lib.snapshot(),draft=JSON.parse(child[key]);
      if(draft.strokes.length!==52)throw Error('not isolated rotor');
      const selected=draft.strokes.find(x=>x.sourceId===cycle.partId);
      if(!selected)throw Error('selected rotor missing');
      selected.color=selected.color==='#123abc'?'#321cba':'#123abc';
      const parent=JSON.parse(cycle.state[key]);
      const target=parent.strokes.find(x=>'group:'+x._n3===actor&&x.sourceId===cycle.partId);
      if(!target)throw Error('parent rotor missing');
      target.color=selected.color;
      const expected={...cycle.state,[key]:JSON.stringify(parent)};
      const edited={...child,[key]:JSON.stringify(draft)};
      localStorage.setItem(key,edited[key]);
      const result=await lib.returnMaintenanceNative(true);
      if(!result.ok||!result.pending||!result.needsReload)throw Error(JSON.stringify(result));
      const pending=await lib.maintenanceReturnStatus();
      if(pending.direction==='enter'||pending.status!=='pending'||pending.parentId!==cycle.parentId||pending.workId!==cycle.workId)throw Error('return journal');
      if(JSON.stringify(pending.previousParent.state)!==JSON.stringify(cycle.state))throw Error('unfinished parent not persisted');
      return expected;
    }"""
    cycle_expected=page.evaluate(cycle_return,[cycle,ufo["id"]])
    page.reload()
    page.wait_for_function("['applied','blocked','idle','inactive'].includes(window.AstralProjectLibraryD16ZK?.maintenanceStartupStatus().phase)",timeout=30000)
    return_start=page.evaluate("AstralProjectLibraryD16ZK.maintenanceStartupStatus()")
    print("MAINT-SUB01b7c DIAG return "+json.dumps(return_start),flush=True)
    assert return_start["phase"]=="applied",return_start
    assert page.evaluate("AstralProjectLibraryD16ZK.working().id")==cycle["parentId"]
    actual=page.evaluate("AstralProjectLibraryD16ZK.snapshot()")
    service_snapshot_diff("b7c-round-trip",cycle_expected,actual)
    assert actual==cycle_expected
    assert page.evaluate("id=>AstralAnimationBridge.rigParts(id).length",ufo["id"])==298
    print("MAINT-SUB01b7c PASS real entry and return APIs, 52-part isolated rotor, unfinished parent preserved and 298-part exact round trip",flush=True)

    # MAINT-SUB01b8c: genuine nested entry/return, using the same runtime.
    # Controlled edits of native stored geometry, not touch acceptance.
    def nested_reload(label,expected_id,depth):
        page.reload()
        page.wait_for_function("['applied','blocked','idle','inactive'].includes(window.AstralProjectLibraryD16ZK?.maintenanceStartupStatus().phase)",timeout=30000)
        status=page.evaluate("AstralProjectLibraryD16ZK.maintenanceStartupStatus()")
        print("MAINT-SUB01b8c DIAG "+label+" "+json.dumps(status),flush=True)
        assert status["phase"]=="applied",status
        assert page.evaluate("AstralProjectLibraryD16ZK.working().id")==expected_id
        path=page.evaluate("AstralProjectLibraryD16ZK.maintenancePath()")
        assert len(path["levels"])==depth,path
        if depth:
            assert path["levels"][-1]["workId"]==expected_id
        assert page.evaluate("async()=> (await AstralProjectLibraryD16ZK.maintenanceReturnStatus()).status")=="applied"
        return path

    outer=page.evaluate("""async actor=>{
      const lib=AstralProjectLibraryD16ZK;
      const root=lib.snapshot(),rootId=lib.working().id;
      const entered=await lib.enterUfoMaintenance(actor,'rotor',true);
      if(!entered.ok||!entered.pending||!entered.needsReload)throw Error(JSON.stringify(entered));
      return {root,rootId,workId:entered.workId,ticketId:entered.ticketId};
    }""",ufo["id"])
    path=nested_reload("outer-entry",outer["workId"],1)
    assert path["levels"][0]["id"]==outer["ticketId"]
    inner=page.evaluate("""async outer=>{
      const lib=AstralProjectLibraryD16ZK,key='astral.3d.draft.02cl.v1';
      const path=await lib.maintenancePath(),top=path.levels.at(-1),state=lib.snapshot(),draft=JSON.parse(state[key]);
      if(draft.strokes.length!==52)throw Error('outer rotor count');
      const leaf=draft.strokes.find(x=>x.jointRig?.parent!==null&&x.points?.length>1);
      const sibling=draft.strokes.find(x=>x.sourceId!==leaf?.sourceId);
      if(!leaf||!sibling)throw Error('native part fixture');
      const denied=await lib.enterNativePartMaintenance(top.workingActor,leaf.sourceId,false);
      if(denied.ok||denied.reason!=='approval-required')throw Error('nested approval');
      const bad=await lib.enterNativePartMaintenance(top.workingActor,'missing-part-ci',true);
      if(bad.ok||JSON.stringify(await lib.maintenancePath())!==JSON.stringify(path))throw Error('invalid leaf changed path');
      sibling.color=sibling.color==='#1a2b3c'?'#3c2b1a':'#1a2b3c';
      const edited={...state,[key]:JSON.stringify(draft)};
      localStorage.setItem(key,edited[key]);
      const entered=await lib.enterNativePartMaintenance(top.workingActor,leaf.sourceId,true);
      if(!entered.ok||!entered.pending||!entered.needsReload)throw Error(JSON.stringify(entered));
      const next=await lib.maintenancePath();
      if(next.levels.length!==2||next.levels[0].id!==outer.ticketId||next.levels[1].parentId!==outer.workId)throw Error('nested path');
      return {workId:entered.workId,ticketId:entered.ticketId,leafId:leaf.sourceId,siblingId:sibling.sourceId,parentState:edited};
    }""",outer)
    path=nested_reload("inner-entry",inner["workId"],2)
    assert path["levels"][-1]["id"]==inner["ticketId"]
    nested_expected=page.evaluate("""async inner=>{
      const lib=AstralProjectLibraryD16ZK,key='astral.3d.draft.02cl.v1';
      const state=lib.snapshot(),draft=JSON.parse(state[key]);
      if(draft.strokes.length!==1||draft.strokes[0].sourceId!==inner.leafId)throw Error('isolated leaf');
      const leaf=draft.strokes[0],pivot=leaf.points[leaf.jointRig.pivotIndex];
      if(!pivot.every(x=>x===0)||leaf.jointRig.parent!==null)throw Error('local pivot or detached joint');
      leaf.color=leaf.color==='#ab34cd'?'#cd34ab':'#ab34cd';
      const parent=JSON.parse(inner.parentState[key]);
      parent.strokes.find(x=>x.sourceId===inner.leafId).color=leaf.color;
      const expected={...inner.parentState,[key]:JSON.stringify(parent)};
      localStorage.setItem(key,JSON.stringify(draft));
      const returned=await lib.returnMaintenanceNative(true);
      if(!returned.ok||!returned.pending||!returned.needsReload||returned.path.levels.length!==1)throw Error(JSON.stringify(returned));
      return expected;
    }""",inner)
    path=nested_reload("inner-return",outer["workId"],1)
    assert path["levels"][0]["id"]==outer["ticketId"]
    actual=page.evaluate("AstralProjectLibraryD16ZK.snapshot()")
    service_snapshot_diff("b8c-inner-return",nested_expected,actual)
    assert actual==nested_expected
    root_expected=page.evaluate("""async ([outer,inner,actor])=>{
      const lib=AstralProjectLibraryD16ZK,key='astral.3d.draft.02cl.v1';
      const state=lib.snapshot(),draft=JSON.parse(state[key]),root=JSON.parse(outer.root[key]);
      if(draft.strokes.length!==52)throw Error('outer rotor restored');
      for(const id of [inner.leafId,inner.siblingId]){
        const source=root.strokes.find(x=>'group:'+x._n3===actor&&x.sourceId===id);
        const edited=draft.strokes.find(x=>x.sourceId===id);
        if(!source||!edited)throw Error('root mapping');
        source.color=edited.color;
      }
      const expected={...outer.root,[key]:JSON.stringify(root)};
      const returned=await lib.returnMaintenanceNative(true);
      if(!returned.ok||!returned.pending||!returned.needsReload||returned.path.levels.length!==0)throw Error(JSON.stringify(returned));
      return expected;
    }""",[outer,inner,ufo["id"]])
    nested_reload("outer-return",outer["rootId"],0)
    actual=page.evaluate("AstralProjectLibraryD16ZK.snapshot()")
    service_snapshot_diff("b8c-outer-return",root_expected,actual)
    assert actual==root_expected
    assert page.evaluate("id=>AstralAnimationBridge.rigParts(id).length",ufo["id"])==298
    print("MAINT-SUB01b8c PASS actual 298-to-52-to-1 nested maintenance, immediate-parent return, two level edits retained and exact root",flush=True)

    # MAINT-SUB01b9b: cancel only the active level; never merge its edits.
    cancelled_outer=page.evaluate("""async actor=>{
      const lib=AstralProjectLibraryD16ZK,root=lib.snapshot(),rootId=lib.working().id;
      const r=await lib.enterUfoMaintenance(actor,'rotor',true);
      if(!r.ok||!r.needsReload)throw Error(JSON.stringify(r));
      return {root,rootId,workId:r.workId,ticketId:r.ticketId};
    }""",ufo["id"])
    nested_reload("cancel-outer-entry",cancelled_outer["workId"],1)
    cancelled_inner=page.evaluate("""async ()=>{
      const lib=AstralProjectLibraryD16ZK,key='astral.3d.draft.02cl.v1';
      const initial=await lib.inspectMaintenanceNative();
      if(!initial.ok||initial.changed||initial.depth!==1)throw Error(JSON.stringify(initial));
      const state=lib.snapshot(),draft=JSON.parse(state[key]),top=(await lib.maintenancePath()).levels.at(-1);
      const leaf=draft.strokes.find(x=>x.jointRig?.parent!==null&&x.points?.length>1);
      const sibling=draft.strokes.find(x=>x.sourceId!==leaf?.sourceId);
      if(!leaf||!sibling)throw Error('cancel fixture');
      sibling.color=sibling.color==='#134578'?'#875431':'#134578';
      localStorage.setItem(key,JSON.stringify(draft));
      const changed=await lib.inspectMaintenanceNative();
      if(!changed.ok||!changed.changed||!changed.keys.includes(key))throw Error(JSON.stringify(changed));
      const parent=lib.snapshot(),r=await lib.enterNativePartMaintenance(top.workingActor,leaf.sourceId,true);
      if(!r.ok||!r.needsReload)throw Error(JSON.stringify(r));
      return {parent,workId:r.workId,ticketId:r.ticketId};
    }""")
    nested_reload("cancel-inner-entry",cancelled_inner["workId"],2)
    page.evaluate("""async ()=>{
      const lib=AstralProjectLibraryD16ZK,key='astral.3d.draft.02cl.v1';
      const initial=await lib.inspectMaintenanceNative();
      if(!initial.ok||initial.changed||initial.depth!==2)throw Error(JSON.stringify(initial));
      const draft=JSON.parse(lib.snapshot()[key]);
      draft.strokes[0].color=draft.strokes[0].color==='#2468ac'?'#ca8642':'#2468ac';
      localStorage.setItem(key,JSON.stringify(draft));
      const before=lib.snapshot(),path=await lib.maintenancePath(),changed=await lib.inspectMaintenanceNative();
      if(!changed.ok||!changed.changed)throw Error(JSON.stringify(changed));
      const denied=await lib.cancelMaintenanceNative(false);
      if(denied.ok||denied.reason!=='approval-required'||JSON.stringify(lib.snapshot())!==JSON.stringify(before)||JSON.stringify(await lib.maintenancePath())!==JSON.stringify(path))throw Error('cancel confirmation guard');
      const r=await lib.cancelMaintenanceNative(true);
      if(!r.ok||!r.cancelled||!r.changed||!r.needsReload||r.path.levels.length!==1)throw Error(JSON.stringify(r));
    }""")
    nested_reload("cancel-inner-return",cancelled_outer["workId"],1)
    actual=page.evaluate("AstralProjectLibraryD16ZK.snapshot()")
    service_snapshot_diff("b9b-cancel-inner",cancelled_inner["parent"],actual)
    assert actual==cancelled_inner["parent"]
    page.evaluate("""async ()=>{
      const lib=AstralProjectLibraryD16ZK,changed=await lib.inspectMaintenanceNative();
      if(!changed.ok||!changed.changed||changed.depth!==1)throw Error(JSON.stringify(changed));
      const r=await lib.cancelMaintenanceNative(true);
      if(!r.ok||!r.cancelled||!r.changed||!r.needsReload||r.path.levels.length!==0)throw Error(JSON.stringify(r));
    }""")
    nested_reload("cancel-outer-return",cancelled_outer["rootId"],0)
    actual=page.evaluate("AstralProjectLibraryD16ZK.snapshot()")
    service_snapshot_diff("b9b-cancel-outer",cancelled_outer["root"],actual)
    assert actual==cancelled_outer["root"]
    assert page.evaluate("id=>AstralAnimationBridge.rigParts(id).length",ufo["id"])==298
    print("MAINT-SUB01b9b PASS clean/dirty detection, explicit cancellation, outer work retained, exact root and reload ACK",flush=True)

    # STORAGE-CAP01: ordinary library at capacity must not block maintenance.
    capacity_test="""async ()=>{
      const create=FACTORY,scope=crypto.randomUUID();
      const store=create(indexedDB,{getItem:()=>null},{getItem:()=>scope},true,()=>[],'ci-item-','ci-recovery',2,2);
      const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b),check=(v,label)=>{if(!v)throw Error(label);};
      const reject=async(fn,label)=>{let reason='';try{await fn();}catch(e){reason=String(e.message);}check(reason===label,'expected '+label+' got '+reason);};
      const root={name:'Root',created:'fixture',state:{fixture:'root'}},other={...root,name:'Other'},work={...root,name:'Work'};
      const ticket=(id,parentId,workId)=>({id,parentId,workId,origin:[0,0,0],sourceActor:'group:'+parentId,workingActor:'group:'+workId,sourceIds:['source-1'],boundary:[]});
      await store.add('root-ci',root);await store.add('other-ci',other);
      await reject(()=>store.add('extra-ci',other),'library-full');
      const first=await store.commitMaintenanceEntry(0,ticket('ticket-ci','root-ci','work-ci'),root,root,work);
      await store.confirmMaintenanceEntry(first.path.revision,'ticket-ci','work-ci');
      const second=await store.commitMaintenanceEntry(first.path.revision,ticket('nested-ci','work-ci','leaf-ci'),work,work,work);
      await store.confirmMaintenanceEntry(second.path.revision,'nested-ci','leaf-ci');
      const cap=await store.capacity();
      check(cap.ordinary===2&&cap.maintenance===2&&cap.ordinaryLimit===2&&cap.maintenanceLimit===2,'separate counts');
      // Close one level, then attempt a new entry: retained work counts toward
      // its own resource limit, and the failed transaction must leave state intact.
      const returned=await store.commitMaintenanceReturn(second.path.revision,'nested-ci',work,work,work);
      await store.confirmMaintenanceReturn(returned.path.revision,'nested-ci','work-ci');
      const before=await store.maintenancePath();
      await reject(()=>store.commitMaintenanceEntry(before.revision,ticket('third-ci','work-ci','third-work'),work,work,work),'maintenance-library-full');
      check(eq(await store.maintenancePath(),before)&&eq((await store.get('root-ci')).doc,root)&&eq((await store.get('other-ci')).doc,other),'capacity failure preserved records');
      check((await store.list()).length===4,'no silent deletion');
      return true;
    }""".replace("FACTORY","("+factory+")",1)
    assert page.evaluate(capacity_test)
    print("STORAGE-CAP01 PASS full ordinary library, isolated maintenance capacity, no automatic deletion",flush=True)

    # MAINT-SUB01b10: actual clean direct return and dirty path blocking.
    direct_outer=page.evaluate("""async actor=>{
      const lib=AstralProjectLibraryD16ZK,root=lib.snapshot(),rootId=lib.working().id;
      const r=await lib.enterUfoMaintenance(actor,'rotor',true);
      if(!r.ok||!r.needsReload)throw Error(JSON.stringify(r));
      return {root,rootId,workId:r.workId};
    }""",ufo["id"])
    nested_reload("direct-outer-entry",direct_outer["workId"],1)
    direct_inner=page.evaluate("""async ()=>{
      const lib=AstralProjectLibraryD16ZK,key='astral.3d.draft.02cl.v1';
      const original=lib.snapshot(),draft=JSON.parse(original[key]),top=(await lib.maintenancePath()).levels.at(-1);
      const leaf=draft.strokes.find(x=>x.jointRig?.parent!==null&&x.points?.length>1);
      const sibling=draft.strokes.find(x=>x.sourceId!==leaf?.sourceId);
      if(!leaf||!sibling)throw Error('direct fixture');
      sibling.color=sibling.color==='#134578'?'#875431':'#134578';
      localStorage.setItem(key,JSON.stringify(draft));
      const blocked=await lib.returnCleanMaintenanceRoot();
      if(blocked.ok||blocked.reason!=='maintenance-path-dirty')throw Error(JSON.stringify(blocked));
      const r=await lib.enterNativePartMaintenance(top.workingActor,leaf.sourceId,true);
      if(!r.ok||!r.needsReload)throw Error(JSON.stringify(r));
      return {original,workId:r.workId};
    }""")
    nested_reload("direct-inner-entry",direct_inner["workId"],2)
    page.evaluate("""async ()=>{
      const lib=AstralProjectLibraryD16ZK,review=await lib.inspectMaintenanceNativePath();
      if(!review.ok||!review.changed||review.levels.length!==2||!review.levels[0].changed||review.levels[1].changed)throw Error(JSON.stringify(review));
      const state=lib.snapshot(),path=await lib.maintenancePath(),blocked=await lib.returnCleanMaintenanceRoot();
      if(blocked.ok||blocked.reason!=='maintenance-path-dirty'||JSON.stringify(await lib.maintenancePath())!==JSON.stringify(path)||JSON.stringify(lib.snapshot())!==JSON.stringify(state))throw Error('dirty ancestor not protected');
      const r=await lib.cancelMaintenanceNative(true);
      if(!r.ok||r.changed)throw Error(JSON.stringify(r));
    }""")
    nested_reload("direct-inner-cancel",direct_outer["workId"],1)
    direct_clean=page.evaluate("""async original=>{
      const lib=AstralProjectLibraryD16ZK,key='astral.3d.draft.02cl.v1';
      localStorage.setItem(key,original[key]);
      const review=await lib.inspectMaintenanceNativePath();
      if(!review.ok||review.changed)throw Error(JSON.stringify(review));
      const top=(await lib.maintenancePath()).levels.at(-1),draft=JSON.parse(original[key]);
      const leaf=draft.strokes.find(x=>x.jointRig?.parent!==null&&x.points?.length>1);
      const r=await lib.enterNativePartMaintenance(top.workingActor,leaf.sourceId,true);
      if(!r.ok||!r.needsReload)throw Error(JSON.stringify(r));
      return r.workId;
    }""",direct_inner["original"])
    nested_reload("direct-clean-entry",direct_clean,2)
    page.evaluate("""async ()=>{
      const lib=AstralProjectLibraryD16ZK,key='astral.3d.draft.02cl.v1',original=lib.snapshot();
      const review=await lib.inspectMaintenanceNativePath();
      if(!review.ok||review.changed||review.levels.length!==2)throw Error(JSON.stringify(review));
      const draft=JSON.parse(original[key]);draft.strokes[0].color=draft.strokes[0].color==='#2468ac'?'#ca8642':'#2468ac';
      localStorage.setItem(key,JSON.stringify(draft));
      const dirty=await lib.inspectMaintenanceNativePath();
      if(!dirty.ok||dirty.levels[0].changed||!dirty.levels[1].changed)throw Error(JSON.stringify(dirty));
      const blocked=await lib.returnCleanMaintenanceRoot();
      if(blocked.ok||blocked.reason!=='maintenance-path-dirty')throw Error(JSON.stringify(blocked));
      localStorage.setItem(key,original[key]);
      const r=await lib.returnCleanMaintenanceRoot();
      if(!r.ok||!r.needsReload||r.path.levels.length!==0)throw Error(JSON.stringify(r));
    }""")
    nested_reload("direct-root-return",direct_outer["rootId"],0)
    actual=page.evaluate("AstralProjectLibraryD16ZK.snapshot()")
    service_snapshot_diff("b10-direct-root",direct_outer["root"],actual)
    assert actual==direct_outer["root"]
    assert page.evaluate("id=>AstralAnimationBridge.rigParts(id).length",ufo["id"])==298
    print("MAINT-SUB01b10 PASS dirty ancestor and leaf blocked, clean direct root return, exact root and reload ACK",flush=True)

    # MAINT-SUB01b11: real camera and moving mechanism preview must not
    # become content edits, even after deferred local draft writes.
    view_work=page.evaluate("""async actor=>{
      const lib=AstralProjectLibraryD16ZK,root=lib.snapshot(),rootId=lib.working().id;
      const r=await lib.enterUfoMaintenance(actor,'rotor',true);
      if(!r.ok||!r.needsReload)throw Error(JSON.stringify(r));
      return {root,rootId,workId:r.workId,actor:r.path.levels.at(-1).workingActor};
    }""",ufo["id"])
    nested_reload("view-only-entry",view_work["workId"],1)
    clean=page.evaluate("AstralProjectLibraryD16ZK.snapshot()")
    assert not page.evaluate("AstralProjectLibraryD16ZK.inspectMaintenanceNativePath()")["changed"]
    # Existing camera commands drive the native view, not synthetic state.
    zoom=page.evaluate("AstralTerrainNativeD14C.camera().zoom")
    page.locator("[data-root='camera']").click()
    page.locator("[data-command='camera.zoomIn']").click()
    page.wait_for_function("before=>AstralTerrainNativeD14C.camera().zoom>before",arg=zoom)
    page.wait_for_timeout(350)
    service_snapshot_diff("b11-camera",clean,page.evaluate("AstralProjectLibraryD16ZK.snapshot()"))
    assert page.evaluate("AstralProjectLibraryD16ZK.snapshot()")==clean
    assert not page.evaluate("AstralProjectLibraryD16ZK.inspectMaintenanceNativePath()")["changed"]
    actor=view_work["actor"]
    assert page.evaluate("id=>AstralAnimator.scene().entries.find(e=>e.id===id)?.mechanismTracks?.length",actor)==1
    page.evaluate("AstralAnimator.enter()")
    page.evaluate("AstralAnimator.previewAt(0)")
    pivot0=page.evaluate("([id,p])=>AstralAnimationBridge.rigPivotPoint(id,p,0)",[actor,rotor["sourceId"]])
    # VIEW-LAYERS01c1b: the same paused native rotor and its actual timeline.
    assert page.evaluate("AstralViewLayers01.set({...AstralViewLayers01.state(),motionAxes:true})")
    motion0=page.evaluate("AstralViewLayers01.motionMarkers().filter(m=>m.kind==='spin')")
    assert motion0 and all(m["range"] is None and m["currentPoint"] and not m["limitPoints"] for m in motion0),motion0
    assert page.evaluate("AstralViewLayers01.motionStatus().faces")>0
    page.evaluate("AstralAnimator.previewAt(1)")
    motion1=page.evaluate("AstralViewLayers01.motionMarkers().filter(m=>m.kind==='spin')")
    assert len(motion1)==len(motion0),motion1
    assert any(a["currentPoint"]!=b["currentPoint"] for a,b in zip(motion0,motion1)),(motion0,motion1)
    # VIEW-LAYERS01e5b: independent possible-motion guides on the real native rotor.
    page.locator("#menu-core02-views").click()
    page.locator("#menu-core02-route-scope").select_option("all")
    page.locator("[data-view-layer='possibleRoutes']").check()
    page.locator("[data-view-layer='motionAxes']").uncheck()
    assert page.evaluate("AstralViewLayers01.motionStatus()")=={"markers":0,"faces":0}
    possible=page.evaluate("AstralViewLayers01.possibleRouteMarkers().filter(m=>m.kind==='spin')")
    assert possible and page.evaluate("AstralViewLayers01.possibleRouteStatus().faces")>0,possible
    assert len(possible)==len(motion1),(possible,motion1)
    for guide,native in zip(possible,motion1):
        assert guide["sourceId"]==native["sourceId"] and guide["axis"]==native["axis"],(guide,native)
        assert guide["continuous"] and guide["range"] is None and not guide["limitPoints"],guide
        assert len(guide["pathPoints"])>=12 and math.dist(guide["pathPoints"][0],guide["pathPoints"][-1])<1e-6,guide
        assert math.dist(guide["origin"],native["origin"])<1e-6,guide
        assert math.dist(guide["direction"],native["direction"])<1e-6,guide
        assert guide["value"]==native["value"],guide
    page.locator("[data-view-layer='motionAxes']").check()
    page.locator("#menu-core02-views").click()
    assert page.evaluate("AstralViewLayers01.motionMarkers().filter(m=>m.kind==='spin')")==motion1
    assert page.evaluate("AstralProjectLibraryD16ZK.snapshot()")==clean
    # A display-only explosion must follow the same paused native pose.
    assert page.evaluate("AstralViewLayers01.set({...AstralViewLayers01.state(),explosion:50,dependencies:true})")
    exploded=page.evaluate("AstralViewLayers01.explosionStatus()")
    assert exploded["percent"]==50 and exploded["shifted"]==52,exploded
    assert page.evaluate("AstralViewLayers01.dependencyStatus().links")>0
    shifted=page.evaluate("AstralViewLayers01.motionMarkers().filter(m=>m.kind==='spin')")
    assert len(shifted)==len(motion1),shifted
    for old,new in zip(motion1,shifted):
        delta=[b-a for a,b in zip(old["origin"],new["origin"])]
        assert all(abs((b-a)-d)<1e-6 for a,b,d in zip(old["currentPoint"],new["currentPoint"],delta))
    assert page.evaluate("AstralViewLayers01.set({...AstralViewLayers01.state(),explosion:0,dependencies:false})")
    assert page.evaluate("AstralViewLayers01.explosionStatus().shifted")==0
    assert page.evaluate("AstralViewLayers01.dependencyStatus()")=={"links":0,"faces":0}
    assert page.evaluate("AstralViewLayers01.motionMarkers().filter(m=>m.kind==='spin')")==motion1
    print("VIEW-LAYERS01d PASS animated rotor explosion, aligned motion markers, real dependencies and exact reset",flush=True)
    assert page.evaluate("AstralViewLayers01.possibleRouteMarkers().filter(m=>m.kind==='spin')")==possible
    page.locator("#menu-core02-views").click()
    page.locator("[data-view-layer='possibleRoutes']").uncheck()
    assert page.evaluate("AstralViewLayers01.possibleRouteStatus()")=={"markers":0,"faces":0}
    page.locator("#menu-core02-route-scope").select_option("selected")
    page.locator("#menu-core02-views").click()
    assert page.evaluate("AstralProjectLibraryD16ZK.snapshot()")==clean
    print("VIEW-LAYERS01e5b PASS independent native possible spin guide, exact axis, exploded reset and unchanged maintenance snapshot",flush=True)
    assert page.evaluate("AstralViewLayers01.set({...AstralViewLayers01.state(),motionAxes:false})")
    assert page.evaluate("AstralViewLayers01.motionStatus()")=={"markers":0,"faces":0}
    print("VIEW-LAYERS01c1b PASS actual moving rotor XYZ marker and read-only toggle",flush=True)
    pivot1=page.evaluate("([id,p])=>AstralAnimationBridge.rigPivotPoint(id,p,0)",[actor,rotor["sourceId"]])
    assert pivot0 and pivot1 and pivot0!=pivot1,(pivot0,pivot1)
    page.wait_for_timeout(350)
    service_snapshot_diff("b11-animation-preview",clean,page.evaluate("AstralProjectLibraryD16ZK.snapshot()"))
    assert page.evaluate("AstralProjectLibraryD16ZK.snapshot()")==clean
    view_review=page.evaluate("AstralProjectLibraryD16ZK.inspectMaintenanceNativePath()")
    assert view_review["ok"] and not view_review["changed"],view_review
    # Return directly from nonzero preview time without applying anything.
    r=page.evaluate("AstralProjectLibraryD16ZK.returnCleanMaintenanceRoot()")
    assert r["ok"] and r["needsReload"],r
    nested_reload("view-only-root",view_work["rootId"],0)
    actual=page.evaluate("AstralProjectLibraryD16ZK.snapshot()")
    service_snapshot_diff("b11-view-only-root",view_work["root"],actual)
    assert actual==view_work["root"]
    print("MAINT-SUB01b11 PASS native camera zoom, actual rotor preview at nonzero time, unchanged content and direct root return",flush=True)

    # MAINT-SUB01c2a: same shared panel, real click-driven return and cancel.
    ui_work=page.evaluate("""async actor=>{
      const lib=AstralProjectLibraryD16ZK,root=lib.snapshot(),rootId=lib.working().id;
      const r=await lib.enterUfoMaintenance(actor,'rotor',true);
      if(!r.ok||!r.needsReload)throw Error(JSON.stringify(r));
      return {root,rootId,workId:r.workId};
    }""",ufo["id"])
    nested_reload("ui-maintenance-entry",ui_work["workId"],1)
    page.locator("#menu-core02-structure").click()
    root_button=page.locator("[data-maintenance-command='maintenance.root']")
    root_button.wait_for(state="visible")
    assert root_button.is_enabled()
    assert page.locator("dialog[open]").count()==1
    assert "Kaikki huoltotasot muuttumattomia" in page.locator("#menu-core02-maintenance-detail").inner_text()
    root_button.click()
    page.wait_for_function("id=>window.AstralProjectLibraryD16ZK?.working()?.id===id&&AstralProjectLibraryD16ZK.maintenanceStartupStatus().phase==='applied'",arg=ui_work["rootId"],timeout=30000)
    assert page.evaluate("AstralProjectLibraryD16ZK.snapshot()")==ui_work["root"]
    ui_dirty=page.evaluate("""async actor=>{
      const r=await AstralProjectLibraryD16ZK.enterUfoMaintenance(actor,'rotor',true);
      if(!r.ok||!r.needsReload)throw Error(JSON.stringify(r));
      return r.workId;
    }""",ufo["id"])
    nested_reload("ui-dirty-entry",ui_dirty,1)
    page.evaluate("""()=>{
      const k='astral.3d.draft.02cl.v1',d=JSON.parse(localStorage.getItem(k));
      d.strokes[0].color=d.strokes[0].color==='#123456'?'#654321':'#123456';
      localStorage.setItem(k,JSON.stringify(d));
    }""")
    page.locator("#menu-core02-structure").click()
    page.locator("[data-maintenance-command='maintenance.cancel']").wait_for(state="visible")
    assert not page.locator("[data-maintenance-command='maintenance.root']").is_enabled()
    assert "Muutoksia tasoilla" in page.locator("#menu-core02-maintenance-detail").inner_text()
    page.once("dialog",lambda dialog:dialog.dismiss())
    page.locator("[data-maintenance-command='maintenance.cancel']").click()
    assert page.evaluate("AstralProjectLibraryD16ZK.working().id")==ui_dirty
    page.once("dialog",lambda dialog:dialog.accept())
    page.locator("[data-maintenance-command='maintenance.cancel']").click()
    page.wait_for_function("id=>window.AstralProjectLibraryD16ZK?.working()?.id===id&&AstralProjectLibraryD16ZK.maintenanceStartupStatus().phase==='applied'",arg=ui_work["rootId"],timeout=30000)
    assert page.evaluate("AstralProjectLibraryD16ZK.snapshot()")==ui_work["root"]
    print("MAINT-SUB01c2a PASS visible maintenance path, clean root return, dirty guard, confirmed cancellation, exact root",flush=True)

    # MAINT-SUB01c2b: actual tree -> rotor -> persistent leaf -> Return twice.
    # wait_for_function predicates must return a synchronous boolean; a Promise
    # itself is truthy in the browser polling loop. Verify the durable path and
    # journal separately after the new page has acknowledged the transition.
    def wait_ui_entry(previous,depth):
        try:
            page.wait_for_function("""id=>{
              const lib=window.AstralProjectLibraryD16ZK,active=lib?.working()?.id;
              return !!active&&active!==id&&lib.maintenanceStartupStatus().phase==='applied'&&!!window.AstralBoard3D?.getStatus().loaded;
            }""",arg=previous,timeout=30000)
        except Exception:
            print("MAINT-SUB01c2b DIAG entry timeout "+json.dumps(page.evaluate("""async()=>{
              const lib=window.AstralProjectLibraryD16ZK;
              return {active:lib?.working()?.id,phase:lib?.maintenanceStartupStatus(),depth:lib?(await lib.maintenancePath()).levels.length:null,status:document.getElementById('menu-core02-native-structure-status')?.textContent};
            }""")),flush=True)
            raise
        state=page.evaluate("""async()=>{
          const lib=AstralProjectLibraryD16ZK,journal=await lib.maintenanceReturnStatus();
          return {active:lib.working().id,path:await lib.maintenancePath(),journal:{direction:journal?.direction,status:journal?.status,workId:journal?.workId,revision:journal?.revision}};
        }""")
        print("MAINT-SUB01c2b DIAG entry "+json.dumps({"depth":len(state["path"]["levels"]),"active":state["active"],"journal":state["journal"]}),flush=True)
        assert len(state["path"]["levels"])==depth,state
        assert state["path"]["levels"][-1]["workId"]==state["active"]
        assert state["journal"]["direction"]=="enter" and state["journal"]["status"]=="applied"
        assert state["journal"]["workId"]==state["active"] and state["journal"]["revision"]==state["path"]["revision"]
        return state["active"],state["path"]
    root_id=page.evaluate("AstralProjectLibraryD16ZK.working().id")
    root_state=page.evaluate("AstralProjectLibraryD16ZK.snapshot()")
    page.locator("#menu-core02-structure").click()
    actor_row=page.locator("[data-maintenance-actor]").filter(has=page.locator("select option[value='rotor']"))
    actor_row.wait_for(state="visible")
    actor_row.locator("summary").click()
    actor_row.locator("select").select_option("rotor")
    actor_row.locator("button[data-maintenance-enter]").click()
    outer_id,outer_path=wait_ui_entry(root_id,1)
    assert len(outer_path["levels"][0]["sourceIds"])==52
    page.locator("#menu-core02-structure").click()
    nested_row=page.locator("[data-maintenance-actor]")
    nested_row.wait_for(state="visible")
    nested_row.locator("summary").click()
    options=nested_row.locator("select option")
    assert options.count()==52
    part_id=options.first.get_attribute("value")
    nested_row.locator("select").select_option(part_id)
    nested_row.locator("button[data-maintenance-enter]").click()
    leaf_id,leaf_path=wait_ui_entry(outer_id,2)
    assert leaf_path["levels"][-1]["sourceIds"]==[part_id]
    page.locator("#menu-core02-structure").click()
    page.locator("[data-maintenance-command='maintenance.return']").click()
    page.wait_for_function("id=>window.AstralProjectLibraryD16ZK?.working()?.id===id&&AstralProjectLibraryD16ZK.maintenanceStartupStatus().phase==='applied'",arg=outer_id,timeout=30000)
    page.locator("#menu-core02-structure").click()
    page.locator("[data-maintenance-command='maintenance.return']").click()
    page.wait_for_function("id=>window.AstralProjectLibraryD16ZK?.working()?.id===id&&AstralProjectLibraryD16ZK.maintenanceStartupStatus().phase==='applied'",arg=root_id,timeout=30000)
    assert page.evaluate("AstralProjectLibraryD16ZK.snapshot()")==root_state
    print("MAINT-SUB01c2b PASS native tree entry, 52-part rotor, exact sourceId leaf, two visible returns, exact root",flush=True)

    # VIEW-LAYERS01a: actual generated renderer consumes native joint geometry.
    saved=page.evaluate("AstralProjectLibraryD16ZK.snapshot()")
    page.locator("#menu-core02-views").click()
    bones=page.locator("[data-view-layer='bones']")
    joints=page.locator("[data-view-layer='joints']")
    assert not bones.is_checked() and not joints.is_checked()
    bones.check()
    counts=page.evaluate("AstralViewLayers01.status()")
    assert counts["bones"]>0 and counts["joints"]==0 and counts["faces"]==8*counts["bones"],counts
    joints.check()
    counts=page.evaluate("AstralViewLayers01.status()")
    assert counts["bones"]>0 and counts["joints"]>=298 and counts["faces"]==8*(counts["bones"]+counts["joints"]),counts
    bones.uncheck()
    counts=page.evaluate("AstralViewLayers01.status()")
    assert counts["bones"]==0 and counts["joints"]>=298
    page.locator("#menu-core02-views-reset").click()
    assert page.evaluate("AstralViewLayers01.status()")=={"bones":0,"joints":0,"magnets":0,"faces":0}
    assert not bones.is_checked() and not joints.is_checked()
    page.locator("#menu-core02-views").click()
    assert page.evaluate("AstralProjectLibraryD16ZK.snapshot()")==saved
    print("VIEW-LAYERS01a PASS shared header, native bones and joints individually and combined, reset and exact saved content",flush=True)

    # VIEW-LAYERS01b1: real canonical native magnets, no new anchor metadata.
    page.locator("#menu-core02-views").click()
    mag=page.locator("[data-view-layer='magnets']")
    assert not mag.is_checked()
    mag.check()
    counts=page.evaluate("AstralViewLayers01.status()")
    assert counts["magnets"]>=298 and counts["bones"]==0 and counts["joints"]==0 and counts["faces"]==8*counts["magnets"],counts
    markers=page.evaluate("AstralViewLayers01.magnetMarkers()")
    assert len(markers)==counts["magnets"]
    assert all(len(m["point"])==3 and m["role"] in ("start","middle","end") for m in markers)
    joints.check()
    counts=page.evaluate("AstralViewLayers01.status()")
    assert counts["faces"]==8*(counts["magnets"]+counts["joints"])
    page.locator("#menu-core02-views-reset").click()
    assert page.evaluate("AstralViewLayers01.status()")=={"bones":0,"joints":0,"magnets":0,"faces":0}
    assert not mag.is_checked()
    page.locator("#menu-core02-views").click()
    assert page.evaluate("AstralProjectLibraryD16ZK.snapshot()")==saved
    print("VIEW-LAYERS01b1 PASS canonical native magnetic points, combined layers, reset and exact saved content",flush=True)

    # Observe the isolated preview's native storage writes without changing their behavior.
    # Only the synthetic draft key, presence, length and caller stack are logged.
    page.evaluate("""() => {
      const key='astral.liitutaulu.luonnos2d.v1', trace=[];
      const proto=Storage.prototype;
      for(const method of ['setItem','removeItem']){
        const original=proto[method];
        proto[method]=function(k,...args){
          if(String(k).endsWith(key)){
            const before=proto.getItem.call(this,k);
            trace.push({method,beforePresent:before!==null,
              beforeLength:before?.length??0,afterLength:method==='setItem'?String(args[0]).length:0,
              stack:String(new Error().stack).split('\\n').slice(1,12)});
          }
          return original.call(this,k,...args);
        };
      }
      window.__ciViewDraftWrites=trace;
    }""")
    def views_unchanged(stage):
        current=page.evaluate("AstralProjectLibraryD16ZK.snapshot()")
        service_snapshot_diff("view-"+stage,saved,current)
        if current!=saved:
            print("VIEW-LAYERS01 draft write trace "+json.dumps(page.evaluate("window.__ciViewDraftWrites")),flush=True)
        assert current==saved, "Display-only project mutation: "+stage
    # VIEW-LAYERS01b2: opacity changes only the native display geometry.
    page.locator("#menu-core02-views").click()
    whole=page.locator("[data-view-layer='whole']")
    opacity=page.locator("#menu-core02-opacity")
    assert whole.is_checked() and opacity.input_value()=="100"
    motion_axes=page.locator("[data-view-layer='motionAxes']")
    assert not motion_axes.is_checked()
    motion_axes.check()
    assert page.evaluate("AstralViewLayers01.state().motionAxes")
    page.locator("#menu-core02-views-reset").click()
    views_unchanged("reset")
    assert not motion_axes.is_checked()
    assert page.evaluate("AstralViewLayers01.motionStatus()")=={"markers":0,"faces":0}
    explode=page.locator("#menu-core02-explosion")
    dep=page.locator("[data-view-layer='dependencies']")
    assert explode.input_value()=="0" and not dep.is_checked()
    dep.check()
    views_unchanged("dep.check()")
    explode.fill("50")
    views_unchanged("explode.fill(\"50\")")
    assert page.evaluate("AstralViewLayers01.explosionStatus().shifted")>=298
    assert page.evaluate("AstralViewLayers01.dependencyStatus().links")>0
    links=page.evaluate("AstralViewLayers01.dependencyMarkers()")
    assert all(len(m["start"])==3 and len(m["end"])==3 for m in links)
    kind=page.locator("#menu-core02-dependency-kind")
    depth=page.locator("#menu-core02-dependency-depth")
    scope=page.locator("#menu-core02-explosion-scope")
    kind.select_option("structure")
    views_unchanged("kind.select_option(\"structure\")")
    structural=page.evaluate("AstralViewLayers01.dependencyMarkers()")
    assert structural and all(m["kind"]=="structure" for m in structural),structural[:3]
    kind.select_option("magnet")
    views_unchanged("kind.select_option(\"magnet\")")
    magnetic=page.evaluate("AstralViewLayers01.dependencyMarkers()")
    assert all(m["kind"]=="magnet" for m in magnetic)
    kind.select_option("all")
    views_unchanged("kind.select_option(\"all\")")
    assert page.evaluate("AstralViewLayers01.dependencyMarkers()")==links
    depth.select_option("one")
    views_unchanged("depth.select_option(\"one\")")
    direct=page.evaluate("AstralViewLayers01.dependencyMarkers()")
    depth.select_option("two")
    views_unchanged("depth.select_option(\"two\")")
    two=page.evaluate("AstralViewLayers01.dependencyMarkers()")
    assert len(direct)<=len(two)<=len(links)
    depth.select_option("all")
    views_unchanged("depth.select_option(\"all\")")
    scope.select_option("selected")
    views_unchanged("scope.select_option(\"selected\")")
    scoped=page.evaluate("AstralViewLayers01.explosionStatus()")
    assert scoped["groups"]<=1 and scoped["shifted"]<=page.evaluate("AstralBoard3D.getStatus().strokes"),scoped
    scope.select_option("all")
    views_unchanged("scope.select_option(\"all\")")
    assert page.evaluate("AstralViewLayers01.explosionStatus().shifted")>=298
    assert page.evaluate("AstralViewLayers01.dependencyMarkers()")==links
    print("VIEW-LAYERS01d5 PASS native dependency filter controls, depth and scope reset",flush=True)
    page.locator("#menu-core02-views-reset").click()
    views_unchanged("reset")
    assert explode.input_value()=="0" and not dep.is_checked()
    assert page.evaluate("AstralViewLayers01.dependencyStatus()")=={"links":0,"faces":0}
    assert kind.input_value()=="all" and depth.input_value()=="all" and scope.input_value()=="all"
    baseline=page.evaluate("AstralViewLayers01.nativeStatus()")
    assert baseline["faces"]>0 and baseline["wireVertices"]>0 and baseline["alpha"]==1,baseline
    opacity.fill("35")
    views_unchanged("opacity.fill(\"35\")")
    dimmed=page.evaluate("AstralViewLayers01.nativeStatus()")
    assert dimmed=={**baseline,"alpha":.35},dimmed
    mag.check()
    views_unchanged("mag.check()")
    layers=page.evaluate("AstralViewLayers01.status()")
    whole.uncheck()
    views_unchanged("whole.uncheck()")
    hidden=page.evaluate("AstralViewLayers01.nativeStatus()")
    assert hidden=={"faces":0,"wireVertices":0,"alpha":0},hidden
    assert page.evaluate("AstralViewLayers01.status()")==layers
    whole.check()
    views_unchanged("whole.check()")
    assert page.evaluate("AstralViewLayers01.nativeStatus()")==dimmed
    page.locator("#menu-core02-views-reset").click()
    views_unchanged("reset")
    assert whole.is_checked() and opacity.input_value()=="100" and not mag.is_checked()
    assert page.evaluate("AstralViewLayers01.nativeStatus()")==baseline
    page.locator("#menu-core02-views").click()
    views_unchanged("close")
    print("VIEW-LAYERS01b2 PASS native face and wire opacity, hide, independent markers, reset and exact saved content",flush=True)


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--dist",type=Path,required=True)
    parser.add_argument("--case",choices=("all","skin","rig-native","release-reactor","city-startup","saved-startup","pilot-portrait","pilot-landscape","normal","rabbit-top","rabbit-preset"),default="all")
    args=parser.parse_args()
    root=args.dist.resolve()
    def asset(route):
        target=(root/urlparse(route.request.url).path.lstrip("/")).resolve()
        if target.is_dir():target/="index.html"
        if target.is_relative_to(root) and target.is_file():
            route.fulfill(path=target,content_type=mimetypes.guess_type(target)[0] or "application/octet-stream")
        else:route.fulfill(status=404,body="")
    with sync_playwright() as p:
        browser=p.chromium.launch(args=["--use-angle=swiftshader","--enable-unsafe-swiftshader"])
        cases=("city-startup","saved-startup","pilot-portrait","pilot-landscape","normal","rabbit-top","rabbit-preset")
        failed=[]
        for case in cases if args.case=="all" else (args.case,):
            width,height=(915,412) if case=="pilot-landscape" else (412,915)
            context=browser.new_context(viewport={"width":width,"height":height},is_mobile=True,has_touch=True,device_scale_factor=1,locale="fi-FI")
            context.route("**/*",asset)
            page=context.new_page()
            page.set_default_timeout(20000 if case.startswith("pilot") else 60000)
            errors=[]
            page.on("pageerror",lambda e:errors.append(str(e)))
            try:
                if case=="release-reactor":
                    exercise_release_reactor(page,context)
                elif case=="rig-native":
                    exercise_rig_native(page,context)
                elif case=="skin":
                    exercise_approved_skin(context,asset)
                elif case=="city-startup":
                    exercise_city(page,context)
                elif case=="saved-startup":
                    exercise_saved(page,context)
                elif case.startswith("pilot"):
                    exercise_pilot(page,context,True,asset)
                else:
                    exercise(page,context,case.startswith("rabbit"),"preset" if case=="rabbit-preset" else "top")
                assert not errors,errors
                print("STAB-TEST01 PASS "+case,flush=True)
            except Exception as exc:
                import traceback
                failed.append(case)
                print("STAB-TEST01 FAIL "+case+" "+type(exc).__name__+" "+json.dumps(errors),flush=True)
                traceback.print_exc()
            finally:
                context.close()
        browser.close()
        if failed:
            raise AssertionError("STAB-TEST01 failed cases: "+", ".join(failed))

if __name__=="__main__":
    main()
