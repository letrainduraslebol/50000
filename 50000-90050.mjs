// Stockage de secours partagé, jamais de jeton GitHub dans le navigateur.
const endpoint="https://50000-90050.twilight-rain-6b3d.workers.dev/90050-00001";
const shaPattern=/^[0-9a-f]{40}$/;
export function readVersion(value){const match=(value||"").match(/^(?:W\/)?"([0-9a-f]{40})"$/);if(!match)throw Error("Version GitHub absente ou invalide.");return match[1];}
export async function githubRead(token,request=fetch){
 const r=await request(endpoint,{headers:{Authorization:"Bearer "+token},credentials:"omit",cache:"no-store",redirect:"error",signal:AbortSignal.timeout(30000)});
 if(!r.ok)throw Error("Lecture GitHub impossible (HTTP "+r.status+"). Aucun basculement automatique sur une autre copie.");
 return {sha:readVersion(r.headers.get("ETag")),data:await r.json()};
}
export async function githubWrite(token,version,changes,request=fetch){
 if(!shaPattern.test(version)||!Array.isArray(changes)||!changes.length)throw Error("Modification sans version ou vide.");
 const r=await request(endpoint,{method:"POST",headers:{Authorization:"Bearer "+token,"Content-Type":"application/json","If-Match":'"'+version+'"'},body:JSON.stringify({changes}),credentials:"omit",cache:"no-store",redirect:"error",signal:AbortSignal.timeout(30000)});
 if(r.status===409)throw Error("Travail modifié sur un autre ordinateur. Rechargez la page avant toute nouvelle modification.");
 if(!r.ok)throw Error("Enregistrement GitHub non confirmé (HTTP "+r.status+"). Rechargez pour vérifier avant de recommencer.");
 const d=await r.json();if(d.ok!==true||!shaPattern.test(d.sha||""))throw Error("Enregistrement non confirmé. Rechargez pour vérifier avant de recommencer.");
 return d.sha;
}
export function checkSnapshot(data,blocks,codes,validRows){
 const a=data?.full?.affectations,stops=data?.arrets?.entries,ids=new Set(blocks.map(b=>b.id));
 if(data?.format!=="50000-atelier-local-v2"||!validRows(data.records)||!Array.isArray(a)||a.length!==ids.size||new Set(a.map(x=>x.id)).size!==ids.size||a.some(x=>!ids.has(x.id)||!codes.has(x.data?.perimeterCode))||!Array.isArray(stops)||!stops.length||stops.some(x=>typeof x.name!=="string"||!x.name.trim()||!/^[A-Z]{5}$/.test(x.call))||new Set(stops.map(x=>x.call)).size!==stops.length||!Array.isArray(data.full.tri)||data.full.tri.some(x=>!Array.isArray(x.variants)||!x.pair))throw Error("Copie GitHub incomplète ou non conforme. Aucune modification autorisée.");
 effectiveReferences(data,blocks,codes);return data;
}

export const mirrorId="registre-90050-synchronisation";
const canonical=v=>Array.isArray(v)?v.map(canonical):v&&typeof v==="object"?Object.fromEntries(Object.keys(v).sort().filter(k=>v[k]!==undefined).map(k=>[k,canonical(v[k])])):v;
export function stable(v){return JSON.stringify(canonical(v));}
export function recordData(r){const {id,updatedAt,...data}=r;return data;}
async function digest(v){const bytes=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(stable(v)));return Array.from(new Uint8Array(bytes),b=>b.toString(16).padStart(2,"0")).join("");}
export async function recordVersion(r){return [r.revision,await digest(recordData(r))];}
export async function versionsOf(rows){return Object.fromEntries(await Promise.all(rows.map(async r=>[r.id,await recordVersion(r)])));}
export const sameVersion=(a,b)=>a===undefined&&b===undefined||Array.isArray(a)&&Array.isArray(b)&&a.length===2&&b.length===2&&a[0]===b[0]&&a[1]===b[1];
export const assignmentPairs=rows=>rows.map(r=>[r.id,r.data?.perimeterCode??r.perimeterCode]).sort((a,b)=>a[0].localeCompare(b[0]));
export const stopPairs=entries=>(entries||[]).map(r=>[r.name,r.call]).sort((a,b)=>a[1].localeCompare(b[1])||a[0].localeCompare(b[0]));
export const refsVersion=data=>digest({assignments:assignmentPairs(data.full.affectations),stops:stopPairs(data.arrets.entries),tri:data.full.tri});
export async function initialPlan(snapshot,cloudRows){
 const desired=snapshot.records,base=snapshot.source?.records;if(!Array.isArray(base))throw Error("Export source absent.");
 const current=cloudRows.filter(r=>r.id!==mirrorId),[wanted,source,actual]=await Promise.all([versionsOf(desired),versionsOf(base),versionsOf(current)]);
 const pending=[],conflicts=[];for(const id of new Set([...Object.keys(wanted),...Object.keys(source),...Object.keys(actual)])){
  const w=wanted[id],s=source[id],f=actual[id];if(sameVersion(w,f))continue;
  if(w&&((!f&&!s)||(f&&s&&sameVersion(f,s)&&w[0]>f[0])))pending.push(id);
  else conflicts.push(id);
 }
 return {wanted,actual,pending,conflicts};
}
export function mirrorPlan(wanted,confirmed){
 if(!confirmed||typeof confirmed!=="object"||Array.isArray(confirmed))throw Error("Point de synchronisation invalide.");
 for(const [id,v] of Object.entries(confirmed)){const next=wanted[id];if(!Array.isArray(v)||v.length!==2||!next||next[0]<v[0]||(next[0]===v[0]&&!sameVersion(next,v)))throw Error("Version Firebase plus récente ou divergente : "+id);}
 return Object.keys(wanted).filter(id=>!sameVersion(wanted[id],confirmed[id]));
}

export const referenceKinds=Object.freeze({affectations:"affectation-90050",tri50000:"tri-90050",imports50000:"import-90050",settings50000:"arrets-90050"});
export function referenceKey(collection,id){return "registre-"+referenceKinds[collection]+"-"+id;}
export function referenceCollection(r){return r?.type==="registre"?Object.keys(referenceKinds).find(k=>referenceKinds[k]===r.recordKind):undefined;}
export function referenceValue(collection,r){
 if(!r)return null;
 if(collection==="affectations")return {perimeterCode:r.perimeterCode};
 if(collection==="settings50000")return {entries:r.entries};
 const {id,updatedAt,assignedAt,reviewedAt,recordedAt,...value}=r;
 return value;
}
export function baseReference(data,collection,id){
 if(collection==="affectations")return referenceValue(collection,data.full.affectations.find(r=>r.id===id)?.data);
 if(collection==="tri50000")return referenceValue(collection,data.full.tri.find(r=>r.id===id));
 if(collection==="settings50000"&&id==="arrets")return referenceValue(collection,data.arrets);
 return null;
}
export function effectiveReferences(data,blocks,codes){
 const ids=new Set(blocks.map(b=>b.id));
 const assignments=new Map(data.full.affectations.map(r=>[r.id,r.data.perimeterCode]));
 const queue=new Map(data.full.tri.map(r=>[r.id,r]));
 const imports=new Map();let arrets=data.arrets;
 for(const r of data.records){const collection=referenceCollection(r);if(!collection)continue;
  const id=r.targetId,v=r.value;
  if(typeof id!=="string"||! /^[A-Za-z0-9_-]{1,100}$/.test(id)||r.id!==referenceKey(collection,id))throw Error("Référence GitHub non conforme.");
  if(collection==="affectations"){
   if(!ids.has(id)||v!==null&&(!v||!codes.has(v.perimeterCode)||Object.keys(v).length!==1))throw Error("Affectation GitHub non conforme.");
   if(v)assignments.set(id,v.perimeterCode);else assignments.delete(id);
  }else if(collection==="tri50000"){
   if(!v||typeof v.pair!=="string"||!["new","update","reference"].includes(v.kind)||v.perimeterCode!==""&&!codes.has(v.perimeterCode)||!Array.isArray(v.candidateIds)||v.candidateIds.some(id=>!ids.has(id))||!Array.isArray(v.variants)||!v.variants.length||v.variants.some(x=>typeof x.signature!=="string"||!Array.isArray(x.stops)||!["pending","retained","ignored"].includes(x.review))||new Set(v.variants.map(x=>x.signature)).size!==v.variants.length)throw Error("Liste de tri GitHub non conforme.");
   queue.set(id,{...v,id});
  }else if(collection==="settings50000"){
   if(id!=="arrets"||!v||!Array.isArray(v.entries)||!v.entries.length||v.entries.some(x=>typeof x.name!=="string"||!x.name.trim()||x.name!==x.name.toUpperCase()||! /^[A-Z]{5}$/.test(x.call))||new Set(v.entries.map(x=>x.call)).size!==v.entries.length)throw Error("Référentiel des arrêts GitHub non conforme.");arrets={...data.arrets,...v};
  }else{
   if(!v||typeof v.file!=="string"||!Number.isSafeInteger(v.sourceRows)||!Number.isSafeInteger(v.groups))throw Error("Historique d’import GitHub non conforme.");
   imports.set(id,{...v,id});
  }
 }
 return {assignments,queue:[...queue.values()],imports:[...imports.values()],arrets};
}
