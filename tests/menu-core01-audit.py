"""MENU-CORE01A: read-only audit of generated board menu visibility and hit areas.

Runs on isolated Chromium contexts and local dist assets. No forced clicks,
no mutations of native storage or geometry. Findings are diagnostic, not a
claim that all menus pass. Actual touch regression remains a separate gate.
"""
import argparse
import json
import mimetypes
from pathlib import Path
from urllib.parse import urlparse
from playwright.sync_api import sync_playwright

ORIGIN = "https://menu-core-randuxnet-4977.vercel.app"
CASES = {
    "board": "view=3d&uiTest=1&placeTest=1",
    "rabbit": "view=3d&rabbitLoad=1&actorCapacity=100",
    "shark": "view=3d&uiTest=1&sharkTest=1&placeTest=1",
    "terrain": "view=3d&terrain02=1",
}
SIZES = [(360, 800), (412, 915), (915, 412)]
AUDIT = """() => {
 const roots=['board-3d-choice','cz-top','cz-dock','cz-2d-dock','cz-3d-dock','cz-panel',
 'cz-n3-dock','cz-n3-panel','b5-dock-content','k04w-desk','k04w-menu','k04h-panel',
 'astral-d16h-head','astral-d16h-menu','astral-d16s','astral-d16s-panel',
 'astral-animation-browser-d16r','astral-d16r-panel','astral-animation-dock','astral-anim-pane',
 'astral-camera-nav-bar','astral-architect-panel-d14n','astral-ufo-d17a',
 'astral-ufo-camera-d17o','astral-d17s-circus','astral-preset-launcher','astral-preset-dialog',
 'sh01e-dock','ui01c-bar','ui02a-quick','k055j-bar','k055g-panel','astral-light-panel-d14i',
 'astral-shortcuts-panel-d14m','astral-d16zk-project-library','sheet'];
 const ids=['k04w-edit','astral-animate-switch','astral-preset-toggle','astral-board-observatory-signature',
 'board-3d-toggle','cz-turn','cz-tools','k04h-toggle','astral-d16c-quick-toggle',
 'astral-d16r-toggle','astral-d16s-toggle','b5-dock-toggle','astral-anim-draw',
 'astral-ufo-camera-d17o','sh01e-return','back','more'];
 const rounded=r=>[r.x,r.y,r.width,r.height].map(v=>Math.round(v*10)/10);
 const describe=e=>e?e.tagName.toLowerCase()+(e.id?'#'+e.id:'')+(e.dataset?.menu?'[menu='+e.dataset.menu+']':''):null;
 function record(e){
   if(!e)return null;
   const r=e.getBoundingClientRect(),cs=getComputedStyle(e);
   const visible=e.getClientRects().length>0&&r.width>0&&r.height>0&&cs.visibility==='visible'&&cs.display!=='none';
   const coords=[[.5,.5],[.25,.25],[.75,.25],[.25,.75],[.75,.75]];
   const hits=visible?coords.map(([u,v])=>{
     const x=r.left+u*r.width,y=r.top+v*r.height;
     if(x<0||y<0||x>=innerWidth||y>=innerHeight)return {outside:true};
     const t=document.elementFromPoint(x,y);return {self:t===e||e.contains(t),target:describe(t)};
   }):[];
   let hiddenBy=null;
   for(let p=e;p;p=p.parentElement){const s=getComputedStyle(p);if(p.hidden||s.display==='none'||s.visibility==='hidden'){hiddenBy=describe(p);break;}}
   return {id:e.id,rect:rounded(r),visible,hiddenBy,disabled:!!e.disabled,inert:!!e.closest('[inert]'),
    display:cs.display,pointerEvents:cs.pointerEvents,z:cs.zIndex,center: hits[0]||null,
    ownHits:hits.filter(h=>h.self).length,inside:hits.filter(h=>!h.outside).length,
    blockers:[...new Set(hits.filter(h=>!h.self&&h.target).map(h=>h.target))]};
 }
 const panels=roots.map(id=>record(document.getElementById(id))).filter(Boolean);
 const controls=ids.map(id=>record(document.getElementById(id))).filter(Boolean);
 const all=[...document.querySelectorAll('button,a[href],summary,[role=button]')].map(record)
  .filter(r=>r?.visible&&!r.disabled&&!r.inert);
 const blocked=all.filter(r=>r.inside>0&&r.ownHits===0).map(r=>({id:r.id,rect:r.rect,blockers:r.blockers}));
 const board=window.AstralBoard3D?.getStatus?.(),desk=window.AstralK04W?.state?.(),anim=window.AstralAnimator?.scene?.();
 return {viewport:[innerWidth,innerHeight],bodyId:document.body.id,
  bodyClasses:document.body.className,activePanel:document.body.dataset.ui01cPanel||null,
  isolated:!!window.AstralPreviewStorageUI03b?.isolated,
  board:board?{active:board.active,loaded:board.loaded,strokes:board.strokes,drawMode:board.drawMode}:null,
  desk:desk?{loaded:desk.loaded,mode:desk.mode,edit:desk.edit}:null,
  animation:anim?{enabled:anim.enabled,mode:anim.mode,playing:anim.playing,count:anim.entries?.length}:null,
  input:window.AstralActorUiCamera01?.status?.()||null,
  dialogs:[...document.querySelectorAll('dialog[open]')].map(describe),
  panels,controls,visibleControls:all.length,fullyBlockedCount:blocked.length,fullyBlocked:blocked.slice(0,20)};
}"""

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--dist", type=Path, required=True)
    args = parser.parse_args()
    root = args.dist.resolve()
    def asset(route):
        target = (root / urlparse(route.request.url).path.lstrip("/")).resolve()
        if target.is_dir():
            target /= "index.html"
        if target.is_relative_to(root) and target.is_file():
            route.fulfill(path=target, content_type=mimetypes.guess_type(target)[0] or "application/octet-stream")
        else:
            route.fulfill(status=404, body="")
    results = []
    with sync_playwright() as p:
        browser = p.chromium.launch(args=["--use-angle=swiftshader", "--enable-unsafe-swiftshader"])
        for name, query in CASES.items():
            for width, height in SIZES:
                context = browser.new_context(viewport={"width":width,"height":height},is_mobile=True,
                                              has_touch=True,device_scale_factor=1,locale="fi-FI")
                context.route("**/*", asset)
                page = context.new_page()
                page.set_default_timeout(12000)
                errors = []
                page.on("pageerror", lambda e: errors.append(str(e)))
                try:
                    page.goto(ORIGIN+"/liitutaulu/?"+query, wait_until="domcontentloaded")
                    page.wait_for_function("window.AstralBoard3D?.getStatus?.().loaded && window.AstralK04W?.state?.().loaded")
                    samples = []
                    for pause in (0, 250, 1000, 2000):
                        if pause:
                            page.wait_for_timeout(pause)
                        snapshot = page.evaluate(AUDIT)
                        samples.append(snapshot)
                    result = {"case":name,"size":[width,height],"samples":samples,"errors":errors}
                except Exception as exc:
                    result = {"case":name,"size":[width,height],"auditError":str(exc),"errors":errors}
                finally:
                    context.close()
                results.append(result)
                print("MENU-CORE01A "+json.dumps(result,ensure_ascii=False,separators=(",",":")),flush=True)
        browser.close()
    ok = [r for r in results if "samples" in r]
    print("MENU-CORE01A collected "+str(len(ok))+"/"+str(len(results))+" diagnostic cases; not a UI acceptance result",flush=True)
    if not ok:
        raise RuntimeError("No DOM snapshots collected")

if __name__ == "__main__":
    main()
