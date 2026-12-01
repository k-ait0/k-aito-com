// Replace demonstration counts with actual synthetic database aggregates.
import fs from 'node:fs';
import assert from 'node:assert/strict';
const [htmlFile,aggregateFile,destination]=process.argv.slice(2);
let html=fs.readFileSync(htmlFile,'utf8');
const m=html.match(/<script id="data" type="application\/json">([\s\S]*?)<\/script>/);
assert.ok(m);
const original=JSON.parse(m[1]),db=JSON.parse(fs.readFileSync(aggregateFile,'utf8'));
assert.equal(db.schema,'A05_STYLEB_DB_CI_AGGREGATES_1');
assert.equal(db.synthetic,true);assert.equal(db.noActualResponses,true);assert.equal(db.source,'DISPOSABLE_POSTGRESQL_CI');
assert.ok(db.dailyTypeCounts.every(r=>r.questionnaire_version==='D270_SYNTHETIC_REAL_A05_CI'));
assert.ok(db.dailyQuestionCounts.every(r=>r.questionnaire_version==='D270_SYNTHETIC_REAL_A05_CI'));
assert.ok(db.stylebDaily.every(r=>r.questionnaire_version==='D270_SYNTHETIC_REAL_A05_CI'&&r.policy_version==='STYLEB_V22_RC_1'));
const data={schema:'A05_STYLEB_DB_SYNTHETIC_DASHBOARD_1',synthetic:true,noActualResponses:true,source:db.source,
 flags:original.flags,reviewPolicy:original.reviewPolicy,questionLabels:original.questionLabels,ynQuestionLabels:original.ynQuestionLabels,
 uniqueConsentedCompleted:db.completed,dailyQuestionCounts:db.dailyQuestionCounts,dailyTypeCounts:db.dailyTypeCounts,stylebDaily:db.stylebDaily};
assert.equal(data.flags.dbConnected,false);assert.equal(data.flags.networkEnabled,false);
html=html.replace(m[0],()=>'<script id="data" type="application/json">'+JSON.stringify(data).replace(/</g,'\\u003c')+'</script>');
html=html.replace('16タイプのIDも模擬分類による例示です。','分類は既存の研究用採点処理を通した合成回答の結果です。').replace('従来の16タイプとは別の合成例。','一時PostgreSQLで集計した合成データ。従来の16タイプとは別の分類です。');
fs.writeFileSync(destination,html);
console.log('PASS offline dashboard contains only aggregate snapshots from disposable database');
