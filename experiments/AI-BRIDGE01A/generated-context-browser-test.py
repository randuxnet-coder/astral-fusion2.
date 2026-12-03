"""A1 generated editor: disposable Chromium test only, never contacts a live site."""
from pathlib import Path
from urllib.parse import urlparse
import mimetypes
import json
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
def draw_native_line(page,context,command,expected):
    command('line')
    page.wait_for_function("AstralActorUiCamera01.status().drawAllowed")
    hit = page.wait_for_function("""() => {
      const c=document.getElementById('astral-3d-canvas'), r=c.getBoundingClientRect();
      for(let y=Math.max(0,r.top)+8;y<=Math.min(innerHeight,r.bottom)-8;y+=4)
        for(let x=Math.max(0,r.left)+8;x+78<=Math.min(innerWidth,r.right);x+=4)
          if([0,10,20,30,40,50,60,70].every(d=>document.elementFromPoint(x+d,y)===c))
            return {x,y};
      return false;
    }""").json_value()
    cdp = context.new_cdp_session(page)
    for event, dx in (('touchStart',0),('touchMove',35),('touchMove',70),('touchEnd',None)):
        points = [] if dx is None else [{"x":hit["x"]+dx,"y":hit["y"],"id":1}]
        cdp.send('Input.dispatchTouchEvent', {"type":event,"touchPoints":points})
    page.wait_for_function("(count) => AstralBoard3D.getStatus().strokes===count",arg=expected)
    if page.locator('#menu-core01-done').is_visible():
        page.locator('#menu-core01-done').click()
    page.wait_for_function("AstralMenuCore01.status().uiOwner==='canvas'")

def committed_group_trial(page, context):
    """Prove the native transaction boundary before using it for A2 capture."""
    stored = "() => JSON.parse(localStorage.getItem('astral.3d.draft.02cl.v1')).strokes"
    undo_count = "() => AstralBoard3D.getStatus().undoCount"
    edit = page.locator('#menu-core01-bar [data-root="edit"]')
    def command(name):
        edit.click()
        page.locator('[data-command="edit.' + name + '"]').click()
    draw_native_line(page,context,command,1)
    # B2a: compare native live geometry with the original storage serializer.
    evidence = "() => AstralChalkboardXYZ3D.readAIGeometryEvidence()"
    draft_key = 'astral.3d.draft.02cl.v1'
    page.wait_for_function("() => AstralChalkboardXYZ3D.readAIGeometryEvidence().ok")
    original = page.evaluate("(key)=>localStorage.getItem(key)",draft_key)
    expected_evidence={'ok':True,'project':page.evaluate(READ)['project'],'geometrySynchronized':True,
        'revision':None,'executionEnabled':False}
    unchanged=page.evaluate(SNAPSHOT)
    assert page.evaluate(evidence)==expected_evidence
    assert page.evaluate(SNAPSHOT)==unchanged
    # Deliberately create a storage-only discrepancy in this disposable browser.
    try:
        page.evaluate("([key,value])=>localStorage.setItem(key,value+' ')",[draft_key,original])
        mismatch=page.evaluate(SNAPSHOT)
        result=page.evaluate(evidence)
        assert not result['ok'] and result['reason']=='geometry-not-synchronized' and result['revision'] is None
        assert page.evaluate(SNAPSHOT)==mismatch
    finally:
        page.evaluate("([key,value])=>localStorage.setItem(key,value)",[draft_key,original])
    assert page.evaluate(evidence)==expected_evidence
    assert page.evaluate(SNAPSHOT)==unchanged
    print('B2a native geometry evidence: exact serializer, mismatch rejection, no writes, execution disabled PASS',flush=True)
    # B2b: the existing native packet validator reads registered saved state
    # and reachable resources; this is not yet a full live-scene revision.
    packet_evidence = "() => AstralProjectLibraryD16ZK.readAIProjectEvidence()"
    expected_packet_evidence={**expected_evidence,'registeredPacketValidated':True,'maintenanceClear':True}
    assert page.evaluate(packet_evidence)==expected_packet_evidence
    assert page.evaluate(SNAPSHOT)==unchanged
    animation_key='astral.animation.scene.d05a.v1'
    animation_before=page.evaluate("(key)=>localStorage.getItem(key)",animation_key)
    try:
        page.evaluate("(key)=>localStorage.setItem(key,JSON.stringify({version:999,entries:[]}))",animation_key)
        invalid_snapshot=page.evaluate(SNAPSHOT)
        result=page.evaluate(packet_evidence)
        assert not result['ok'] and result['reason']=='project-evidence-unavailable' and result['revision'] is None
        assert page.evaluate(SNAPSHOT)==invalid_snapshot
    finally:
        page.evaluate("([key,value])=>value===null?localStorage.removeItem(key):localStorage.setItem(key,value)",[animation_key,animation_before])
    assert page.evaluate(packet_evidence)==expected_packet_evidence
    assert page.evaluate(SNAPSHOT)==unchanged
    print('B2b native registered packet evidence: invalid animation storage rejected, unchanged state, no execution PASS',flush=True)
    workspace = "() => AstralProjectLibraryD16ZK.readAIWorkspaceEvidence()"
    expected_workspace={**expected_packet_evidence,'animationSynchronized':True}
    assert animation_before is None
    assert page.evaluate(workspace)==expected_workspace
    assert page.evaluate(SNAPSHOT)==unchanged
    # Change the IDB control state only in this test's isolated database.
    control = """async ([key,value])=>{
      const scope=sessionStorage.getItem('astral.project.packets.scope.v1');
      if(!scope)throw Error('missing isolated project scope');
      const db=await new Promise((ok,fail)=>{
        const req=indexedDB.open('astral.project.packets.v1:'+scope);
        req.onsuccess=()=>ok(req.result);req.onerror=()=>fail(req.error);
      });
      try{await new Promise((ok,fail)=>{
        const tx=db.transaction('control','readwrite'), store=tx.objectStore('control');
        if(value===null)store.delete(key);else store.put(value,key);
        tx.oncomplete=ok;tx.onabort=()=>fail(tx.error);tx.onerror=()=>fail(tx.error);
      });}finally{db.close();}
    }"""
    cases=[('maintenance-path.v1',{'version':1,'revision':1,'levels':[{
      'id':'test-ticket','parentId':'test-parent','workId':'test-child','origin':[0,0,0],
      'sourceActor':'group:test-source','workingActor':'group:test-child','sourceIds':['test-part'],'boundary':[]
    }]}),('maintenance-return.v1',{'status':'pending'})]
    for key,value in cases:
        try:
            page.evaluate(control,[key,value])
            denied=page.evaluate(workspace)
            assert denied=={'ok':False,'reason':'maintenance-unavailable','revision':None,'executionEnabled':False},denied
            assert page.evaluate(SNAPSHOT)==unchanged
        finally:
            page.evaluate(control,[key,None])
    # Force exactly one project change while the native asynchronous IDB read
    # is outstanding, then verify the guard did not alter either project.
    race=page.evaluate("""async()=>{
      const key='astral.menuCore02.activeProject.v1',saved=localStorage.getItem(key);
      const get=IDBObjectStore.prototype.get;let injected=false;
      try{
        IDBObjectStore.prototype.get=function(k){
          const request=get.call(this,k);
          if(this.name==='control'&&k==='maintenance-path.v1'&&!injected){
            injected=true;
            request.addEventListener('success',()=>{
              localStorage.setItem(key,JSON.stringify({id:'separate-test',name:'Separate test'}));
            },{once:true});
          }
          return request;
        };
        const result=await AstralProjectLibraryD16ZK.readAIWorkspaceEvidence();
        return {result,injected,active:AstralProjectLibraryD16ZK.working().id};
      }finally{IDBObjectStore.prototype.get=get;localStorage.setItem(key,saved);}
    }""")
    assert race=={'result':{'ok':False,'reason':'project-state-changed','revision':None,'executionEnabled':False},'injected':True,'active':'separate-test'},race
    assert page.evaluate(SNAPSHOT)==unchanged
    print('B2d workspace: native empty animation, unchanged success, active maintenance, pending restore and asynchronous project change PASS',flush=True)
    source_expr = "() => AstralChalkboardXYZ3D.selectedLineDraft()"
    source = page.evaluate(source_expr)
    assert source and source["uid"] == page.evaluate(stored)[0]["_b13cUID"], source
    assert source["points"] == page.evaluate(stored)[0]["points"]
    catalog = page.locator('#astral-a1-catalog-open')
    line_action = page.locator('#astral-a2-from-line')
    baseline = page.evaluate(SNAPSHOT)
    for save_line in [False, True]:
        edit.click()
        catalog.click()
        line_action.click()
        expect(page.get_by_role('heading',name='Työkalueditori')).to_be_visible()
        page.locator('#astral-a2-name').fill('Säädettävä viiva')
        length = page.locator('.astral-a2-line-scale')
        keep = page.locator('#astral-a2-keep')
        length.fill('3')
        expect(keep).to_be_disabled()
        length.fill('1.5')
        expect(keep).to_be_enabled()
        expect(page.get_by_text('Pituusarvio:',exact=False)).to_be_visible()
        if save_line:
            keep.click()
            page.get_by_role('button',name='Muokkaa: Säädettävä viiva',exact=True).click()
            expect(length).to_have_value('1.5')
        page.locator('#astral-a2-cancel').click()
        page.keyboard.press('Escape')
        expect(catalog).to_be_hidden()
        assert page.evaluate(SNAPSHOT)==baseline, "line draft changed project, geometry or metadata"
    old_project=page.evaluate(READ)["project"]
    page.reload(wait_until='domcontentloaded')
    page.wait_for_function(READY,timeout=45000)
    assert page.evaluate(READ)["project"]==old_project
    assert page.evaluate("(uid) => AstralChalkboardXYZ3D.hasLineDraftSource(uid)",source["uid"])
    assert page.evaluate(stored)[0]["_b13cUID"]==source["uid"]
    print("A2 selected native line: bounded scale, cancel, session edit, unchanged snapshot and stable reopened UID PASS",flush=True)
    command('group')
    group = page.locator('#astral-group-dialog')
    group.locator('#cz-n3-object').select_option('0')
    group.get_by_role('button',name='Luo ryhmä',exact=True).click()
    before = page.evaluate(stored)
    group_id = before[0]['_n3']
    assert group_id.startswith('n3-')
    assert not page.evaluate("(uid) => AstralChalkboardXYZ3D.hasLineDraftSource(uid)",source["uid"])
    owners = page.evaluate(READ)['owners']
    assert any(owner['id'] == 'group:'+group_id for owner in owners)
    steps = page.evaluate(undo_count)
    section = group.locator('#k055n-transform')
    if not section.evaluate('element=>element.open'):
        section.locator('summary').click()
    receipts="() => AstralK055NScene.acceptedSteps()"
    section.locator('#k055n-dx').fill('11')
    section.locator('#k055n-preview').click()
    expect(section.locator('#k055n-status')).to_have_text('Arvot ylittävät sallitun alueen.')
    assert page.evaluate(receipts)==[]
    section.locator('#k055n-dx').fill('0.2')
    preview = section.locator('#k055n-preview')
    pending = "AstralK055NScene.status().active"
    preview.click()
    page.wait_for_function(pending)
    assert page.evaluate(stored) == before and page.evaluate(undo_count) == steps
    assert page.evaluate(receipts)==[]
    section.locator('#k055n-cancel').click()
    page.wait_for_function('!'+pending)
    assert page.evaluate(stored) == before and page.evaluate(undo_count) == steps
    assert page.evaluate(receipts)==[]
    section.locator('#k055n-dx').fill('0.2')
    preview.click()
    page.wait_for_function(pending)
    apply = section.locator('#k055n-apply')
    # The pending geometry owns the applied parameters, not the current text.
    section.locator('#k055n-dx').fill('0.9')
    assert page.evaluate(pending)
    apply.click()
    expect(section.locator('#k055n-status')).to_have_text('Tallennettu yhtenä Kumoa-askeleena.')
    after = page.evaluate(stored)
    assert len(after) == 1 and after[0]['_n3'] == group_id
    assert len(before[0]['points']) == len(after[0]['points'])
    for p,q in zip(before[0]['points'],after[0]['points']):
        assert all(abs(q[k]-p[k]-(0.2 if k==0 else 0))<1e-6 for k in range(3)),(p,q)
    assert page.evaluate(undo_count) == steps+1
    accepted=page.evaluate(receipts)
    assert len(accepted)==1
    step=accepted[0]
    assert step['target']=='group:'+group_id and step['project']==page.evaluate(READ)['project']
    assert step['operation']=='group.transform' and step['params']=={
        'dx':0.2,'dy':0,'dz':0,'degrees':0,'scale':1,'axis':'z','scaleAxis':None,'unit':'native-xyz'}
    section.locator('#k055n-dx').fill('0')
    preview.click()
    page.wait_for_function(pending)
    apply.click()
    expect(section.locator('#k055n-status')).to_have_text('Ei muutosta tallennettavaksi.')
    assert page.evaluate(stored) == after and page.evaluate(undo_count) == steps+1
    group.get_by_role('button',name='Sulje',exact=True).first.click()
    page.wait_for_function("AstralMenuCore01.status().uiOwner==='canvas'")
    assert page.evaluate(receipts)==accepted
    # Same no-event commit used by D16M. Its own undo must retain the user's receipt.
    helper=page.evaluate("""() => {
        const scene=AstralK055NScene;
        return scene.preview({dx:.1,dy:0,dz:0,degrees:0,scale:1,axis:'y'}).ok && scene.commit();
    }""")
    assert helper and page.evaluate(receipts)==accepted
    command('undo')
    assert page.evaluate(stored)==after and page.evaluate(receipts)==accepted
    def open_tool():
        edit.click()
        page.locator('#astral-a1-catalog-open').click()
        page.locator('#astral-a2-create').click()
    open_tool()
    picks=page.locator('#astral-a2-captures button')
    expect(picks).to_have_count(1)
    picks.click()
    expect(picks).to_have_count(0)
    expect(page.locator('#astral-a2-chain li')).to_contain_text(step['target'])
    expect(page.locator('#astral-a2-chain li')).to_contain_text('XYZ (0.2, 0, 0)')
    page.locator('#astral-a2-cancel').click()
    page.locator('#astral-a2-create').click()
    expect(picks).to_have_count(1)
    page.keyboard.press('Escape')
    command('undo')
    assert page.evaluate(stored) == before and page.evaluate(undo_count) == steps
    assert page.evaluate(receipts)==[]
    open_tool()
    expect(picks).to_have_count(0)
    page.keyboard.press('Escape')
    command('redo')
    assert page.evaluate(stored) == after and page.evaluate(undo_count) == steps+1
    assert not page.evaluate('AstralActorUiCamera01.status().drawArmed')
    assert page.evaluate(receipts)==[]
    command('group')
    if not section.evaluate('element=>element.open'):
        section.locator('summary').click()
    section.locator('#k055n-dx').fill('0.4')
    preview.click()
    apply.click()
    assert len(page.evaluate(receipts))==1
    group.get_by_role('button',name='Sulje',exact=True).first.click()
    baseline=page.evaluate(SNAPSHOT)
    open_tool()
    page.locator('#astral-a2-choice').select_option('edit.line')
    page.locator('#astral-a2-add').click()
    picks.click()
    expect(picks).to_have_count(0)
    page.locator('#astral-a2-name').fill('Koeketju')
    page.locator('#astral-a2-keep').click()
    page.get_by_role('button',name='Muokkaa: Koeketju').click()
    expect(page.locator('#astral-a2-chain li')).to_have_count(2)
    expect(page.locator('#astral-a2-chain li').last).to_contain_text('XYZ (0.4, 0, 0)')
    expect(picks).to_have_count(0)
    assert page.evaluate(SNAPSHOT)==baseline
    page.keyboard.press('Escape')
    # B2c: create a real native animation track for the group already tested.
    animation_evidence="() => AstralAnimator.readAIAnimationEvidence()"
    animation_key='astral.animation.scene.d05a.v1'
    assert page.evaluate("(id)=>AstralAnimator.addExisting(id)",step['target'])
    original_animation=page.evaluate("(key)=>localStorage.getItem(key)",animation_key)
    assert any(e['id']==step['target'] for e in json.loads(original_animation)['entries'])
    expected_animation={'ok':True,'project':step['project'],'animationSynchronized':True,'revision':None,'executionEnabled':False}
    after_track=page.evaluate(SNAPSHOT)
    assert page.evaluate(animation_evidence)==expected_animation
    assert page.evaluate(SNAPSHOT)==after_track
    try:
        page.evaluate("([key,value])=>localStorage.setItem(key,value+' ')",[animation_key,original_animation])
        mismatched=page.evaluate(SNAPSHOT)
        result=page.evaluate(animation_evidence)
        assert not result['ok'] and result['reason']=='animation-not-synchronized' and result['revision'] is None
        assert page.evaluate(SNAPSHOT)==mismatched
    finally:
        page.evaluate("([key,value])=>localStorage.setItem(key,value)",[animation_key,original_animation])
    assert page.evaluate(animation_evidence)==expected_animation
    assert page.evaluate(SNAPSHOT)==after_track
    print('B2c native animation evidence: real group track, exact serializer, mismatch rejection and no writes PASS',flush=True)
    workspace = "() => AstralProjectLibraryD16ZK.readAIWorkspaceEvidence()"
    full=page.evaluate(workspace)
    assert full['ok'] and full['animationSynchronized'] and full['registeredPacketValidated'] and full['revision'] is None and not full['executionEnabled'],full
    revision_probe="() => AstralProjectLibraryD16ZK.readAIWorkspaceRevision()"
    full_revision=page.evaluate(revision_probe)
    assert full_revision['ok'] and full_revision['animationSynchronized'] and full_revision['revision'],full_revision
    try:
        page.evaluate("(key)=>localStorage.removeItem(key)",animation_key)
        no_storage=page.evaluate(SNAPSHOT)
        result=page.evaluate(workspace)
        assert not result['ok'] and result['reason']=='animation-storage-unavailable',result
        assert page.evaluate(revision_probe)==result
        assert page.evaluate(SNAPSHOT)==no_storage
    finally:
        page.evaluate("([key,value])=>localStorage.setItem(key,value)",[animation_key,original_animation])
    assert page.evaluate(SNAPSHOT)==after_track
    # Put only a reference in the real live geometry, without any backing
    # archive. Geometry should agree with storage, yet the packet must fail.
    added=page.evaluate("""()=>Astral3MFEditorD12.addParts([{
      points:[[0,0,0],[.1,0,0],[.1,.1,0],[0,.1,0]],edges:[[0,1],[1,2],[2,3],[3,0]],
      plane:1,color:'#8899aa',width:.005,shape:'polyline',_3mf:{key:'missing-test-resource',part:0}
    }])""")
    assert added
    page.wait_for_function("() => AstralChalkboardXYZ3D.readAIGeometryEvidence().ok")
    resource_snapshot=page.evaluate(SNAPSHOT)
    rejected=page.evaluate(workspace)
    assert rejected=={'ok':False,'reason':'project-evidence-unavailable','revision':None,'executionEnabled':False},rejected
    assert page.evaluate(revision_probe)==rejected
    assert page.evaluate(SNAPSHOT)==resource_snapshot
    resource_key='astral.3mf.archive.d12.missing-test-resource'
    assert page.evaluate("(key)=>localStorage.getItem(key)",resource_key) is None
    try:
        # Valid base64 but not an archive, so this also exercises native archive checking.
        page.evaluate("(key)=>localStorage.setItem(key,'QUJDRA==')",resource_key)
        invalid_resource=page.evaluate(SNAPSHOT)
        assert page.evaluate(workspace)==rejected
        assert page.evaluate(revision_probe)==rejected
        assert page.evaluate(SNAPSHOT)==invalid_resource
    finally:
        page.evaluate("(key)=>localStorage.removeItem(key)",resource_key)
    assert page.evaluate(SNAPSHOT)==resource_snapshot
    edit.click()
    page.locator('[data-command="edit.undo"]').click()
    page.wait_for_function("() => AstralChalkboardXYZ3D.readAIGeometryEvidence().ok")
    assert page.evaluate(workspace)==full
    print('B2d workspace: nonempty unsaved animation and missing/invalid reachable resource rejected without writes PASS',flush=True)
    assert page.evaluate("AstralProjectLibraryD16ZK.newProject('A2 separate project',true)").get('ok')
    page.wait_for_function(READY)
    assert page.evaluate(READ)['project']!=step['project']
    assert not page.evaluate("(uid) => AstralChalkboardXYZ3D.hasLineDraftSource(uid)",source["uid"])
    assert page.evaluate(receipts)==[]
    open_tool()
    expect(picks).to_have_count(0)
    page.locator('#astral-a2-cancel').click()
    expect(page.get_by_role('button',name='Muokkaa: Koeketju')).to_have_count(0)
    print('A2 committed transform capture, cancellation, undo and session definition PASS',flush=True)
    print("A2 proof PASS: real native group, preview, cancel, one commit, no-op, undo and redo",flush=True)

def workspace_revision_trial(page, context):
    library='AstralProjectLibraryD16ZK'
    read=f"() => {library}.readAIWorkspaceRevision()"
    verify=f"([project,revision]) => {library}.verifyAIWorkspaceRevision(project,revision)"
    evidence="() => AstralChalkboardXYZ3D.readAIGeometryEvidence().ok"
    edit=page.locator('#menu-core01-bar [data-root="edit"]')
    def command(name):
        edit.click()
        page.locator('[data-command="edit.' + name + '"]').click()
    def state():
        page.wait_for_function(evidence)
        before=page.evaluate(SNAPSHOT)
        result=page.evaluate(read)
        assert page.evaluate(SNAPSHOT)==before
        assert result['ok'] and result['revisionScope']=='native-project-packet',result
        assert result['revision'].startswith('native-packet-1:') and len(result['revision'])==80,result
        assert result['executionEnabled'] is False
        return [result['project'],result['revision']]
    def stale(value):
        before=page.evaluate(SNAPSHOT)
        result=page.evaluate(verify,value)
        assert result=={'ok':False,'reason':'stale-workspace-revision','revision':None,'executionEnabled':False},result
        assert page.evaluate(SNAPSHOT)==before
    # The native empty packet starts without the exported anchor field.
    # Establish a synchronized baseline through a real native edit and save.
    assert page.evaluate(read)['revision'] is None
    draw_native_line(page,context,command,1)
    saved=page.evaluate("AstralProjectLibraryD16ZK.save('B2e revision baseline')")
    assert saved['ok'],saved
    assert page.evaluate("(id)=>AstralProjectLibraryD16ZK.open(id,true)",saved['id']).get('ok')
    page.wait_for_function(READY,timeout=45000)
    before_open=state()
    native_snapshot="() => JSON.stringify(AstralProjectLibraryD16ZK.snapshot())"
    bytes_before=page.evaluate(native_snapshot)
    # The same project and identical packet bytes must still get a new
    # lifetime when the existing native project is explicitly opened again.
    assert page.evaluate("(id)=>AstralProjectLibraryD16ZK.open(id,true)",before_open[0]).get('ok')
    page.wait_for_function(READY,timeout=45000)
    initial=state()
    assert page.evaluate(native_snapshot)==bytes_before
    assert initial[0]==before_open[0] and initial[1]!=before_open[1]
    stale(before_open)
    assert state()==initial
    assert page.evaluate(verify,initial)['ok']
    assert page.evaluate(verify,[initial[0],'invented'])['reason']=='invalid-workspace-revision'
    draw_native_line(page,context,command,2)
    drawn=state()
    assert drawn!=initial
    stale(initial)
    command('undo')
    undone=state()
    assert page.evaluate("AstralBoard3D.getStatus().strokes")==1
    # Undo restores the line but the real packet preserves the higher native
    # anchor UID allocator. It must not be treated as the earlier revision.
    assert undone!=drawn and undone!=initial
    stale(drawn)
    stale(initial)
    command('redo')
    assert state()==drawn
    stale(undone)
    stale(initial)
    # Restore the same project ID and original bytes through the real native
    # library. Drafts may not survive this project-opening boundary.
    opened=page.evaluate("(id)=>AstralProjectLibraryD16ZK.open(id,true)",initial[0])
    assert opened['ok'] and opened['needsReload'],opened
    page.reload(wait_until="domcontentloaded")
    page.wait_for_function(READY,timeout=45000)
    reopened=state()
    assert reopened[0]==initial[0] and reopened[1]!=initial[1]
    stale(initial)
    stale(drawn)
    assert page.evaluate("AstralProjectLibraryD16ZK.newProject('B2e toinen projekti',true)").get('ok')
    page.reload(wait_until="domcontentloaded")
    page.wait_for_function(READY,timeout=45000)
    draw_native_line(page,context,command,1)
    assert state()[0]!=initial[0]
    stale(reopened)
    print('B2e native packet revision: unchanged reads, real edit/Undo/Redo, reopened and switched projects, stale revisions rejected, no execution PASS',flush=True)

def cube_command_trial(page, context):
    edit=page.locator('#menu-core01-bar [data-root="edit"]')
    def command(name):
        edit.click()
        page.locator('[data-command="edit.' + name + '"]').click()
    def open_trial():
        open_button=page.locator('#astral-b3-open')
        if not open_button.is_visible():
            before=page.evaluate("""() => {
              const describe=e=>{
                if(!e)return null;
                const s=getComputedStyle(e),r=e.getBoundingClientRect();
                const chain=[];
                for(let n=e;n&&chain.length<7;n=n.parentElement){
                  const cs=getComputedStyle(n),b=n.getBoundingClientRect();
                  chain.push({tag:n.tagName,id:n.id,cls:String(n.className||'').slice(0,100),
                    display:cs.display,visibility:cs.visibility,pointerEvents:cs.pointerEvents,
                    position:cs.position,transform:cs.transform,rect:[b.x,b.y,b.width,b.height]});
                }
                return {tag:e.tagName,id:e.id,cls:String(e.className||'').slice(0,120),
                  html:e.outerHTML.slice(0,900),disabled:('disabled' in e)?e.disabled:null,
                  tabIndex:e.tabIndex,open:('open' in e)?e.open:null,openAttr:e.hasAttribute('open'),
                  ariaExpanded:e.getAttribute('aria-expanded'),ariaHidden:e.getAttribute('aria-hidden'),
                  hidden:e.hidden,display:s.display,visibility:s.visibility,opacity:s.opacity,
                  pointerEvents:s.pointerEvents,position:s.position,transform:s.transform,
                  rect:[r.x,r.y,r.width,r.height],chain};
              };
              return {
                dialogs:Array.from(document.querySelectorAll('dialog')).map(describe),
                root:describe(document.querySelector('#menu-core01-bar [data-root="edit"]')),
                panel:describe(document.getElementById('menu-core01-panel')),
                button:describe(document.getElementById('astral-b3-open')),
                runtime:(()=>{const m={panel:document.getElementById('menu-core01-panel')?.hidden?'closed':'open',uiOwner:document.body.dataset.menuCore01Owner||null,transaction:null},i=window.AstralActorUiCamera01?.status?.()||{},g=window.AstralN3Group?.getStatus?.()||{},p=window.AstralPresentationD16D?.status?.()||{},s=window.AstralAnimator?.scene?.()||{};return {
                  menu:{panel:m.panel,uiOwner:m.uiOwner,transaction:m.transaction},
                  presenting:p.presenting,
                  input:{drawArmed:i.drawArmed,routeMode:i.routeMode,strokeInProgress:i.strokeInProgress,placement:i.placement,explicitOwner:i.explicitOwner},
                  groupMode:g.mode,
                  pickArmed:!!window.AstralK055PSelection?.status?.().armed,
                  magnetSelecting:!!window.AstralChalkboardB13A?.state?.().selecting,
                  scene:{enabled:s.enabled,playing:s.playing,mode:s.mode},
                  bodyOwner:document.body.dataset.menuCore01Owner,
                  statusText:[...document.querySelectorAll('[role="status"],#menu-core01-info')].map(e=>e.textContent).filter(Boolean).slice(-12)
                };})()
              };
            }""")
            page.evaluate("""() => {
              const events=[];
              const record=phase=>e=>events.push({
                phase,type:e.type,target:e.target?.id||e.target?.tagName||null,
                path:e.composedPath().slice(0,10).map(n=>n?.id||n?.tagName||null),
                client:[e.clientX,e.clientY],
                root:e.target?.closest?.('[data-root]')?.getAttribute('data-root')||null,
                defaultPrevented:e.defaultPrevented,cancelBubble:e.cancelBubble
              });
              const listeners=[];
              for(const type of ['pointerdown','pointerup','click']){
                const capture=record('capture'),bubble=record('bubble');
                document.addEventListener(type,capture,true);
                document.addEventListener(type,bubble,false);
                listeners.push([type,capture,bubble]);
              }
              window.__astralMenuOpenTrace={events,listeners,showCalls:[],showDescriptor:Object.getOwnPropertyDescriptor(HTMLDialogElement.prototype,'show'),rootHandler:null,rootHandlerSource:null,transitionCalls:[],transitionDescriptor:null,policyExtensible:null,transitionPatchApplied:false};
              const root=document.querySelector('#menu-core01-bar [data-root="edit"]');
              if(root){const original=root.onclick;window.__astralMenuOpenTrace.rootHandler=typeof original;window.__astralMenuOpenTrace.rootHandlerSource=String(original).slice(0,1200);if(typeof original==='function')root.onclick=function(event){window.__astralMenuOpenTrace.rootInvoked=true;return original.call(this,event);};}
              const policy=window.AstralQuickPolicyUI02a,transition=policy?.menuTransition;
              window.__astralMenuOpenTrace.policyExtensible=policy?Object.isExtensible(policy):null;
              window.__astralMenuOpenTrace.transitionDescriptor=policy?Object.getOwnPropertyDescriptor(policy,'menuTransition'):null;
              if(policy&&typeof transition==='function'){try{policy.menuTransition=function(...args){const result=transition.apply(this,args);window.__astralMenuOpenTrace.transitionCalls.push({event:args[1],ok:result?.ok,state:result?.state,reason:result?.reason});return result;};window.__astralMenuOpenTrace.transitionPatchApplied=policy.menuTransition!==transition;}catch(error){window.__astralMenuOpenTrace.transitionPatchError=String(error);}}
              const panel=document.getElementById('menu-core01-panel'),nativeShow=panel?.show;
              if(panel&&typeof nativeShow==='function')panel.show=function(){
                const entry={beforeOpen:this.open,connected:this.isConnected,owner:this.ownerDocument===document};
                try{const result=nativeShow.call(this);entry.result='returned';entry.afterOpen=this.open;return result;}
                catch(error){entry.error=String(error);entry.afterOpen=this.open;throw error;}
                finally{window.__astralMenuOpenTrace.showCalls.push(entry);}
              };
            }""")
            click_error=None
            try:
                edit.click(timeout=10000)
            except Exception as exc:
                click_error=str(exc)
            after=page.evaluate("""() => {
              const trace=window.__astralMenuOpenTrace;
              const describe=e=>{
                if(!e)return null;
                const s=getComputedStyle(e),r=e.getBoundingClientRect();
                const chain=[];
                for(let n=e;n&&chain.length<7;n=n.parentElement){
                  const cs=getComputedStyle(n),b=n.getBoundingClientRect();
                  chain.push({tag:n.tagName,id:n.id,cls:String(n.className||'').slice(0,100),
                    display:cs.display,visibility:cs.visibility,pointerEvents:cs.pointerEvents,
                    position:cs.position,transform:cs.transform,rect:[b.x,b.y,b.width,b.height]});
                }
                return {tag:e.tagName,id:e.id,cls:String(e.className||'').slice(0,120),
                  html:e.outerHTML.slice(0,900),disabled:('disabled' in e)?e.disabled:null,
                  tabIndex:e.tabIndex,open:('open' in e)?e.open:null,openAttr:e.hasAttribute('open'),
                  ariaExpanded:e.getAttribute('aria-expanded'),ariaHidden:e.getAttribute('aria-hidden'),
                  hidden:e.hidden,display:s.display,visibility:s.visibility,opacity:s.opacity,
                  pointerEvents:s.pointerEvents,position:s.position,transform:s.transform,
                  rect:[r.x,r.y,r.width,r.height],chain};
              };
              if(trace)for(const [type,capture,bubble] of trace.listeners){
                document.removeEventListener(type,capture,true);
                document.removeEventListener(type,bubble,false);
              }
              return {
                dialogs:Array.from(document.querySelectorAll('dialog')).map(describe),
                root:describe(document.querySelector('#menu-core01-bar [data-root="edit"]')),
                panel:describe(document.getElementById('menu-core01-panel')),
                button:describe(document.getElementById('astral-b3-open')),
                runtime:(()=>{const m={panel:document.getElementById('menu-core01-panel')?.hidden?'closed':'open',uiOwner:document.body.dataset.menuCore01Owner||null,transaction:null},i=window.AstralActorUiCamera01?.status?.()||{},g=window.AstralN3Group?.getStatus?.()||{},p=window.AstralPresentationD16D?.status?.()||{},s=window.AstralAnimator?.scene?.()||{};return {
                  menu:{panel:m.panel,uiOwner:m.uiOwner,transaction:m.transaction},
                  presenting:p.presenting,
                  input:{drawArmed:i.drawArmed,routeMode:i.routeMode,strokeInProgress:i.strokeInProgress,placement:i.placement,explicitOwner:i.explicitOwner},
                  groupMode:g.mode,
                  pickArmed:!!window.AstralK055PSelection?.status?.().armed,
                  magnetSelecting:!!window.AstralChalkboardB13A?.state?.().selecting,
                  scene:{enabled:s.enabled,playing:s.playing,mode:s.mode},
                  bodyOwner:document.body.dataset.menuCore01Owner,
                  statusText:[...document.querySelectorAll('[role="status"],#menu-core01-info')].map(e=>e.textContent).filter(Boolean).slice(-12),
                  menuInfo:document.getElementById('menu-core01-info')?.textContent||'',
                  menuState:document.getElementById('menu-core01-state')?.textContent||'',
                  openDialogs:[...document.querySelectorAll('dialog[open]')].map(e=>e.id||e.getAttribute('aria-label')||e.tagName),
                  nativeLibraryPanels:['astral-d16s-panel','astral-d16r-panel','astral-architect-panel-d14n','astral-viewer-drawer-d14f','cz-panel','astral-light-panel-d14i','menu-core01-project-close','astral-d16zk-project-library','k04h-panel','k055g-panel'].filter(id=>{const e=document.getElementById(id);return e&&!e.hidden}),
                  transactionSignals:{importBusy:!!window.AstralMenuImport3MF?.status?.().busy,groupMode:g.mode,drawArmed:i.drawArmed,strokeInProgress:i.strokeInProgress,placement:i.placement,routeMode:i.routeMode,explicitOwner:i.explicitOwner,selectionArmed:!!window.AstralK055PSelection?.status?.().armed,magnetSelecting:!!window.AstralChalkboardB13A?.state?.().selecting,sceneActive:!!s.enabled}
                };})(),
                events:trace?.events||[],navigateCalls:trace?.navigateCalls||[],showCalls:trace?.showCalls||[],showDescriptor:trace?.showDescriptor||null,rootHandler:trace?.rootHandler||null,rootHandlerSource:trace?.rootHandlerSource||null,rootInvoked:!!trace?.rootInvoked,transitionCalls:trace?.transitionCalls||[],transitionDescriptor:trace?.transitionDescriptor||null,policyExtensible:trace?.policyExtensible,transitionPatchApplied:trace?.transitionPatchApplied,transitionPatchError:trace?.transitionPatchError||null
              };
            }""")
            print('B3 NORMAL EDIT CLICK TRACE '+json.dumps({
                'before':before,'after':after,'clickError':click_error
            },ensure_ascii=False),flush=True)
            if click_error:
                raise RuntimeError('Normal Muokkaa click failed: '+click_error)
        expect(open_button).to_be_visible()
        open_button.click()
    draw_native_line(page,context,command,1)
    preview=page.locator('#astral-b3-preview')
    example=page.locator('#astral-b3-example')
    apply_button=page.locator('#astral-b3-confirm')
    cancel=page.locator('#astral-b3-cancel')
    field=page.locator('#astral-b3-packet')
    status=page.locator('#astral-b3-status')
    ghost='AstralChalkboardXYZ3D.aiShapePreviewCount()'
    counts="() => {const s=AstralBoard3D.getStatus(); return [s.undoCount,s.redoCount];}"
    strokes="() => JSON.parse(localStorage.getItem('astral.3d.draft.02cl.v1')).strokes"
    initial=page.evaluate(strokes)
    baseline=page.evaluate(SNAPSHOT)
    before=page.evaluate(counts)
    def draft():
        example.click()
        expect(status).to_contain_text('Luonnos valmis')
        raw=field.input_value()
        packet=json.loads(raw)
        assert packet['revision'].startswith('native-packet-1:')
        assert packet['steps'][0]['operation']=='shape.create' and packet['steps'][0]['params']=={'kind':'cube'}
        assert packet['steps'][0]['id']=='local-mock'
        return raw
    def show():
        preview.click()
        expect(status).to_contain_text('Kuutio näkyy 3D-esikatseluna')
        expect(apply_button).to_be_enabled()
        assert page.evaluate(ghost)==1
    def cancel_pending_request(target_call, label):
        # Hold either the UI's first revision read (call 1), or the gateway's
        # second context recheck (call 3). Cancel through the real UI control.
        page.evaluate("""async target => {
          const original=window.AstralProjectLibraryD16ZK;
          const revision=await original.readAIWorkspaceRevision();
          const probe={calls:0,resolve:null,original,revision};
          const proxy=new Proxy(original,{get(target,key){
            if(key==='readAIWorkspaceRevision')return function(){
              probe.calls++;
              if(probe.calls===targetCall)return new Promise(resolve=>{probe.resolve=resolve;});
              return target.readAIWorkspaceRevision();
            };
            const value=Reflect.get(target,key,target);
            return typeof value==='function'?value.bind(target):value;
          }});
          window.__astralPendingProbe=probe;
          window.AstralProjectLibraryD16ZK=proxy;
          window.__astralRestoreLibrary=()=>{window.AstralProjectLibraryD16ZK=original;};
        }""".replace('targetCall',str(target_call)),target_call)
        open_trial()  # The menu captures the library object when it is created.
        example.click()
        page.wait_for_function("(target)=>window.__astralPendingProbe?.calls>=target && typeof window.__astralPendingProbe.resolve==='function'",arg=target_call)
        assert page.evaluate(SNAPSHOT)==baseline
        assert page.evaluate(counts)==before
        cancel.click()
        expect(page.locator('#astral-b3-open')).to_be_visible()
        page.evaluate("""() => {
          const p=window.__astralPendingProbe;
          window.__astralRestoreLibrary();
          p.resolve(p.revision);
        }""")
        # Let the aborted async chain settle after the deferred context arrives.
        page.evaluate("""async()=>{for(let i=0;i<12;i++)await Promise.resolve();}""")
        assert page.evaluate(ghost)==0
        assert page.evaluate(SNAPSHOT)==baseline
        assert page.evaluate(counts)==before
        page.evaluate("()=>{delete window.__astralPendingProbe;delete window.__astralRestoreLibrary;}")
        print(label + ': cancelled pending UI request, no draft/ghost/project/history mutation PASS',flush=True)

    def switch_project_during_request():
        # Hold the gateway's final native revision read, switch projects, then
        # release with the NEW revision. The old proposal must be rejected.
        page.evaluate("""async target => {
          const original=window.AstralProjectLibraryD16ZK;
          const revision=await original.readAIWorkspaceRevision();
          const probe={calls:0,resolve:null,original,revision};
          const proxy=new Proxy(original,{get(target,key){
            if(key==='readAIWorkspaceRevision')return function(){
              probe.calls++;
              if(probe.calls===3)return new Promise(resolve=>{probe.resolve=resolve;});
              return target.readAIWorkspaceRevision();
            };
            const value=Reflect.get(target,key,target);
            return typeof value==='function'?value.bind(target):value;
          }});
          window.__astralPendingProbe=probe;
          window.AstralProjectLibraryD16ZK=proxy;
          window.__astralRestoreLibrary=()=>{window.AstralProjectLibraryD16ZK=original;};
        }""",None)
        open_trial()
        example.click()
        page.wait_for_function("() => window.__astralPendingProbe?.calls>=3 && typeof window.__astralPendingProbe.resolve==='function'")
        old_project=page.evaluate(READ)['project']
        switched=page.evaluate("() => AstralProjectLibraryD16ZK.newProject('B3 project switch isolation',true)")
        assert switched.get('ok') and switched['id']!=old_project,switched
        page.wait_for_function(READY,timeout=45000)
        switched_snapshot=page.evaluate(SNAPSHOT)
        switched_counts=page.evaluate(counts)
        page.evaluate("""async() => {
          const p=window.__astralPendingProbe;
          const current=await p.original.readAIWorkspaceRevision();
          window.__astralRestoreLibrary();
          p.resolve(current);
        }""")
        page.evaluate("async()=>{for(let i=0;i<16;i++)await Promise.resolve();}")
        assert page.evaluate(READ)['project']==switched['id']
        assert page.evaluate(ghost)==0
        assert page.evaluate(SNAPSHOT)==switched_snapshot
        assert page.evaluate(counts)==switched_counts
        page.evaluate("()=>{delete window.__astralPendingProbe;delete window.__astralRestoreLibrary;}")
        print('B3c project switch during pending request: old proposal rejected, new project and history unchanged PASS',flush=True)

    cancel_pending_request(1,'B3a initial native revision read')
    cancel_pending_request(3,'B3b gateway second context recheck')
    switch_project_during_request()
    open_trial()
    expect(apply_button).to_be_disabled()
    valid=draft()
    wrong=json.loads(valid)
    wrong['steps'][0]['params']['kind']='sphere'
    field.fill(json.dumps(wrong))
    preview.click()
    expect(status).to_contain_text('Esikatselu estettiin')
    expect(apply_button).to_be_disabled()
    assert page.evaluate(ghost)==0 and page.evaluate(SNAPSHOT)==baseline
    field.fill(valid)
    show()
    apply_button.evaluate('(button)=>button.click()')
    assert page.evaluate(strokes)==initial and page.evaluate(counts)==before
    assert page.evaluate(ghost)==1
    cancel.click()
    assert page.evaluate(ghost)==0 and page.evaluate(SNAPSHOT)==baseline
    # Cancel returns to the same Edit root, not a second dialog.
    page.locator('#astral-b3-open').click()
    field.fill(valid)
    show()
    assert page.evaluate("AstralShortcutNativeD14M.undo()")
    stale=page.evaluate(SNAPSHOT)
    stale_steps=page.evaluate(counts)
    apply_button.click()
    expect(status).to_contain_text('Luonnos ei ole enää käytettävissä')
    assert page.evaluate(SNAPSHOT)==stale and page.evaluate(counts)==stale_steps
    assert page.evaluate(ghost)==0
    assert page.evaluate("AstralShortcutNativeD14M.redo()")
    assert page.evaluate(strokes)==initial
    draft()
    show()
    unchanged=page.evaluate(SNAPSHOT)
    page.evaluate("""() => {
      const original=Storage.prototype.setItem;
      const key='__astral.menuCore01.preview.v1:local:astral.3d.draft.02cl.v1';
      window.astralCubeWrites=0;
      window.restoreAstralCubeStorage=()=>{Storage.prototype.setItem=original;delete window.restoreAstralCubeStorage;delete window.astralCubeWrites;};
      Storage.prototype.setItem=function(k,v){
       if(k===key){window.astralCubeWrites++;throw new DOMException('test storage quota','QuotaExceededError');}
       return original.call(this,k,v);
      };
    }""")
    try:
        apply_button.click()
        expect(status).to_contain_text('Tallennus epäonnistui')
        assert page.evaluate('astralCubeWrites')==1
        assert page.evaluate(SNAPSHOT)==unchanged and page.evaluate(counts)==before
        assert page.evaluate(ghost)==0
    finally:
        page.evaluate('restoreAstralCubeStorage()')
    show()
    apply_button.click()
    expect(status).to_contain_text('Kuutio lisätty')
    added=page.evaluate(strokes)
    assert added[:1]==initial and len(added)==2
    cube=added[-1]
    assert cube['shape']=='cube' and len(cube['points'])==8 and len(cube['edges'])==12
    assert all(len(point)==3 for point in cube['points']) and cube['_b13c7']['anchors']
    assert page.evaluate(counts)==[before[0]+1,0] and page.evaluate(ghost)==0
    assert page.evaluate("AstralShortcutNativeD14M.undo()")
    assert page.evaluate(strokes)==initial
    assert page.evaluate("AstralShortcutNativeD14M.redo()")
    assert page.evaluate(strokes)==added
    print('B3 local cube: native XYZ preview, explicit confirmation, cancel/stale/save failure, one atomic undo/redo PASS',flush=True)

    # C: follow the user-visible save handoff and use only Astral's existing
    # local project library. Prove the reopened cube is still native geometry.
    lib='AstralProjectLibraryD16ZK'
    project_panel=page.locator('#astral-d16zk-project-library')
    name_field=page.locator('#astral-d16zk-project-name')
    save_button=page.locator('#astral-d16zk-save')
    rows=page.locator('#astral-d16zk-list')
    close=page.locator('#menu-core01-project-close')
    project_menu=page.locator('#menu-core01-bar [data-root="project"]')
    version1='Kuutiokoe · v1'
    version2='Kuutiokoe · v2'
    def row(name):
        return rows.locator('div').filter(has=page.get_by_text(name,exact=True))
    def save(name):
        name_field.fill(name)
        save_button.click()
        expect(row(name)).to_be_visible()
        return page.evaluate(f"async name=>(await {lib}.list()).find(row=>row.name===name).id",name)
    def packet(pid):
        return page.evaluate(f"id=>{lib}.get(id)",pid)
    def library(command):
        project_menu.click()
        page.locator(f'[data-command="project.{command}"]').click()
        expect(project_panel).to_be_visible()
    def open_from_library(name,pid):
        with page.expect_navigation(wait_until='domcontentloaded'):
            page.once('dialog',lambda dialog:dialog.accept())
            row(name).get_by_role('button',name='Avaa',exact=True).click()
        page.wait_for_function(READY,timeout=45000)
        assert page.evaluate(READ)['project']==pid
    save_version=page.locator('#astral-c-save-version')
    expect(save_version).to_be_visible()
    expect(field).to_have_value('')
    expect(project_panel).to_be_hidden()
    save_version.evaluate('(button)=>button.click()')
    expect(project_panel).to_be_hidden()   # navigation still requires a genuine click
    save_version.click()
    expect(project_panel).to_be_visible()
    expect(name_field).to_be_focused()
    expect(page.locator('#menu-core01-panel')).to_be_hidden()
    v1=save(version1)
    first=packet(v1)
    assert json.loads(first['state']['astral.3d.draft.02cl.v1'])['strokes']==added
    assert 'native-packet-1:' not in json.dumps(first) and 'shape.create' not in json.dumps(first)
    close.click()
    library('library')
    open_from_library(version1,v1)
    assert page.evaluate(strokes)==added

    command('group')
    group=page.locator('#astral-group-dialog')
    group.locator('#cz-n3-object').select_option('1')
    group.get_by_role('button',name='Luo ryhmä',exact=True).click()
    transform=group.locator('#k055n-transform')
    if not transform.evaluate('element=>element.open'):
        transform.locator('summary').click()
    transform.locator('#k055n-dx').fill('0.2')
    transform.locator('#k055n-preview').click()
    page.wait_for_function('AstralK055NScene.status().active')
    transform.locator('#k055n-apply').click()
    expect(transform.locator('#k055n-status')).to_have_text('Tallennettu yhtenä Kumoa-askeleena.')
    edited=page.evaluate(strokes)
    assert len(edited)==2 and edited[0]==added[0] and edited[1]['_b13cUID']==cube['_b13cUID']
    assert edited[1]['edges']==cube['edges']
    for old,new in zip(cube['points'],edited[1]['points']):
        assert all(abs(new[i]-old[i]-(0.2 if i==0 else 0))<1e-6 for i in range(3))
    page.keyboard.press('Escape')
    expect(group).to_be_hidden()
    library('save')
    v2=save(version2)
    assert v2!=v1 and packet(v1)==first
    second=packet(v2)
    assert json.loads(second['state']['astral.3d.draft.02cl.v1'])['strokes']==edited
    assert 'native-packet-1:' not in json.dumps(second)
    with page.expect_download() as downloaded:
        row(version2).get_by_role('button',name='JSON',exact=True).click()
    exported=json.loads(Path(downloaded.value.path()).read_text())
    assert exported['state']==second['state'] and exported['resources']==second['resources']
    open_from_library(version2,v2)
    assert page.evaluate(strokes)==edited
    library('library')
    open_from_library(version1,v1)
    assert page.evaluate(strokes)==added and packet(v2)==second
    print('C native project versions: actual save/open UI, restored editable XYZ, distinct versions, JSON export, no command credentials PASS',flush=True)

def seagull_trial(page):
    name='Lokki · paikallinen XYZ-koe'
    actor='group:n3-xyz-ai-lokki'
    fixture=Path('experiments/AI-BRIDGE01A/Astral-Lokki-XYZ.json')
    packet=json.loads(fixture.read_text())
    geom_key='astral.3d.draft.02cl.v1'
    anim_key='astral.animation.scene.d05a.v1'
    data=json.loads(packet['state'][geom_key])
    parts=data['strokes']
    assert len(parts)==10 and len(set(p['sourceId'] for p in parts))==10
    assert {p['_n3'] for p in parts}=={actor.removeprefix('group:')}
    assert all(len(q)==3 for piece in parts for q in piece['points'])
    assert len(json.loads(packet['state'][anim_key])['entries'][0]['jointTracks'])==2
    assert all(packet['state'][k] is None for k in (
      'astral.liitutaulu.luonnos2d.v1','astral.liitutaulu.shapes2d.v1'))
    root=page.locator('#menu-core01-bar [data-root="project"]')
    root.click()
    page.locator('[data-command="project.library"]').click()
    page.locator('#astral-d16zk-file').set_input_files(fixture)
    row=page.locator('#astral-d16zk-list > div').filter(has=page.get_by_text(name,exact=True))
    expect(row).to_be_visible(timeout=12000)
    with page.expect_navigation(wait_until='domcontentloaded'):
        page.once('dialog',lambda dialog:dialog.accept())
        row.get_by_role('button',name='Avaa',exact=True).click()
    page.wait_for_function(READY,timeout=45000)
    bridge='AstralAnimationBridge'
    centers=f"id=>Object.fromEntries({bridge}.partCenters(id).map(p=>[p.sourceId,p.point]))"
    state="key=>JSON.parse(localStorage.getItem(key))"
    initial=page.evaluate(centers,actor)
    part_ids={p['sourceId'] for p in parts}
    assert set(initial)==part_ids
    assert page.evaluate(f"id=>{bridge}.resolve(id).name",actor)=='Lokki'
    stored=page.evaluate(state,geom_key)
    assert [(p['sourceId'],p['points']) for p in stored['strokes']]==[(p['sourceId'],p['points']) for p in parts]
    # The 2D view projects these same positions, not another saved drawing.
    assert page.evaluate("AstralProjectionE2.select('top')") is True
    assert page.evaluate("AstralProjectionE2.status().direction")=='top'
    projected=page.evaluate("points=>Object.fromEntries(Object.entries(points).map(([id,q])=>[id,AstralProjectionE2.project(q)]))",initial)
    assert all(isinstance(p['x'],(int,float)) and isinstance(p['y'],(int,float)) for p in projected.values())
    assert abs(projected['ai-lokki-tip-l']['y']-projected['ai-lokki-tip-r']['y'])>20
    assert page.evaluate(centers,actor)==initial and page.evaluate(state,geom_key)==stored
    assert page.evaluate("AstralProjectionE2.exit()") is True
    assert not page.evaluate("AstralProjectionE2.status().active")
    assert page.evaluate(centers,actor)==initial
    assert page.evaluate("AstralAnimator.savedClock09().clips[0].actors[0]")==actor
    # In the optional shared timeline editor, place the real stored actor
    # on the clock and seek both wing joints using the same clock input.
    page.evaluate("AstralAnimator.enter()")
    clock=page.locator('#astral-scene-clock08')
    expect(clock).to_be_visible()
    clock.locator('summary').click()
    clock.get_by_role('combobox',name='Lisättävä kohtaus').select_option('actor/'+actor)
    clock.get_by_role('button',name='Lisää kohtaus',exact=True).click()
    assert page.evaluate("AstralClock07.duration()")==12
    slider=clock.get_by_role('slider',name='Esitysaika')
    def seek(seconds):
        slider.evaluate("""(el,seconds)=>{
          el.value=String(seconds);
          el.dispatchEvent(new Event('input',{bubbles:true}));
        }""",seconds)
        assert abs(page.evaluate("AstralAnimator.scene().time")-seconds)<.001
        return page.evaluate(centers,actor)
    start=seek(0)
    up=seek(.3)
    down=seek(.7)
    for side in ('l','r'):
        k='ai-lokki-tip-'+side
        heights=[frame[k][1]-frame['ai-lokki-body'][1] for frame in (start,up,down)]
        assert heights[1]>heights[0]+.2 and heights[2]<heights[0]-.12,(k,heights)
    assert abs(up['ai-lokki-body'][1]-start['ai-lokki-body'][1])<.03  # native idle breathing
    assert page.evaluate(state,geom_key)==stored
    assert seek(0)==start
    page.evaluate("AstralAnimator.exit()")
    assert page.evaluate(centers,actor)==initial
    assert page.evaluate(state,geom_key)==stored
    print('D seagull: imported native XYZ group, same top projection and 3D, both wing joints driven by shared clock, original geometry unchanged PASS',flush=True)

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

def ai_trial(page):
    draft=page.locator('#astral-a2-ai-example')
    name=page.locator('#astral-a2-name')
    shape=page.locator('#astral-a2-ai-shape-0')
    cancel=page.locator('#astral-a2-cancel')
    own=page.get_by_role('button',name='Muokkaa: Paikallinen AI-koe',exact=True)
    before=page.evaluate(SNAPSHOT)
    for retain in [False, True]:
        draft.tap()
        expect(page.get_by_role('heading',name='Työkalueditori')).to_be_visible()
        expect(shape).to_have_value('cube')
        name.fill('Paikallinen AI-koe')
        shape.select_option('sphere')
        if retain:
            page.locator('#astral-a2-keep').tap()
            own.tap()
            expect(shape).to_have_value('sphere')
        cancel.tap()
        expect(own).to_have_count(int(retain))
        assert page.evaluate(SNAPSHOT)==before
    assert page.evaluate(READ)['revision'] is None
    assert page.evaluate('AstralActorUiCamera01.status().drawArmed') is False

def assembly_trial(page, context):
    edit=page.locator('#menu-core01-bar [data-root="edit"]')
    catalog=page.locator('#astral-a1-catalog-open')
    def command(name):
        edit.click()
        page.locator('[data-command="edit.' + name + '"]').click()
    for count, label in [(1,'Alkuviiva'),(2,'Jatke')]:
        draw_native_line(page,context,command,count)
        edit.click()
        catalog.click()
        page.locator('#astral-a2-from-line').click()
        page.locator('#astral-a2-name').fill(label)
        page.locator('#astral-a2-keep').click()
        page.keyboard.press('Escape')
        expect(catalog).to_be_hidden()
    before=page.evaluate(SNAPSHOT)
    edit.click()
    catalog.click()
    page.locator('#astral-a3-combine').click()
    expect(page.get_by_role('heading',name='Työkalueditori')).to_be_visible()
    name=page.locator('#astral-a2-name')
    name.fill('Yhdistelmä')
    keep=page.locator('#astral-a2-keep')
    first=page.locator('#astral-a3-parameter-0')
    second=page.locator('#astral-a3-parameter-1')
    first.fill('Pohja')
    second.fill('pohja')
    expect(keep).to_be_disabled()
    second.fill('Jatkopala')
    scale=page.locator('#astral-a3-value-0')
    scale.fill('3')
    expect(keep).to_be_disabled()
    scale.fill('1.5')
    expect(keep).to_be_enabled()
    dep=page.locator('#astral-a3-dependency')
    summary=page.locator('#astral-a3-summary')
    linked=summary.text_content()
    dep.select_option('')
    assert summary.text_content()!=linked
    dep.select_option('a')
    expect(summary).to_have_text(linked)
    source_a=page.locator('#astral-a3-source-0')
    source_b=page.locator('#astral-a3-source-1')
    source_id=source_b.input_value()
    source_b.select_option(source_a.input_value())
    expect(keep).to_be_disabled()
    source_b.select_option(source_id)
    expect(keep).to_be_enabled()
    ghost="() => AstralChalkboardXYZ3D.lineAssemblyPreviewCount()"
    button=page.locator('#astral-a3-preview')
    button.evaluate('(button)=>button.click()')
    assert page.evaluate(ghost)==0, "synthetic click opened a native preview"
    button.click()
    assert page.evaluate(ghost)==2
    assert page.evaluate(SNAPSHOT)==before
    page.locator('#astral-a3-cancel-preview').click()
    assert page.evaluate(ghost)==0
    button.click()
    scale.fill('1.75')
    assert page.evaluate(ghost)==0, "editing left a stale 3D preview"
    button.click()
    assert page.evaluate(ghost)==2
    page.locator('#astral-a2-cancel').click()
    page.wait_for_function(ghost.replace('() => ', '() => 0 === '))
    expect(page.get_by_role('button',name='Muokkaa: Yhdistelmä')).to_have_count(0)
    page.locator('#astral-a3-combine').click()
    name.fill('Yhdistelmä')
    first.fill('Pohja')
    scale.fill('1.5')
    keep.click()
    page.get_by_role('button',name='Muokkaa: Yhdistelmä').click()
    expect(first).to_have_value('Pohja')
    expect(scale).to_have_value('1.5')
    expect(dep).to_have_value('a')
    button.click()
    assert page.evaluate(ghost)==2
    page.keyboard.press('Escape')
    page.wait_for_function(ghost.replace('() => ', '() => 0 === '))
    expect(catalog).to_be_hidden()
    assert page.evaluate(SNAPSHOT)==before
    print('A3 named parameters, dependency, native ghost preview, cleanup and unchanged project PASS',flush=True)
    # Prove the native transaction through the user's confirmation button.
    undo = "() => AstralBoard3D.getStatus().undoCount"
    redo = "() => AstralBoard3D.getStatus().redoCount"
    stored = "() => JSON.parse(localStorage.getItem('astral.3d.draft.02cl.v1')).strokes"
    initial=page.evaluate(stored)
    steps=page.evaluate(undo)
    edit.click()
    catalog.click()
    page.get_by_role('button',name='Muokkaa: Yhdistelmä').click()
    apply_button=page.locator('#astral-a3-confirm')
    expect(apply_button).to_be_disabled()
    button.click()
    expect(apply_button).to_be_enabled()
    apply_button.evaluate('(button)=>button.click()')
    assert page.evaluate(stored)==initial and page.evaluate(undo)==steps
    assert page.evaluate(ghost)==2

    # A real native undo removes the second source while the preview is open.
    assert page.evaluate("AstralShortcutNativeD14M.undo()")
    stale=page.evaluate(SNAPSHOT)
    stale_steps=page.evaluate(undo),page.evaluate(redo)
    apply_button.click()
    expect(page.get_by_text('Esikatselu on vanhentunut.',exact=False)).to_be_visible()
    assert page.evaluate(SNAPSHOT)==stale and (page.evaluate(undo),page.evaluate(redo))==stale_steps
    assert page.evaluate(ghost)==0
    assert page.evaluate("AstralShortcutNativeD14M.redo()")
    assert page.evaluate(stored)==initial and page.evaluate(undo)==steps

    # Fail the existing local document's atomic setItem, never another key.
    page.evaluate('''() => {
      const original=Storage.prototype.setItem;
      const scopedKey='__astral.menuCore01.preview.v1:local:astral.3d.draft.02cl.v1';
      window.AstralTestSaveAttempts=0;
      window.restoreAstralTestStorage=()=>{Storage.prototype.setItem=original;delete window.restoreAstralTestStorage;delete window.AstralTestSaveAttempts};
      Storage.prototype.setItem=function(k,v){
       if(k===scopedKey){window.AstralTestSaveAttempts++;throw new DOMException('test storage quota','QuotaExceededError');}
       return original.call(this,k,v);
      };
    }''')
    unchanged=page.evaluate(SNAPSHOT)
    try:
        button.click()
        apply_button.click()
        expect(page.get_by_text('Tallennus epäonnistui. Taulu ei muuttunut.')).to_be_visible()
        assert page.evaluate('AstralTestSaveAttempts')==1
        assert page.evaluate(SNAPSHOT)==unchanged
        assert page.evaluate(undo)==steps and page.evaluate(redo)==0 and page.evaluate(ghost)==0
    finally:
        page.evaluate("restoreAstralTestStorage()")

    button.click()
    apply_button.click()
    expect(page.get_by_text('Yhdistelmä lisätty. Kumoa poistaa molemmat viivat.')).to_be_visible()
    added=page.evaluate(stored)
    assert added[:2]==initial and len(added)==4
    a,b=initial[0]['points']; c,d=initial[1]['points']
    linked=[a[i]+(b[i]-a[i])*1.5 for i in range(3)]
    end=[linked[i]+d[i]-c[i] for i in range(3)]
    assert all(abs(got-want)<1e-8 for p,q in zip(added[2]['points'],[a,linked]) for got,want in zip(p,q))
    assert all(abs(got-want)<1e-8 for p,q in zip(added[3]['points'],[linked,end]) for got,want in zip(p,q))
    assert len({stroke['_b13cUID'] for stroke in added})==4
    assert page.evaluate(undo)==steps+1 and page.evaluate(ghost)==0
    expect(apply_button).to_be_disabled()
    page.keyboard.press('Escape')
    command('undo')
    assert page.evaluate(stored)==initial and page.evaluate(undo)==steps
    command('redo')
    assert page.evaluate(stored)==added and page.evaluate(undo)==steps+1

    # A previous project's preview cannot be confirmed after a project switch.
    edit.click()
    catalog.click()
    page.get_by_role('button',name='Muokkaa: Yhdistelmä').click()
    button.click()
    assert page.evaluate(ghost)==2
    assert page.evaluate("AstralProjectLibraryD16ZK.newProject('A3 jaettu eristyskoe',true)").get('ok')
    page.wait_for_function(READY,timeout=45000)
    empty=page.evaluate(SNAPSHOT)
    if apply_button.is_visible() and apply_button.is_enabled():
        apply_button.click()
    assert page.evaluate(SNAPSHOT)==empty and page.evaluate(stored)==[] and page.evaluate(ghost)==0
    print('A3 native confirm: exact preview, one undo/redo, failed save and stale/project rejection PASS',flush=True)


def library_trial(page):
    edit=page.locator('#menu-core01-bar [data-root="edit"]')
    catalog=page.locator('#astral-a1-catalog-open')
    def open_catalog():
        edit.click()
        catalog.click()
    label='Paikallinen viivatyökalu'
    open_catalog()
    before=json.loads(page.evaluate(SNAPSHOT))
    prefs=page.evaluate("AstralHeaderPrefs01.read()")
    project=page.evaluate(READ)['project']
    page.locator('#astral-a2-create').click()
    page.locator('#astral-a2-name').fill(label)
    page.locator('#astral-a2-choice').select_option('edit.line')
    page.locator('#astral-a2-add').click()
    page.locator('#astral-a2-keep').click()
    save=page.get_by_role('button',name='Tallenna kirjastoon: '+label,exact=True)
    save.evaluate('(button)=>button.click()')
    assert json.loads(page.evaluate(SNAPSHOT))==before
    save.click()
    status=page.locator('#astral-a4-status')
    expect(status).to_have_text('Työkalu tallennettu kirjastoon.')
    after=json.loads(page.evaluate(SNAPSHOT))
    key='astral.a4.tools.v1:'+project
    expected_library={'version':2,'project':project,
        'entries':[{'id':1,'versions':[{'name':label,'steps':['edit.line']}]}]}
    assert json.loads(after['local'].pop(key))==expected_library
    assert after==before and page.evaluate("AstralHeaderPrefs01.read()")==prefs
    save.click()
    expect(status).to_have_text('Kirjastossa on jo samanniminen työkalu.')
    assert len(json.loads(page.evaluate("(key)=>localStorage.getItem(key)",key))['entries'])==1

    page.reload(wait_until='domcontentloaded')
    page.wait_for_function(READY,timeout=45000)
    assert page.evaluate(READ)['project']==project
    open_catalog()
    expect(page.get_by_role('button',name='Muokkaa: '+label,exact=True)).to_have_count(0)
    copy=page.get_by_role('button',name='Avaa muokkauskopio: '+label,exact=True)
    copy.click()
    expect(page.locator('#astral-a2-name')).to_have_value(label)
    expect(page.locator('#astral-a2-chain')).to_contain_text('Suora viiva')
    page.locator('#astral-a2-name').fill('Eri nimi')
    page.locator('#astral-a2-keep').click()
    expect(copy).to_be_visible()
    expect(page.get_by_role('button',name='Muokkaa: Eri nimi',exact=True)).to_be_visible()
    assert json.loads(page.evaluate("(key)=>localStorage.getItem(key)",key))==expected_library
    assert page.evaluate("AstralActorUiCamera01.status().drawArmed") is False
    # The permission changes only its own local record, after explicit confirmation.
    grant_key='astral.a4.permissions.v1:'+project
    permission=page.locator('[data-a4-permission="1"]')
    expect(permission).to_contain_text('AI-kuvauslupa: ei sallittu.')
    grant=page.get_by_role('button',name='Salli AI-kuvaus: '+label,exact=True)
    before_grant=json.loads(page.evaluate(SNAPSHOT))
    grant.click()
    expect(page.get_by_role('button',name='Vahvista AI-lupa: '+label,exact=True)).to_be_visible()
    assert json.loads(page.evaluate(SNAPSHOT))==before_grant
    page.get_by_role('button',name='Peruuta luvan myöntäminen',exact=True).click()
    assert json.loads(page.evaluate(SNAPSHOT))==before_grant
    grant.click()
    accept_grant=page.get_by_role('button',name='Vahvista AI-lupa: '+label,exact=True)
    accept_grant.evaluate('(button)=>button.click()')
    assert json.loads(page.evaluate(SNAPSHOT))==before_grant
    accept_grant.click()
    expect(permission).to_contain_text('AI-kuvauslupa: sallittu tälle versiolle.')
    after_grant=json.loads(page.evaluate(SNAPSHOT))
    assert json.loads(after_grant['local'].pop(grant_key))=={'version':1,'project':project,
        'grants':[{'id':1,'revision':1,'definition':expected_library['entries'][0]['versions'][0]}]}
    assert after_grant==before_grant
    # Cancel an attempted revision, then commit a real rename and an extra step.
    revise=page.get_by_role('button',name='Muokkaa kirjastossa: '+label,exact=True)
    before_revision=json.loads(page.evaluate(SNAPSHOT))
    revise.click()
    page.locator('#astral-a2-name').fill('Peruttu nimi')
    page.locator('#astral-a2-cancel').click()
    assert json.loads(page.evaluate(SNAPSHOT))==before_revision
    revise.click()
    renamed='Uusi viivatyökalu'
    page.locator('#astral-a2-name').fill(renamed)
    page.locator('#astral-a2-choice').select_option('edit.group')
    page.locator('#astral-a2-add').click()
    confirm=page.get_by_role('button',name='Tallenna uusi versio',exact=True)
    confirm.evaluate('(button)=>button.click()')
    assert json.loads(page.evaluate(SNAPSHOT))==before_revision
    confirm.click()
    expect(status).to_have_text('Työkalun versio tallennettu.')
    expect(permission).to_contain_text('AI-kuvauslupa: ei sallittu.')
    expected_library['entries'][0]['versions'].append({'name':renamed,'steps':['edit.line','edit.group']})
    after_revision=json.loads(page.evaluate(SNAPSHOT))
    assert json.loads(after_revision['local'].pop(key))==expected_library
    before_revision['local'].pop(key)
    assert after_revision==before_revision and page.evaluate("AstralHeaderPrefs01.read()")==prefs
    page.reload(wait_until='domcontentloaded')
    page.wait_for_function(READY,timeout=45000)
    assert page.evaluate(READ)['project']==project
    open_catalog()
    copy=page.get_by_role('button',name='Avaa muokkauskopio: '+renamed,exact=True)
    expect(copy).to_be_visible()
    page.get_by_text('Versiohistoria: '+renamed,exact=True).click()
    page.get_by_role('button',name='Avaa version muokkauskopio: '+label+' (v1)',exact=True).click()
    expect(page.locator('#astral-a2-name')).to_have_value(label)
    expect(page.locator('#astral-a2-chain')).to_contain_text('Suora viiva')
    assert page.locator('#astral-a2-chain > li').count()==1
    page.locator('#astral-a2-cancel').click()
    assert json.loads(page.evaluate("(key)=>localStorage.getItem(key)",key))==expected_library
    expect(permission).to_contain_text('AI-kuvauslupa: ei sallittu.')
    page.get_by_role('button',name='Salli AI-kuvaus: '+renamed,exact=True).click()
    page.get_by_role('button',name='Vahvista AI-lupa: '+renamed,exact=True).click()
    expect(permission).to_contain_text('AI-kuvauslupa: sallittu tälle versiolle.')
    before_export=json.loads(page.evaluate(SNAPSHOT))
    with page.expect_download() as downloaded:
        page.get_by_role('button',name='Vie työkalu: '+renamed,exact=True).click()
    exported=downloaded.value.path().read_bytes()
    package=json.loads(exported)
    assert package=={'format':'astral.local-tool','version':1,'versions':expected_library['entries'][0]['versions']}
    assert json.loads(page.evaluate(SNAPSHOT))==before_export
    page.keyboard.press('Escape')

    assert page.evaluate("AstralProjectLibraryD16ZK.newProject('A4 sivuprojekti',true)").get('ok')
    page.wait_for_function(READY,timeout=45000)
    assert page.evaluate(READ)['project']!=project
    open_catalog()
    expect(copy).to_have_count(0)
    expect(page.locator('#astral-a4-library')).to_contain_text('Ei tallennettuja työkaluja.')
    target=page.evaluate(READ)['project']
    target_key='astral.a4.tools.v1:'+target
    before_import=json.loads(page.evaluate(SNAPSHOT))
    file_input=page.locator('#astral-a4-import-file')
    file_input.set_input_files({'name':'invalid.json','mimeType':'application/json','buffer':b'{"project":"forged"}'})
    expect(page.locator('#astral-a4-import-preview')).to_contain_text('Työkalutiedosto ei kelpaa.')
    assert json.loads(page.evaluate(SNAPSHOT))==before_import
    payload={'name':'astral-tyokalu.json','mimeType':'application/json','buffer':exported}
    file_input.set_input_files(payload)
    confirm_import=page.locator('#astral-a4-import-confirm')
    expect(confirm_import).to_be_visible()
    assert json.loads(page.evaluate(SNAPSHOT))==before_import
    page.locator('#astral-a4-import-cancel').click()
    expect(confirm_import).to_have_count(0)
    assert json.loads(page.evaluate(SNAPSHOT))==before_import
    file_input.set_input_files(payload)
    expect(confirm_import).to_be_visible()
    confirm_import.evaluate('(button)=>button.click()')
    assert json.loads(page.evaluate(SNAPSHOT))==before_import
    confirm_import.click()
    expect(status).to_have_text('Työkalu tuotu kirjastoon.')
    after_import=json.loads(page.evaluate(SNAPSHOT))
    assert json.loads(after_import['local'].pop(target_key))=={'version':2,'project':target,'entries':[{'id':1,'versions':package['versions']}]}
    assert after_import==before_import
    expect(copy).to_be_visible()
    expect(permission).to_contain_text('AI-kuvauslupa: ei sallittu.')
    saved_target=json.loads(page.evaluate(SNAPSHOT))
    assert 'astral.a4.permissions.v1:'+target not in saved_target['local']
    file_input.set_input_files(payload)
    expect(confirm_import).to_be_visible()
    confirm_import.click()
    expect(status).to_have_text('Kirjastossa on jo samanniminen työkalu.')
    assert json.loads(page.evaluate(SNAPSHOT))==saved_target
    page.locator('#astral-a4-import-cancel').click()
    page.keyboard.press('Escape')
    assert page.evaluate("(id)=>AstralProjectLibraryD16ZK.open(id,true)",project).get('ok')
    page.wait_for_function(READY,timeout=45000)
    assert page.evaluate(READ)['project']==project
    open_catalog()
    expect(copy).to_be_visible()
    assert json.loads(page.evaluate("(key)=>localStorage.getItem(key)",key))==expected_library
    expect(permission).to_contain_text('AI-kuvauslupa: sallittu tälle versiolle.')
    before_revoke=json.loads(page.evaluate(SNAPSHOT))
    revoke=page.get_by_role('button',name='Peruuta AI-lupa: '+renamed,exact=True)
    revoke.evaluate('(button)=>button.click()')
    assert json.loads(page.evaluate(SNAPSHOT))==before_revoke
    revoke.click()
    expect(permission).to_contain_text('AI-kuvauslupa: ei sallittu.')
    after_revoke=json.loads(page.evaluate(SNAPSHOT))
    assert json.loads(after_revoke['local'].pop(grant_key))=={'version':1,'project':project,'grants':[]}
    before_revoke['local'].pop(grant_key)
    assert after_revoke==before_revoke
    print('A4 local library: revision, transfer, explicit per-version AI permission, cancellation, revoke and isolation PASS',flush=True)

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
    # The launcher is mounted on the persistent native top bar, not inside
    # the Edit dialog. Close Edit before activating it to prove independence.
    edit.tap()
    launcher=page.locator('body #astral-a1-catalog-open')
    if page.locator('#astral-a1-catalog-open').count()==0:
        print('A1 LAUNCHER DIAGNOSTIC',json.dumps(page.evaluate("""() => ({
          scripts:Array.from(document.scripts).map(s=>s.src).filter(Boolean),
          menuPilot:window.AstralMenuCorePilot,
          menuStatus:window.AstralMenuCore02Skin?.status?.(),
          readContext:typeof window.AstralProjectLibraryD16ZK?.readAIContext,
          menuPanel:!!document.querySelector('#menu-core01-panel'),
          bodyIds:Array.from(document.body.querySelectorAll('[id]')).map(e=>e.id).filter(id=>id.includes('astral-a1'))
        })"""),ensure_ascii=False),flush=True)
    expect(launcher).to_be_visible()
    expect(launcher).to_have_attribute('data-catalog-placement','full-screen')
    bounds=launcher.bounding_box()
    viewport=page.evaluate("() => ({width:innerWidth,height:innerHeight})")
    assert bounds is not None and bounds['x']<=1 and bounds['y']<=1 and abs(bounds['width']-viewport['width'])<=2 and abs(bounds['height']-viewport['height'])<=2,(bounds,viewport)
    expect(page.locator('#menu-core01-panel')).to_be_visible()
    page.keyboard.press('Escape')
    expect(page.locator('#menu-core01-panel')).to_be_hidden()
    expect(launcher).to_be_visible()
    launcher.tap()
    expect(page.locator('#astral-a1-catalog-status')).to_have_text('Ei aktiivista projektia.')
    expect(page.locator('#astral-a2-create')).to_have_count(0)
    expect(page.locator('#astral-a2-ai-example')).to_have_count(0)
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
    ai_trial(page)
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
    ai_trial(page)
    other_trials(page)
    transform_trial(page)
    page.keyboard.press('Escape')
    expect(search).to_be_hidden()
    assert page.evaluate(SNAPSHOT)==before
    print("Landscape native catalog and unchanged project PASS",flush=True)
    context.close()
    proof=browser.new_context(viewport={"width":360,"height":800},is_mobile=True,has_touch=True,locale="fi-FI",service_workers="block")
    proof.route("**/*",asset)
    page=proof.new_page()
    page.goto(BASE,wait_until="domcontentloaded")
    page.wait_for_function(READY,timeout=45000)
    assert page.evaluate("AstralProjectLibraryD16ZK.newProject('A2 isolated test',true)").get("ok")
    page.wait_for_function(READY,timeout=45000)
    committed_group_trial(page, proof)
    proof.close()
    revision=browser.new_context(viewport={"width":360,"height":800},is_mobile=True,has_touch=True,locale="fi-FI",service_workers="block")
    revision.route("**/*",asset)
    page=revision.new_page()
    page.goto(BASE,wait_until="domcontentloaded")
    page.wait_for_function(READY,timeout=45000)
    assert page.evaluate("AstralProjectLibraryD16ZK.newProject('B2e eristyskoe',true)").get("ok")
    page.wait_for_function(READY,timeout=45000)
    workspace_revision_trial(page,revision)
    revision.close()
    cube=browser.new_context(viewport={"width":360,"height":800},is_mobile=True,has_touch=True,locale="fi-FI",service_workers="block")
    cube.route("**/*",asset)
    page=cube.new_page()
    page.goto(BASE,wait_until="domcontentloaded")
    page.wait_for_function(READY,timeout=45000)
    assert page.evaluate("AstralProjectLibraryD16ZK.newProject('B3 eristyskoe',true)").get("ok")
    page.wait_for_function(READY,timeout=45000)
    cube_command_trial(page,cube)
    cube.close()
    gull=browser.new_context(viewport={"width":360,"height":800},is_mobile=True,has_touch=True,locale="fi-FI",service_workers="block")
    gull.route("**/*",asset)
    page=gull.new_page()
    page.goto(BASE+"&clock08=1",wait_until="domcontentloaded")
    page.wait_for_function(READY,timeout=45000)
    assert page.evaluate("AstralProjectLibraryD16ZK.newProject('D eristyskoe',true)").get("ok")
    page.wait_for_function(READY,timeout=45000)
    seagull_trial(page)
    gull.close()
    assembly=browser.new_context(viewport={"width":360,"height":800},is_mobile=True,has_touch=True,locale="fi-FI",service_workers="block")
    assembly.route("**/*",asset)
    page=assembly.new_page()
    page.goto(BASE,wait_until="domcontentloaded")
    page.wait_for_function(READY,timeout=45000)
    assert page.evaluate("AstralProjectLibraryD16ZK.newProject('A3 isolated test',true)").get("ok")
    page.wait_for_function(READY,timeout=45000)
    assembly_trial(page,assembly)
    assembly.close()
    library=browser.new_context(viewport={"width":360,"height":800},is_mobile=True,has_touch=True,locale="fi-FI",service_workers="block")
    library.route("**/*",asset)
    page=library.new_page()
    page.goto(BASE,wait_until="domcontentloaded")
    page.wait_for_function(READY,timeout=45000)
    assert page.evaluate("AstralProjectLibraryD16ZK.newProject('A4 eristyskoe',true)").get("ok")
    page.wait_for_function(READY,timeout=45000)
    library_trial(page)
    library.close()
    demo=browser.new_context(viewport={"width":360,"height":800},is_mobile=True,has_touch=True,service_workers="block")
    demo.route("**/*",asset)
    page=demo.new_page()
    page.goto(BASE+"&astralPreset=dice",wait_until="domcontentloaded")
    page.wait_for_function("typeof window.AstralProjectLibraryD16ZK?.readAIContext==='function'",timeout=45000)
    blocked=page.evaluate(READ)
    assert blocked["reason"]=="workspace-unavailable" and not blocked["executionEnabled"],blocked
    assert page.locator('#astral-a1-catalog-open').count()==0
    assert page.locator('#astral-a2-ai-example').count()==0
    print("Native demo scope blocked PASS",flush=True)
    demo.close()
    browser.close()
# AI-BRIDGE01E: rerun browser regression against the idempotent editor patch.
