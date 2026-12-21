// SPDX-License-Identifier: GPL-3.0-or-later
// Run with Node 24+. Optionally provide a local guide and its map VPK files.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
global.Flight=require('../site/lab-sim.js');
global.Survey=require('../site/lab-render.js');
global.fzstd=require('../site/fzstd.js');
global.LabMap=require('../site/lab-map.js');
const engine=require('../site/lab-engine.js');
const guide=Flight.parse('MapName = "de_trial"\n'+[
  ['main','Id = "a"\nGrenadeType = "smoke"\nText = "Check"'],
  ['aim_target','MasterNodeId = "a"\nAngles = [ -18, 0, 0 ]\nText = "Aim"\nText = "W + Jumpthrow"'],
  ['destination','MasterNodeId = "a"\nDistanceThreshold = 42.0']
].map(([sub,more],i)=>'MapAnnotationNode'+i+' = {\nType = "grenade"\nSubType = "'+sub+'"\nPosition = [ 0, 0, 0 ]\n'+more+'\n}').join('\n'));
assert.equal(guide.rows.length,1);
assert.deepEqual([guide.rows[0].move,guide.rows[0].jump,guide.rows[0].radius],['step',true,42]);
assert.throws(()=>Flight.parse('MapName = "de_only"'));
const {rows}=engine.run({op:'load',sample:true});
const batch=engine.run({op:'batch',rows});
assert.deepEqual(batch.map(x=>x.status),['In range','In range','Outside']);
const frame=engine.run({op:'test',row:rows[0],slice:96,zoom:1});
assert.ok(frame.flight.hits.length>=2);
assert.equal(frame.flight.error,batch[0].error);
assert.equal(frame.first.length,1280*720*4);
assert.ok(new Set(frame.first).size>50);
assert.equal(frame.above.length,800*800*4);
assert.equal(engine.run({op:'batch',rows:[{...rows[0],goal:null}]})[0].status,'No target');
assert.deepEqual(Survey.project(frame.aim,[0,0,64].map((n,i)=>n+100*frame.aim.f[i])).slice(0,2).map(Math.round),[640,360]);
console.log('Guide parsing, sample landings, two cameras and unscored throws passed.');
async function checkFiles(){
  const [txt,...paths]=process.argv.slice(2);
  if(!txt)return;
  const guide=Flight.parse(fs.readFileSync(txt,'utf8'));
  const files=await Promise.all(paths.map(async p=>Object.assign(await fs.openAsBlob(p),{name:path.basename(p)})));
  const {name,physics}=await LabMap.fromPackage(files);
  assert.equal(guide.map,name,'Guide and map mismatch');
  const {triangles,rows}=engine.run({op:'load',guide,physics});
  assert.ok(triangles>0);
  const checks=engine.run({op:'batch',rows});
  assert.equal(checks.length,rows.length);
  assert.ok(checks.every(r=>r.error==null||Number.isFinite(r.error)));
  console.log(name,triangles,'faces',rows.length,'throws',checks.filter(r=>r.status==='In range').length,'in range');
}
checkFiles().catch(e=>{console.error(e.message);process.exitCode=1});
