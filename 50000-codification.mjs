import {validateStops} from "./50000-travail.mjs";
const families=["SF","SR","SD","SN","SS","ST"],childFamilies=["SR","SD","SS"];
export function stopOrder(code,level,sense,position=0){
 if(!/^5[1-4]\d{3}$/.test(code)||! /^[D-H]$/.test(level)||![1,2].includes(sense)||!Number.isInteger(position)||position<0||position>49)throw Error("Ordre de desserte invalide.");
 const base=(Number(code.slice(0,2))+5)*100+(sense===2?50:0);
 return level+String(base+position);
}
export function serviceRefs(geo,s){
 const p=geo.find(e=>e.v[1]===s.perimeterCode&&["perimetre","local"].includes(e.cls));
 if(!p)throw Error("Périmètre inconnu");
 const by=new Map(geo.map(e=>[e.id,e])),g=by.get(p.group).v[1],section=g==="53000"?"53":"51",suffix=g+"-"+by.get(p.sector).v[1]+"-"+p.v[1]+"-"+p.id+"-"+s.code+"-"+s.family;
 return {perimeter:p.id,publicRef:"50000-005"+section+"-"+suffix,adminRef:"50000-009"+section+"-"+suffix};
}
export function validateRegistry(geo,services){
 if(!Array.isArray(services))throw Error("Registre invalide");
 const territorial=new Set(geo.map(e=>e.v[1])),ids=new Set(),numeric=new Map(),sfCodes=new Map();
 for(const s of services){
  if(!s||typeof s.id!=="string"||!/^[a-zA-Z0-9_-]{1,80}$/.test(s.id)||ids.has(s.id)||!families.includes(s.family))throw Error("Identifiant ou famille de service invalide");
  ids.add(s.id);
  if(!geo.some(e=>e.v[1]===s.perimeterCode&&["perimetre","local"].includes(e.cls)))throw Error("Périmètre inconnu");
  if(typeof s.name!=="string"||!s.name.trim()||s.name.length>240||typeof s.call!=="string"||!new RegExp("^"+s.family+"(?:[A-Z]{3})?$").test(s.call))throw Error("Désignation ou appel non conforme : "+s.family);
  if(typeof s.code!=="string"||!/^5[1-4]\d{3}$/.test(s.code)||territorial.has(s.code))throw Error("Code indisponible : "+s.code);
  if(!["brouillon","a-valider","valide","publie"].includes(s.state))throw Error("État invalide.");
  if(s.family==="SF"){
   if(s.parentId||!Array.isArray(s.variants)||!s.variants.includes(s.code)||new Set(s.variants).size!==s.variants.length)throw Error("Le SF doit inclure son code principal parmi ses variantes, sans doublon.");
   for(const c of s.variants){if(!/^5[1-4]\d{3}$/.test(c)||territorial.has(c)||sfCodes.has(c))throw Error("Code SF/variante déjà réservé : "+c);sfCodes.set(c,s.id);}
  }else{
   if(numeric.has(s.code))throw Error("Code de desserte déjà attribué : "+s.code);numeric.set(s.code,s.id);
   if(!Array.isArray(s.dessertes)||new Set(s.dessertes).size!==s.dessertes.length)throw Error("Liste de dessertes invalide");
   if(s.state!=="brouillon"&&!s.dessertes.length)throw Error("Associez au moins une desserte au service "+s.code);
   const levels=s.levels||{};if(Object.keys(levels).some(id=>!s.dessertes.includes(id)||!/^[D-H]$/.test(levels[id]))||new Set(Object.values(levels)).size!==Object.values(levels).length)throw Error("Niveaux D à H en double ou invalides : "+s.code);if(s.state!=="brouillon"&&s.dessertes.some(id=>!levels[id]))throw Error("Choisissez le niveau D à H de chaque desserte : "+s.code);
  }
 }
 for(const s of services.filter(x=>x.family!=="SF")){
  if(childFamilies.includes(s.family)){const p=services.find(x=>x.id===s.parentId&&x.family==="SF"&&x.perimeterCode===s.perimeterCode);if(!p)throw Error("Rattachement SF obligatoire dans le même périmètre : "+s.code);
   if(s.family==="SR"&&!p.variants.includes(s.code))throw Error("Le code SR doit faire partie des variantes déclarées du SF : "+s.code);
   if(sfCodes.has(s.code)&&sfCodes.get(s.code)!==p.id)throw Error("Ce code est réservé par un autre SF : "+s.code);
   if(s.family!=="SR"&&sfCodes.has(s.code))throw Error("Code réservé à une variante SF/SR : "+s.code);
  }else if(s.parentId||sfCodes.has(s.code))throw Error("SN/ST rattachés directement au périmètre, sans code réservé par un SF.");
 }
 if(JSON.stringify(services).length*3>850000)throw Error("Registre trop volumineux.");
 return true;
}
export function publicationSnapshot(geo,services,s,resolveDesserte,stopCalls={}){
 validateRegistry(geo,services);if(!["valide","publie"].includes(s.state))throw Error("Validez d’abord ce service.");
 const toPublic=x=>{if(!["valide","publie"].includes(x.state))throw Error("Service rattaché non validé : "+x.code);
 const dessertes=(x.dessertes||[]).map(id=>{const d=resolveDesserte(id);if(!d||d.perimeterCode!==x.perimeterCode)throw Error("Desserte introuvable dans ce périmètre : "+id);if(d.reverseProposed)throw Error("Confirmez les deux sens de "+d.title+" dans le remodelage avant publication.");validateStops(d.first,d.second);const level=x.levels[id],stops=(seq,sense)=>seq.map((name,i)=>{const call=stopCalls[name]||"";if(!/^[A-Z]{5}$/.test(call))throw Error("Appel d’arrêt absent ou ambigu : "+name);return {name,position:i+1,order:stopOrder(x.code,level,sense,i+1),call};});return {id:d.id,title:d.title,order1:stopOrder(x.code,level,1),order2:stopOrder(x.code,level,2),first:stops(d.first,1),second:stops(d.second,2)};});
 return {id:x.id,family:x.family,code:x.code,call:x.call,name:x.name,dessertes};};
 const children=s.family==="SF"?services.filter(x=>x.parentId===s.id):[];
 if(s.family==="SF"&&!children.length)throw Error("Le SF ne contient encore aucune desserte rattachée.");
 const base=toPublic(s);
 return {...base,...serviceRefs(geo,s),perimeterCode:s.perimeterCode,variants:s.variants?.length?s.variants:[s.code],children:children.map(toPublic),published:true};
}
