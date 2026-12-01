// CI-only HTTP integration of the existing signed-token gate and database roles.
const routes=Object.freeze({
 '/v1/ci/admin/metrics':{permission:'metrics:read',role:'metrics-reviewer',dbRole:'a05_ci_metrics_reviewer',views:{questions:'question_daily',types:'type_daily',cards:'styleb_daily'}},
 '/v1/ci/admin/audit':{permission:'audit:read',role:'security-auditor',dbRole:'a05_ci_security_auditor',views:{audit:'audit_counts'}}
});
function guard(){
 if(process.env.A05_AUTH_MODE!=='synthetic-ci-only'||process.env.A05_D270_SANDBOX_MODE!=='synthetic-ephemeral-ci'||process.env.PGHOST!=='127.0.0.1'||process.env.PGDATABASE!=='a05_d270_ci')throw Error('CI only');
}
function reply(res,status,data){
 res.writeHead(status,{'content-type':'application/json; charset=utf-8','cache-control':'no-store','x-content-type-options':'nosniff','referrer-policy':'no-referrer','content-security-policy':"default-src 'none'; frame-ancestors 'none'"});
 res.end(JSON.stringify(data));
}
export function createReportingHandler({pool,authorize}){
 guard();
 if(!pool||typeof authorize!=='function')throw Error('Missing test config');
 return async(req,res)=>{
  let client;
  try{
   guard();
   if(req.method!=='GET'||!Object.hasOwn(routes,req.url)){reply(res,404,{error:'Not found'});return}
   const route=routes[req.url],auth=await authorize(req.headers.authorization,route.permission);
   if(auth.role!==route.role){reply(res,403,{error:'Forbidden'});return}
   client=await pool.connect();
   await client.query('BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY');
   // These names are fixed server-side constants, never request parameters.
   await client.query('SET LOCAL ROLE '+route.dbRole);
   const result={synthetic:true,source:'DISPOSABLE_POSTGRESQL_CI'};
   for(const [key,view] of Object.entries(route.views))result[key]=(await client.query('SELECT * FROM a05_ci_reporting.'+view)).rows;
   await client.query('COMMIT');
   reply(res,200,result);
  }catch(e){
   if(client)await client.query('ROLLBACK').catch(()=>{});
   const status=e.status===401||e.status===403?e.status:503;
   reply(res,status,{error:status===401?'Unauthorized':status===403?'Forbidden':'Unavailable'});
  }finally{if(client)client.release()}
 };
}
