import assert from 'node:assert/strict';
import fs from 'node:fs';
import {validatePreparationPolicy as validate,closedIntake} from './approved-policy-gate.mjs';
const p=JSON.parse(fs.readFileSync(new URL('./policy-baseline-approved-20261204.json',import.meta.url),'utf8'));
const baseline=validate(p);assert.equal(baseline.valid,true);assert.equal(baseline.collectionEnabled,false);
for(const id of ['MISSING_OPERATOR','MISSING_CONTACT','MISSING_POLICYVERSION','RETENTION_PROVIDER_ENFORCEMENT_NOT_VERIFIED','D-P05_NOT_APPROVED','D-P06_NOT_APPROVED','PREPARATION_BUILD_NO_INTAKE'])assert.ok(baseline.blockers.includes(id),id);
const cases=[
 ['top-level extra',x=>x.realCollection=true],
 ['missing nested',x=>delete x.consent],
 ['age lowered',x=>x.consent.minAgeYears=17],
 ['default opt-in',x=>x.consent.defaultOptIn=true],
 ['age collection',x=>x.consent.storeActualAge=true],
 ['implicit submit',x=>x.consent.explicitSubmit=false],
 ['retention over 90 days',x=>x.retention.individualMaximumHours=2161],
 ['invalid retention',x=>x.retention.individualMaximumHours=0],
 ['target changed',x=>x.retention.individualTargetHours=1969],
 ['backup too long',x=>x.retention.backupMaximumAgeHours=169],
 ['journal too long',x=>x.retention.journalRetentionHours=337],
 ['intent too long',x=>x.retention.submissionIntentMaximumAgeMinutes=16],
 ['access log too long',x=>x.retention.accessLogRetentionHours=169],
 ['missing receipt duration',x=>x.retention.receiptRetentionHours=null],
 ['independent aggregate',x=>x.retention.independentAggregateRetention=true],
 ['aggregate contribution',x=>x.retention.removeAggregateContribution=false],
 ['receipt zero',x=>x.retention.receiptRetentionHours=0],
 ['receipt infinite',x=>x.retention.receiptRetentionHours=Infinity],
 ['receipt string',x=>x.retention.receiptRetentionHours='forever'],
 ['short receipt horizon',x=>Object.assign(x.retention,{receiptRetentionHours:12,backupMaximumAgeHours:48,submissionIntentMaximumAgeMinutes:60})],
 ['short credential',x=>x.deletion.credentialBytes=16],
 ['no restore deletion',x=>x.deletion.restoreReapplyDeletion=false],
 ['forged journal',x=>x.deletion.durableJournalVerified=true],
 ['forged infrastructure approval',x=>x.approval.paidInfrastructure=true],
 ['forged start approval',x=>x.approval.realResponseCollection=true],
 ['enable production',x=>x.production.collectionEnabled=true],
 ['forged IdP',x=>x.production.realIdentityProviderVerified=true],
 ['forged passed gates',x=>x.production.acceptanceGatesPassed=x.production.requiredGates.slice()],
 ['removed gate',x=>x.production.requiredGates.pop()]
];
for(const [label,mutate] of cases){const x=structuredClone(p);mutate(x);const r=validate(x);assert.equal(r.valid,false,label);assert.equal(r.collectionEnabled,false,label)}
for(const x of [null,{},[],undefined])assert.equal(validate(x).valid,false);
// Completing placeholders is not authorization. Use fictional values only.
const completed=structuredClone(p);
Object.assign(completed.commonPrivacy,{operator:'FIXTURE',contact:'FIXTURE',policyVersion:'FIXTURE'});
const r=validate(completed);assert.equal(r.valid,true);assert.equal(r.collectionEnabled,false);assert.ok(r.blockers.includes('RETENTION_PROVIDER_ENFORCEMENT_NOT_VERIFIED'));
let inspected=false;
const poison=new Proxy({},{get(){inspected=true;throw Error('intake must not inspect request')}});
const reply=closedIntake(poison,completed);assert.equal(inspected,false);assert.equal(reply.status,503);assert.equal(reply.headers['cache-control'],'no-store');assert.deepEqual(reply.body,{error:'RESEARCH_COLLECTION_DISABLED'});
console.log('PASS approved baseline, '+cases.length+' invalid configuration variants, missing schema, populated-but-unapproved configuration and closed intake without request inspection');
