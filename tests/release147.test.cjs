const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const read=f=>fs.readFileSync(path.resolve(__dirname,'..',f),'utf8').replace(/^\uFEFF/,'').replace(/\r\n/g,'\n');
test('Release versions agree across Windows, Cargo, UI and documentation',()=>{
 const v=JSON.parse(read('package.json')).version;
 assert.match(v,/^\d+\.\d+\.\d+$/);
 assert.equal(JSON.parse(read('src-tauri/tauri.conf.json')).version,v);
 for(const [file,header] of [['Cargo.toml','[package]'],['Cargo.lock','[[package]]']])
  assert.ok(read('src-tauri/'+file).includes(header+'\nname = "kifu-editor"\nversion = "'+v+'"'));
 const label='GoKS-v'+v.replace(/\.0$/,'');
 for(const f of ['.github/workflows/windows.yml','web/workspace.js','Manual.html','README.md','README-en.md','web/README.html','web/README-en.html'])
  assert.ok(read(f).includes(label),f);
});
test('Both local manuals cover clock speech and hardware reports',()=>{
 for(const [lang,word] of [['','対局時計の音'],['-en','Game clock sound']])
  for(const f of ['Manual.html','web/README'+lang+'.html','README'+lang+'.md'])
   for(const text of [word,'4080 SUPER','gfx103X','gfx120X'])assert.ok(read(f).includes(text),f+' '+text);
});
