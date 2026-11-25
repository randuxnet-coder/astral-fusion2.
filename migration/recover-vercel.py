#!/usr/bin/env python3
"""Read-only Vercel migration. No deployment, no execution of recovered code."""
import base64, hashlib, json, os, pathlib, re, sys, time, urllib.request, urllib.error

ROOT = pathlib.Path(__file__).resolve().parents[1]
DEPLOYMENT = "dpl_CMLSH2qknwPbdvxN967CJFn1LXec"
TEAM = "team_9HF2c9XajgLXMiK31YNZYZgJ"
MANIFEST = ROOT / "migration" / "manifests" / (DEPLOYMENT + ".json")
SECRET_NAME = re.compile(r"(^|/)(\.env(?:\..*)?|\.npmrc|\.netrc|.*\.(?:pem|key|p12|pfx)|.*(?:credentials|secrets|owner[-_]?key|omistajan[-_]?avain).*)(/|$)", re.I)
SECRET_VALUE = re.compile(rb"-----BEGIN [^-\r\n]*PRIVATE KEY-----|gh[pousr]_[A-Za-z0-9]{20,}|github_pat_[A-Za-z0-9_]{20,}|sk-[A-Za-z0-9_-]{25,}|(?:password|api[_-]?key|secret|token)\s*[:=]\s*[\"'][^\"'\r\n]{12,}[\"']", re.I)

def verify(item, data):
    if hashlib.sha1(data).hexdigest() != item["uid"]:
        raise ValueError("source digest mismatch")
    if SECRET_NAME.search(item["path"]) or SECRET_VALUE.search(data):
        raise ValueError("possible credential: manual review required")
    return hashlib.sha256(data).hexdigest()

def check_path(path):
    p = pathlib.PurePosixPath(path)
    if p.is_absolute() or ".." in p.parts or "\\" in path or str(p) != path or len(p.parts)<2 or p.parts[0] not in ("src","out"):
        raise ValueError("unsafe path")
    return p

def download(item, token):
    url = "https://api.vercel.com/v8/deployments/" + DEPLOYMENT + "/files/" + item["uid"] + "?teamId=" + TEAM
    for attempt in range(5):
        try:
            req = urllib.request.Request(url, headers={"Authorization":"Bearer "+token, "Accept":"application/json"})
            with urllib.request.urlopen(req, timeout=90) as response:
                obj = json.load(response)
            if not isinstance(obj,dict) or obj.get("truncated") or not isinstance(obj.get("data"),str):
                raise ValueError("unexpected or truncated API response")
            return base64.b64decode(obj["data"], validate=True)
        except urllib.error.HTTPError as e:
            if e.code not in (429,500,502,503,504) or attempt == 4:
                raise ValueError("HTTP "+str(e.code)) from None
            time.sleep(2**attempt)
        except (TimeoutError, urllib.error.URLError):
            if attempt == 4:
                raise ValueError("network failure") from None
            time.sleep(2**attempt)

def self_test():
    item = {"path":"src/reactor-source/package.json","uid":"445bcd4d0da8faef257dfd2e3dbad7555f10c84f"}
    data = b'{"private":true,"scripts":{"vercel-build":"node qa-final.cjs"}}'
    assert len(verify(item,data)) == 64
    for bad in [b"",data+b"x"]:
        try: verify(item,bad)
        except ValueError: pass
        else: raise AssertionError("invalid data accepted")
    for path in ["../bad","/etc/passwd","src/../bad","src\\bad"]:
        try: check_path(path)
        except ValueError: pass
        else: raise AssertionError("unsafe path accepted")
    check_path("src/reactor-source/package.json")
    secret = b"-----BEGIN PRIVATE KEY-----"
    try: verify({"path":"src/a","uid":hashlib.sha1(secret).hexdigest()},secret)
    except ValueError: pass
    else: raise AssertionError("secret marker accepted")
    print("PASS: SHA-1, corrupt/empty data, path validation, secret marker")

def main():
    if sys.argv[1:] == ["--self-test"]:
        self_test()
        return 0
    self_test()
    token = os.environ.get("VERCEL_TOKEN")
    if not token:
        print("Set VERCEL_TOKEN securely in the execution environment.",file=sys.stderr)
        return 2
    manifest = json.loads(MANIFEST.read_text())
    items = manifest["files"]
    if manifest["deploymentId"] != DEPLOYMENT or manifest["context"]["truncated"] or len(items)!=476 or len({i["path"] for i in items})!=476:
        raise ValueError("unexpected manifest")
    out = ROOT / "recovery-verified"
    if out.exists():
        raise ValueError("recovery-verified already exists; choose a fresh checkout")
    out.mkdir()
    report = {"deployment":DEPLOYMENT,"verified":[],"excluded":[],"errors":[]}
    for item in items:
        path = item["path"]
        try:
            p = check_path(path)
            if p.parts[0]=="out":
                report["excluded"].append({"path":path,"reason":"generated output, kept in source inventory"})
                continue
            if SECRET_NAME.search(path):
                raise ValueError("possible credential filename")
            if not re.fullmatch("[a-f0-9]{40}",item["uid"]):
                raise ValueError("unexpected UID")
            data = download(item,token)
            sha256 = verify(item,data)
            dest = out.joinpath(*p.parts)
            dest.parent.mkdir(parents=True,exist_ok=True)
            dest.write_bytes(data)
            report["verified"].append({"path":path,"sha1":item["uid"],"sha256":sha256,"bytes":len(data)})
        except Exception as e:
            report["errors"].append({"path":path,"reason":type(e).__name__+": "+str(e) if isinstance(e,ValueError) else type(e).__name__})
    (out/"recovery-report.json").write_text(json.dumps(report,indent=2)+"\n")
    print("Verified:",len(report["verified"]),"Excluded generated:",len(report["excluded"]),"Errors:",len(report["errors"]))
    return 1 if report["errors"] else 0

if __name__ == "__main__":
    sys.exit(main())
