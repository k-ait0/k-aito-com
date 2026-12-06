#!/usr/bin/env python3
"""Assemble approved-policy candidate for disposable synthetic rehearsal only."""
import argparse,hashlib,json,shutil,subprocess
from pathlib import Path
p=argparse.ArgumentParser()
for name in ("research","rc","out"):p.add_argument("--"+name,type=Path,required=True)
a=p.parse_args()
own=Path(__file__).resolve().parent
out=a.out.resolve()
if out.exists():raise SystemExit("Output must be new")
def invoke(name,*args):
    subprocess.run(["python3",str(own/name),*map(str,args)],check=True)
invoke("assemble-styleb-staging.py","--research",a.research,"--rc",a.rc,"--out",out)
for name in ("patch-styleb-deletion-commitment-ci.py","patch-styleb-expiry-replay-ci.py","patch-styleb-restored-expiry-ci.py","patch-approved-retention-82-ci.py","patch-synthetic-intent-intake-ci.py","patch-synthetic-intent-withdrawal-ci.py","patch-synthetic-independent-journal-ci.py"):
    invoke(name,out)
for name in ("policy-baseline-approved-20261204.json","approved-policy-gate.mjs","test-approved-policy-gate.mjs","approved-consent-preview.html","synthetic-submission-intent.mjs","test-synthetic-submission-intent.mjs","synthetic-lifecycle-boundaries.mjs","test-synthetic-lifecycle-boundaries.mjs","synthetic-intent-intake.mjs","test-synthetic-intent-intake.mjs","test-synthetic-deletion-outbox.mjs","synthetic-independent-journal.mjs","test-synthetic-independent-journal.mjs","synthetic-deletion-completion.mjs","synthetic-maintenance.mjs"):
    shutil.copyfile(own/name,out/"scripts"/name)
shutil.copyfile(own/"synthetic-deletion-outbox.sql",out/"sql/synthetic-deletion-outbox.sql")
shutil.copyfile(own/"synthetic-maintenance-state.sql",out/"sql/synthetic-maintenance-state.sql")
subprocess.run(["node",str(out/"scripts/test-approved-policy-gate.mjs")],check=True)
# Preserve all original checks and add the policy check before DB schema creation.
runner=out/"run.sh"
s=runner.read_text()
anchor='for f in schema_draft_v1.sql'
assert s.count(anchor)==1
s=s.replace(anchor,'node scripts/test-approved-policy-gate.mjs\nnode scripts/test-synthetic-submission-intent.mjs\nnode scripts/test-synthetic-lifecycle-boundaries.mjs\n'+anchor)
assert s.count("styleb-reporting-role-draft.sql; do")==1
s=s.replace("styleb-reporting-role-draft.sql; do","styleb-reporting-role-draft.sql synthetic-deletion-outbox.sql synthetic-maintenance-state.sql; do")
runner.write_text(s)
# Parse every generated JS module before running any database fixture.
for js in sorted((out/"scripts").glob("*.mjs")):
    subprocess.run(["node","--check",str(js)],check=True)
print("PASS syntax check of all assembled JavaScript modules")
# Include the restore code/test and policy artifacts in the checked manifest.
manifest={"scope":"SYNTHETIC_ONLY_NO_PRODUCTION","files":{}}
for f in sorted(out.rglob("*")):
    if f.is_file() and f.name!="manifest.json":
        manifest["files"][str(f.relative_to(out))]=hashlib.sha256(f.read_bytes()).hexdigest()
(out/"manifest.json").write_text(json.dumps(manifest,indent=2)+"\n")
print("PASS approved policy package assembled; manifest covers",len(manifest["files"]),"files; no production intake")
