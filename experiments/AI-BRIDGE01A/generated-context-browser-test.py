"""A1 generated editor: disposable Chromium test only, never contacts a live site."""
from pathlib import Path
from urllib.parse import urlparse
import mimetypes
from playwright.sync_api import sync_playwright

ROOT = Path("dist").resolve()
ORIGIN = "https://menu-core-randuxnet-4977.vercel.app"
BASE = ORIGIN + "/liitutaulu/?view=3d&menuCore=1&menuSkin=1"
def asset(route):
    url = urlparse(route.request.url)
    target = (ROOT / url.path.lstrip("/")).resolve()
    if url.netloc != urlparse(ORIGIN).netloc or not target.is_relative_to(ROOT):
        route.abort()
        return
    if target.is_dir():
        target /= "index.html"
    if not target.is_file():
        route.fulfill(status=404, body="")
        return
    mime = "text/javascript" if target.suffix == ".mjs" else mimetypes.guess_type(target)[0] or "application/octet-stream"
    route.fulfill(path=target, content_type=mime)

READY = """() => window.AstralBoard3D?.getStatus?.().loaded &&
 window.AstralBoard3D?.getStatus?.().active &&
 window.AstralMenuCore02Skin?.status?.().active &&
 typeof window.AstralProjectLibraryD16ZK?.readAIContext==='function' &&
 window.AstralProjectLibraryD16ZK.busy()===false"""
READ = "() => window.AstralProjectLibraryD16ZK.readAIContext()"
SNAPSHOT = """() => {
 const entries=s=>Object.fromEntries(Array.from({length:s.length},(_,i)=>s.key(i)).sort().map(k=>[k,s.getItem(k)]));
 return JSON.stringify({local:entries(localStorage),session:entries(sessionStorage),scene:window.AstralBoard3D.getStatus().strokes,project:window.AstralProjectLibraryD16ZK.working()});
}"""
with sync_playwright() as p:
    browser=p.chromium.launch(args=["--use-angle=swiftshader","--enable-unsafe-swiftshader"])
    context=browser.new_context(viewport={"width":360,"height":800},is_mobile=True,has_touch=True,device_scale_factor=1,locale="fi-FI",service_workers="block")
    context.route("**/*",asset)
    page=context.new_page()
    page.goto(BASE,wait_until="domcontentloaded")
    page.wait_for_function(READY,timeout=45000)
    assert page.evaluate("typeof window.AstralProjectLibraryD16ZK.aiA1TestScope==='undefined'")
    empty=page.evaluate(READ)
    assert empty["reason"]=="project-unavailable" and not empty["executionEnabled"],empty
    print("Empty native workspace PASS",flush=True)
    created=page.evaluate("window.AstralProjectLibraryD16ZK.newProject('A1 test project',true)")
    assert created.get("ok"),created
    page.reload(wait_until="domcontentloaded")
    page.wait_for_function(READY,timeout=45000)
    before=page.evaluate(SNAPSHOT)
    current=page.evaluate(READ)
    assert current["ok"] and current["project"]==created["id"] and current["revision"] is None and not current["executionEnabled"],current
    assert "A1 test project" not in str(current)
    assert page.evaluate(READ)==current
    assert page.evaluate("() => window.AstralProjectLibraryD16ZK.readAIContext({project:'forged',executionEnabled:true})")==current
    assert page.evaluate(SNAPSHOT)==before,"read modified native state"
    print("Native project after reload and read-only state PASS",flush=True)
    page.evaluate("history.replaceState(null, '', location.pathname+location.search+'&uiTest=1')")
    blocked=page.evaluate(READ)
    assert blocked["reason"]=="workspace-unavailable" and not blocked["executionEnabled"],blocked
    print("Existing project cannot bypass demo guard PASS",flush=True)
    context.close()
    demo=browser.new_context(viewport={"width":360,"height":800},is_mobile=True,has_touch=True,service_workers="block")
    demo.route("**/*",asset)
    page=demo.new_page()
    page.goto(BASE+"&astralPreset=dice",wait_until="domcontentloaded")
    page.wait_for_function("typeof window.AstralProjectLibraryD16ZK?.readAIContext==='function'",timeout=45000)
    blocked=page.evaluate(READ)
    assert blocked["reason"]=="workspace-unavailable" and not blocked["executionEnabled"],blocked
    print("Native demo scope blocked PASS",flush=True)
    demo.close()
    browser.close()
