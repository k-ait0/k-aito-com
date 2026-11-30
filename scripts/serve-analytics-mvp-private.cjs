#!/usr/bin/env node
'use strict';
// Private owner acceptance. No remote bind, no directory serving, no data persistence.
const http=require('node:http'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const ROUTE='/lab/analytics/app/';
const SHA='124acacdec401df400787172d5dbdb2b9eadefde1e91d2208e9c2768f0019c8e';
function createServer({html,password}){
 if(typeof password!=='string'||password.length<16||password.length>256||/[\r\n]/.test(password))throw Error('Set ANALYTICS_PREVIEW_PASSWORD (16–256 characters)');
 if(!Buffer.isBuffer(html)||crypto.createHash('sha256').update(html).digest('hex')!==SHA)throw Error('RC1 HTML SHA-256 mismatch');
 const expected=crypto.createHash('sha256').update('Basic '+Buffer.from('owner:'+password,'utf8').toString('base64')).digest();
 return http.createServer({requestTimeout:10000,headersTimeout:5000,maxHeaderSize:8192},(req,res)=>{
  const headers={'Cache-Control':'no-store','X-Robots-Tag':'noindex, nofollow','X-Content-Type-Options':'nosniff','X-Frame-Options':'DENY','Referrer-Policy':'no-referrer'};
  const got=crypto.createHash('sha256').update(req.headers.authorization||'').digest();
  if(!crypto.timingSafeEqual(got,expected)){res.writeHead(401,{...headers,'WWW-Authenticate':'Basic realm="Analytics RC1", charset="UTF-8"','Content-Type':'text/plain; charset=utf-8'});res.end('Authentication required');return;}
  if(req.method!=='GET'&&req.method!=='HEAD'){res.writeHead(405,{...headers,Allow:'GET, HEAD'});res.end();return;}
  if(req.url!==ROUTE){res.writeHead(404,headers);res.end();return;}
  res.writeHead(200,{...headers,'Content-Type':'text/html; charset=utf-8','Content-Length':html.length});res.end(req.method==='HEAD'?undefined:html);
 });
}
if(require.main===module){
 const candidate=process.argv[2]||path.join(__dirname,'K_Aito_Analytics_App.html');
 const html=fs.readFileSync(candidate);
 const server=createServer({html,password:process.env.ANALYTICS_PREVIEW_PASSWORD});
 const port=Number(process.env.ANALYTICS_PREVIEW_PORT||8765);
 if(!Number.isInteger(port)||port<1||port>65535)throw Error('Invalid port');
 server.listen(port,'127.0.0.1',()=>console.log('Owner-only local preview: http://127.0.0.1:'+port+ROUTE+' (user: owner)'));
}
module.exports={createServer,ROUTE,SHA};
