"""Run with Python Playwright and Chromium against dist or an immutable preview.

python -m pip install playwright
python -m playwright install chromium
python tests/actor05b-browser.py --dist dist
"""
import argparse
import json
import mimetypes
from pathlib import Path
from urllib.parse import urlparse

from playwright.sync_api import sync_playwright


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    source = parser.add_mutually_exclusive_group(required=True)
    source.add_argument("--dist", type=Path)
    source.add_argument("--preview", help="HTTPS origin of the Vercel preview")
    parser.add_argument("--chromium", help="Use an existing Chromium executable")
    args = parser.parse_args()
    origin = (args.preview or "https://test-randuxnet-4977.vercel.app").rstrip("/")
    parsed = urlparse(origin)
    if parsed.scheme != "https" or not (parsed.hostname or "").endswith("-randuxnet-4977.vercel.app") or parsed.path:
        parser.error("Pass an immutable preview origin on the randuxnet-4977 Vercel team")
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(executable_path=args.chromium, args=[
            "--use-angle=swiftshader", "--enable-unsafe-swiftshader",
        ])
        page = browser.new_page(viewport={"width": 412, "height": 915}, is_mobile=True, has_touch=True)
        if args.dist:
            root = args.dist.resolve()

            def local_asset(route):
                target = (root / urlparse(route.request.url).path.lstrip("/")).resolve()
                if target.is_dir():
                    target /= "index.html"
                if target.is_relative_to(root) and target.is_file():
                    route.fulfill(path=target, content_type=mimetypes.guess_type(target)[0] or "application/octet-stream")
                else:
                    route.fulfill(status=404, body="")

            page.route("**/*", local_asset)
        errors = []
        page.on("pageerror", lambda error: errors.append(str(error)))
        page.goto(origin + "/liitutaulu/?view=3d&rabbitLoad=1&actorCapacity=100")
        page.wait_for_function("window.AstralAnimator?.scene().mode === 'test'")
        assert page.evaluate("AstralPreviewStorageUI03b.isolated && !AstralTerrainD14B.status().water")
        button = page.get_by_role("button", name="+25 pupua", exact=True)
        for total in [25, 50, 75, 100]:
            button.click()
            page.wait_for_function("n => document.querySelector('#astral-rabbit-load-result')?.textContent.includes('Animoitu '+n+' ·')", arg=total)
            scene = page.evaluate("""() => {
                const bridge = AstralAnimationBridge;
                const ids = AstralAnimator.scene().entries.map(actor => actor.id);
                const before = ids.map(id => bridge.actorFrameCenter(id));
                AstralAnimator.previewAt(.275);
                const moved = ids.filter((id, i) => bridge.actorFrameCenter(id)[1] > before[i][1] + .1);
                AstralAnimator.previewAt(0);
                const raw = localStorage.getItem('astral.3d.draft.02cl.v1');
                const draft = JSON.parse(raw);
                const geometry = ids.map(id => bridge.resolve(id).indices.flatMap(i => draft.strokes[i].points));
                const dimensions = geometry.map(points => [0,1,2].map(axis => {
                    const values = points.map(point => point[axis]);
                    return (Math.max(...values) - Math.min(...values)).toFixed(5);
                }).join(','));
                const clearance = geometry.map(points => Math.min(...points.map(([x,y,z]) => y - AstralTerrainD14B.sample(x,z))));
                const centers = ids.map(id => bridge.actorRestCenter(id));
                const spacing = Math.min(...centers.flatMap((v,i) => centers.slice(i+1).map(w => Math.hypot(w[0]-v[0], w[2]-v[2]))));
                return {count:ids.length, unique:new Set(ids).size, moved:moved.length,
                    active:bridge.status().ids.length, sizeVariants:new Set(dimensions).size,
                    minClearance:Math.min(...clearance), maxClearance:Math.max(...clearance), spacing,
                    writes:AstralBoard3D.getStatus().writes, saveError:AstralBoard3D.getStatus().saveError,
                    draftChars:raw.length, status:document.querySelector('#astral-rabbit-load-result').textContent};
            }""")
            print(json.dumps(scene, ensure_ascii=False), flush=True)
            assert all(scene[key] == total for key in ["count", "unique", "moved", "active"])
            assert scene["sizeVariants"] == 1 and scene["spacing"] >= .28 and not scene["saveError"]
            assert scene["minClearance"] > -1e-6 and scene["maxClearance"] < .01
        assert button.is_disabled()
        ids = page.evaluate("AstralAnimator.scene().entries.map(actor => actor.id)")
        page.reload()
        page.wait_for_function("window.AstralAnimator?.scene().entries.length === 100")
        assert ids == page.evaluate("AstralAnimator.scene().entries.map(actor => actor.id)")
        assert page.evaluate("AstralAnimationBridge.status().ids.length") == 100
        assert not errors, errors
        browser.close()


if __name__ == "__main__":
    main()
