#!/usr/bin/env python3
"""Assemble a minimal, isolated synthetic staging rehearsal from pinned sources."""
import argparse, hashlib, json, shutil, subprocess
from pathlib import Path
p=argparse.ArgumentParser()
p.add_argument("--research",type=Path,required=True)
p.add_argument("--rc",type=Path,required=True)
p.add_argument("--out",type=Path,required=True)
a=p.parse_args()
own=Path(__file__).resolve().parent
assert not a.out.exists(), "Use a new output directory"
def head(path,expected):
    assert subprocess.check_output(["git","-C",str(path),"rev-parse","HEAD"],text=True).strip()==expected
head(a.research,"b5c3bf1f57623f915b855242c43a8c9ae8b2b0a3")
head(a.rc,"220c11ff218892bd0bc2de822bd961b95808e21f")
def copy(src,rel):
    dst=a.out/rel
    dst.parent.mkdir(parents=True,exist_ok=True)
    shutil.copyfile(src,dst)
for name in ["a05-d208-research-sampler.mjs","a05-d224-hold-filtered-sampler.mjs","a05-d226-answer-intensity-comparison.mjs","a05-d227-robust-intensity-scoring.mjs","a05-d243-midpoint-yn-research.mjs","a05-d255-yn-provisional-classifier.mjs","a05-d269-server-reference.mjs","a05-d270-classifier-db.mjs","a05-d270-loopback-api.mjs"]:
    rel="scripts/"+name
    copy(a.research/rel,rel)
for name in ["d206-editorial-50-question-bank-v1-2.json","d213-p0-editorial-decisions.json","d243-midpoint-yn-probe-bank.json"]:
    rel="research/a05/"+name
    copy(a.research/rel,rel)
for name in ["schema_draft_v1.sql","d264_integrity_patch_draft.sql","d267_ephemeral_api_schema.sql"]:
    copy(a.research/"research/a05/analytics"/name,"sql/"+name)
for name in ["styleb_projection_draft.sql","styleb-reporting-role-draft.sql"]:
    copy(own/name,"sql/"+name)
for name in ["a05-styleb-projection-ci.mjs","styleb-admin-gate-ci.mjs","styleb-reporting-http-ci.mjs","test-styleb-staging-rehearsal.mjs"]:
    copy(own/name,"scripts/"+name)
html=a.rc/"projects/kidp/life-design-lab/a05-styleb-v22/index.html"
assert hashlib.sha256(html.read_bytes()).hexdigest()=="28d6ef7c201c0544d9debb521545f0453160fdd322832b5d1f7c715921ac44e3"
copy(html,"rc/index.html")
db=a.out/"scripts/a05-d270-classifier-db.mjs"
src=db.read_text()
anchor='  await rebuild(db);\n  await audit(db,"ingestion-service","SUBMISSION_ACCEPTED","OK",1);'
assert src.count(anchor)==1
db.write_text('import {insertStyleBProjection} from "./a05-styleb-projection-ci.mjs";\n'+src.replace(anchor,'  await insertStyleBProjection(db,payload.submissionId,v);\n'+anchor))
subprocess.run(["python3",str(own/"patch-styleb-yn-partial-ci.py"),str(db)],check=True)
copy(own/"test-styleb-browser-payload-db-ci.mjs","scripts/test-styleb-browser-payload-db-ci.mjs")
copy(own/"run-styleb-staging-rehearsal.sh","run.sh")
copy(own/"STAGING_REHEARSAL_README.md","README.md")
manifest={str(f.relative_to(a.out)):hashlib.sha256(f.read_bytes()).hexdigest() for f in sorted(a.out.rglob("*")) if f.is_file()}
(a.out/"manifest.json").write_text(json.dumps({"scope":"SYNTHETIC_ONLY_NO_PRODUCTION","files":manifest},indent=2)+"\n")
print("PASS assembled",len(manifest),"pinned source files")
