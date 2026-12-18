import assert from "node:assert/strict";
import {createHash} from "node:crypto";
import {blankRows,codesFor,order,pairImports,fusion,stopMap,familyRows} from "../50000-atelier-v3.mjs";
const rows=[...blankRows("51100","PGLYN")];assert.equal(rows.length,168224);
// Colonnes 1 à 5 du document Lyon corrigé, après normalisation de deux tabulations manquantes.
assert.equal(createHash("sha256").update(rows.map(r=>r.slice(0,5).join("|")+"\n").join("")).digest("hex"),"8b5195586d212b46ad2642c12804b51fe745c5cd469286e29ef900336774c0b7");
assert.deepEqual(rows[0],["51100","51101","D5100","PGLYN","SFXXX","SERVICES FERROVIAIRES NON ATTRIBUÉS"]);
assert.equal(rows[104][4],"SWXXX");assert.equal(order("54121","D",2,49),"D5999");
assert.deepEqual(codesFor("51135","SN"),["51191","51192","51193","51194"]);
assert.equal([...blankRows("52120","PLCHY")].length,132176);
const stops=stopMap([{name:"A",call:"AAAAA"},{name:"B",call:"BBBBB"},{name:"C",call:"CCCCC"}]);
const t={origin:"A",stage:"",terminus:"B",first:["A","B"],second:["B","A"]};
const block={stage:6,trip:t},blocks=new Map([["a",block],["b",block]]);
const g={id:"g",call:"SFABC",name:"SERVICES FERROVIAIRES TEST",members:["a","b"],founderCode:"51102",slots:[{code:"51102",family:"SR",letter:"D",category:"normal",call:"SRABC",blockId:"a"},{code:"51152",family:"SD",letter:"D",category:"normal",call:"SDABC",blockId:"b"}]};
const built=familyRows("51100","PGLYN",g,[g],blocks,stops);
assert.equal(built.filter(r=>r[2]==="D5100").length,1);
assert.ok(built.filter(r=>r[1]==="51152").every(r=>r[0]==="51102"));
assert.ok(built.some(r=>r.join("|")==="51102|51152|D5601|SDABC|AAAAA|A"));
assert.throws(()=>familyRows("51100","PGLYN",{...g,founderCode:"51152"},[],blocks,stops));
assert.throws(()=>familyRows("51100","PGLYN",{...g,slots:[g.slots[0],{...g.slots[1],code:"51156",family:"SN",call:"SNABC"}]},[],blocks,stops));
const n={...g,founderCode:"51156",slots:[{...g.slots[0],code:"51156",family:"SN",call:"SNABC"},{...g.slots[1],code:"51157",family:"SN",call:"SNDEF"}]};assert.ok(familyRows("51100","PGLYN",n,[],blocks,stops).some(r=>r[0]==="51156"&&r[1]==="51157"));
const pairs=pairImports([{origin:"A",destination:"B",routeId:"r",signature:"1",stops:["A","B"]},{origin:"B",destination:"A",routeId:"r",signature:"2",stops:["B","A"]}]);assert.equal(pairs.length,1);assert.equal(pairs[0].reverseProposed,false);
assert.deepEqual(fusion([{...t,terminus:"C",first:["A","C"],second:["C","A"]},{...t,terminus:"C",first:["A","B","C"],second:["C","B","A"]}]).first,["A","B","C"]);
console.log("Codification, rattachements, SN, SW, imports et fusion : OK");

const {checkTrip,cleanTrip,recoverStage}=await import("../50000-atelier-v3.mjs");
const missing=cleanTrip({origin:"LYON",stage:"",terminus:"BELLEGARDE",first:["LYON-PART-DIEU","AMBÉRIEU-EN-BUGEY","TENAY-HAUTEVILLE","BELLEGARDE"],second:["BELLEGARDE","TENAY-HAUTEVILLE","AMBÉRIEU-EN-BUGEY","LYON-PART-DIEU"]});
assert.throws(()=>checkTrip(missing),/ÉTAPE À RENSEIGNER/);
const restored=recoverStage(missing,{stage:"TENAY-HAUTEVILLE"});assert.equal(restored.proposed,true);assert.equal(restored.trip.title,"LYON ↔ TENAY-HAUTEVILLE ↔ BELLEGARDE");assert.equal(restored.trip.title2,"BELLEGARDE → TENAY-HAUTEVILLE → LYON");assert.equal(checkTrip(restored.trip),true);assert.equal(recoverStage({...missing,stage:"AMBÉRIEU-EN-BUGEY"},{stage:"TENAY-HAUTEVILLE"}).proposed,false);assert.equal(checkTrip(t),true);

const viaTrip=cleanTrip({...t,via:"  culOz "});assert.equal(viaTrip.via,"CULOZ");assert.equal(viaTrip.title,"A ↔ B (VIA CULOZ)");assert.equal(viaTrip.title1,"A → B (VIA CULOZ)");assert.equal(viaTrip.title2,"B → A (VIA CULOZ)");assert.deepEqual(viaTrip.first,t.first);assert.equal(cleanTrip(t).title,"A ↔ B");assert.equal(fusion([t,viaTrip]).via,"CULOZ");assert.equal(fusion([viaTrip,{...viaTrip,via:"AUTRE"}]).viaConflict,true);
const viaBlocks=new Map(blocks);viaBlocks.set("a",{stage:6,trip:viaTrip});const viaRows=familyRows("51100","PGLYN",g,[g],viaBlocks,stops);assert.ok(viaRows.some(r=>r[2]==="D5550"&&r[5]==="A ↔ B (VIA CULOZ)"));assert.ok(viaRows.some(r=>r[2]==="D5650"&&r[5].includes("B → A (VIA CULOZ)")));

const noted=cleanTrip({...t,via:"VIA CULOZ",comment:"  Omnibus  "});assert.equal(noted.comment,"Omnibus");assert.equal(noted.via,"CULOZ");assert.equal(noted.title,"A ↔ B (VIA CULOZ)");assert.equal(fusion([noted,{...noted,comment:"Semi-direct"}]).comment,"Omnibus / Semi-direct");assert.equal(fusion([noted,{...noted,comment:"omnibus"}]).comment,"omnibus");const privateBlocks=new Map(blocks);privateBlocks.set("a",{stage:6,trip:noted});const {makeSnapshot}=await import("../50000-atelier-v3.mjs");assert.ok(!JSON.stringify(makeSnapshot("51100","PGLYN",g,[g],privateBlocks,stops,{})).includes("Omnibus"));

const {duplicateBlock}=await import("../50000-atelier-v3.mjs");
const original={id:"source",sourceKind:"fusion",perimeterCode:"51100",stage:6,trip:noted,groupId:"g",consumedBy:"old",sourceIds:["a","b"],signatures:["sig"],reverseProposed:true};
const originalJSON=JSON.stringify(original),copy=duplicateBlock(original,"copie-test","51100");
assert.equal(copy.id,"copie-test");assert.equal(copy.stage,3);assert.equal(copy.copiedFrom,original.id);assert.equal(copy.perimeterCode,"51100");assert.deepEqual(copy.trip,noted);assert.equal(copy.reverseProposed,true);assert.deepEqual(copy.sourceIds,[]);assert.equal(copy.groupId,undefined);assert.equal(copy.consumedBy,undefined);assert.equal(copy.signatures,undefined);
copy.trip.first.push("C");copy.trip.comment="Autre";assert.equal(JSON.stringify(original),originalJSON);
assert.throws(()=>duplicateBlock(original,original.id,"51100"));

const {trashBlock,restoreBlock}=await import("../50000-atelier-v3.mjs");
const independent={id:"test-trash",perimeterCode:"51100",stage:4,trip:noted,sourceIds:[]};
const deleted=trashBlock(independent,[],"2026-12-08T16:00:00.000Z");
assert.equal(deleted.trashedAt,"2026-12-08T16:00:00.000Z");assert.equal(independent.trashedAt,undefined);assert.deepEqual(restoreBlock(deleted),independent);
assert.throws(()=>trashBlock(deleted,[],"date"));assert.throws(()=>restoreBlock(independent));
assert.throws(()=>trashBlock({...independent,consumedBy:"fusion"},[],"date"));
assert.throws(()=>trashBlock({...independent,groupId:"g"},[],"date"));
assert.throws(()=>trashBlock(independent,[{members:[independent.id]}],"date"));


 // Les deux directions du service normal précèdent ses déclinaisons, puis
 // la lettre suivante. Le document vierge de référence reste inchangé.
for(const family of ["SR","SD","ST","SS","SN"]){
 const code=codesFor("51100",family)[0],first=family==="ST"?"L":family==="SS"?"Q":"D",next=family==="ST"?"M":family==="SS"?"R":"E";
 const categories=["normal","SE","SW","SX","SY","SZ"];
 const assignments=categories.map(category=>({code,family,letter:first,category,call:(category==="normal"?family:category)+"ABC",blockId:"a"})).concat({code,family,letter:next,category:"normal",call:family+"ABC",blockId:"b"});
 const group={...g,founderCode:code,slots:assignments};
 const result=familyRows("51100","PGLYN",group,[group],blocks,stops,false);
 const expected=assignments.flatMap(s=>[1,2].flatMap(direction=>[[order(code,s.letter,direction),s.call],[order(code,s.letter,direction,1),direction===1?"AAAAA":"BBBBB"],[order(code,s.letter,direction,2),direction===1?"BBBBB":"AAAAA"]]));
 assert.deepEqual(result.slice(4).map(r=>[r[2],r[4]]),expected,family+" : ordre et arrêts des déclinaisons");
}
