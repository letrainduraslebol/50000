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
const fixture={affectations:Object.fromEntries(blocks.slice(0,3).map(b=>[b.id,{perimeterCode:"54135"}])),tri50000:{},modeles50000:{},settings50000:{arrets:{entries:[{name:"A",call:"AAAAA"},{name:"B",call:"BBBBB"}]}},imports50000:{},travail50000:{}};
const errors=[];
let publicFixture=[];
function enc(v){if(v===null)return {nullValue:null};if(typeof v==="string")return {stringValue:v};if(typeof v==="boolean")return {booleanValue:v};if(typeof v==="number")return Number.isInteger(v)?{integerValue:String(v)}:{doubleValue:v};if(Array.isArray(v))return {arrayValue:{values:v.map(enc)}};return {mapValue:{fields:Object.fromEntries(Object.entries(v).map(([k,x])=>[k,enc(x)]))}};}
async function setup(cloud){const context=await browser.newContext();await context.addInitScript(({fixture,cloud})=>{window.__fixture=fixture;window.__cloud=cloud;},{fixture,cloud});await context.route("https://**/*",route=>{const url=route.request().url();if(url.includes("/firebase-app.js"))return route.fulfill({body:mockApp,contentType:"text/javascript",headers:{"Access-Control-Allow-Origin":"*"}});if(url.includes("/firebase-auth.js"))return route.fulfill({body:mockAuth,contentType:"text/javascript",headers:{"Access-Control-Allow-Origin":"*"}});if(url.includes("/firebase-firestore.js"))return route.fulfill({body:mockFirestore,contentType:"text/javascript",headers:{"Access-Control-Allow-Origin":"*"}});if(url.includes("firestore.googleapis.com"))return route.fulfill({body:JSON.stringify({documents:publicFixture.map(s=>({fields:enc(s).mapValue.fields}))}),contentType:"application/json",headers:{"Access-Control-Allow-Origin":"*"}});return route.abort();});const page=await context.newPage();page.on("pageerror",e=>errors.push(String(e)));page.on("dialog",d=>d.accept());return {context,page};}

try{
 const {context,page}=await setup(true);page.setDefaultTimeout(15000);
 const perim="-54100-54135-PLBVS";
 // Une ancienne version non versionnée du moteur ne doit pas être chargée.
 await context.route(origin+"/50000-00002.js",route=>route.abort());
 await page.goto(origin+"/00980");await page.locator('#app a[href="/00981"]').waitFor();await page.locator('#app a[href="/00982"]').waitFor();await page.locator('#app a[href="/00983"]').waitFor();await page.locator('#app a[href="/00984"]').waitFor();assert.match(await page.locator("#auth-status").innerText(),/ADMINISTRATEUR CONNECTÉ/);assert.doesNotMatch(await page.locator("#app").innerText(),/Page en préparation/);console.log("Accueil de gestion et chargement versionné OK");
 await page.goto(origin+"/00551-54100");await page.locator('a[href="/00551'+perim+'"]').waitFor();console.log("Secteur public OK");
 await page.goto(origin+"/00978-00200");await page.locator("#guide-search").fill("publication");assert.match(await page.locator("#guide-chapters").innerText(),/Publication/i);console.log("Mode opératoire OK");
 await page.goto(origin+"/00981"+perim);await page.locator('.ref-card[data-atelier-nav="00091"]').click();assert.match(page.url(),/00981-00091-/);assert.equal(await page.locator("#atelier-search").isVisible(),true);assert.equal(await page.locator("#work-model-editor").isVisible(),false);await page.locator("#atelier-results [data-atelier-pick]").first().check();await page.locator('nav [data-atelier-nav="00092"]').click();assert.match(page.url(),/00981-00092-/);assert.equal(await page.locator("#atelier-picked > details").count(),1);await page.reload();await page.locator("#atelier-picked > details").first().waitFor();await page.locator('nav [data-atelier-nav="00093"]').click();await page.locator("#new-trip").click();await page.locator("#model-origin").fill("A");await page.locator("#model-terminus").fill("B");const f=page.locator('#work-model-editor [data-side="first"] input'),s=page.locator('#work-model-editor [data-side="second"] input');await f.nth(0).fill("A");await f.nth(1).fill("B");await s.nth(0).fill("B");await s.nth(1).fill("A");await page.locator('nav [data-atelier-nav="00091"]').click();await page.reload();await page.locator('nav [data-atelier-nav="00093"]').click();await page.locator("#model-origin").waitFor();assert.equal(await page.locator("#model-origin").inputValue(),"A");await page.locator("#model-save").click();await page.waitForFunction(()=>document.querySelector("#model-status")?.textContent.includes("Enregistré"));await page.locator('nav [data-atelier-nav="00094"]').click();assert.match(page.url(),/00981-00094-/);const trip=page.locator("#validation-list > details").filter({hasText:"A ↔ B"});await trip.locator(":scope > summary").click();await trip.locator("[data-construction-validation]").click();await page.waitForFunction(()=>document.querySelector("#validation-status")?.textContent.includes("Enregistré"));console.log("Construction validée OK");
 await page.goto(origin+"/00982"+perim);await page.locator("#v2-code").selectOption("54136");await page.locator("#v2-call").fill("SFABC");await page.locator("#v2-name").fill("SF TEST");await page.locator('#v2-reservations input[value="54138"]').check();await page.locator('#v2-form button[type="submit"]').click();await page.waitForFunction(()=>document.querySelector("#v2-status")?.textContent.includes("Enregistré"));
 const parent=await page.locator("#v2-service").inputValue();await page.locator("#v2-service").selectOption("");await page.locator("#v2-family").selectOption("ST");await page.locator("#v2-code").selectOption("54138");await page.locator("#v2-call").fill("STABC");await page.locator("#v2-name").fill("ST TEST");await page.locator("#v2-parent").selectOption(parent);await page.locator('[data-slot="L:normal"] select').selectOption({label:"A ↔ B"});await page.locator('#v2-form button[type="submit"]').click();await page.waitForFunction(()=>document.querySelector("#v2-status")?.textContent.includes("Enregistré"));await page.locator("#v2-submit").click();await page.waitForFunction(()=>document.querySelector("#v2-status")?.textContent.includes("transmis"));console.log("Codification SF/ST OK");
 await page.goto(origin+"/00983"+perim);await page.locator("[data-preview]").click();await page.locator("[data-preview-target] table").waitFor();assert.match(await page.locator("[data-preview-target]").innerText(),/L5901/);await page.locator("[data-validate-service]").click();await page.waitForFunction(()=>document.querySelector("#v2-classify-list")?.textContent.includes("VALIDÉ"));console.log("Classement OK");
 await page.goto(origin+"/00984"+perim);await page.locator("[data-publish-service]").click();await page.waitForFunction(()=>Object.keys(JSON.parse(localStorage.getItem("mock-firestore")||"{}").publication50000||{}).length===1);const data=await page.evaluate(()=>JSON.parse(localStorage.getItem("mock-firestore")));assert.equal(data.publication50000[parent].children[0].family,"ST");assert.deepEqual(data.affectations,fixture.affectations);console.log("Publication simulée OK");

 await page.goto(origin+"/00982"+perim);await page.locator("#v2-service").selectOption("");await page.locator("#v2-family").selectOption("SN");await page.locator("#v2-code").selectOption("54191");await page.locator("#v2-call").fill("SNABC");await page.locator("#v2-name").fill("SN TEST");await page.locator('[data-slot="D:normal"] select').selectOption({label:"A ↔ B"});await page.locator('#v2-form button[type="submit"]').click();await page.waitForFunction(()=>document.querySelector("#v2-status")?.textContent.includes("Enregistré"));const sn=await page.locator("#v2-service").inputValue();await page.locator("#v2-submit").click();await page.waitForFunction(()=>document.querySelector("#v2-status")?.textContent.includes("transmis"));
 await page.goto(origin+"/00983"+perim);let item=page.locator("#v2-classify-list article").filter({hasText:"SN TEST"});await item.locator("[data-validate-service]").click();await page.waitForFunction(()=>Array.from(document.querySelectorAll("#v2-classify-list article")).some(a=>a.textContent.includes("SN TEST")&&a.textContent.includes("VALIDÉ")));
 await page.goto(origin+"/00984"+perim);item=page.locator("#v2-classify-list article").filter({hasText:"SN TEST"});await item.locator("[data-publish-service]").click();await page.waitForFunction(()=>Object.keys(JSON.parse(localStorage.getItem("mock-firestore")||"{}").publication50000||{}).length===2);const published=await page.evaluate(()=>JSON.parse(localStorage.getItem("mock-firestore")).publication50000);assert.equal(published[sn].family,"SN");assert.equal(published[sn].dessertes[0].first[0].order,"D5901");
 publicFixture=Object.values(published);
 await page.goto(origin+"/00554"+perim);await page.locator("#ref-search").fill("SN TEST");assert.match(await page.locator("#ref-services").innerText(),/SNABC/);
 await page.goto(origin+"/00554"+perim+"?service="+encodeURIComponent(sn));await page.getByText("AAAAA",{exact:true}).first().waitFor();assert.match(await page.locator("#app").innerText(),/D5901/);
 await page.goto(origin+"/00982"+perim+"?service="+encodeURIComponent(sn));await page.locator("#v2-name").fill("SN BROUILLON MODIFIÉ");await page.locator('#v2-form button[type="submit"]').click();await page.waitForFunction(()=>document.querySelector("#v2-status")?.textContent.includes("Enregistré"));const edited=await page.evaluate(()=>JSON.parse(localStorage.getItem("mock-firestore")));assert.deepEqual(edited.publication50000,published);assert.deepEqual(edited.affectations,fixture.affectations);
 await page.goto(origin+"/00984"+perim);item=page.locator("#v2-classify-list article").filter({hasText:"SN BROUILLON MODIFIÉ"});await item.waitFor();assert.equal(await item.locator("[data-publish-service]").isVisible(),false);console.log("SN et accès public OK ; modification de brouillon sans écrasement de la publication.");
 await context.close();
 const replay=await setup(true),rp=replay.page;
 await rp.goto(origin+"/00981-00091"+perim);await rp.locator("#atelier-search").waitFor();
 await rp.evaluate(()=>{const data=structuredClone(window.__fixture);data.settings50000.arrets.entries.push({name:"C",call:"CCCCC"});const make=(title,first)=>({type:"desserte",atelier:true,perimeterCode:"54135",title,origin:first[0],stage:"",terminus:first.at(-1),first,second:[...first].reverse(),sources:[],replaces:[],revision:1});data.travail50000["desserte-src1"]=make("A ↔ B",["A","B"]);data.travail50000["desserte-src2"]=make("B ↔ C",["B","C"]);localStorage.setItem("mock-firestore",JSON.stringify(data));});
 await rp.reload();await rp.locator('[data-atelier-pick="desserte-src1"]').check();await rp.locator('[data-atelier-pick="desserte-src2"]').check();
 await rp.locator('nav [data-atelier-nav="00092"]').click();await rp.locator("#merge-trip").click();await rp.locator("#model-terminus").fill("C");await rp.locator("#model-save").click();await rp.waitForFunction(()=>document.querySelector("#model-status")?.textContent.includes("Enregistré"));
 await rp.locator('nav [data-atelier-nav="00091"]').click();
 assert.equal(await rp.locator('[data-atelier-pick="desserte-src1"]').count(),1);assert.equal(await rp.locator('[data-atelier-pick="desserte-src2"]').count(),1);assert.equal(await rp.locator("#atelier-results input:checked").count(),0);
 const colored=rp.locator('#atelier-results details[data-treated="true"] > summary');assert.equal(await colored.count(),2);assert.equal(await colored.first().evaluate(e=>getComputedStyle(e).backgroundColor),"rgb(255, 206, 62)");assert.equal(await colored.first().evaluate(e=>getComputedStyle(e).color),"rgb(0, 43, 89)");
 await rp.locator("#atelier-show-treated").uncheck();assert.equal(await rp.locator('[data-atelier-pick="desserte-src1"]').count(),0);
 await rp.reload();await rp.locator("#atelier-count").waitFor();assert.equal(await rp.locator('[data-atelier-pick="desserte-src1"]').count(),0);
 await rp.locator("#atelier-show-treated").check();await rp.locator('[data-atelier-pick="desserte-src1"]').waitFor();assert.equal(await rp.locator('[data-atelier-pick="desserte-src2"]').count(),1);
 const preserved=await rp.evaluate(()=>JSON.parse(localStorage.getItem("mock-firestore")).travail50000);assert.equal(preserved["desserte-src1"].revision,1);assert.equal(preserved["desserte-src2"].revision,1);assert.equal(Object.values(preserved).filter(x=>x.type==="desserte").length,3);
 await rp.locator('nav [data-atelier-nav="00094"]').click();
 const inv=rp.locator("#validation-list > details");assert.equal(await inv.count(),1);assert.match(await inv.first().locator(":scope > summary").innerText(),/A ↔ C/);
 assert.equal(await rp.locator("#validation-treated-list > details").count(),2);assert.equal(await rp.locator("#validation-list [data-construction-validation]").count(),1);
 await rp.reload();await rp.locator("#validation-list > details").first().waitFor();assert.equal(await rp.locator("#validation-list > details").count(),1);
 await rp.locator("#validation-list > details > summary").click();await rp.locator("[data-inventory-edit]").click();assert.match(rp.url(),/00981-00093-/);assert.equal(await rp.locator("#model-terminus").inputValue(),"C");
 await rp.locator('nav [data-atelier-nav="00094"]').click();if(!await rp.locator("#validation-list > details").evaluate(e=>e.open))await rp.locator("#validation-list > details > summary").click();await rp.locator("[data-cancel-fusion]").waitFor({state:"visible"});await rp.locator("[data-cancel-fusion]").click();await rp.waitForFunction(()=>document.querySelector("#validation-status")?.textContent.includes("Fusion annulée"));
 assert.equal(await rp.locator("#validation-list > details").count(),2);assert.equal(await rp.locator("#validation-cancelled-list > details").count(),1);
 await rp.reload();await rp.locator("#validation-list > details").first().waitFor();assert.equal(await rp.locator("#validation-list > details").count(),2);
 const afterCancel=await rp.evaluate(()=>JSON.parse(localStorage.getItem("mock-firestore")).travail50000);assert.equal(Object.values(afterCancel).filter(x=>x.type==="desserte"&&x.fusionCancelled).length,1);assert.equal(afterCancel["desserte-src1"].revision,1);
 assert.equal(await rp.locator("body").evaluate(e=>e.classList.contains("admin-50000")),true);
 await replay.context.close();
 const lyon=await setup(true),lp=lyon.page,lyonUrl=origin+"/00981-00091-51100-51100-PGLYN";
 await lp.goto(lyonUrl);await lp.locator("#atelier-reset-lyon").waitFor();
 await lp.evaluate(({source})=>{const d=structuredClone(window.__fixture);d.affectations[source]={perimeterCode:"51100"};
 const make=(title,sources,p="51100")=>({type:"desserte",atelier:true,perimeterCode:p,title,origin:"A",stage:"",terminus:"B",first:["A","B"],second:["B","A"],sources,replaces:sources,revision:1});
 d.travail50000["desserte-lyon1"]=make("A ↔ B",[source]);d.travail50000["desserte-lyon2"]=make("A ↔ B",["desserte-lyon1",source]);d.travail50000["desserte-other"]=make("AUTRE",["desserte-lyon1"],"54135");
 localStorage.setItem("mock-firestore",JSON.stringify(d));}, {source:blocks[0].id});
 await lp.reload();await lp.locator("#atelier-reset-lyon").click();await lp.locator("#atelier-reset-confirm").waitFor({state:"visible"});await lp.locator("#atelier-reset-back").click();assert.match(await lp.locator("#atelier-reset-status").innerText(),/abandonnée/);await lp.locator("#atelier-reset-lyon").click();await lp.locator("#atelier-reset-confirm").click();await lp.waitForFunction(()=>document.querySelector("#atelier-reset-status")?.textContent.includes("suspendue"));
 assert.equal(await lp.evaluate(()=>JSON.parse(localStorage.getItem("mock-firestore")).travail50000["desserte-lyon1"].revision),1);
 await lp.evaluate(()=>{const d=JSON.parse(localStorage.getItem("mock-firestore"));d.travail50000["desserte-other"].sources=[];d.travail50000["desserte-other"].replaces=[];localStorage.setItem("mock-firestore",JSON.stringify(d));});
 await lp.reload();await lp.locator("#atelier-reset-lyon").click();await lp.locator("#atelier-reset-confirm").click();await lp.waitForFunction(()=>document.querySelector("#atelier-reset-status")?.textContent.includes("2 blocs construits archivés"));
 const reset=await lp.evaluate(()=>JSON.parse(localStorage.getItem("mock-firestore")));assert.equal(reset.travail50000["desserte-lyon1"].fusionCancelled,true);assert.equal(reset.travail50000["desserte-lyon2"].fusionCancelled,true);assert.equal(reset.travail50000["desserte-other"].revision,1);assert.equal(reset.affectations[blocks[0].id].perimeterCode,"51100");
 assert.equal(await lp.locator('[data-atelier-pick="desserte-lyon1"]').count(),0);assert.equal(await lp.locator('[data-atelier-pick="desserte-lyon2"]').count(),0);assert.equal(await lp.locator('[data-atelier-pick="'+blocks[0].id+'"]').count(),1);
 await lp.locator('nav [data-atelier-nav="00094"]').click();assert.equal(await lp.locator("#validation-cancelled-list > details").count(),2);await lyon.context.close();
 assert.deepEqual(errors,[]);console.log("Parcours testé sans écriture sur Firebase réel.");

}finally{await browser.close();await new Promise(r=>server.close(r));}
