// Synthetic internal operation boundary. No listener, no production auth.
import {d270Delete} from './a05-d270-classifier-db.mjs';
import {confirmSyntheticDeletion} from './synthetic-independent-journal.mjs';
export function createSyntheticDeletionCompletion({source,sink,intake}){
 if(!source||!sink||source===sink||!intake||typeof intake.withdraw!=='function')throw Error('Separate synthetic pools and verified intake required');
 return Object.freeze({
  async remove(submissionId,deletionSecret){
   const ok=await d270Delete(source,submissionId,deletionSecret);
   if(!ok)return {state:'NOT_CONFIRMED'};
   return confirmSyntheticDeletion(source,sink,submissionId);
  },
  async withdraw({token,deletionSecret}){
   const ok=await intake.withdraw({token,deletionSecret});
   if(!ok)return {state:'NOT_CONFIRMED'};
   // The trusted intake has authenticated this signed token and the secret.
   // Parse the ID only after it returns success.
   const {submissionId}=JSON.parse(Buffer.from(token.split('.')[0],'base64url').toString('utf8'));
   return confirmSyntheticDeletion(source,sink,submissionId);
  }
 });
}
