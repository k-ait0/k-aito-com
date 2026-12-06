import assert from 'node:assert/strict';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {classifyFixture} from './classify-fixture.mjs';
import {computeStyleBProjection} from '../a05-styleb-projection-ci.mjs';
const {d269ServerClassify:reference}=await import(pathToFileURL(path.resolve(process.argv[2],'scripts/a05-d269-server-reference.mjs')).href);
let total=0,shown=0,withheld=0,ynCases=0;
for(let manifestIndex=0;manifestIndex<128;manifestIndex++){
 for(let k=0;k<8;k++){
  const values=Array.from({length:30},(_,i)=>k===0?7:k===1?1:k===2?4:k===3?null:(i*7+manifestIndex*3+k*5)%9<7?1+(i+manifestIndex+k)%7:null);
  const skipKinds=values.map((v,i)=>v===null?(i%2?'UNKNOWN':'NOT_APPLICABLE'):null);
  const base={fixture:'SYNTHETIC_ONLY',version:'FIXTURE_D269_RC_1',manifestIndex,values,skipKinds,yn:[]};
  const initial=reference({manifestIndex,values,skipKinds});
  let expected=initial,state={responses:{},reasons:{}};
  if(k===2||k===3){
   while(expected.next?.questions?.length&&base.yn.length+expected.next.questions.length<=8){
    for(const [i,q] of expected.next.questions.entries()){const response=i%2?'NO':'YES';base.yn.push({id:q.id,response});state.responses[q.id]=response}
    expected=reference({manifestIndex,values,skipKinds,ynState:state});
   }
   if(base.yn.length)ynCases++;
  }
  const actual=classifyFixture(base);
  assert.deepEqual(actual.initial,initial);assert.deepEqual(actual.latest,expected);
  assert.deepEqual(actual.styleb,computeStyleBProjection({initial,latest:expected}));
  actual.styleb.state==='WITHHELD'?withheld++:shown++;total++;
 }
}
const neutral={fixture:'SYNTHETIC_ONLY',version:'FIXTURE_D269_RC_1',manifestIndex:0,values:Array(30).fill(4),skipKinds:Array(30).fill(null),yn:[]};
const q=reference(neutral).next.questions;
const partial=classifyFixture({...neutral,yn:[{id:q[0].id,response:'YES'},{id:q[1].id,response:'NOT_ANSWERED'}]});
const initial=reference(neutral),latest=reference({...neutral,ynState:{responses:{[q[0].id]:'YES'},reasons:{}}});
assert.deepEqual(partial.latest,latest);assert.equal(partial.partial,true);
for(const bad of [{...neutral,name:'fake'},{...neutral,fixture:'REAL'},{...neutral,manifestIndex:128},{...neutral,yn:[{id:'fake',response:'YES'}]},{...neutral,yn:[{id:q[0].id,response:'NOT_ANSWERED'},{id:q[1].id,response:'YES'}]}])assert.throws(()=>classifyFixture(bad));
assert.equal(total,1024);assert.ok(shown>0&&withheld>0&&ynCases>0);
console.log('PASS portable D269 + exact Style B parity: '+JSON.stringify({total,shown,withheld,ynCases,partial:1,negative:5}));
