#!/usr/bin/env python3
"""Apply approved 82-day target only to isolated assembled CI package."""
from pathlib import Path
import sys
root=Path(sys.argv[1])
def replace(path,a,b):
    s=path.read_text()
    assert s.count(a)==1,(str(path),a)
    path.write_text(s.replace(a,b,1))
replace(root/"scripts/a05-d270-classifier-db.mjs","now.getTime()-90*24*60*60*1000","now.getTime()-82*24*60*60*1000")
# Test exact boundary (not merely an already expired 90-day old record).
replace(root/"scripts/test-styleb-staging-rehearsal.mjs","expiryClock.getTime()-90*86400000-1000","expiryClock.getTime()-82*86400000")
# Restore fixture: age at exactly 82 days and one millisecond newer.
test=root/"scripts/test-styleb-old-backup-replay-ci.mjs"
replace(test,"now.getTime()-91*86400000","now.getTime()-82*86400000")
# Insert a separate complete statement, preserving the original backup command exactly.
anchor=" backup=docker(['pg_dump','-U','ci','-d','a05_d270_ci','-Fc']);"
insert=" await pool.query('UPDATE a05_analytics.assessment_submissions SET received_at=$1,consent_at=$1 WHERE submission_id=$2',[new Date(old.getTime()+1),ids[2]]);"
replace(test,anchor,insert+"\n"+anchor)
# Assert actual expiry cutoff, in addition to existing exact counts and row comparisons.
replace(test," assert.equal((await expireStylebSynthetic(pool,now)).expired,1);"," const expiry=await expireStylebSynthetic(pool,now);assert.equal(expiry.expired,1);assert.equal(expiry.cutoff,old.toISOString());")
replace(test," console.log('PASS recovered withdrawal and expiry receipts"," console.log('PASS exact 82-day cutoff and 1ms newer answer retained');\n console.log('PASS recovered withdrawal and expiry receipts")
print("PASS approved 82-day target applied to isolated package")
