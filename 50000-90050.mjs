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
 return data;
}
