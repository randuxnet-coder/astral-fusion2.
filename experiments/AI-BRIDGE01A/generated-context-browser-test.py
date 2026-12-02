"""A1 generated editor: disposable Chromium test only, never contacts a live site."""
from pathlib import Path
from urllib.parse import urlparse
import mimetypes
from playwright.sync_api import sync_playwright, expect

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
def transform_trial(page):
    page.locator('[data-tool-id="group.transform"]').tap()
    summary=page.locator('#astral-a1-summary')
    dx=page.locator('[data-parameter="dx"]')
    expect(summary).to_have_text('Luonnos on tyhjä.')
    dx.fill('2.5')
    page.locator('[data-parameter="axis"]').select_option('"z"')
    expect(summary).to_have_text('Siirto X 2.5 · Akseli Z')
    dx.fill('11')
    expect(summary).to_have_text('Tarkista arvot: Siirto X')
    expect(dx).to_have_attribute('aria-invalid','true')
    page.locator('#astral-a1-clear').tap()
    expect(dx).to_have_value('')
    expect(summary).to_have_text('Luonnos on tyhjä.')
    dx.fill('-10')
    expect(summary).to_have_text('Siirto X -10')
    assert page.evaluate('window.AstralActorUiCamera01.status().drawArmed') is False

def other_trials(page):
    summary=page.locator('#astral-a1-summary')
    def select(tool):
        page.locator('[data-tool-id="'+tool+'"]').tap()
        expect(summary).to_have_text('Luonnos on tyhjä.')
    select('shape.create')
    page.locator('[data-parameter="kind"]').select_option('"sphere"')
    expect(summary).to_have_text('Muoto Pallo')
    for tool,key,invalid,valid in [('route.create','points','0 0 0\n0 0 0','0 0 0\n1 2 3'),
                                   ('joint.track','keys','1 0\n2 30','0 0\n2 30')]:
        select(tool)
        field=page.locator('[data-parameter="'+key+'"]')
        field.fill(invalid)
        expect(field).to_have_attribute('aria-invalid','true')
        field.fill(valid)
        expect(field).to_have_attribute('aria-invalid','false')
        expect(summary).to_contain_text('→')
        page.locator('#astral-a1-clear').tap()
        expect(field).to_have_value('')
        expect(summary).to_have_text('Luonnos on tyhjä.')

def chain_trial(page):
    create=page.locator('#astral-a2-create')
    create.tap()
    name=page.locator('#astral-a2-name')
    keep=page.locator('#astral-a2-keep')
    expect(keep).to_be_disabled()
    name.fill('Oma ketju')
    choice=page.locator('#astral-a2-choice')
    for tool in ['edit.line','edit.group']:
        choice.select_option(tool)
        page.locator('#astral-a2-add').tap()
    items=page.locator('#astral-a2-chain li')
    items.nth(1).get_by_role('button',name='Ylös').tap()
    expect(items.first).to_contain_text('Ryhmä')
    keep.tap()
    reopen=page.get_by_role('button',name='Muokkaa: Oma ketju',exact=True)
    reopen.tap()
    expect(items).to_have_count(2)
    expect(items.first).to_contain_text('Ryhmä')
    items.first.get_by_role('button',name='Poista').tap()
    name.fill('Peruttu')
    page.locator('#astral-a2-cancel').tap()
    reopen.tap()
    expect(items).to_have_count(2)
    expect(name).to_have_value('Oma ketju')
    items.first.get_by_role('button',name='Poista').tap()
    keep.tap()
    reopen.tap()
    expect(items).to_have_count(1)
    expect(items.first).to_contain_text('Suora viiva')
    page.locator('#astral-a2-cancel').tap()
    assert page.locator('dialog[open]').count()==1
    assert page.evaluate('window.AstralActorUiCamera01.status().drawArmed') is False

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
    edit = page.locator('#menu-core01-bar [data-root="edit"]')
    catalog = page.locator('#astral-a1-catalog-open')
    search = page.locator('#astral-a1-catalog-search')
    edit.tap()
    catalog.tap()
    expect(page.locator('#astral-a1-catalog-status')).to_have_text('Ei aktiivista projektia.')
    expect(page.locator('#astral-a2-create')).to_have_count(0)
    page.locator('#astral-a1-catalog-back').tap()
    expect(catalog).to_be_focused()
    page.keyboard.press('Escape')
    expect(catalog).to_be_hidden()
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
    edit.tap()
    catalog.tap()
    expect(page.locator('#astral-a1-catalog-status')).to_have_text('Projekti tunnistettu. Vain luku.')
    assert created['id'] not in page.locator('#menu-core01-actions').inner_text()
    expect(page.locator('#astral-a1-catalog-rows button')).to_have_count(50)
    assert page.locator('dialog[open]').count()==1
    assert page.locator('#menu-core01-panel').evaluate('(p) => p.scrollWidth <= p.clientWidth')
    search.fill('KUMOA')
    expect(page.locator('#astral-a1-catalog-rows button')).to_have_count(1)
    page.locator('[data-tool-id="edit.undo"]').tap()
    expect(page.locator('#astral-a1-catalog-detail')).to_contain_text('Kumoa')
    assert page.evaluate(SNAPSHOT)==before,"catalog changed native state"
    search.fill('')
    page.locator('#astral-a1-catalog-group').select_option('draft')
    expect(page.locator('#astral-a1-catalog-rows button')).to_have_count(4)
    chain_trial(page)
    other_trials(page)
    transform_trial(page)
    expect(page.locator('#astral-a1-catalog-detail')).to_contain_text('Ei suoritettavissa.')
    page.keyboard.press('Escape')
    expect(search).to_be_hidden()
    assert page.evaluate(SNAPSHOT)==before,"read modified native state"
    print("Native project after reload and read-only state PASS",flush=True)
    read_prefs="window.AstralHeaderPrefs01.read()"
    prefs_before=page.evaluate(read_prefs)
    page.locator('#menu-core02-left').tap()
    page.locator('#menu-core02-config').tap()
    page.locator('#astral-a1-toolbar-browse').tap()
    search.fill('group.transform')
    expect(page.locator('#astral-a1-catalog-rows button')).to_have_count(0)
    search.fill('edit.line')
    page.locator('[data-tool-id="edit.line"]').tap()
    page.locator('#astral-a1-catalog-choose').tap()
    expect(page.locator('#menu-core02-command-add')).to_have_value('edit.line')
    assert page.evaluate('window.AstralActorUiCamera01.status().drawArmed') is False
    assert page.evaluate(SNAPSHOT)==before,"choosing a toolbar tool changed the project"
    assert page.evaluate(read_prefs)==prefs_before,"choosing a toolbar tool saved without confirmation"
    page.locator('#menu-core02-add').tap()
    stored=page.evaluate("JSON.parse("+read_prefs+")")
    assert stored["left"][-1]=="edit.line",stored
    assert page.evaluate('window.AstralActorUiCamera01.status().drawArmed') is False
    assert page.evaluate(SNAPSHOT)==before,"toolbar confirmation changed project data"
    page.keyboard.press('Escape')
    expect(page.locator('#menu-core02-config-done')).to_be_hidden()
    print("Catalog choice required native confirmation and saved only toolbar preferences PASS",flush=True)
    page.evaluate("history.replaceState(null, '', location.pathname+location.search+'&uiTest=1')")
    blocked=page.evaluate(READ)
    assert blocked["reason"]=="workspace-unavailable" and not blocked["executionEnabled"],blocked
    edit.tap()
    expect(page.locator('#menu-core01-panel')).to_be_visible()
    expect(catalog).to_have_count(0)
    print("Existing project cannot bypass demo guard PASS",flush=True)
    page.set_viewport_size({"width":800,"height":360})
    page.goto(BASE,wait_until="domcontentloaded")
    page.wait_for_function(READY,timeout=45000)
    before=page.evaluate(SNAPSHOT)
    edit.tap()
    catalog.tap()
    expect(page.locator('#astral-a1-catalog-status')).to_have_text('Projekti tunnistettu. Vain luku.')
    assert page.locator('#menu-core01-panel').evaluate('(p) => p.scrollWidth <= p.clientWidth')
    assert page.locator('dialog[open]').count()==1
    chain_trial(page)
    other_trials(page)
    transform_trial(page)
    page.keyboard.press('Escape')
    expect(search).to_be_hidden()
    assert page.evaluate(SNAPSHOT)==before
    print("Landscape native catalog and unchanged project PASS",flush=True)
    context.close()
    demo=browser.new_context(viewport={"width":360,"height":800},is_mobile=True,has_touch=True,service_workers="block")
    demo.route("**/*",asset)
    page=demo.new_page()
    page.goto(BASE+"&astralPreset=dice",wait_until="domcontentloaded")
    page.wait_for_function("typeof window.AstralProjectLibraryD16ZK?.readAIContext==='function'",timeout=45000)
    blocked=page.evaluate(READ)
    assert blocked["reason"]=="workspace-unavailable" and not blocked["executionEnabled"],blocked
    assert page.locator('#astral-a1-catalog-open').count()==0
    print("Native demo scope blocked PASS",flush=True)
    demo.close()
    browser.close()
