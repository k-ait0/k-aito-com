'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http'),crypto=require('node:crypto');
const {createServer,ROUTE,SHA}=require('./serve-analytics-mvp-private.cjs');
test('RC1 authenticated local staging serves only the pinned artifact',async()=>{
 const html=fs.readFileSync(path.join(__dirname,'../research/analytics/K_Aito_Analytics_App.html'));
 const password=crypto.randomBytes(24).toString('hex');
 const auth='Basic '+Buffer.from('owner:'+password).toString('base64');
 assert.throws(()=>createServer({html,password:''}),/PASSWORD/);
 assert.throws(()=>createServer({html:Buffer.from('changed'),password}),/SHA-256/);
 const server=createServer({html,password});
 await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(0,'127.0.0.1',resolve)});
 const request=(url,authorization,method='GET')=>new Promise((resolve,reject)=>{
  const r=http.request({host:'127.0.0.1',port:server.address().port,path:url,method,headers:authorization?{Authorization:authorization}:{}},res=>{
    const chunks=[];res.on('data',x=>chunks.push(x));res.on('end',()=>resolve({status:res.statusCode,headers:res.headers,body:Buffer.concat(chunks)}));
  });r.on('error',reject);r.end();
 });
 try{
  for(const credential of [undefined,'Basic '+Buffer.from('owner:wrong').toString('base64')]){
   const r=await request(ROUTE,credential);assert.equal(r.status,401);assert.ok(r.headers['www-authenticate']);assert.ok(!r.body.includes(html.subarray(0,100)));
  }
  const ok=await request(ROUTE,auth);assert.equal(ok.status,200);assert.deepEqual(ok.body,html);assert.equal(crypto.createHash('sha256').update(ok.body).digest('hex'),SHA);
  assert.equal(ok.headers['cache-control'],'no-store');assert.equal(ok.headers['x-frame-options'],'DENY');assert.equal(ok.headers['x-robots-tag'],'noindex, nofollow');
  assert.equal((await request(ROUTE,auth,'HEAD')).body.length,0);
  assert.equal((await request(ROUTE,auth,'POST')).status,405);
  for(const url of ['/','/.git/config','/lab/analytics/app/../','/lab/analytics/app/?secret=x'])assert.equal((await request(url,auth)).status,404);
 }finally{await new Promise(resolve=>server.close(resolve));}
});
