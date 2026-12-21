// SPDX-License-Identifier: GPL-3.0-or-later
'use strict';
// Run with node tests/autotest.cjs. No files outside the repository or connections needed.
const assert=require('node:assert/strict');
global.Flight=require('../site/lab-sim.js');
const auto=require('../site/lab-auto.js');
const engine=require('../site/lab-engine.js').create();
const {rows}=engine.run({op:'load',sample:true});
const audit=r=>engine.run({op:'audit',rows:r});
const tests=audit(rows);
assert.deepEqual(tests.map(t=>t.reason),['Sensitive','Passed','Outside']);
assert.deepEqual(tests.map(t=>t.hits),[4,5,0]);
assert.equal(tests[1].worst,Math.max(...tests[1].trials.map(t=>t.error)));
const flash=rows[1],moving={...flash,move:'step',distance:1,speed:4};
const edgeCases=audit([moving,{...flash,goal:null},{...flash,review:true},{...flash,goal:[1400,0,500],radius:5000}]);
assert.equal(edgeCases[0].trials.length,7);
assert.equal(edgeCases[1].reason,'No target');
assert.equal(edgeCases[2].reason,'Manual setup');
assert.equal(edgeCases[3].reason,'Outside');
assert.ok(edgeCases.slice(1).every(t=>!t.passed));
const seen=new Set(),result=auto.screen({rows},tests,seen);
assert.deepEqual(result.accepted,[flash]);
assert.deepEqual(auto.screen({rows},tests,seen).excluded.map(e=>e.reason),['Sensitive','Duplicate','Outside']);
assert.throws(()=>auto.screen({rows},[],new Set()));
assert.equal(auto.itemId('https://steamcommunity.com/sharedfiles/filedetails/?id=3532710091&foo=1'),'3532710091');
assert.equal(auto.itemId('3532710091'),'3532710091');
for(const s of ['0','-1','javascript:alert(1)','https://example.com/?id=123','https://steamcommunity.com.bad.domain/sharedfiles/filedetails/?id=123'])assert.equal(auto.itemId(s),'');
assert.ok(auto.relevant('steamapps/workshop/content/730/111/guide.txt'));
assert.ok(!auto.relevant('steamapps/workshop/content/123/111/guide.txt'));
assert.ok(!auto.relevant('steamapps/common/OtherGame/notes.txt'));
assert.ok(!auto.relevant('steamapps/workshop/content/730/111/publish_data.txt'));

const txt='MapName = "de_trial"\n'+[
  ['main','Id = "a"\nGrenadeType = "smoke"\nText = "Check"'],
  ['aim_target','MasterNodeId = "a"\nAngles = [ -18, 0, 0 ]\nText = "Aim"\nText = "W + Jumpthrow"'],
  ['destination','MasterNodeId = "a"\nDistanceThreshold = 42.0']
].map(([sub,more],i)=>'MapAnnotationNode'+i+' = {\nType = "grenade"\nSubType = "'+sub+'"\nPosition = [ 0, 0, 0 ]\n'+more+'\n}').join('\n');
const duplicate=txt+'\n'+txt.slice(txt.indexOf('MapAnnotationNode2')).replace('Node2','Node3');
assert.equal(Flight.parse(duplicate).rows[0].goal,null);
const note=s=>Flight.parse(txt.replace('W + Jumpthrow',s)).rows[0];
assert.ok(note('Break glass first, then running throw').review);
assert.equal(note('S + Jumpthrow').direction,180);
assert.equal(note('Crouched line-up, then standing Jumpthrow').crouch,false);
const directory=(name,entries=[])=>({name,kind:'directory',async *values(){yield* entries},
  async getDirectoryHandle(name){
    const e=entries.find(x=>x.name===name);
    if(!e)throw new DOMException('Missing','NotFoundError');
    return e;
  }});
const file={kind:'file',name:'guide.txt',getFile:async()=>new File([txt],'guide.txt')};
const steam=directory('steamapps',[directory('workshop',[directory('content',[
  directory('730',[directory('111',[file])]),directory('999',[directory('111',[file])])
])])]);
(async()=>{
  const files=await auto.directory(steam);
  assert.equal(files.length,1);
  assert.equal((await auto.installedGuide(steam,'111')).length,1);
  assert.equal((await auto.installedGuide(steam,'777')).length,0);
  const batch=await auto.run(files,{runner:()=>assert.fail('Tried to load an unavailable map')});
  assert.equal(batch.added,0);assert.equal(batch.records.length,0);
  assert.match(batch.report[0].issue,/Missing de_trial/);
  const cancelled=AbortSignal.abort();
  await assert.rejects(auto.run(files,{signal:cancelled}),{name:'AbortError'});
  console.log('Auto-test gates, drift, Workshop folder scope, missing maps, cancellation and deduplication passed.');
})().catch(e=>{console.error(e);process.exitCode=1});
