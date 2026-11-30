'use strict';
// Separate staging entry point. Only behind the HTTPS Railway edge, no TCP proxy.
const fs=require('node:fs'),path=require('node:path');
const {createServer}=require('./serve-analytics-mvp-private.cjs');
function createRemoteServer({html,password}){
 if(typeof password!=='string'||!/^[a-f0-9]{32,128}$/i.test(password))throw Error('ANALYTICS_PREVIEW_PASSWORD must be a random hex secret (32–128 characters)');
 const server=createServer({html,password});
 const handler=server.listeners('request')[0];server.removeAllListeners('request');
 server.on('request',(req,res)=>{
  const headers={'Cache-Control':'no-store','X-Robots-Tag':'noindex, nofollow','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer'};
  // Healthcheck is only a constant status; no application content or state.
  if(req.url==='/healthz'&&['GET','HEAD'].includes(req.method)){res.writeHead(200,{...headers,'Content-Type':'text/plain; charset=utf-8'});res.end(req.method==='HEAD'?undefined:'ok');return;}
  if(req.headers['x-forwarded-proto']!=='https'){res.writeHead(403,headers);res.end();return;}
  res.setHeader('Strict-Transport-Security','max-age=31536000');
  handler(req,res);
 });
 return server;
}
if(require.main===module){
 const port=Number(process.env.PORT||8080);
 if(!Number.isInteger(port)||port<1||port>65535)throw Error('Invalid PORT');
 if(process.env.ANALYTICS_STAGING_MODE!=='RAILWAY_HTTPS_EDGE')throw Error('Explicit staging mode required');
 const html=fs.readFileSync(process.argv[2]||path.join(__dirname,'K_Aito_Analytics_App.html'));
 createRemoteServer({html,password:process.env.ANALYTICS_PREVIEW_PASSWORD}).listen(port,'0.0.0.0',()=>console.log('RC1 staging ready'));
}
module.exports={createRemoteServer};
