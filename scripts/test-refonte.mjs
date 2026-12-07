import assert from "node:assert/strict";
import fs from "node:fs/promises";
import * as V from "../50000-codification-v2.mjs";
const plan=JSON.parse(await fs.readFile(new URL("../50000-plan-refonte.json",import.meta.url)));assert.equal(Object.keys(plan).length,972);assert.equal(plan["00981-00091"].stage,"00091");for(const id of Object.keys(plan)){await fs.access(new URL("../"+(id?id+".html":"index.html"),import.meta.url));}assert.equal(V.gridRows("51100").length,3024);assert.equal(V.gridRows("51120").length,2376);assert.deepEqual(V.allowedCodes("51135","SN"),["51191","51192","51193","51194"]);assert.equal(V.detailedOrder("54121","D",2),"D5950");assert.equal(V.detailedOrder("52741","M",1),"M5700");const fixture=[{"id":"a","family":"SF","perimeterCode":"51100","code":"51101","call":"SFABC","name":"TEST","parentId":"","variants":["51101"],"state":"brouillon"},{"id":"b","family":"ST","perimeterCode":"51100","code":"51101","call":"STABC","name":"TEST","parentId":"a","slots":[{"letter":"L","category":"normal","tripId":"t"}],"state":"brouillon"}];assert.ok(V.validateRegistryV2("51100",fixture));assert.throws(()=>V.validateRegistryV2("51100",fixture.map(s=>({...s,code:"51190"}))));const snap=V.buildSnapshot("51100",fixture,fixture[0],()=>({id:"t",perimeterCode:"51100",validated:true,title:"TEST",first:["A","B"],second:["B","A"]}),n=>({name:n,call:n==="A"?"AAAAA":"BBBBB"}),{perimeter:"PGLYN",publicRef:"00554-51100-51100-PGLYN?service=a",adminRef:"00982-51100-51100-PGLYN?service=a"});assert.equal(snap.children[0].dessertes[0].first[0].order,"L5601");assert.throws(()=>V.buildSnapshot("51100",fixture,fixture[0],()=>null,()=>null,{}));console.log("Plan, plages, ordres, rattachements et instantanés : OK.");
const {mapAnchors,selectCommune}=await import("../50000-carte-territoriale.mjs");
const mapGeo=JSON.parse((await fs.readFile(new URL("../50000-00001.js",import.meta.url),"utf8")).match(/window\.GEO50000\s*=\s*(\[[\s\S]*?\]);/)[1]);
const isPerim=e=>["perimetre","local"].includes(e.cls);assert.deepEqual(mapAnchors(mapGeo,null,isPerim).map(x=>x.city),["LYON","TOULOUSE","LILLE"]);assert.equal(mapAnchors(mapGeo,mapGeo.find(x=>x.id==="RMSUE"),isPerim).length,21);assert.equal(selectCommune("Lyon",[{nom:"Lyon",code:"69123",centre:{type:"Point",coordinates:[4.8,45.7]}}]).code,"69123");assert.equal(selectCommune("Lyon",[]),null);console.log("Ancrages et ambiguïtés géographiques contrôlés.");

const A=await import("../50000-atelier.mjs");
assert.deepEqual(A.mergeStops(["LYON","VALENCE","AVIGNON"],["LYON","VIENNE","VALENCE","MONTÉLIMAR","AVIGNON"]).stops,["LYON","VIENNE","VALENCE","MONTÉLIMAR","AVIGNON"]);
assert.throws(()=>A.mergeStops(["A","B","C"],["A","C","B"]));
assert.equal(A.mergeStops(["A","B","D"],["A","C","D"]).ambiguous,true);
assert.deepEqual(A.mergePair({first:["A","B"],second:["B","A"]},{first:["B","C"],second:["C","B"]}).first,["A","B","C"]);
assert.deepEqual(A.mergePair({first:["A","C"],second:["C","A"]},{first:["C","B","A"],second:["A","B","C"]}).first,["A","B","C"]);
assert.deepEqual(A.designations({origin:"LYON",stage:"SAINT-ÉTIENNE",terminus:"ROANNE"}),{title:"LYON ↔ SAINT-ÉTIENNE ↔ ROANNE",title1:"LYON → SAINT-ÉTIENNE → ROANNE",title2:"ROANNE → SAINT-ÉTIENNE → LYON"});
const rr=V.snapshotRows(snap);assert.ok(rr.some(r=>r[2]==="L5601"&&r[3]==="AAAAA"));console.log("Fusion par superposition, raccordement, inversion, conflit et numérotation : OK.");

const root={id:"sf",family:"SF",perimeterCode:"51100",code:"51101",call:"SFVRH",name:"SERVICES FERROVIAIRES DE LA VALLÉE DU RHÔNE",parentId:"",variants:["51101","51102"],state:"brouillon"};
const sr=(code,tripId)=>({id:"sr"+code,family:"SR",perimeterCode:"51100",code,call:"SRVRH",name:"PARCOURS",parentId:"sf",slots:[{letter:"D",category:"normal",tripId}],state:"brouillon"});
const trips={t1:{id:"t1",perimeterCode:"51100",validated:true,origin:"LYON",stage:"VALENCE",terminus:"AVIGNON",first:["LYON","VALENCE","AVIGNON"],second:["AVIGNON","VALENCE","LYON"]},t2:{id:"t2",perimeterCode:"51100",validated:true,origin:"LYON",stage:"LOZANNE",terminus:"ROANNE",first:["LYON","LOZANNE","ROANNE"],second:["ROANNE","LOZANNE","LYON"]}};
const stops={LYON:"LYNPE",VALENCE:"VLCEX",AVIGNON:"AVGEX",LOZANNE:"LOZEX",ROANNE:"RONNE"};
const group=V.buildSnapshot("51100",[root,sr("51101","t1"),sr("51102","t2")],root,id=>trips[id],n=>({name:n,call:stops[n]}),{perimeter:"PGLYN",publicRef:"x",adminRef:"y"});
const rows=V.snapshotRows(group);
assert.equal(rows.filter(r=>r[2]==="D5100").length,1);
assert.deepEqual(rows.find(r=>r[1]==="51102"&&r[2]==="D5550"),["51100","51102","D5550","SFVRH","LYON ↔ LOZANNE ↔ ROANNE"]);
assert.deepEqual(rows.find(r=>r[1]==="51102"&&r[2]==="D5651"),["51100","51102","D5651","RONNE","ROANNE"]);
assert.equal(rows.find(r=>r[1]==="51101"&&r[2]==="D5600")[4],"LYON → VALENCE → AVIGNON");
console.log("Plusieurs trajets fondateurs d’un SF et ordres hérités : OK.");

assert.equal(Object.keys(plan).filter(k=>/^00981-0009[1-4]-/.test(k)).length,228);for(const [k,v] of Object.entries(plan).filter(([k])=>/^00981-0009[1-4]-/.test(k))){assert.equal(plan[k.replace(/^00981-0009[1-4]-/,"00981-")].entity,v.entity);assert.equal(v.stage,k.split("-")[1]);}console.log("228 pages de construction et rattachements : OK.");

const oldTrip=(id,first,props={})=>({id,perimeterCode:"51100",first,second:[...first].reverse(),...props});
const src1=oldTrip("s1",["A","B"]),src2=oldTrip("s2",["B","C"]),unrelated=oldTrip("s3",["A","D"]);
const combined=oldTrip("m1",["A","B","C"],{atelier:true,sources:["s1","s2"]});
assert.deepEqual([...A.replacedTrips([src1,src2,unrelated,combined],"51100").keys()],["s1","s2"]);
const nextTrip=oldTrip("m2",["A","B","C"],{atelier:true,replaces:["m1"],sources:["m1"]});
assert.deepEqual([...A.replacedTrips([src1,src2,unrelated,combined,nextTrip],"51100").keys()],["s1","s2","m1"]);
const copy=oldTrip("copy",["A","B"],{atelier:true,replaces:[],sources:["s1"]});
assert.equal(A.replacedTrips([src1,copy],"51100").size,0);
assert.equal(A.replacedTrips([src1,src2,{...combined,first:["A","C"],second:["C","A"]}],"51100").size,0);
assert.equal(A.replacedTrips([src1,src2,combined],"51200").size,0);
console.log("Fusion enregistrée : sources conservées et liste active actualisée.");

assert.equal(A.isFusion(combined),true);assert.equal(A.isFusion({...combined,fusionCancelled:true}),false);assert.equal(A.replacedTrips([src1,src2,{...combined,fusionCancelled:true}],"51100").size,0);
