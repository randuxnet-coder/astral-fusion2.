"""ACTOR-UI-CAMERA01 browser regression on the generated 3D board.

Chromium software WebGL, synthetic touch input. Physical Android validation separate.
"""
import argparse
import json
import mimetypes
from pathlib import Path
from urllib.parse import urlparse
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

def exercise(page, context, rabbit):
    page.goto(ORIGIN+BASE+("&rabbitLoad=1&actorCapacity=100" if rabbit else ""))
    page.wait_for_function("window.AstralActorUiCamera01 && AstralBoard3D.getStatus().active && AstralBoard3D.getStatus().loaded")
    page.wait_for_function("window.AstralAnimator && window.AstralToolMode")
    open_native_editor(page)
    if rabbit:
        page.wait_for_function("AstralAnimator.scene().mode==='test'")
        result=page.evaluate("AstralAnimator.addRabbitLoadBatch(1)")
        assert result["added"]==1 and result["reason"]=="ok",result
    initial=page.evaluate(STATE)
    assert not page.locator("#astral-preset-dialog").is_visible()
    page.locator("#astral-preset-toggle").click()
    assert page.locator("#astral-preset-dialog").is_visible()
    assert page.locator("#astral-preset-list button").count()==8
    assert page.locator("[data-preset='adventure']").is_disabled()
    for group, expected in (("worlds", ["shark", "dry"]), ("building", ["house"]),
                            ("shows", ["circus", "ufo", "adventure"]),
                            ("tests", ["vehicle", "rabbit"])):
        page.locator("[data-category='"+group+"']").click()
        assert page.locator("#astral-preset-list button").evaluate_all(
            "(buttons) => buttons.map(b => b.dataset.preset)") == expected
    page.locator("[data-preset='rabbit']").click()
    page.locator("#astral-preset-close").click()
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
        page.locator("#astral-preset-toggle").click()
        page.locator("#astral-preset-back").click()
        page.wait_for_url(source_url)
        page.wait_for_function("window.AstralActorUiCamera01 && AstralBoard3D.getStatus().loaded")
        assert page.evaluate("localStorage.getItem('astral.3d.draft.02cl.v1')")==saved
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
        return_button.click()
        page.wait_for_function("AstralAnimator.scene().enabled && AstralAnimator.scene().mode==='test'")
        assert page.evaluate("AstralAnimator.scene().entries.map(e=>e.id)")==original_ids
        assert not page.evaluate("AstralActorUiCamera01.status().drawArmed")
        assert page.locator("#astral-rabbit-persistent-add").is_visible()
        assert page.locator("#astral-rabbit-persistent-add button[data-rabbit-batch='1']").is_enabled()
        # The shared preset menu also provides the return, not just the top toggle.
        page.locator("#astral-anim-draw").click()
        page.wait_for_function("!AstralAnimator.scene().enabled")
        page.locator("#astral-preset-toggle").click()
        page.locator("[data-category='tests']").click()
        page.locator("[data-preset='rabbit']").click()
        page.locator("#astral-preset-open").click()
        page.wait_for_function("AstralAnimator.scene().enabled && AstralAnimator.scene().mode==='test'")
        assert page.evaluate("AstralAnimator.scene().entries.map(e=>e.id)")==original_ids
        assert page.locator("#astral-rabbit-persistent-add").is_visible()
        print("ACTOR-UI-RETURN01 PASS edit and both return paths; actor IDs preserved",flush=True)
    print("ACTOR-UI-CAMERA01 PASS "+("rabbit preview" if rabbit else "normal board"),flush=True)

def exercise_pilot(page, context, draw):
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
    assert page.locator("#menu-core01-bar button").count()==5
    assert page.locator("[data-root='models']").is_disabled()
    assert not page.locator("#menu-core01-panel").is_visible()
    # The pilot has reserved layout space; it is not painted over the stage.
    assert page.evaluate("document.getElementById('stage').getBoundingClientRect().bottom <= document.getElementById('menu-core01-status').getBoundingClientRect().top + 1")
    page.locator("[data-root='camera']").click()
    assert page.locator("#menu-core01-panel").is_visible()
    page.locator("#menu-core01-close").click()
    stable(before,page.evaluate(STATE))
    page.locator("[data-root='edit']").click()
    assert page.locator("#menu-core01-panel").is_visible()
    assert not page.evaluate("AstralActorUiCamera01.status().drawArmed")
    page.locator("#menu-core01-close").click()
    stable(before,page.evaluate(STATE))
    if draw:
        page.locator("[data-root='edit']").click()
        page.locator("[data-command='edit.free']").click()
        assert not page.locator("#menu-core01-panel").is_visible()
        assert page.evaluate("AstralActorUiCamera01.status().drawAllowed")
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
        p=points(page);x,y=p["x"],p["y"]
        touch(client,"touchStart",(x,y))
        touch(client,"touchMove",(x+40,y+20))
        touch(client,"touchEnd")
        stable(idle,page.evaluate(STATE))
    print("MENU-CORE01C pilot PASS "+str(page.viewport_size),flush=True)


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--dist",type=Path,required=True)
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
        for width,height in ((412,915),(915,412)):
            context=browser.new_context(viewport={"width":width,"height":height},is_mobile=True,has_touch=True,device_scale_factor=1,locale="fi-FI")
            context.route("**/*",asset)
            page=context.new_page()
            page.set_default_timeout(20000)
            errors=[]
            page.on("pageerror",lambda e:errors.append(str(e)))
            try:
                exercise_pilot(page,context,width<height)
                assert not errors,errors
            except Exception:
                print("MENU-CORE01D page errors "+json.dumps(errors),flush=True)
                raise
            finally:
                context.close()
        for rabbit in (False,True):
            context=browser.new_context(viewport={"width":412,"height":915},is_mobile=True,has_touch=True,device_scale_factor=1,locale="fi-FI")
            context.route("**/*",asset)
            page=context.new_page()
            page.set_default_timeout(60000)
            errors=[]
            page.on("pageerror",lambda e:errors.append(str(e)))
            try:
                exercise(page,context,rabbit)
                assert not errors,errors
            finally:context.close()
        browser.close()

if __name__=="__main__":
    main()
