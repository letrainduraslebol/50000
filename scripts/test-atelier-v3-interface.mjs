import assert from "node:assert/strict";
import fs from "node:fs/promises";
import http from "node:http";
import path from "node:path";
import {fileURLToPath} from "node:url";
import {chromium} from "playwright";
import {displayed,validateStops,move,orderBlocks} from "../50000-travail.mjs";
import {E} from "../50000-00003.js";
import {validateRegistry,publicationSnapshot,stopOrder} from "../50000-codification.mjs";
const root=fileURLToPath(new URL("..",import.meta.url));
const {blocks}=JSON.parse(await fs.readFile(path.join(root,"50000-00002.json"),"utf8"));
const geo=JSON.parse((await fs.readFile(path.join(root,"50000-00001.js"),"utf8")).match(/window\.GEO50000\s*=\s*(\[[\s\S]*?\]);/)[1]);
assert.equal(E.stopName("Ambérieu"),"AMBÉRIEU-EN-BUGEY");assert.deepEqual(E.stopSequence(["Ambérieu","AMBÉRIEU-EN-BUGEY (AMBÉRIEU)","Lyon"]),["AMBÉRIEU-EN-BUGEY","LYON"]);assert.deepEqual(E.stopReference([{name:"Ambérieu",call:"AMBRU"},{name:"Ambérieu-en-Bugey",call:"AMBBU"},{name:"Lyon",call:"LYONX"}]),[{name:"AMBÉRIEU-EN-BUGEY",call:"AMBBU"},{name:"LYON",call:"LYONX"}]);
assert.equal(blocks.length,1099);assert.equal(new Set(blocks.map(b=>b.id)).size,1099);
for(const b of blocks){const x=displayed(b);validateStops(x.first,x.second);}
assert.equal(displayed(blocks[0]).title,"BEAUVAIS — GRANDVILLIERS — ABANCOURT");
assert.deepEqual(move(["a","b","c"],0,2),["b","c","a"]);
assert.deepEqual(orderBlocks(["a","b","c"],["c","a","c","x"]),["c","a","b"]);
assert.equal(stopOrder("51101","E",1,1),"E5601");assert.equal(stopOrder("54101","H",2,49),"H5999");
const mime={".html":"text/html; charset=utf-8",".js":"text/javascript; charset=utf-8",".mjs":"text/javascript; charset=utf-8",".css":"text/css; charset=utf-8",".json":"application/json"};
const server=http.createServer(async(req,res)=>{try{let rel=decodeURIComponent(new URL(req.url,"http://127.0.0.1").pathname).replace(/^\/+/,"");if(!rel)rel="index.html";if(!path.extname(rel))rel+=".html";const file=path.resolve(root,rel);if(!file.startsWith(root))throw Error("Path");const data=await fs.readFile(file);res.writeHead(200,{"Content-Type":mime[path.extname(file)]||"text/plain"});res.end(data);}catch{res.writeHead(404);res.end("Not found");}});
await new Promise(r=>server.listen(0,"127.0.0.1",r));
const origin="http://127.0.0.1:"+server.address().port,browser=await chromium.launch({headless:true});
const mockApp='export const initializeApp=c=>c;';
const mockAuth='export const getAuth=()=>({currentUser:{uid:"jRBgNwyjApYB6MW6SO0bjMdtXAI3",getIdToken:async()=>"mock-admin-token"}});export class GoogleAuthProvider{setCustomParameters(){}};export const onAuthStateChanged=(a,cb)=>queueMicrotask(()=>cb(a.currentUser));export const signInWithPopup=async()=>{};export const signOut=async()=>{};';
const mockFirestore=String.raw`
export const getFirestore=()=>({});
export const collection=(db,name)=>({name});
export const where=(field,op,value)=>({field,value});
export const query=(c,w)=>({...c,w});
export const doc=(db,name,id)=>({name,id});
const denied=()=>Object.assign(Error("mock permission"),{code:"permission-denied"});
const data=()=>JSON.parse(localStorage.getItem("mock-firestore")||JSON.stringify(window.__fixture));
const save=d=>localStorage.setItem("mock-firestore",JSON.stringify(d));
const snap=(id,value)=>({id,exists:()=>value!==undefined,data:()=>value});
export const getDocsFromServer=async q=>{if(q.name!=="affectations"&&!window.__cloud)throw denied();return {docs:Object.entries(data()[q.name]||{}).filter(([id,v])=>!q.w||v[q.w.field]===q.w.value).map(([id,v])=>snap(id,v)),metadata:{fromCache:false,hasPendingWrites:false}};};
export const getDocFromServer=async r=>{if(r.name!=="affectations"&&!window.__cloud)throw denied();return snap(r.id,data()[r.name]?.[r.id]);};
export const serverTimestamp=()=>new Date().toISOString();
export const runTransaction=async(db,fn)=>{const d=data();const tx={get:async r=>snap(r.id,d[r.name]?.[r.id]),set:(r,v)=>{d[r.name]??={};d[r.name][r.id]=v;},update:(r,v)=>{d[r.name]??={};d[r.name][r.id]={...d[r.name][r.id],...v};},delete:r=>delete d[r.name]?.[r.id]};const result=await fn(tx);save(d);return result;};
export const setDoc=async(r,v)=>{const d=data();d[r.name]??={};d[r.name][r.id]=v;save(d);};
`;
const fixture={affectations:Object.fromEntries(blocks.slice(0,3).map(b=>[b.id,{perimeterCode:"54135"}])),tri50000:{},modeles50000:{},settings50000:{arrets:{entries:[{name:"A",call:"AAAAA"},{name:"B",call:"BBBBB"}]}},imports50000:{},travail50000:{}};
const errors=[];
let publicFixture=[];
function enc(v){if(v===null)return {nullValue:null};if(typeof v==="string")return {stringValue:v};if(typeof v==="boolean")return {booleanValue:v};if(typeof v==="number")return Number.isInteger(v)?{integerValue:String(v)}:{doubleValue:v};if(Array.isArray(v))return {arrayValue:{values:v.map(enc)}};return {mapValue:{fields:Object.fromEntries(Object.entries(v).map(([k,x])=>[k,enc(x)]))}};}
async function setup(cloud,shared=false){const context=await browser.newContext();if(!shared){const engine=await fs.readFile(path.join(root,"50000-00002.js"),"utf8"),marker="const githubMode=admin&&!lyonLocal&&sharedPhase;";assert.equal(engine.split(marker).length,2);await context.route(/\/50000-00002\.js\?v=/,route=>route.fulfill({body:engine.replace(marker,"const githubMode=false;"),contentType:"text/javascript"}));}await context.addInitScript(({fixture,cloud})=>{window.__fixture=fixture;window.__cloud=cloud;},{fixture,cloud});await context.route("https://**/*",route=>{const url=route.request().url();if(url.includes("/firebase-app.js"))return route.fulfill({body:mockApp,contentType:"text/javascript",headers:{"Access-Control-Allow-Origin":"*"}});if(url.includes("/firebase-auth.js"))return route.fulfill({body:mockAuth,contentType:"text/javascript",headers:{"Access-Control-Allow-Origin":"*"}});if(url.includes("/firebase-firestore.js"))return route.fulfill({body:mockFirestore,contentType:"text/javascript",headers:{"Access-Control-Allow-Origin":"*"}});if(url.includes("firestore.googleapis.com"))return route.fulfill({body:JSON.stringify({documents:publicFixture.map(s=>({fields:enc(s).mapValue.fields}))}),contentType:"application/json",headers:{"Access-Control-Allow-Origin":"*"}});return route.abort();});const page=await context.newPage();page.on("pageerror",e=>errors.push(String(e)));page.on("dialog",d=>d.accept());return {context,page};}

try{
 const perim="-54100-54135-PLBVS",githubCodes=geo.filter(e=>["perimetre","local"].includes(e.cls)).map(e=>e.v[1]);
 let data={format:"50000-atelier-local-v2",records:[],source:{records:[],localRecords:[]},full:{affectations:blocks.map((b,i)=>({id:b.id,data:{perimeterCode:githubCodes[i%githubCodes.length]}})),tri:[]},arrets:{entries:[{name:"A",call:"AAAAA"},{name:"B",call:"BBBBB"},{name:"C",call:"CCCCC"}]}};
 let version=1;const sha=()=>version.toString(16).padStart(40,"0");
 const mock=async route=>{const req=route.request(),headers={"Access-Control-Allow-Origin":origin,"Access-Control-Allow-Methods":"GET, POST, OPTIONS","Access-Control-Allow-Headers":"Authorization, Content-Type, If-Match","Access-Control-Expose-Headers":"ETag","ETag":'"'+sha()+'"',"Content-Type":"application/json"};if(req.method()==="OPTIONS")return route.fulfill({status:204,headers});if(req.headers().authorization!=="Bearer mock-admin-token")return route.fulfill({status:401,headers,body:"{}"});if(req.method()==="GET")return route.fulfill({status:200,headers,body:JSON.stringify(data)});if(req.headers()["if-match"]!==headers.ETag)return route.fulfill({status:409,headers,body:'{"erreur":"Version modifiée"}'});const changes=req.postDataJSON().changes,rs=new Map(data.records.map(r=>[r.id,r]));for(const r of changes){assert.equal(r.revision,(rs.get(r.id)?.revision||0)+1);rs.set(r.id,{...r,updatedAt:new Date().toISOString()});}data={...data,records:[...rs.values()]};version++;return route.fulfill({status:200,headers,body:JSON.stringify({ok:true,sha:sha()})});};
 const {page,context}=await setup(true,true);page.setDefaultTimeout(20000);
 await context.route("https://50000-90050.twilight-rain-6b3d.workers.dev/90050-00001",mock);
 const success=()=>page.waitForFunction(()=>document.querySelector("#a3-status")?.textContent.includes("Enregistré et relu dans GitHub"));
 const reveal=async selector=>{await page.locator(selector).evaluate(el=>{for(let p=el.parentElement;p;p=p.parentElement)if(p.tagName==="DETAILS")p.open=true;});};

 // Reproduction du modèle Word : 14 tableaux, couleurs et dimensions exactes.
 await page.goto(origin+"/00554");
 const doc=await page.locator("#ref-services").evaluate(host=>{
  const style=sel=>{const el=host.querySelector(sel),s=getComputedStyle(el);return [s.color,s.backgroundColor,s.fontSize,parseFloat(s.height),s.borderTopWidth,s.borderRightWidth]};
  return {tables:host.querySelectorAll(".doc-table").length,rows:host.querySelectorAll("[data-notion]").length,rm:style(".row-rm"),sg:style(".row-sg"),sc:style(".row-sc"),pl:style(".row-pl"),header:style("thead th"),border:getComputedStyle(host.querySelector(".doc-table")).borderTopWidth,inner:getComputedStyle(host.querySelector(".row-pl td")).borderRightWidth};
 });
 assert.equal(doc.tables,14);assert.equal(doc.rows,79);assert.equal(doc.rm[0],"rgb(255, 205, 60)");assert.equal(doc.sg[0],doc.rm[0]);assert.equal(doc.sc[0],"rgb(255, 255, 255)");assert.equal(doc.sc[1],"rgb(0, 43, 89)");assert.equal(doc.header[1],"rgb(255, 205, 60)");assert.equal(doc.pl[0],"rgb(0, 43, 89)");assert.equal(doc.rm[2],doc.pl[2]);assert.equal(doc.border,"2px");assert.equal(doc.inner,"0px");
 await page.locator("#ref-search").fill("PLSET");assert.equal(await page.locator("[data-notion]:visible").count(),1);
 
 // Contraste des cadres communs : ne pas se limiter au classement final.
 await page.goto(origin+"/00980");await page.locator(".a3-home a").first().waitFor();
 const frame=await page.locator("#app").evaluate(n=>({width:parseFloat(getComputedStyle(n).borderTopWidth),color:getComputedStyle(n).borderTopColor}));
 assert.ok(frame.width>=2);assert.equal(frame.color,"rgb(0, 43, 89)");
 await page.goto(origin+"/00980");await page.locator(".a3-home a").first().waitFor();assert.equal(await page.locator(".a3-home a").count(),4);await page.locator("#a3-github-check").click();await page.getByText("GITHUB CONNECTÉ",{exact:false}).waitFor();await page.locator("#github-mode-switch").click();await page.waitForURL("**/00983");assert.equal(data.records.length,0);
 await page.goto(origin+"/00983");await page.locator("[data-perim] a").first().waitFor();
 assert.equal(await page.locator("[data-perim] a").count(),57);assert.equal(await page.locator("[data-sector]").count(),19);assert.equal(await page.locator("[data-region]").count(),3);assert.equal(await page.locator(".a3-territory-doc .doc-table").count(),14);
 assert.deepEqual(await page.locator("[data-region]").evaluateAll(nodes=>nodes.map(n=>n.querySelectorAll("[data-perim]").length)),[21,21,15]);assert.match(await page.locator("#a3-region-53000 .row-rm").innerText(),/RMNGE/);
 assert.equal(await page.locator('a[href="/00983-51100-51120-PLGBL"]').innerText(),"PÉRIMÈTRE LOCAL DE GRENOBLE");
 const picker=await page.locator(".a3-territory-doc").evaluate(host=>({sc:getComputedStyle(host.querySelector(".row-sc")).color,border:getComputedStyle(host.querySelector(".doc-table")).borderTopWidth,rows:host.querySelectorAll("tbody tr").length,columns:host.querySelector("thead tr").cells.length}));assert.deepEqual(picker,{sc:"rgb(255, 255, 255)",border:"2px",rows:79,columns:5});
 await page.locator("#a3-perim-search").fill("51100 51120 PLGBL");assert.equal(await page.locator("[data-perim]:visible").count(),1);assert.equal(await page.locator("[data-sector]:visible").count(),1);
 await page.locator("#a3-perim-search").fill("SCTSL");assert.equal(await page.locator("[data-perim]:visible").count(),3);await page.locator("#a3-perim-search").fill("RMNGE");assert.equal(await page.locator("[data-perim]:visible").count(),15);await page.locator("#a3-perim-search").fill("");assert.equal(await page.locator("[data-perim]:visible").count(),57);
 await page.goto(origin+"/00981");await page.locator("#a3-import-analyze").waitFor();
 const hdr=["ID ROUTE","NOM ROUTE","ORIGINE","TERMINUS",...Array.from({length:48},(_,i)=>"ST"+String(i+1).padStart(3,"0"))].join(";");
 const csv=hdr+"\nroute-test;NOUVEAU;A;B;A;B\nroute-test;NOUVEAU;B;A;B;A\n";
 await page.locator("#csv").setInputFiles({name:"test.csv",mimeType:"text/csv",buffer:Buffer.from(csv)});
 await page.locator("#a3-import-analyze").click();await page.locator("#a3-import-save").click();await page.waitForURL("**/00982");
 await reveal("#a3-target");await page.locator("#a3-target").selectOption("54135");await page.locator("#a3-assign").click();await success();
 const imported=data.records.find(r=>r.recordKind==="atelier3-bloc");assert.equal(imported.block.stage,3);assert.equal(imported.block.perimeterCode,"54135");assert.deepEqual(imported.block.trip.second,["B","A"]);
 await page.goto(origin+"/00983"+perim);await page.locator("#a3-block-select").selectOption(imported.blockId);assert.equal(await page.locator(".a3-phase-group").count(),3);assert.equal(await page.locator('[data-stage="3"]').getAttribute("aria-current"),"step");
 assert.equal(await page.locator('[data-direction="first"] .a3-stop input').count(),2);assert.equal(await page.locator('[data-direction="second"] .a3-stop input').count(),2);
 const directionValues=k=>page.locator('[data-direction="'+k+'"] .a3-stop input').evaluateAll(nodes=>nodes.map(n=>n.value));
 const firstDirection=page.locator('[data-direction="first"]'),position=firstDirection.locator(".a3-insert-position");
 await position.fill("1");await firstDirection.locator('[data-stop-action="add"]').click();await firstDirection.locator(".a3-stop input").first().fill("C");assert.deepEqual(await directionValues("first"),["C","A","B"]);assert.deepEqual(await directionValues("second"),["B","A"]);assert.equal(await position.getAttribute("max"),"4");
 await firstDirection.locator('.a3-stop [data-stop-action="delete"]').first().click();assert.deepEqual(await directionValues("first"),["A","B"]);
 await position.fill("2");await firstDirection.locator('[data-stop-action="add"]').click();await firstDirection.locator(".a3-stop input").nth(1).fill("C");assert.deepEqual(await directionValues("first"),["A","C","B"]);
 await firstDirection.locator('.a3-stop [data-stop-action="delete"]').nth(1).click();assert.deepEqual(await directionValues("first"),["A","B"]);
 await position.fill("9");await firstDirection.locator('[data-stop-action="add"]').click();assert.deepEqual(await directionValues("first"),["A","B"]);await position.fill("");
 const titlesBefore=await page.locator("#a3-title").innerText(),originBefore=await page.locator("#a3-origin").inputValue(),termBefore=await page.locator("#a3-terminus").inputValue();
 await page.locator('[data-direction="first"] [data-stop-action="reverse"]').click();assert.deepEqual(await directionValues("first"),["B","A"]);assert.deepEqual(await directionValues("second"),["B","A"]);
 await page.locator('[data-direction="first"] [data-stop-action="reverse"]').click();
 await page.locator('[data-stop-action="swap"]').click();assert.deepEqual(await directionValues("first"),["B","A"]);assert.deepEqual(await directionValues("second"),["A","B"]);
 await page.locator('[data-stop-action="reverse-both"]').click();assert.deepEqual(await directionValues("first"),["A","B"]);assert.deepEqual(await directionValues("second"),["B","A"]);
 assert.equal(await page.locator("#a3-title").innerText(),titlesBefore);assert.equal(await page.locator("#a3-origin").inputValue(),originBefore);assert.equal(await page.locator("#a3-terminus").inputValue(),termBefore);
 assert.equal(await page.locator('[data-direction="first"] .a3-stop input').first().getAttribute("aria-label"),"Arrêt 1");
 await page.locator("#a3-via").fill("CULOZ");assert.match(await page.locator("#a3-title").innerText(),/\(VIA CULOZ\)/);assert.match(await page.locator("#a3-dir-second").innerText(),/\(VIA CULOZ\)/);await page.locator('[data-stop-action="swap-trip"]').click();assert.equal(await page.locator("#a3-via").inputValue(),"CULOZ");await page.locator('[data-stop-action="swap-trip"]').click();await page.locator("#a3-via").fill("");assert.equal(await page.locator("#a3-title").innerText(),titlesBefore);
 const stageBefore=await page.locator("#a3-trip-stage").inputValue();
 await page.locator('[data-stop-action="swap-title"]').click();assert.equal(await page.locator("#a3-origin").inputValue(),termBefore);assert.equal(await page.locator("#a3-terminus").inputValue(),originBefore);assert.deepEqual(await directionValues("first"),["A","B"]);assert.deepEqual(await directionValues("second"),["B","A"]);assert.match(await page.locator("#a3-dir-first").innerText(),/B → A/);
 await page.locator('[data-stop-action="swap-title"]').click();assert.equal(await page.locator("#a3-title").innerText(),titlesBefore);
 await page.locator('[data-stop-action="swap-trip"]').click();assert.equal(await page.locator("#a3-origin").inputValue(),termBefore);assert.equal(await page.locator("#a3-terminus").inputValue(),originBefore);assert.equal(await page.locator("#a3-trip-stage").inputValue(),stageBefore);assert.deepEqual(await directionValues("first"),["B","A"]);assert.deepEqual(await directionValues("second"),["A","B"]);
 await page.locator('[data-stop-action="swap-trip"]').click();assert.equal(await page.locator("#a3-title").innerText(),titlesBefore);assert.deepEqual(await directionValues("first"),["A","B"]);assert.deepEqual(await directionValues("second"),["B","A"]);

 await page.locator("#a3-comment").fill("Omnibus privé");await page.locator("#a3-validate").click();await success();assert.equal(data.records.find(r=>r.id===imported.id).block.stage,4);assert.equal(data.records.find(r=>r.id===imported.id).block.trip.comment,"Omnibus privé");
 await page.locator('[data-stage="4"]').click();await page.locator('[data-select-block="'+imported.blockId+'"]').check();
 assert.match(await page.locator('[data-select-block="'+imported.blockId+'"]').locator("..").innerText(),/Omnibus privé/);
 await page.locator("#a3-fusion-filter").fill("Omnibus privé");assert.equal(await page.locator("[data-select-block]").count(),1);await page.locator("#a3-fusion-filter").fill("");
 const savedTrip=JSON.stringify(data.records.find(r=>r.id===imported.id).block.trip);
 const savedOriginal=JSON.stringify(data.records.find(r=>r.id===imported.id));
 await reveal("#a3-fusion-duplicate");await page.locator("#a3-fusion-duplicate").click();await success();
 const copy=data.records.find(r=>r.recordKind==="atelier3-bloc"&&r.block.copiedFrom===imported.blockId);
 assert.ok(copy);assert.equal(copy.block.stage,3);assert.equal(copy.block.perimeterCode,"54135");assert.equal(JSON.stringify(copy.block.trip),savedTrip);assert.equal(JSON.stringify(data.records.find(r=>r.id===imported.id)),savedOriginal);
 assert.equal(await page.locator("#a3-block-select").inputValue(),copy.blockId);assert.equal(await page.locator("#a3-comment").inputValue(),"Omnibus privé");
 await page.locator("#a3-comment").fill("Copie modifiée");await page.locator("#a3-save").click();await success();assert.equal(data.records.find(r=>r.id===copy.id).block.trip.comment,"Copie modifiée");assert.equal(JSON.stringify(data.records.find(r=>r.id===imported.id)),savedOriginal);
 const savedCopy=JSON.stringify(data.records.find(r=>r.id===copy.id).block);
 await reveal("#a3-trash");await page.locator("#a3-trash").click();await success();
 assert.ok(data.records.find(r=>r.id===copy.id).block.trashedAt);
 assert.equal(await page.locator('#a3-block-select option[value="'+copy.blockId+'"]').count(),0);
 await page.reload();await page.locator("#a3-trash-open").waitFor();await page.locator("#a3-trash-open").click();
 const trashItem=page.locator(".a3-trash-item").filter({hasText:"Copie modifiée"});await trashItem.locator("summary").click();
 await trashItem.locator("[data-restore-block]").click();await success();
 assert.equal(JSON.stringify(data.records.find(r=>r.id===copy.id).block),savedCopy);
 await page.locator('[data-stage="4"]').click();await page.locator('[data-select-block="'+imported.blockId+'"]').check();
 await reveal("#a3-fusion-trash");await page.locator("#a3-fusion-trash").click();await success();assert.ok(data.records.find(r=>r.id===imported.id).block.trashedAt);assert.equal(await page.locator('[data-select-block="'+imported.blockId+'"]').count(),0);
 await page.locator("#a3-trash-open").click();const trashOriginal=page.locator(".a3-trash-item").filter({hasText:"Omnibus privé"});await trashOriginal.locator("summary").click();await trashOriginal.locator("[data-restore-block]").click();await success();assert.equal(JSON.stringify(data.records.find(r=>r.id===imported.id).block.trip),savedTrip);assert.equal(data.records.find(r=>r.id===imported.id).block.stage,4);
 await page.locator('[data-stage="4"]').click();await page.locator('[data-select-block="'+imported.blockId+'"]').check();
 await reveal("#a3-fusion-back");await page.locator("#a3-fusion-back").click();await success();
 assert.equal(data.records.find(r=>r.id===imported.id).block.stage,3);
 assert.equal(JSON.stringify(data.records.find(r=>r.id===imported.id).block.trip),savedTrip);
 await page.locator('[data-stage="3"]').click();await page.locator("#a3-block-select").selectOption(imported.blockId);await page.locator("#a3-validate").click();await success();
 await page.locator('[data-stage="4"]').click();await page.locator('[data-select-block="'+imported.blockId+'"]').check();await reveal("#a3-fusion-target");await page.locator("#a3-fusion-target").selectOption("52120");await reveal("#a3-fusion-reassign");await page.locator("#a3-fusion-reassign").click();await success();
 assert.equal(data.records.find(r=>r.id===imported.id).block.perimeterCode,"52120");assert.equal(data.records.find(r=>r.id===imported.id).block.stage,3);assert.equal(JSON.stringify(data.records.find(r=>r.id===imported.id).block.trip),savedTrip);
 assert.equal(await page.locator('[data-select-block="'+imported.blockId+'"]').count(),0);
 await page.locator('#a3-status a[href="/00983-52100-52120-PLCHY"]').click();await page.waitForURL("**/00983-52100-52120-PLCHY");
 await page.locator("#a3-block-select").selectOption(imported.blockId);await reveal("#a3-target");await page.locator("#a3-target").selectOption("54135");await reveal("#a3-reassign");await page.locator("#a3-reassign").click();await success();
 await page.goto(origin+"/00983"+perim);await page.locator("#a3-block-select").selectOption(imported.blockId);await page.locator("#a3-validate").click();await success();
 await page.locator('[data-stage="4"]').click();await page.locator('[data-select-block="'+imported.blockId+'"]').check();await page.locator("#a3-keep").click();await success();
 await page.locator('[data-stage="5"]').click();await page.locator("#a3-validate").click();await success();
 await page.locator('[data-stage="6"]').click();await page.locator('[data-select-block="'+imported.blockId+'"]').check();await page.locator("#a3-group-new").click();await success();
 await page.locator('[data-stage="7"]').click();await page.locator("#a3-sf-call").fill("SFABC");await page.locator("#a3-sf-name").fill("SERVICES FERROVIAIRES TEST");await page.locator("#a3-sf-save").click();await success();
 await page.locator('[data-stage="8"]').click();
 const memberStyle=await page.locator(".a3-member-card").first().evaluate(n=>{const b=n.querySelector(".a3-member-status"),a=n.querySelector(".a3-member-actions [data-edit-member]");return {card:getComputedStyle(n).backgroundColor,text:getComputedStyle(n).color,status:getComputedStyle(b).backgroundColor,statusText:getComputedStyle(b).color,edit:getComputedStyle(a).backgroundColor,editText:getComputedStyle(a).color,borderWidth:getComputedStyle(n).borderTopWidth,borderColor:getComputedStyle(n).borderTopColor,heading:getComputedStyle(n.querySelector(".a3-member-heading")).backgroundColor,title:getComputedStyle(n.querySelector(".a3-member-title")).color};});
 assert.deepEqual(memberStyle,{card:"rgb(255, 255, 255)",text:"rgb(0, 43, 89)",status:"rgb(0, 43, 89)",statusText:"rgb(255, 205, 60)",edit:"rgb(0, 43, 89)",editText:"rgb(255, 205, 60)",borderWidth:"2px",borderColor:"rgb(0, 43, 89)",heading:"rgb(0, 43, 89)",title:"rgb(255, 205, 60)"});
 await page.locator('[data-assign-member="'+imported.blockId+'"]').click();assert.equal(await page.locator("#a3-trip").inputValue(),imported.blockId);await page.locator("#a3-family").selectOption("SN");await page.locator("#a3-code").selectOption("54191");await page.locator("#a3-call").fill("SNABC");await page.locator("#a3-slot-save").click();await success();
 // Un trajet affecté quitte immédiatement la liste des travaux restants.
 assert.equal(await page.locator('#a3-pending-members [data-member-id]').count(),0);
 assert.equal(await page.locator('#a3-assigned-members [data-member-id]').count(),1);
 assert.equal(await page.locator('#a3-assigned-members [data-member-id]:visible').count(),0);
 await page.locator('#a3-assigned-members summary').click();
 assert.equal(await page.locator('#a3-assigned-members [data-member-id]:visible').count(),1);
 await page.locator('#a3-assigned-members summary').click();
 await page.locator('[data-slot-edit="0"]').click();
 assert.equal(await page.locator('#a3-slot-editor:visible').count(),1);
 await page.locator('#a3-close-slot').click();
 await page.locator('[data-slot-remove="0"]').click();await success();
 assert.equal(await page.locator('#a3-pending-members [data-member-id]:visible').count(),1);
 await page.locator('[data-assign-member="'+imported.blockId+'"]').click();
 await page.locator("#a3-family").selectOption("SN");await page.locator("#a3-code").selectOption("54191");await page.locator("#a3-call").fill("SNABC");await page.locator("#a3-slot-save").click();await success();

 await page.locator("#a3-classify").click();await success();assert.match(await page.locator("#a3-final-table").innerText(),/D5901/);
 await page.locator("#a3-finalize").click();await success();
 const g=data.records.find(r=>r.recordKind==="atelier3-groupe");assert.equal(g.group.status,"final");assert.equal(g.group.final.rows[0][2],"A5000");assert.ok(g.group.final.rows.some(r=>r.join("|")==="54135|54191|D5901|SNABC|AAAAA|A"));
 assert.equal(page.url(),origin+"/00983"+perim);
 await page.locator("#a3-publish").click();await success();
 const intent=data.records.find(r=>r.recordKind==="publication-90050");assert.ok(intent);assert.equal(intent.snapshot.children[0].rowsFormat,"atelier3");assert.equal(intent.snapshot.children[0].nomenclatureRows[0][4],"SFABC");assert.ok(!JSON.stringify(intent.snapshot).includes("Omnibus privé"));
 publicFixture=[intent.snapshot];
 await page.goto(origin+"/00554"+perim+"?service="+encodeURIComponent(g.groupId));await page.getByText("AAAAA",{exact:true}).first().waitFor();assert.match(await page.locator("#ref-services").innerText(),/SNABC/);assert.match(await page.locator("#ref-services thead").first().innerText(),/RATTACHEMENT/);
 await page.goto(origin+"/00984");await page.getByText("SERVICES FERROVIAIRES TEST",{exact:false}).first().waitFor();
 await page.locator("[data-show]").click();assert.match(await page.locator("[data-rows]").innerText(),/SNABC/);
 // A new block and a fusion are saved without deleting the former sources.
 await page.goto(origin+"/00983"+perim);await page.locator("#a3-new").waitFor();
 async function create(t){await page.locator("#a3-new").click();await page.locator("#a3-origin").fill(t[0]);await page.locator("#a3-terminus").fill(t.at(-1));await page.locator("#a3-comment").fill(t.length>2?"Omnibus":"Direct");if(t.length>2){await page.locator("#a3-trip-stage").fill(t[1]);await page.locator("#a3-via").fill("CULOZ");}for(const [i,n] of t.entries()){if(i>=2)await page.locator('[data-direction="first"] [data-stop-action="add"]').click();await page.locator('[data-direction="first"] .a3-stop input').nth(i).fill(n);}for(const [i,n] of [...t].reverse().entries()){if(i>=2)await page.locator('[data-direction="second"] [data-stop-action="add"]').click();await page.locator('[data-direction="second"] .a3-stop input').nth(i).fill(n);}await page.locator("#a3-validate").click();await success();}
 await create(["A","C"]);await create(["A","B","C"]);
 const created=data.records.filter(r=>r.recordKind==="atelier3-bloc"&&r.block.sourceKind==="manuel");assert.equal(created.length,2);assert.equal(created.find(r=>r.block.trip.first.length===3).block.trip.title,"A ↔ B ↔ C (VIA CULOZ)");assert.equal(created.find(r=>r.block.trip.first.length===3).block.trip.title2,"C → B → A (VIA CULOZ)");assert.equal(created.find(r=>r.block.trip.first.length===3).block.trip.via,"CULOZ");
 await page.locator('[data-stage="4"]').click();for(const r of created)await page.locator('[data-select-block="'+r.blockId+'"]').check();
 await page.locator("#a3-merge").click();await page.locator("#a3-trip-stage").fill("B");await page.locator("#a3-merge-save").click();await success();
 const merged=data.records.find(r=>r.recordKind==="atelier3-bloc"&&r.block.sourceKind==="fusion");assert.deepEqual(merged.block.trip.first,["A","B","C"]);assert.ok(merged.block.trip.comment.includes("Direct")&&merged.block.trip.comment.includes("Omnibus"));assert.ok(created.every(r=>data.records.find(x=>x.id===r.id).block.consumedBy===merged.blockId));
 await page.locator('[data-stage="5"]').click();await page.locator("#a3-block-select").selectOption(merged.blockId);await reveal("#a3-cancel");await page.locator("#a3-cancel").click();await success();assert.equal(data.records.find(r=>r.id===merged.id).block.cancelled,true);assert.ok(created.every(r=>data.records.find(x=>x.id===r.id).block.stage===4&&!data.records.find(x=>x.id===r.id).block.consumedBy));
 await page.goto(origin+"/00984");await page.getByText("SERVICES FERROVIAIRES TEST",{exact:false}).first().waitFor();
 
 await page.locator("[data-edit]").click();await page.waitForURL("**/00983"+perim);await page.locator("#a3-add-slot").waitFor();
 assert.equal(data.records.find(r=>r.recordKind==="publication-90050").snapshot.name,"SERVICES FERROVIAIRES TEST");
 assert.deepEqual(errors,[]);await context.close();console.log("Importation, tri, examen, conservation, rassemblement, SF national, classement, finalisation, demande de publication et lecture publique : OK.");
}finally{await browser.close();await new Promise(r=>server.close(r));}
