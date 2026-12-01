import fs from 'node:fs';import assert from 'node:assert/strict';
const dir=new URL('./',import.meta.url);
const module=fs.readFileSync(new URL('styleb-consent-draft.mjs',dir),'utf8').replace(/^export /gm,'');
const html=fs.readFileSync(new URL('styleb-consent-template.html',dir),'utf8');
assert.equal(html.split('__CONSENT_MODULE__').length,2);
fs.writeFileSync(process.argv[2],html.replace('__CONSENT_MODULE__',()=>module));
