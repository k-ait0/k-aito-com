// Consent UI contract for synthetic fixtures only. No actual consent or network.
export const POLICY=Object.freeze({
 id:'STYLEB_CONSENT_DRAFT_1', status:'UNAPPROVED_SYNTHETIC_ONLY',
 purpose:'設問品質、参考分類・カード分布の研究と改善',
 items:Object.freeze(['出題版・設問ID・回答値・スキップ理由','補助Y/N回答','参考分類・軸得点・カード・配色・判定保留','同意文面の版・同意日時・受領日時・ランダム提出ID']),
 excluded:Object.freeze(['氏名','メールアドレス','位置情報','自由記述']),
 draftRetentionDays:90,draftAggregateMonths:24
});
export function initial(){return {resultAvailable:false,consent:false,policy:null,phase:'IDLE',receipt:null};}
export function transition(s,event){
 if(!s||typeof event?.type!=='string')throw Error('Invalid event');
 switch(event.type){
 case 'RESULT_READY':return s.phase==='IDLE'?{...s,resultAvailable:true,phase:'READY'}:s;
 case 'CHECK':if(!s.resultAvailable||s.phase!=='READY')return s;return {...s,consent:event.value===true,policy:event.value===true?POLICY.id:null};
 case 'POLICY_CHANGED':return s.phase==='READY'?{...s,consent:false,policy:null}:s;
 case 'SUBMIT':if(!s.resultAvailable||s.phase!=='READY'||!s.consent||s.policy!==POLICY.id)return s;return {...s,phase:'PENDING'};
 case 'FAIL':return s.phase==='PENDING'?{...s,phase:'READY',consent:false,policy:null}:s;
 case 'SYNTHETIC_ACCEPTED':if(s.phase!=='PENDING'||event.synthetic!==true||event.receipt!=='DEMO-RECEIPT-NOT-VALID')return s;return {...s,phase:'ACCEPTED',consent:false,receipt:event.receipt};
 case 'DELETE_REQUEST':return s.phase==='ACCEPTED'?{...s,phase:'DELETE_PENDING'}:s;
 case 'DELETE_FAIL':return s.phase==='DELETE_PENDING'?{...s,phase:'ACCEPTED'}:s;
 case 'SYNTHETIC_DELETED':return s.phase==='DELETE_PENDING'&&event.synthetic===true?{...s,phase:'DELETED',receipt:null,policy:null}:s;
 case 'RESTART':return initial();
 default:throw Error('Unknown event');
 }
}
export function canSubmit(s){return s.resultAvailable&&s.phase==='READY'&&s.consent&&s.policy===POLICY.id;}
