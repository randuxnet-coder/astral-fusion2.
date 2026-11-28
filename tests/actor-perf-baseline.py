"""PERF-BASE01: reproducible browser baseline, not a physical phone benchmark.

Run on the unmodified ACTOR05f application:
  python -m pip install playwright==1.52.0
  python -m playwright install chromium
  python tests/actor-perf-baseline.py --dist dist

Synthetic mobile viewport, software WebGL. Each count starts in a fresh browser
process and context; no previous count's GPU/renderer process is reused.
The mixed-motion fixture changes only isolated test-scene storage.
"""
import argparse
import json
import mimetypes
from pathlib import Path
from urllib.parse import urlparse

from playwright.sync_api import sync_playwright, TimeoutError as PlaywrightTimeoutError

ORIGIN = "https://perf-base01-randuxnet-4977.vercel.app"
ROUTE = "/liitutaulu/?view=3d&rabbitLoad=1&actorCapacity=100"
READY = """window.AstralAnimator?.scene().mode === 'test' &&
    window.AstralPreviewStorageUI03b?.isolated === true &&
    window.AstralAnimationBridge?.previewActorCapacity === 100"""

INIT = """(() => {
  const meter = {active:false, uploads:[], draws:[], bytes:0};
  window.__perfBase01 = meter;
  for (const C of [window.WebGLRenderingContext, window.WebGL2RenderingContext]) {
    if (!C) continue;
    const proto = C.prototype;
    for (const name of ['bufferData','drawArrays','drawElements']) {
      const original = proto[name];
      if (typeof original !== 'function') continue;
      Object.defineProperty(proto,name,{configurable:true,writable:true,value:function(...args){
        if(!meter.active)return original.apply(this,args);
        const t=performance.now();
        const result=original.apply(this,args);
        const elapsed=performance.now()-t;
        if(name==='bufferData'){
          meter.uploads.push(elapsed);
          const data=args[1];
          meter.bytes+=typeof data==='number'?data:(data?.byteLength||0);
        } else meter.draws.push(elapsed);
        return result;
      }});
    }
  }
})()"""

MEASURE = """async ({count,kind,samples}) => {
  const A=AstralAnimator,B=AstralAnimationBridge,M=window.__perfBase01;
  if(!M||!Array.isArray(M.uploads)||!Array.isArray(M.draws))throw Error("PERF-BASE01 meter not initialized");
  const raf=()=>new Promise(resolve=>requestAnimationFrame(resolve));
  const stats=a=>{
    if(!a.length)return null;
    const sorted=[...a].sort((a,b)=>a-b);
    const quantile=q=>sorted[Math.max(0,Math.ceil(q*sorted.length)-1)];
    return {n:a.length,p50_ms:quantile(.5),p95_ms:quantile(.95),max_ms:sorted.at(-1)};
  };
  if(A.scene().entries.length!==count)throw Error('wrong actor count');
  const unique=new Set(A.scene().entries.map(e=>e.id));
  if(unique.size!==count)throw Error('duplicate actor id');
  const clips=A.scene().entries.reduce((a,e)=>(a[e.clip]=(a[e.clip]||0)+1,a),{});
  if(kind==='same'&&(Object.keys(clips).length!==1||!clips.hop))throw Error('same fixture');
  if(kind==='mixed'&&Object.keys(clips).length!==Math.min(count,6))throw Error('mixed fixture');
  for(let i=0;i<3;i++){A.previewAt(.25+i*.15);await raf();await raf();}
  const redraw=[],cycle=[];
  M.uploads=[];M.draws=[];M.bytes=0;M.active=true;
  try{
    for(let i=0;i<samples;i++){
      const started=performance.now();
      A.previewAt(.15+(i%11)*.19);
      redraw.push(performance.now()-started);
      await raf();await raf();
      cycle.push(performance.now()-started);
      if(B.status().ids.length!==count)throw Error('actor frame count');
    }
  }finally{M.active=false;}
  if(!M.uploads.length||!M.draws.length||M.bytes<=0)throw Error("PERF-BASE01 missing WebGL samples");
  const measured={count,kind,clips,redraw:stats(redraw),
    redraw_and_two_raf:stats(cycle),bufferData_cpu:stats(M.uploads),
    draw_calls_cpu:stats(M.draws),uploaded_bytes:M.bytes};
  // Measure ordinary playback separately; rAF callback rate is not actor FPS.
  A.previewAt(0);await raf();await raf();
  const timestamps=[];let start=performance.now();
  M.uploads=[];M.draws=[];M.bytes=0;M.active=true;
  try{
    A.play();
    if(!A.scene().playing)throw Error('playback did not start');
    while(performance.now()-start<2000)timestamps.push(await raf());
  }finally{
    M.active=false;
    if(A.scene().playing)A.play();
  }
  const elapsed=performance.now()-start;
  measured.playback={elapsed_ms:elapsed,scene_time_s:A.scene().time,
    raf_callbacks:timestamps.length,raf_interval:stats(timestamps.slice(1).map((t,i)=>t-timestamps[i])),
    uploads:M.uploads.length,draw_calls:M.draws.length,uploaded_bytes:M.bytes};
  return measured;
}"""

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--dist", type=Path, required=True)
    parser.add_argument("--samples", type=int, default=20)
    parser.add_argument("--counts", type=int, nargs="+", default=[1, 10, 25, 50, 100])
    args = parser.parse_args()
    if args.samples < 3 or any(n < 1 or n > 100 for n in args.counts):
        parser.error("Use at least three samples and counts 1..100")
    root = args.dist.resolve()
    if not (root / "liitutaulu" / "index.html").is_file():
        parser.error("Build dist first")

    def local_asset(route):
        target = (root / urlparse(route.request.url).path.lstrip("/")).resolve()
        if target.is_dir():
            target /= "index.html"
        if target.is_relative_to(root) and target.is_file():
            route.fulfill(path=target, content_type=mimetypes.guess_type(target)[0] or "application/octet-stream")
        else:
            route.fulfill(status=404, body="")

    with sync_playwright() as p:
        for count in args.counts:
            print(f"PERF-BASE01 boot count={count} fresh browser", flush=True)
            browser = p.chromium.launch(args=["--use-angle=swiftshader", "--enable-unsafe-swiftshader"])
            context = browser.new_context(viewport={"width":412,"height":915}, is_mobile=True, has_touch=True, device_scale_factor=1, locale="fi-FI")
            context.add_init_script(INIT)
            context.route("**/*", local_asset)
            page = context.new_page()
            page.set_default_timeout(120_000)
            errors = []
            pending = set()
            failed = []
            page.on("pageerror", lambda error: errors.append(str(error)))
            page.on("request", lambda request: pending.add(request.url))
            page.on("requestfinished", lambda request: pending.discard(request.url))
            def failed_request(request):
                pending.discard(request.url)
                failed.append({"url":request.url,"failure":request.failure})
            page.on("requestfailed", failed_request)
            phase = "initial navigation"
            try:
                page.goto(ORIGIN + ROUTE, wait_until="load")
                phase = "initial readiness"
                page.wait_for_function(READY)
                print(f"PERF-BASE01 ready count={count}", flush=True)
                assert page.evaluate("Boolean(window.__perfBase01 && !window.__perfBase01.active)"), "meter init failed"
                assert page.evaluate("AstralAnimator.scene().entries.length") == 0
                phase = 'actor fixture'
                remaining = count
                while remaining:
                    batch = min(25, remaining)
                    result = page.evaluate("n => AstralAnimator.addRabbitLoadBatch(n)", batch)
                    assert result["added"] == batch and result["reason"] == "ok", result
                    remaining -= batch
                for kind in ("same", "mixed"):
                    phase = f"{kind} fixture"
                    if kind == "mixed":
                        page.evaluate("""() => {
                          const key='astral.animation.scene.d05a.v1';
                          const raw=JSON.parse(localStorage.getItem(key));
                          const clips=['hop','idle','walk','run','jump','orbit'];
                          if(!Array.isArray(raw?.entries))throw Error('missing isolated fixture');
                          raw.entries.forEach((e,i)=>{e.clip=clips[i%clips.length];});
                          localStorage.setItem(key,JSON.stringify(raw));
                        }""")
                        phase = "mixed reload"
                        page.reload(wait_until="load")
                        phase = "mixed readiness"
                        page.wait_for_function(READY)
                        assert page.evaluate("Boolean(window.__perfBase01 && !window.__perfBase01.active)"), "meter reload failed"
                    phase = f"{kind} measurement"
                    row = page.evaluate(MEASURE, {"count":count,"kind":kind,"samples":args.samples})
                    print("PERF-BASE01 "+json.dumps(row, ensure_ascii=False), flush=True)
                assert not errors, errors
            except PlaywrightTimeoutError:
                print("PERF-BASE01 TIMEOUT "+json.dumps({
                    "count":count,"phase":phase,"url":page.url,
                    "pending_count":len(pending),"pending":sorted(pending)[:30],
                    "failed":failed[-20:],"page_errors":errors[-20:]
                }, ensure_ascii=False), flush=True)
                raise
            finally:
                try:
                    context.close()
                finally:
                    browser.close()
    print("PERF-BASE01 completed (software WebGL; not device FPS)", flush=True)


if __name__ == "__main__":
    main()
