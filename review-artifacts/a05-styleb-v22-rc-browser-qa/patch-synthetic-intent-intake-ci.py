#!/usr/bin/env python3
"""Only extend assembled D270 synthetic transaction with an optional lock-time guard."""
from pathlib import Path
import sys
p=Path(sys.argv[1])/"scripts/a05-d270-classifier-db.mjs"
s=p.read_text()
a="export async function d270Accept(pool,payload,now){"
assert s.count(a)==1
s=s.replace(a,"export async function d270Accept(pool,payload,now,verifyIntentUnderLock=null){")
a=' return transaction(pool,async db=>{\n  const old=await db.query('
assert s.count(a)==1
s=s.replace(a,' return transaction(pool,async db=>{\n  if(verifyIntentUnderLock!==null&&(await verifyIntentUnderLock(db))!==true)return {status:403,body:{error:"Invalid or expired synthetic intent"}};\n  const old=await db.query(')
p.write_text(s)
print("PASS isolated transaction intent guard assembled")
