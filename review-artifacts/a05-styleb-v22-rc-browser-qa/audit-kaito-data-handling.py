#!/usr/bin/env python3
"""Read-only static triage. Source candidates, not proof of live tracking or absence."""
import argparse, collections, hashlib, json, re, subprocess
from pathlib import Path
p=argparse.ArgumentParser()
p.add_argument("root",type=Path)
p.add_argument("output",type=Path)
a=p.parse_args()
root=a.root.resolve()
sha=subprocess.check_output(["git","-C",str(root),"rev-parse","HEAD"],text=True).strip()
assert sha=="2dd1fb8af6c106b6d31870dcac9307659bba7ee7",sha
paths=subprocess.check_output(["git","-C",str(root),"ls-files","-z"]).decode().split("\0")
excluded={"scripts","research","docs","review-artifacts","tests",".github","node_modules"}
rules={
 "localStorage":r"\blocalStorage\b","sessionStorage":r"\bsessionStorage\b","indexedDB":r"\bindexedDB\b",
 "cookie":r"document\.cookie|\bcookieStore\b","fetch":r"\bfetch\s*\(",
 "xhr":r"\bXMLHttpRequest\b","beacon":r"\bsendBeacon\b","socket":r"\b(?:WebSocket|EventSource)\b",
 "serviceWorker":r"\bserviceWorker\b","cache":r"\bcaches\.(?:open|match|delete|keys)",
 "forms":r"<form\b|createElement\(['\"]form['\"]\)","iframe":r"<iframe\b",
 "external_resource":r"""(?:src|action|poster)\s*=\s*["']https?://(?!k-aito\.com/)[^"']+|(?:from\s*|import\s*\(|url\(\s*)["']?https?://(?!k-aito\.com/)[^\s"')]+|https://cdn\.jsdelivr\.net/[^"'\s]+""",
 "clipboard":r"navigator\.clipboard","export":r"URL\.createObjectURL|showSaveFilePicker",
 "external_analytics_markers":r"googletagmanager\.com|google-analytics\.com|gtag\s*\(|connect\.facebook\.net|clarity\.ms|plausible\.io|umami",
 "storage_header":r"\bSet-Cookie\b|\bHeader\s+(?:always\s+)?set\s+Content-Security-Policy\b"
}
compiled={k:re.compile(v,re.I) for k,v in rules.items()}
report=[];errors=[]
for rel in paths:
 if not rel:continue
 q=Path(rel)
 if q.parts[0] in excluded or q.name.startswith("qa_"):continue
 if q.suffix.lower() not in {".html",".js",".mjs",".cjs",".php",".css"} and q.name!=".htaccess":continue
 try:
  raw=(root/q).read_bytes()
  s=raw.decode("utf-8")
  # Remove embedded base64 image/font payloads only; preserve surrounding source.
  s=re.sub(r"data:[\w/+.=-]+;base64,[A-Za-z0-9+/=\r\n]+","data:omitted-base64",s)
  counts={k:len(rx.findall(s)) for k,rx in compiled.items()}
  counts={k:n for k,n in counts.items() if n}
  hosts=sorted({m.group(1).lower() for x in compiled["external_resource"].finditer(s) for m in [re.search(r"https?://([^/\"'\s)]+)",x.group())] if m})
  report.append({"path":rel,"sha256":hashlib.sha256(raw).hexdigest(),"counts":counts,"external_resource_hosts":hosts})
 except Exception as e:errors.append({"path":rel,"error":type(e).__name__})
summary=collections.Counter(k for f in report for k in f["counts"])
assert report and not errors,errors
for suffix,marker in [
 ("projects/kidp/life-design-lab/a05/storage.mjs","indexedDB"),
 ("projects/kidp/life-design-lab/prototype/index.html","localStorage"),
 ("tools/want-roulette/sw.js","cache"),
 ("mono-base/cad-viewer.html","external_resource")]:
 assert any(f["path"]==suffix and marker in f["counts"] for f in report),(suffix,marker)
data={"commit":sha,"scope":"tracked candidate web source only; no server logs or runtime verification","files_scanned":len(report),"files_with_markers":sum(bool(f["counts"]) for f in report),"marker_file_counts":dict(summary),"files":report,"errors":errors}
a.output.write_text(json.dumps(data,ensure_ascii=False,indent=2)+"\n")
print("PASS static candidate source inventory",len(report),"files;",data["files_with_markers"],"with markers")
print(json.dumps(dict(summary),sort_keys=True))
