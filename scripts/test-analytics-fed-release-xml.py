#!/usr/bin/env python3
"""Synthetic-only QA; never change source pins in production."""
import datetime as dt
import importlib.util
import io
import pathlib
import tempfile
import zipfile
from decimal import Decimal

spec = importlib.util.spec_from_file_location('audit', pathlib.Path(__file__).with_name('audit-analytics-fed-release-xml.py'))
a = importlib.util.module_from_spec(spec)
spec.loader.exec_module(a)
count = 0

def check(condition):
    global count
    assert condition
    count += 1

def reject(fn):
    try:
        fn()
    except (ValueError, KeyError, zipfile.BadZipFile):
        check(True)
    else:
        raise AssertionError('unexpected acceptance')

def pack(xml):
    b = io.BytesIO()
    with zipfile.ZipFile(b, 'w', zipfile.ZIP_DEFLATED) as z:
        z.writestr('fixture.xml', xml)
    return b.getvalue()

def make_xml(rows, freq='9'):
    return ('<Root><Series SERIES_NAME="RXI_N.B.JA" FREQ="' + freq + '" FX="JPY" CURRENCY="JPY" UNIT_MULT="1">' + ''.join(f'<Obs TIME_PERIOD="{d}" OBS_STATUS="{s}" OBS_VALUE="{v}"/>' for d,s,v in rows) + '</Series></Root>').encode()

first, last = dt.date(1971,1,4), dt.date(2026,11,6)
days = [(first + dt.timedelta(days=i)).isoformat() for i in range((last-first).days+1) if (first+dt.timedelta(days=i)).weekday()<5]
early = [d for d in days if d < '2000-01-03']
late = [d for d in days if d >= '2000-01-03']
nd = set(early[::25][:298]+late[::25][:273])
rows = [(d,'ND','-9999') if d in nd else (d,'A','100.0000') for d in days]
rows.append(('2026-11-09','A','101.0000'))
xml = make_xml(rows)
raw = pack(xml)
html = ('<html><title>Historical Rates for the Japanese Yen</title>' + ''.join('<p>'+dt.date.fromisoformat(d).strftime('%d-%b-%y').upper()+' '+('ND' if d in nd else '100.0000')+'</p>' for d in late)+'</html>').encode()
parsed = a.parse_xml_zip(raw,'fixture.xml')
check(len(parsed)==14571)
check(sum(v is None for v in parsed.values())==571)
check(a.parse_active_html(html)=={d:parsed[d] for d in late})
check(len(a.month_levels(parsed,'1971-01','2026-10'))==670)
check(a.month_levels({'2020-01-01':Decimal(100),'2020-01-31':None},'2020-01','2020-01')=={'2020-01':Decimal(100)})
reject(lambda:a.month_levels(parsed,'1970-12','1971-01'))
reject(lambda:a.parse_xml_zip(raw,'wrong.xml'))
reject(lambda:a.parse_xml_zip(pack(make_xml(rows,'4')),'fixture.xml'))
reject(lambda:a.parse_xml_zip(pack(make_xml(rows[:1]+rows)),'fixture.xml'))
reject(lambda:a.parse_xml_zip(pack(make_xml([('2020-02-30','A','100.00')])),'fixture.xml'))
reject(lambda:a.parse_xml_zip(pack(make_xml([('2020-01-01','ND','0')])),'fixture.xml'))
reject(lambda:a.parse_xml_zip(pack(make_xml([('2020-01-01','A','-9999')])),'fixture.xml'))
reject(lambda:a.parse_xml_zip(pack(b'<!DOCTYPE Root [<!ENTITY x "x">]>'+xml),'fixture.xml'))
check(a.overlap_compare({'2020-01-01':None},{'2020-01-01':Decimal(100)},'2020-01-01','2020-01-02')['value_or_nd_mismatches']==1)
reject(lambda:a.inspect(raw,html,'fixture.xml'))
# The production pin rejects synthetic input; substitute a test pin only in this isolated process.
real_pin=a.ACTIVE_SHA
a.ACTIVE_SHA=a.sha(html)
try:
    report=a.inspect(raw,html,'fixture.xml')
    check(report['overlap']['compared_days']==7005 and report['overlap']['value_or_nd_mismatches']==0)
    check(report['complete_monthly_levels']==670 and report['excluded_after_cutoff']==1)
    check(not any(report[k] for k in ('source_change_approved','private_research_authorized','publication_approved','eligible_for_execution')))
    changed=[(d,s,'101.0000') if d=='2000-01-04' else (d,s,v) for d,s,v in rows]
    reject(lambda:a.inspect(pack(make_xml(changed)),html,'fixture.xml'))
finally:
    a.ACTIVE_SHA=real_pin
with tempfile.TemporaryDirectory() as td:
    p=pathlib.Path(td)/'raw.zip';p.write_bytes(raw)
    check(a.read_pinned(p,a.sha(raw),len(raw))==raw)
    reject(lambda:a.read_pinned(p,'0'*64,len(raw)))
    reject(lambda:a.read_pinned(p,a.sha(raw),len(raw)-1))
print(f'PASS {count}/{count} synthetic assertions')
