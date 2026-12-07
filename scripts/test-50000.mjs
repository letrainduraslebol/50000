import assert from "node:assert/strict";
import fs from "node:fs/promises";
import http from "node:http";
import path from "node:path";
import {fileURLToPath} from "node:url";
import {chromium} from "playwright";
import {displayed,validateStops,move,orderBlocks} from "../50000-travail.mjs";
import {validateRegistry,publicationSnapshot,stopOrder} from "../50000-codification.mjs";
const root=fileURLToPath(new URL("..",import.meta.url));
const {blocks}=JSON.parse(await fs.readFile(path.join(root,"50000-00002.json"),"utf8"));
const geo=JSON.parse((await fs.readFile(path.join(root,"50000-00001.js"),"utf8")).match(/window\.GEO50000\s*=\s*(\[[\s\S]*?\]);/)[1]);
assert.equal(blocks.length,1099);assert.equal(new Set(blocks.map(b=>b.id)).size,1099);
for(const b of blocks){const x=displayed(b);validateStops(x.first,x.second);}
assert.equal(displayed(blocks[0]).title,"BEAUVAIS — GRANDVILLIERS — ABANCOURT");
assert.deepEqual(move(["a","b","c"],0,2),["b","c","a"]);
assert.deepEqual(orderBlocks(["a","b","c"],["c","a","c","x"]),["c","a","b"]);
assert.equal(stopOrder("51101","E",1,1),"E5601");assert.equal(stopOrder("54101","H",2,49),"H5999");
const sf={id:"test-sf",family:"SF",perimeterCode:"51100",code:"51101",call:"SF",name:"TEST ISOLÉ",parentId:"",variants:["51101","51103"],dessertes:[],state:"valide"};
const sr={id:"test-sr",family:"SR",perimeterCode:"51100",code:"51103",call:"SR",name:"TEST ISOLÉ",parentId:sf.id,variants:[],dessertes:["test-trip"],levels:{"test-trip":"E"},state:"valide"};
assert.equal(validateRegistry(geo,[sf,sr]),true);
assert.throws(()=>validateRegistry(geo,[sf,{...sr,code:"51102"}]));
assert.throws(()=>validateRegistry(geo,[sf,{...sr,parentId:""}]));
assert.throws(()=>validateRegistry(geo,[{...sf,code:"51100"},sr]));
const pub=publicationSnapshot(geo,[sf,sr],sf,()=>({id:"test-trip",title:"A — B",perimeterCode:"51100",first:["A","B"],second:["B","A"]}),{A:"AAAAA",B:"BBBBB"});
assert.equal(pub.children[0].dessertes[0].first[1].order,"E5602");
assert.equal(pub.children[0].dessertes[0].second[1].order,"E5652");
const mime={".html":"text/html; charset=utf-8",".js":"text/javascript; charset=utf-8",".mjs":"text/javascript; charset=utf-8",".css":"text/css; charset=utf-8",".json":"application/json"};
const server=http.createServer(async(req,res)=>{try{let rel=decodeURIComponent(new URL(req.url,"http://127.0.0.1").pathname).replace(/^\/+/,"");if(!rel)rel="index.html";if(!path.extname(rel))rel+=".html";const file=path.resolve(root,rel);if(!file.startsWith(root))throw Error("Path");const data=await fs.readFile(file);res.writeHead(200,{"Content-Type":mime[path.extname(file)]||"text/plain"});res.end(data);}catch{res.writeHead(404);res.end("Not found");}});
await new Promise(r=>server.listen(0,"127.0.0.1",r));
const origin="http://127.0.0.1:"+server.address().port,browser=await chromium.launch({headless:true});
const mockApp='export const initializeApp=c=>c;';
const mockAuth='export const getAuth=()=>({currentUser:{uid:"jRBgNwyjApYB6MW6SO0bjMdtXAI3"}});export class GoogleAuthProvider{setCustomParameters(){}};export const onAuthStateChanged=(a,cb)=>queueMicrotask(()=>cb(a.currentUser));export const signInWithPopup=async()=>{};export const signOut=async()=>{};';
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
const fixture={affectations:Object.fromEntries(blocks.slice(0,3).map(b=>[b.id,{perimeterCode:"54135"}])),tri50000:{},modeles50000:{},settings50000:{},imports50000:{},travail50000:{}};
const errors=[];
async function setup(cloud){const context=await browser.newContext();await context.addInitScript(({fixture,cloud})=>{window.__fixture=fixture;window.__cloud=cloud;},{fixture,cloud});await context.route("https://**/*",route=>{const url=route.request().url();if(url.includes("/firebase-app.js"))return route.fulfill({body:mockApp,contentType:"text/javascript",headers:{"Access-Control-Allow-Origin":"*"}});if(url.includes("/firebase-auth.js"))return route.fulfill({body:mockAuth,contentType:"text/javascript",headers:{"Access-Control-Allow-Origin":"*"}});if(url.includes("/firebase-firestore.js"))return route.fulfill({body:mockFirestore,contentType:"text/javascript",headers:{"Access-Control-Allow-Origin":"*"}});if(url.includes("firestore.googleapis.com"))return route.fulfill({body:'{"documents":[]}',contentType:"application/json",headers:{"Access-Control-Allow-Origin":"*"}});return route.abort();});const page=await context.newPage();page.on("pageerror",e=>errors.push(String(e)));page.on("dialog",d=>d.accept());return {context,page};}
try{
 for(const cloud of [false,true]){
 const {context,page}=await setup(cloud);const perim="/50000-00953-53000-54100-54135-PLBVS";await page.goto(origin+perim);await page.locator(".work-block").first().waitFor();
 const first=page.locator(".work-block").first();assert.match(await first.locator(":scope > summary").innerText(),/BEAUVAIS — GRANDVILLIERS — ABANCOURT/);
 await first.locator('summary button[data-work-open]').click();await first.locator(".work-edit").waitFor();
 const rows=first.locator('[data-side="first"] .stop-row');const initial=await rows.nth(1).locator("input").inputValue(),next=await rows.nth(2).locator("input").inputValue();
 await rows.nth(1).locator('[data-stop="down"]').click();assert.equal(await rows.nth(1).locator("input").inputValue(),next);
 await first.locator("[data-work-save]").click();await page.waitForFunction(()=>document.querySelector(".work-block .work-edit")?.hidden===true);
 await page.reload();await page.locator(".work-block").first().waitFor();await page.locator(".work-block").first().locator("summary .work-summary-title").click();
 const stops=page.locator(".work-block").first().locator(".work-view ol").first().locator("li");
 assert.equal(await stops.nth(1).innerText(),next);assert.equal(await stops.nth(2).innerText(),initial);
 const id=await page.locator(".work-block").first().getAttribute("data-block-id");await page.locator(".work-block").first().locator('summary [data-work-order="1"]').click();await page.waitForFunction(id=>document.querySelector(".work-block")?.dataset.blockId!==id,id);
 await page.locator("#new-trip").click();await page.locator("#model-title").fill("DESSERTE DE TEST");const f=page.locator('#work-model-editor [data-side="first"] input'),s=page.locator('#work-model-editor [data-side="second"] input');await f.nth(0).fill("A");await f.nth(1).fill("B");await s.nth(0).fill("B");await s.nth(1).fill("A");await page.locator("#model-save").click();await page.waitForFunction(()=>document.querySelector("#model-status")?.textContent.includes("Enregistré"));
 await page.goto(origin+"/50000-00988?perimetre=54135");await page.locator("#sf-code").waitFor();await page.locator("#sf-code").fill("54136");await page.locator("#sf-name").fill("SF TEST ISOLÉ");await page.locator("#sf-variants").fill("54136,54138");await page.locator('#sf-form button[value="brouillon"]').click();await page.waitForFunction(()=>document.querySelector("#sf-result")?.textContent.includes("Enregistré"));assert.match(await page.locator("#work-registry").innerText(),/54138/);
 await page.locator("#sf-select").selectOption("");await page.locator("#sf-family").selectOption("SR");const parent=await page.locator("#sf-parent option").nth(1).getAttribute("value");await page.locator("#sf-parent").selectOption(parent);await page.locator("#sf-code").fill("54138");await page.locator("#sf-name").fill("SR TEST ISOLÉ");const choice=page.locator(".trip-choice").filter({hasText:"DESSERTE DE TEST"});await choice.locator('input[type="checkbox"]').check();await choice.locator("select").selectOption("E");await page.locator('#sf-form button[value="a-valider"]').click();await page.waitForFunction(()=>document.querySelector("#sf-result")?.textContent.includes("À VALIDER"));
 await page.goto(origin+"/50000-00989?perimetre=54135");const service=page.locator("#pub-rows > details").filter({hasText:"SR TEST ISOLÉ"});await service.locator(":scope > summary").click();await service.locator("[data-validate]").click();await page.waitForFunction(()=>Array.from(document.querySelectorAll("#pub-rows > details > summary")).some(e=>e.textContent.includes("SR TEST ISOLÉ")&&e.textContent.includes("VALIDÉ")));
 await context.close();console.log("Interface "+(cloud?"Firebase simulé":"mode local")+" : OK");
 }
 assert.deepEqual(errors,[]);
 console.log("Contrôles 1 099 blocs, codification et interfaces : OK. Aucun accès à Firebase réel.");
}finally{await browser.close();await new Promise(r=>server.close(r));}
