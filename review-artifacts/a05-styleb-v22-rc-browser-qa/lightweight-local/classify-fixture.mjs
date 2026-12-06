// Synthetic transport shape; no HTTP listener, no real responses.
import {d269ServerClassify} from './generated/a05-d269-server-reference.mjs';
import {projectStyleB} from './generated/styleb-portable.mjs';
const exact=(o,keys)=>o!==null&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).sort().join('|')===keys.slice().sort().join('|');
export function classifyFixture(payload){
 if(!exact(payload,['fixture','version','manifestIndex','values','skipKinds','yn'])||payload.fixture!=='SYNTHETIC_ONLY'||payload.version!=='FIXTURE_D269_RC_1'||!Array.isArray(payload.yn)||payload.yn.length>8)throw Error('Synthetic scoring fixture required');
 const {manifestIndex,values,skipKinds}=payload;
 const initial=d269ServerClassify({manifestIndex,values,skipKinds});
 let latest=initial,offset=0;
 const state={responses:{},reasons:{}};
 while(offset<payload.yn.length){
  const batch=latest.next?.questions;
  if(!batch?.length)throw Error('No offered Y/N batch');
  for(const q of batch){
   if(offset>=payload.yn.length)break;
   const e=payload.yn[offset++];
   if(!exact(e,['id','response'])||e.id!==q.id||!['YES','NO','UNSURE','NOT_ANSWERED'].includes(e.response)||Object.hasOwn(state.responses,e.id))throw Error('Invalid Y/N exposure');
   if(e.response==='NOT_ANSWERED'){
    if(offset!==payload.yn.length)throw Error('No exposure after unanswered');
    latest=d269ServerClassify({manifestIndex,values,skipKinds,ynState:state});
    return {initial,latest,styleb:projectStyleB(initial,latest),partial:true};
   }
   state.responses[e.id]=e.response;
  }
  latest=d269ServerClassify({manifestIndex,values,skipKinds,ynState:state});
 }
 return {initial,latest,styleb:projectStyleB(initial,latest),partial:!!latest.next};
}
