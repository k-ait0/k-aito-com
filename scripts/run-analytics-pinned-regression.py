#!/usr/bin/env python3
"""Build an exact, offline research regression package from existing local Git objects."""
import argparse
import hashlib
import json
import os
from pathlib import Path, PurePosixPath
import re
import shutil
import subprocess
import sys
import tempfile
import zipfile

def blob_sha(raw):
    return hashlib.sha1(f"blob {len(raw)}\0".encode() + raw).hexdigest()

def safe_path(s):
    if not isinstance(s, str) or "\\" in s or ":" in s:
        raise ValueError("Unsafe manifest path")
    p = PurePosixPath(s)
    if p.is_absolute() or str(p) != s or any(x in ("..", ".", ".git") for x in p.parts) or not p.parts:
        raise ValueError("Unsafe manifest path")
    return p

def validate(m):
    if m.get("schema") != "KAITO_ANALYTICS_REGRESSION_MANIFEST_V1" or not re.fullmatch(r"[0-9a-f]{40}", m.get("source_commit", "")):
        raise ValueError("Invalid manifest header")
    rows = m["files"]
    if not isinstance(rows, list) or not 1 <= len(rows) <= 2000:
        raise ValueError("Invalid file count")
    entries = {}
    for r in rows:
        p = str(safe_path(r["path"]))
        if p in entries or not re.fullmatch(r"[0-9a-f]{40}", r["blob"]) or type(r["bytes"]) is not int or not 0 <= r["bytes"] <= 16*1024*1024:
            raise ValueError("Invalid or duplicate file pin")
        entries[p] = r
    if sum(r["bytes"] for r in rows) > 128*1024*1024:
        raise ValueError("Package too large")
    stages = m["stages"]
    if set(stages) != {"node", "python", "browser_optional", "build_check", "browser_prepare"}:
        raise ValueError("Unexpected stages")
    for k in ("node", "python", "browser_optional"):
        if not isinstance(stages[k], list) or len(set(stages[k])) != len(stages[k]):
            raise ValueError("Invalid stage")
        for p in stages[k]:
            if p not in entries or not re.fullmatch(r"scripts/test-analytics-[^/]+\." + ("cjs" if k == "node" else "py"), p):
                raise ValueError("Invalid test path")
    if stages["build_check"] != ["scripts/build-analytics-observed-readiness.cjs", "--check"] or stages["browser_prepare"] != ["scripts/build-analytics-mvp.cjs"]:
        raise ValueError("Unexpected build command")
    if any(stages[k][0] not in entries for k in ("build_check", "browser_prepare")):
        raise ValueError("Missing build input")
    return entries

def verify_archive(archive, entries):
    with zipfile.ZipFile(archive) as z:
        names = [i.filename for i in z.infolist() if not i.is_dir()]
        if len(set(names)) != len(names) or set(names) != set(entries):
            raise ValueError("Archive inventory mismatch")
        for p, r in entries.items():
            info = z.getinfo(p)
            if info.file_size != r["bytes"]:
                raise ValueError("File size mismatch: " + p)
            if blob_sha(z.read(info)) != r["blob"]:
                raise ValueError("Git blob mismatch: " + p)

def stage(command, cwd, log, timeout):
    env = os.environ.copy()
    for k in ("NODE_OPTIONS", "NODE_PATH", "PYTHONPATH"):
        env.pop(k, None)
    try:
        r = subprocess.run(command, cwd=cwd, env=env, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, timeout=timeout)
        log.write_bytes(r.stdout)
        return {"exit_code": r.returncode, "status": "EXIT_0" if r.returncode == 0 else "FAIL", "log": log.name}
    except subprocess.TimeoutExpired as e:
        log.write_bytes(e.stdout or b"")
        return {"exit_code": None, "status": "TIMEOUT", "log": log.name}
    except OSError as e:
        log.write_text(type(e).__name__ + "\n", encoding="utf-8")
        return {"exit_code": None, "status": "ENVIRONMENT_BLOCKED", "log": log.name}

def run(args):
    repo = Path(args.repo).resolve()
    out = Path(args.out_dir).resolve()
    if out.exists() or out == repo or repo in out.parents or out in repo.parents or not out.parent.is_dir():
        raise ValueError("Use a new output directory outside the repository")
    manifest_bytes = Path(args.manifest).read_bytes()
    m = json.loads(manifest_bytes)
    entries = validate(m)
    git = shutil.which("git")
    if not git:
        raise ValueError("Local Git required")
    # Never fetch or switch branches. Only read objects already present locally.
    with tempfile.TemporaryDirectory(prefix="analytics-regression-") as d:
        archive = Path(d) / "source.zip"
        subprocess.run([git, "-C", str(repo), "archive", "--format=zip", "--output=" + str(archive), m["source_commit"], "--", *entries], check=True)
        verify_archive(archive, entries)
        out.mkdir()
        shutil.copyfile(archive, out / "source.zip")
        (out / "manifest.json").write_bytes(manifest_bytes)
        root = out / "source"
        root.mkdir()
        with zipfile.ZipFile(archive) as z:
            for p in entries:
                dest = root / p
                dest.parent.mkdir(parents=True, exist_ok=True)
                dest.write_bytes(z.read(p))
    report = {"schema": "KAITO_ANALYTICS_REGRESSION_RUN_V1", "source_commit": m["source_commit"],
              "manifest_sha256": hashlib.sha256(manifest_bytes).hexdigest(), "verified_files": len(entries),
              "source_zip_sha256": hashlib.sha256((out / "source.zip").read_bytes()).hexdigest(),
              "stage_results": {}, "real_data_connected": False, "publication_approved": False,
              "observed_execution_approved": False, "browser_acceptance": "NOT_RUN"}
    results = report["stage_results"]
    def execute(name, cmd, timeout=300):
        results[name] = stage(cmd, root, out / (name + ".log"), timeout)
        print(name, results[name]["status"], flush=True)
        return results[name]["exit_code"] == 0
    if not args.verify_only:
        node = shutil.which("node") or "node"
        s = m["stages"]
        execute("node", [node, "--test", *s["node"]], 900)
        for p in s["python"]:
            execute(Path(p).stem, [sys.executable, p])
        execute("readiness-build-check", [node, *s["build_check"]])
        if args.browser:
            if execute("mvp-build", [node, *s["browser_prepare"]]):
                for p in s["browser_optional"]:
                    execute(Path(p).stem, [sys.executable, p], 900)
            report["browser_acceptance"] = "REVIEW_INDIVIDUAL_BROWSER_LOGS_AND_EVIDENCE"
        report["status"] = "STAGE_EXIT_0_REVIEW_LOGS" if all(r["exit_code"] == 0 for r in results.values()) else "HOLD_STAGE_FAILURE_OR_ENVIRONMENT"
    else:
        report["status"] = "VERIFIED_SOURCE_ONLY_TESTS_NOT_RUN"
    (out / "result.json").write_text(json.dumps(report, indent=2) + "\n", encoding="utf-8")
    return 0 if report["status"] != "HOLD_STAGE_FAILURE_OR_ENVIRONMENT" else 1

def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("--repo", default=str(Path(__file__).resolve().parents[1]))
    p.add_argument("--manifest", default=str(Path(__file__).resolve().parents[1] / "docs/ANALYTICS_REGRESSION_MANIFEST_20261202.json"))
    p.add_argument("--out-dir", required=True)
    g = p.add_mutually_exclusive_group()
    g.add_argument("--verify-only", action="store_true")
    g.add_argument("--browser", action="store_true")
    return run(p.parse_args())

if __name__ == "__main__":
    sys.exit(main())
