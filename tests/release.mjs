import test from 'node:test';
import assert from 'node:assert/strict';
import {parseRelease, getLatestRelease, FALLBACK_RELEASE as fallback} from '../lib/release.ts';

function fixture() {
  return {
    tag_name:'v1.2.3', published_at:fallback.publishedAt, draft:false, prerelease:false,
    assets:['Setup','Portable'].map((kind,i)=>{
      const name = `MayhemNotes-${kind}-1.2.3.exe`;
      return {name, size:12345678, digest:'sha256:'+'ab'[i].repeat(64),
        browser_download_url:'https://github.com/MatthewBento/mayhem-notes/releases/download/v1.2.3/'+name};
    })
  };
}
test('digest wins over notes and order',()=>{
  const data=fixture();
  data.body=data.assets[0].name+' '+ 'c'.repeat(64);
  data.assets.reverse();
  const r=parseRelease(data);
  assert.equal(r.setupSha256,'a'.repeat(64));
  assert.equal(r.portableSha256,'b'.repeat(64));
  assert.equal(r.tag,'v1.2.3');
});
test('only explicit filenames associate note hashes',()=>{
  const data=fixture();
  data.body=data.assets.map(a=>a.name+' '+a.digest.slice(7)).reverse().join('\n');
  data.assets.forEach(a=>delete a.digest);
  assert.equal(parseRelease(data).setupSha256,'a'.repeat(64));
  data.body=data.body.replace(/MayhemNotes-\S+/g,'');
  assert.equal(parseRelease(data),fallback);
});
test('portable-only release parses when Setup is absent',()=>{
  const data=fixture();
  data.assets=data.assets.filter(a=>a.name.includes('Portable'));
  const r=parseRelease(data);
  assert.equal(r.tag,'v1.2.3');
  assert.equal(r.setup,null);
  assert.equal(r.portableSha256,'b'.repeat(64));
});
for(const [label,change] of Object.entries({
  missingPortable:d=>d.assets.pop(),
  duplicate:d=>d.assets.push(d.assets[1]), wrongVersion:d=>d.tag_name='v1.2.4',
  malformed:d=>d.assets[1].digest='sha256:abc', wrongURL:d=>d.assets[1].browser_download_url='https://example.com',
  prerelease:d=>d.prerelease=true
})) test(label,()=>{const d=fixture();change(d);assert.equal(parseRelease(d),fallback)});
test('network errors and rate limits',async t=>{
  const mock=t.mock.method(globalThis,'fetch',async()=>new Response(null,{status:403}));
  assert.equal(await getLatestRelease(),fallback);
  mock.mock.mockImplementation(async()=>{throw new Error('timeout')});
  assert.equal(await getLatestRelease(),fallback);
});
test('failed lookup preserves the entire pinned snapshot', async t=>{
  t.mock.method(globalThis,'fetch',async()=>Response.json({draft:false, prerelease:false, assets:null}));
  const r=await getLatestRelease();
  assert.equal(r,fallback);
  assert.ok(r.portable.url.endsWith('/'+r.tag+'/'+r.portable.name));
  assert.ok(r.portable.name.endsWith('-'+r.version+'.exe'));
  assert.match(r.portableSha256,/^[a-f0-9]{64}$/);
  assert.equal(r.setup,null);
  assert.equal(r.setupSha256,null);
});
test('build-suffixed Setup and Portable asset names are recognized',()=>{
  const data=fixture();
  data.assets.forEach(a=>{a.name=a.name.replace(/\.exe$/,'-abc1234.exe');a.browser_download_url=a.browser_download_url.replace(/\.exe$/,'-abc1234.exe')});
  const r=parseRelease(data);
  assert.equal(r.tag,'v1.2.3');
  assert.equal(r.setup.name,'MayhemNotes-Setup-1.2.3-abc1234.exe');
  assert.equal(r.portable.name,'MayhemNotes-Portable-1.2.3-abc1234.exe');
  assert.equal(r.setupSha256,'a'.repeat(64));
});
test('a suffixed asset for another version is not used',()=>{
  const data=fixture();
  data.assets[1].name='MayhemNotes-Portable-1.2.30-abc1234.exe';
  assert.equal(parseRelease(data),fallback);
});
