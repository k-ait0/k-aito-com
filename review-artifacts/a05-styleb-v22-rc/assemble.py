"""Reassemble the approved HTML byte-for-byte; no git writes or publication."""
from pathlib import Path
import hashlib, json, sys
ROOT=Path(__file__).resolve().parent
EXPECTED='28d6ef7c201c0544d9debb521545f0453160fdd322832b5d1f7c715921ac44e3'
BLOB='4f80c0737b36f7cb257965af02d7024cfceb7d89'
def blob(b):return hashlib.sha1(b'blob '+str(len(b)).encode()+b'\0'+b).hexdigest()
def assemble(dest):
 m=json.loads((ROOT/'manifest.json').read_text(encoding='utf-8'))
 if [p['name'] for p in m['parts']]!=[f'{i:02d}.part' for i in range(18)]:raise ValueError('part order/count')
 parts=[]
 for p in m['parts']:
  b=(ROOT/'parts'/p['name']).read_bytes()
  if len(b)!=p['size'] or blob(b)!=p['git_blob']:raise ValueError('part mismatch '+p['name'])
  parts.append(b)
 data=b''.join(parts)
 if len(data)!=6980380 or hashlib.sha256(data).hexdigest()!=EXPECTED or blob(data)!=BLOB:raise ValueError('HTML mismatch')
 dest=Path(dest)
 with dest.open('xb') as f:f.write(data)
 print('PASS',dest,EXPECTED)
if __name__=='__main__':
 if len(sys.argv)!=2:sys.exit('Usage: python assemble.py <new-output.html>')
 assemble(sys.argv[1])
