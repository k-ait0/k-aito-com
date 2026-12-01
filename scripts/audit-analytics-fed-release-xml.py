#!/usr/bin/env python3
"""Offline candidate-only FRB H.10 release XML audit. No network, values or approvals in output."""
import argparse, csv, datetime as dt, hashlib, io, json, re, zipfile
from decimal import Decimal
from html.parser import HTMLParser
from pathlib import Path
from xml.etree import ElementTree as ET

ACTIVE_SHA = "a21e31f9d9c9e71f28a396a9a9d447b92347653e7e22446566ecaae05391f257"
OLD_DDP_SHA = "1f9fd18709b09d082b29d01621f52672426eca108a4f74224fa8f190a5f801b2"
OLD_DDP_CSV_SHA = "4aeae87dd69b33936b5afc17a02ed85eea579fefca278b10dae4544c4a8ae6cf"
LAST_COMPARE = "2026-11-06"
LAST_COMPLETE = "2026-10"
SERIES = "RXI_N.B.JA"
URL = "https://www.federalreserve.gov/releases/h10/data/FRB_h10_xml.zip"
MAX_ZIP = 64 * 1024 * 1024
MAX_XML = 60 * 1024 * 1024

def sha(b):
    return hashlib.sha256(b).hexdigest()

def read_pinned(path, expected, max_bytes):
    if not re.fullmatch(r"[0-9a-f]{64}", expected):
        raise ValueError("Expected independent lowercase SHA256 pin")
    p = Path(path)
    if not p.is_file() or p.stat().st_size > max_bytes:
        raise ValueError("Missing or oversized input")
    b = p.read_bytes()
    if sha(b) != expected:
        raise ValueError("Original SHA256 mismatch")
    return b

def tag(e):
    return e.tag.rsplit("}", 1)[-1]

def fx_value(v):
    if not isinstance(v, str) or not re.fullmatch(r"[0-9]+(?:\.[0-9]+)?", v):
        raise ValueError("Invalid FX decimal")
    n = Decimal(v)
    if not 0 < n < 1000:
        raise ValueError("FX out of range")
    return n

def parse_xml_zip(raw, member):
    # No extraction. Exact operator-selected member; no guessed layout.
    if not isinstance(member, str) or not member.lower().endswith(".xml"):
        raise ValueError("Explicit XML member required")
    with zipfile.ZipFile(io.BytesIO(raw)) as z:
        entries = z.infolist()
        if len(entries) > 32 or len({x.filename for x in entries}) != len(entries):
            raise ValueError("Unexpected or duplicate ZIP entries")
        info = z.getinfo(member)
        if info.is_dir() or not 0 < info.file_size <= MAX_XML:
            raise ValueError("Invalid XML size")
        data = z.read(info)
    if len(data) != info.file_size or re.search(br"<!\s*(?:DOCTYPE|ENTITY)", data, re.I):
        raise ValueError("Invalid XML or prohibited DTD")
    # Require UTF-8 to prevent alternate-encoding declaration bypass.
    data.decode("utf-8", errors="strict")
    if b"\x00" in data:
        raise ValueError("Unsupported XML encoding")
    root = ET.fromstring(data)
    hits = [e for e in root.iter() if tag(e) == "Series" and e.get("SERIES_NAME") == SERIES]
    if len(hits) != 1:
        raise ValueError("Expected one exact daily JPY series")
    series = hits[0]
    required = {"FREQ": "9", "FX": "JPY", "CURRENCY": "JPY", "UNIT_MULT": "1"}
    if any(series.get(k) != v for k, v in required.items()):
        raise ValueError("Series metadata mismatch")
    rows = {}
    last = ""
    for e in series:
        if tag(e) != "Obs":
            continue
        date = e.get("TIME_PERIOD", "")
        if not re.fullmatch(r"\d{4}-\d{2}-\d{2}", date) or dt.date.fromisoformat(date).isoformat() != date or date <= last:
            raise ValueError("Invalid, duplicate or unordered day")
        last = date
        st, value = e.get("OBS_STATUS"), e.get("OBS_VALUE")
        if st == "ND" and value == "-9999":
            rows[date] = None
        elif st == "A":
            rows[date] = fx_value(value)
        else:
            raise ValueError("Unexpected observation status/value")
    if not rows:
        raise ValueError("No daily observations")
    return rows

class TextParser(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.parts = []
        self.hidden = 0
    def handle_starttag(self, name, attrs):
        if name in ("script", "style"):
            self.hidden += 1
    def handle_endtag(self, name):
        if name in ("script", "style") and self.hidden:
            self.hidden -= 1
    def handle_data(self, text):
        if not self.hidden:
            self.parts.append(text)

def parse_active_html(raw):
    parser = TextParser()
    parser.feed(raw.decode("utf-8", errors="strict"))
    text = " ".join(" ".join(parser.parts).split())
    if "Historical Rates for the Japanese Yen".lower() not in text.lower():
        raise ValueError("Unexpected original HTML title")
    months = {m: i + 1 for i, m in enumerate("JAN FEB MAR APR MAY JUN JUL AUG SEP OCT NOV DEC".split())}
    rows = {}
    for day, mon, yr, val in re.findall(r"\b(\d{1,2})-([A-Z]{3})-(\d{2})\s+(ND|\d+\.\d{4})\b", text):
        date = dt.date(2000 + int(yr), months[mon], int(day)).isoformat()
        if date in rows:
            raise ValueError("Duplicate HTML day")
        rows[date] = None if val == "ND" else fx_value(val)
    return rows

def overlap_compare(old, new, first, last):
    a = {d: v for d, v in old.items() if first <= d <= last}
    b = {d: v for d, v in new.items() if first <= d <= last}
    missing = set(a) - set(b)
    extra = set(b) - set(a)
    bad = sum(a[k] != b[k] for k in a.keys() & b.keys())
    return {"compared_days": len(a.keys() & b.keys()), "missing_days": len(missing), "extra_days": len(extra), "value_or_nd_mismatches": bad}

def month_levels(rows, first_month, last_month):
    levels = {}
    for date, value in sorted(rows.items()):
        if value is not None and first_month <= date[:7] <= last_month:
            levels[date[:7]] = value
    a, b = (int(first_month[:4])*12+int(first_month[5:])-1, int(last_month[:4])*12+int(last_month[5:])-1)
    expected = {f"{n//12:04d}-{n%12+1:02d}" for n in range(a,b+1)}
    if set(levels) != expected:
        raise ValueError("Missing monthly last valid observations")
    return levels

def inspect(raw, old, member):
    if sha(old) != ACTIVE_SHA:
        raise ValueError("Existing fixed original SHA mismatch")
    new = parse_xml_zip(raw, member)
    orig = parse_active_html(old)
    if len(orig) != 7005 or min(orig) != "2000-01-03" or max(orig) != LAST_COMPARE or sum(v is None for v in orig.values()) != 273:
        raise ValueError("Fixed HTML record inventory mismatch")
    if min(new) != "1971-01-04" or max(new) < LAST_COMPARE:
        raise ValueError("Long series coverage mismatch")
    cmp = overlap_compare(orig, new, "2000-01-03", LAST_COMPARE)
    if cmp != {"compared_days": 7005, "missing_days": 0, "extra_days": 0, "value_or_nd_mismatches": 0}:
        raise ValueError("Pinned overlap failed: " + json.dumps(cmp))
    frozen = {d:v for d,v in new.items() if d <= LAST_COMPARE}
    if len(frozen) != 14570 or sum(v is None for v in frozen.values()) != 571:
        raise ValueError("Long historical daily inventory mismatch")
    levels = month_levels(frozen, "1971-01", LAST_COMPLETE)
    if len(levels) != 670:
        raise ValueError("Long monthly inventory mismatch")
    return {"schema": "KAITO_FED_RELEASE_XML_CANDIDATE_AUDIT_V1", "status": "CANDIDATE_OVERLAP_PASS_NOT_ADMITTED",
            "candidate_source_url_claim": URL, "candidate_zip_sha256": sha(raw),
            "fixed_html_sha256": sha(old), "xml_member": member, "series": SERIES,
            "overlap": cmp, "frozen_days": len(frozen), "frozen_nd": 571,
            "complete_monthly_levels": len(levels), "first_month": "1971-01", "last_month": LAST_COMPLETE,
            "excluded_after_cutoff": sum(d > LAST_COMPARE for d in new),
            "old_ddp_original_recovered_here": False, "old_ddp_canonical_hash_reproduced_here": False,
            "source_identity_independently_authenticated_here": False, "source_change_approved": False,
            "private_research_authorized": False, "publication_approved": False, "eligible_for_execution": False}

def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("--release-zip", required=True)
    p.add_argument("--release-sha256", required=True, help="Pin from independent capture receipt")
    p.add_argument("--xml-member", required=True)
    p.add_argument("--active-html", required=True)
    args = p.parse_args()
    raw = read_pinned(args.release_zip, args.release_sha256, MAX_ZIP)
    old = read_pinned(args.active_html, ACTIVE_SHA, MAX_ZIP)
    print(json.dumps(inspect(raw, old, args.xml_member), indent=2))
if __name__ == "__main__":
    main()
