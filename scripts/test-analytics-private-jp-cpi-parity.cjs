'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {createHash}=require('node:crypto');
const {inspectPinnedCpi,inspectCpiHistoricalCandidate,inspectCpiOctoberCandidate}=require('../lib/analytics/private-jp-cpi-parity.cjs');
const {HEAD}=require('../lib/analytics/private-canonical-csv.cjs');
const H='JP_CPI_HEADLINE_2025_LINKED',E='JP_CPI_EX_RENT_2025_LINKED';
const hash=b=>createHash('sha256').update(b).digest('hex');
const cp={title:Buffer.from('l96BRZVplto=','base64'),code:Buffer.from('l96BRZVpltqVhI2GKEdyb3VwL0l0ZW0gY29kZSk=','base64'),h:Buffer.from('kY2Nhw==','base64'),e:Buffer.from('jp2JxoLMi0GRronGksCC8I+cgq2RjY2H','base64')};
const months=Array.from({length:963},(_,i)=>{const n=1946*12+7+i;return `${Math.floor(n/12)}-${String(n%12+1).padStart(2,'0')}`;});
const vals=(m,rev=false)=>[m<'1970-01'?'':m==='2026-09'?'102.2':m==='2026-10'?'103.1':rev&&m==='2000-01'?'101':'100',m==='2026-09'?'102.5':m==='2026-10'?'103.5':'100'];
function raw(list,rev=false){const head=[Buffer.concat([cp.title,Buffer.from(','),cp.h,Buffer.from(','),cp.e]),Buffer.from('x,x,x'),Buffer.concat([cp.code,Buffer.from(',0001,0163')]),...Array.from({length:3},()=>Buffer.from('x,x,x'))];return Buffer.concat([...head,...list.map(m=>Buffer.from(m.replace('-','')+','+vals(m,rev).join(',')))].flatMap(b=>[b,Buffer.from('\r\n')]));}
function fixture(){const old=months.slice(0,-1);const files={headline:raw(old),ex_rent:raw(old)};const pins={headline:hash(files.headline),ex_rent:hash(files.ex_rent)};const lines=[];for(const [id,i,key] of [[E,1,'ex_rent'],[H,0,'headline']])for(const m of old){const v=vals(m)[i];if(v)lines.push([m,id,v,'INDEX_2025_100','NOT_APPLICABLE','CPI_LEVEL','OBSERVED','ESTAT','NSA',pins[key],''].join(','));}files.canonical=Buffer.from(HEAD.join(',')+'\n'+lines.join('\n')+'\n');pins.canonical=hash(files.canonical);const updated={headline:raw(months),ex_rent:raw(months)};const up={headline:hash(updated.headline),ex_rent:hash(updated.ex_rent)};return {files,pins,updated,up};}
const run=f=>inspectCpiHistoricalCandidate(f.files,f.pins),oct=f=>inspectCpiOctoberCandidate(f.files,f.pins,f.updated,f.up);
test('CPI only all 1643 synthetic rows',()=>{const r=run(fixture());assert.equal(r.canonical_rows,1643);assert.equal(r.independent_ex_rent_overlap,681);assert.equal(r.eligible_for_execution,false);assert.equal(r.historical_asof_approved,false);});
test('fixed production pins reject synthetic',()=>assert.throws(()=>inspectPinnedCpi(fixture().files),/pin mismatch/));
test('tamper raw bytes',()=>{const f=fixture();f.files.headline=Buffer.concat([f.files.headline,Buffer.from('x')]);assert.throws(()=>run(f),/pin mismatch/);});
test('canonical numeric discrepancy even with new pin',()=>{const f=fixture();f.files.canonical=Buffer.from(f.files.canonical.toString().replace(',100,INDEX',',101,INDEX'));f.pins.canonical=hash(f.files.canonical);assert.throws(()=>run(f),/value mismatch/);});
test('canonical metadata discrepancy even with new pin',()=>{const f=fixture();f.files.canonical=Buffer.from(f.files.canonical.toString().replace(',NSA,',',SA,'));f.pins.canonical=hash(f.files.canonical);assert.throws(()=>run(f),/metadata mismatch/);});
test('missing month',()=>{const f=fixture();f.files.ex_rent=raw(months.slice(1,-1));f.pins.ex_rent=hash(f.files.ex_rent);assert.throws(()=>run(f),/coverage mismatch/);});
test('October candidate checks, never append or approve',()=>{const r=oct(fixture());assert.equal(r.status,'OCTOBER_CANDIDATE_PARITY_ONLY');assert.equal(r.updated_headline_months,682);assert.equal(r.updated_ex_rent_months,963);assert.equal(r.append_performed,false);assert.equal(r.publication_approved,false);});
test('revision held',()=>{const f=fixture();f.updated.headline=raw(months,true);f.up.headline=hash(f.updated.headline);const r=oct(f);assert.equal(r.prior_revision_counts.headline,1);assert.equal(r.status,'HOLD_REVISION_OR_DISPLAY_MISMATCH');});
test('October update pin mismatch',()=>{const f=fixture();f.up.headline='0'.repeat(64);assert.throws(()=>oct(f),/pin mismatch/);});
test('display reference discrepancy held',()=>{const f=fixture();f.updated.headline=Buffer.from(f.updated.headline.toString('latin1').replace('202610,103.1','202610,103.2'),'latin1');f.up.headline=hash(f.updated.headline);assert.equal(oct(f).status,'HOLD_REVISION_OR_DISPLAY_MISMATCH');});
