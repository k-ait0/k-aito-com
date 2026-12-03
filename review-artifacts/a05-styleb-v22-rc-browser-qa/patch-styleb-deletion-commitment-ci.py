#!/usr/bin/env python3
"""Experimental CI-only protocol variant. Never modifies the original source."""
from pathlib import Path
import sys
root=Path(sys.argv[1])
db=root/"scripts/a05-d270-classifier-db.mjs"
test=root/"scripts/test-styleb-staging-rehearsal.mjs"
def change(s,a,b):
    assert s.count(a)==1,repr(a)
    return s.replace(a,b,1)
s=db.read_text()
s=change(s,'"manifestIndex","consent","exposures"]),"Unexpected or missing input fields");','"manifestIndex","consent","exposures","deletionCommitment"]),"Unexpected or missing input fields");\n guard(typeof p.deletionCommitment==="string"&&/^[a-f0-9]{64}$/.test(p.deletionCommitment),"Invalid deletion commitment");')
s=change(s,'  const token=randomBytes(32).toString("hex");\n','')
s=change(s,'digest,sha(token)]);','digest,payload.deletionCommitment]);')
s=change(s,'   deletionToken:token,\n','')
db.write_text(s)
s=test.read_text()
s=change(s,"{randomUUID,randomBytes}","{randomUUID,randomBytes,createHash}")
s=change(s," const fixture={sandboxOnly:",' const deletionToken=randomBytes(32).toString("hex");\n const commitment=createHash("sha256").update(deletionToken).digest("hex");\n const fixture={deletionCommitment:commitment,sandboxOnly:')
s=change(s," const result=await post(fixture);assert.equal(result.status,201);\n assert.match(result.data.deletionToken,/^[a-f0-9]{64}$/);\n assert.equal((await post(fixture)).status,200);",''' assert.equal((await post({...fixture,deletionCommitment:deletionToken,extra:"not allowed"})).status,422);
 assert.equal((await post({...fixture,deletionCommitment:"invalid"})).status,422);
 // Simulate losing the complete success response: the client already holds its secret.
 const first=await post(fixture);assert.equal(first.status,201);
 assert.equal(Object.hasOwn(first.data,"deletionToken"),false);
 assert.ok(!JSON.stringify(first.data).includes(deletionToken));
 const retry=await post(fixture);assert.equal(retry.status,200);
 assert.equal(Object.hasOwn(retry.data,"deletionToken"),false);
 assert.equal((await post({...fixture,deletionCommitment:"b".repeat(64)})).status,409);
 const receipt=await pool.query("SELECT deletion_token_sha256 FROM a05_analytics.d267_synthetic_receipts WHERE submission_id=$1",[fixture.submissionId]);
 assert.equal(receipt.rowCount,1);assert.equal(receipt.rows[0].deletion_token_sha256,commitment);
 const n=await pool.query("SELECT count(*)::int AS n FROM a05_analytics.assessment_submissions");
 assert.equal(n.rows[0].n,1);
 console.log("PASS lost response and identical retry: one stored answer, original client-held deletion secret remains valid");''')
# Python triple strings are not JS template syntax. 
s=s.replace("result.data.deletionToken","deletionToken")
s=change(s," assert.equal((await request(path+'/'+fixture.submissionId,{method:'DELETE',deletionToken:deletionToken})).status,204);"," assert.equal((await request(path+'/'+fixture.submissionId,{method:'DELETE',deletionToken:commitment})).status,404);\n assert.equal((await request(path+'/'+fixture.submissionId,{method:'DELETE',deletionToken:deletionToken})).status,204);\n console.log('PASS stored commitment is not a deletion credential; client-held original secret deletes successfully');")
test.write_text(s)
import hashlib,json
m=json.loads((root/"manifest.json").read_text())
for p in [db,test]:
    m["files"][str(p.relative_to(root))]=hashlib.sha256(p.read_bytes()).hexdigest()
(root/"manifest.json").write_text(json.dumps(m,indent=2)+"\n")
print("PASS isolated protocol variant assembled")
