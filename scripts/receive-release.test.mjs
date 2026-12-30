import {test} from 'node:test';
import assert from 'node:assert/strict';
import {validate,preventRollback,updateChangelog} from './receive-release.mjs';
const tag='v0.1.0', base='https://github.com/yaoshining/y3code/releases/';
const assets=['mac-arm64','mac-x64','windows-arm64','windows-x64','linux-arm64','linux-x64'].map(target=>{const [os,arch]=target.split('-');const name=`Y3-Code-${os==='linux'?'':'0.1.0-'}${target==='linux-x64'?'x86_64':arch}.${{mac:'dmg',windows:'exe',linux:'AppImage'}[os]}`;return {target,name,url:base+'download/'+tag+'/'+name,sha256:'a'.repeat(64)};});
const apk={name:'Y3-Code-0.1.0-android.apk',url:base+'download/'+tag+'/Y3-Code-0.1.0-android.apk',sha256:'a'.repeat(64)};
assets.push(apk);
const manifest={schemaVersion:1,tag,version:'0.1.0',revision:'b'.repeat(40),publishedAt:'2026-12-29T00:00:00Z',releaseUrl:base+'tag/'+tag,assets};
const release={tag_name:tag,draft:false,prerelease:false,published_at:manifest.publishedAt,body:'Notes',assets:[...assets,{name:'SHA256SUMS'}].map(a=>({...a,state:'uploaded',size:10}))};
test('complete release produces six static downloads and notes',()=>{const result=validate(release,manifest,tag);assert.equal(Object.keys(result.catalog.files).length,6);assert.equal(result.notesMarkdown,'Notes');});
for(const key of ['draft','prerelease']) test('reject '+key,()=>assert.throws(()=>validate({...release,[key]:true},manifest,tag)));
test('reject incomplete targets',()=>assert.throws(()=>validate(release,{...manifest,assets:assets.slice(1)},tag)));
test('reject foreign asset URL',()=>assert.throws(()=>validate(release,{...manifest,assets:[{...assets[0],url:'https://evil.test'},...assets.slice(1)]},tag)));
test('reject tag mismatch',()=>assert.throws(()=>validate(release,manifest,'v0.1.1')));

test('older release rejected',()=>assert.throws(()=>preventRollback({...manifest,version:'0.2.0'},manifest)));
test('same version replacement rejected',()=>assert.throws(()=>preventRollback(manifest,{...manifest,revision:'c'.repeat(40)})));
test('same release replay allowed',()=>assert.doesNotThrow(()=>preventRollback(manifest,manifest)));
test('upgrade allowed',()=>assert.doesNotThrow(()=>preventRollback(manifest,{...manifest,version:'0.2.0'})));
test('Android preserved without desktop target',()=>{const result=validate(release,manifest,tag);assert.equal(result.assets.length,7);assert.equal(result.catalog.android,apk.url);});

test('reject one asset for multiple targets',()=>assert.throws(()=>validate(release,{...manifest,assets:[assets[0],{...assets[0],target:assets[1].target},...assets.slice(2)]},tag)));
test('reject mismatched architecture and platform',()=>assert.throws(()=>validate(release,{...manifest,assets:[{...assets[0],target:assets[1].target},{...assets[1],target:assets[0].target},...assets.slice(2)]},tag)));

test('reject missing canonical Android in manifest',()=>assert.throws(()=>validate(release,{...manifest,assets:assets.slice(0,-1)},tag)));
test('reject missing canonical Android in uploaded release',()=>assert.throws(()=>validate({...release,assets:release.assets.filter(a=>a.name!==apk.name)},manifest,tag)));
test('reject incorrectly named APK',()=>{const bad={...apk,name:'Y3-Code-0.1.0-other.apk',url:base+'download/'+tag+'/Y3-Code-0.1.0-other.apk'};assert.throws(()=>validate({...release,assets:[...release.assets.filter(a=>a.name!==apk.name),{...bad,state:'uploaded',size:10}]},{...manifest,assets:[...assets.slice(0,-1),bad]},tag));});
test('changelog prepends next release and replay is idempotent',()=>{const first={...manifest,notesMarkdown:'Original notes'};const second={...manifest,tag:'v0.2.0',version:'0.2.0',notesMarkdown:'New notes',releaseUrl:base+'tag/v0.2.0'};const old=updateChangelog('',undefined,first);const next=updateChangelog(old,first,second);assert.ok(next.startsWith('# Y3 Code 0.2.0'));assert.ok(next.endsWith(old));assert.equal(updateChangelog(next,second,second),next);});
test('reject unsafe or noncanonical semver tag',()=>{for (const tag of ['v0001.0.0','v9007199254740993.0.0']) assert.throws(()=>validate({...release,tag_name:tag},{...manifest,tag,version:tag.slice(1)},tag));});

test('reject versioned Linux AppImage, preserve canonical updater name',()=>{const old=assets.find(a=>a.target==='linux-arm64');const bad={...old,name:'Y3-Code-0.1.0-arm64.AppImage',url:base+'download/'+tag+'/Y3-Code-0.1.0-arm64.AppImage'};assert.throws(()=>validate({...release,assets:[...release.assets.filter(a=>a.name!==old.name),{...bad,state:'uploaded',size:10}]},{...manifest,assets:assets.map(a=>a===old?bad:a)},tag),/Installer target mismatch/);assert.equal(validate(release,manifest,tag).catalog.files['linux-arm64'].url,base+'download/'+tag+'/Y3-Code-arm64.AppImage');});


test('require canonical Linux x86_64 AppImage instead of x64 or a versioned filename',()=>{
  const old=assets.find(a=>a.target==='linux-x64');
  assert.equal(validate(release,manifest,tag).catalog.files['linux-x64'].url,base+'download/'+tag+'/Y3-Code-x86_64.AppImage');
  for(const name of ['Y3-Code-x64.AppImage','Y3-Code-0.1.0-x86_64.AppImage','Y3-Code-0.1.0-x64.AppImage']){
    const bad={...old,name,url:base+'download/'+tag+'/'+name};
    assert.throws(()=>validate({...release,assets:[...release.assets.filter(a=>a.name!==old.name),{...bad,state:'uploaded',size:10}]},{...manifest,assets:assets.map(a=>a===old?bad:a)},tag),/Installer target mismatch/);
  }
});
