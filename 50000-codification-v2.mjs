// Règles des grilles corrigées approuvées. Le stockage historique reste indépendant.
import {designations} from "./50000-atelier.mjs?v=20261207-02";
export const levels={"SR":"DEFGH","SD":"DEFGH","SN":"DEFGH","ST":"LMNOP","SS":"QRSTU"};
export const categories=["normal","SE","SX","SY","SZ"];
export const labels={"SF":"Services ferroviaires","SR":"Service régional","SD":"Service diamétral","SN":"Service national","ST":"Service transfrontalier","SS":"Service saisonnier"};
export function allowedCodes(perimeterCode,family){
 if(!/^5[1-4]\d{3}$/.test(perimeterCode)||![0,20,35].includes(Number(perimeterCode.slice(-2))))throw Error("Code de périmètre invalide.");
 const n=Number(perimeterCode),main=n%100===0;
 let offsets=family==="SD"?[51,52,53,54]:family==="SN"?[56,57,58,59]:["SF","SR","ST","SS"].includes(family)?Array.from({length:main?19:14},(_,i)=>i+1).filter(i=>i%5!==0):[];
 return offsets.map(i=>String(n+i));
}

export function detailedOrder(code,letter,sense,position=0){
 if(!/^5[1-4]\d{3}$/.test(code)||! /^[D-HL-PQ-U]$/.test(letter)||![1,2].includes(sense)||!Number.isInteger(position)||position<0||position>49)throw Error("Ordre non conforme.");
 return letter+String((Number(code.slice(0,2))+5)*100+(sense===2?50:0)+position);
}

export function gridRows(p){
 const out=[];
 for(const f of ["SR","ST","SS","SD","SN"]){
  const first=levels[f][0];
  for(const code of allowedCodes(p,f)){
   for(const [ord,name] of [[first+p.slice(0,2)+"00","SERVICES FERROVIAIRES NON ATTRIBUÉS"],[first+"5550","ORIGINE ↔ ÉTAPE ↔ TERMINUS"],[first+"5560","ORIGINE → ÉTAPE → TERMINUS"],[first+"5565","TERMINUS → ÉTAPE → ORIGINE"]])out.push({family:f,code,order:ord,call:"SFXXX",name,category:"header"});
   for(const l of levels[f])for(const sense of [1,2])for(const category of categories)out.push({family:f,code,order:detailedOrder(code,l,sense),call:(category==="normal"?f:category)+"XXX",name:labels[f].toUpperCase()+" "+(category==="normal"?(l===first?"GLOBAL ":"PARTIEL ")+(sense===1?"ORIGINE → ÉTAPE → TERMINUS":"TERMINUS → ÉTAPE → ORIGINE"):category==="SE"?"EXCEPTIONNEL NON ATTRIBUÉ":"DÉVIÉ NON ATTRIBUÉ"),letter:l,sense,category});
  }
 }
 return out.sort((a,b)=>a.code.localeCompare(b.code)||Object.keys(levels).indexOf(a.family)-Object.keys(levels).indexOf(b.family));
}

export function rootOf(rows,row){
 if(["SF","SN"].includes(row.family))return row;
 const parent=rows.find(x=>x.id===row.parentId);
 if(!parent)throw Error("Rattachement absent : "+row.code);
 if(parent.family==="SF")return parent;
 if(row.family==="SD"&&parent.family==="SR"){const root=rows.find(x=>x.id===parent.parentId&&x.family==="SF");if(root)return root;}
 throw Error("Rattachement non autorisé : "+row.code);
}

export function validateRegistryV2(p,rows){
 const ids=new Set(),used=new Set(),owners=new Map();
 for(const r of rows){
  if(!r.id||!/^[a-zA-Z0-9_-]{1,80}$/.test(r.id)||ids.has(r.id))throw Error("Identifiant en double ou invalide.");ids.add(r.id);
  if(!allowedCodes(p,r.family).includes(r.code))throw Error("Code hors grille : "+r.family+" "+r.code);
  if(r.perimeterCode!==p||!r.name?.trim()||!new RegExp("^"+r.family+"[A-Z]{3}$").test(r.call))throw Error("Périmètre, appel ou désignation non conforme : "+r.code);
  if(!["brouillon","a-valider","valide","publie"].includes(r.state))throw Error("État invalide.");
  if(r.family==="SF"){
   if(r.parentId||!Array.isArray(r.variants)||!r.variants.includes(r.code)||new Set(r.variants).size!==r.variants.length)throw Error("Réservation SF incomplète.");
   for(const c of r.variants){if(!allowedCodes(p,"SF").includes(c)||owners.has(c))throw Error("Code SF déjà réservé ou hors grille : "+c);owners.set(c,r.id);}
  }else{
   const key=r.family+":"+r.code;if(used.has(key))throw Error("Code déjà attribué à cette famille : "+key);used.add(key);
   if(r.family==="SN"&&r.parentId)throw Error("SN directement rattaché au périmètre.");
   if(!Array.isArray(r.slots))throw Error("Trajets non conformes.");
   const slots=new Set();
   for(const t of r.slots){
    if(typeof t.letter!=="string"||t.letter.length!==1||!levels[r.family]?.includes(t.letter)||!categories.includes(t.category)||typeof t.tripId!=="string"||!t.tripId||slots.has(t.letter+":"+t.category))throw Error("Emplacement de trajet invalide ou répété.");
    if(t.category!=="normal"&&(!new RegExp("^"+t.category+"[A-Z]{3}$").test(t.call)||!t.name?.trim()))throw Error("Appel et désignation de la variante "+t.category+" requis.");
    slots.add(t.letter+":"+t.category);
   }
  }
 }
 for(const r of rows.filter(x=>!["SF","SN"].includes(x.family))){
  const parent=rootOf(rows,r);
  if(["SR","ST","SS"].includes(r.family)&&owners.get(r.code)!==parent.id)throw Error("Le code "+r.code+" doit être réservé au SF de rattachement.");
 }
 if(JSON.stringify(rows).length*3>850000)throw Error("Registre trop volumineux ; aucun enregistrement effectué.");
 return true;
}

export function groupRows(rows,root){return rows.filter(r=>r.id===root.id||rootOf(rows,r).id===root.id)}

export function buildSnapshot(p,rows,root,resolve,stopLookup,refs){
 validateRegistryV2(p,rows);if(!["SF","SN"].includes(root.family))throw Error("Sélectionnez un SF ou un SN.");
 const members=groupRows(rows,root);
 if(root.family==="SF"&&members.length===1)throw Error("Le SF ne contient aucun service.");
 const toPublic=r=>{
  if(r.family!=="SF"&&!r.slots.length)throw Error("Aucun trajet pour "+r.family+" "+r.code);
  const ts=(r.slots||[]).slice().sort((a,b)=>a.letter.localeCompare(b.letter)||categories.indexOf(a.category)-categories.indexOf(b.category)).map(s=>{
   const t=resolve(s.tripId);
   if(!t||t.perimeterCode!==p||!t.validated)throw Error("Trajet non validé, modifié ou réaffecté : "+s.tripId);
   const make=(seq,sense)=>seq.map((name,i)=>{const entry=stopLookup(name);if(!entry||! /^[A-Z]{5}$/.test(entry.call))throw Error("APPEL d’arrêt absent ou ambigu : "+name);return {name:entry.name,call:entry.call,order:detailedOrder(r.code,s.letter,sense,i+1),position:i+1};});
   return {id:t.id,...designations(t),letter:s.letter,category:s.category,call:s.category==="normal"?r.call:s.call,order1:detailedOrder(r.code,s.letter,1),order2:detailedOrder(r.code,s.letter,2),first:make(t.first,1),second:make(t.second,2)};
  });
  const first=levels[r.family]?.[0]||"D";
  const founder=ts.find(t=>t.letter===first&&t.category==="normal");
  return {id:r.id,family:r.family,code:r.code,call:r.call,name:r.name,parentId:r.parentId||"",order:first+p.slice(0,2)+"00",headerOrders:[first+"5550",first+"5560",first+"5565"],...(founder?{founder:{title:founder.title,title1:founder.title1,title2:founder.title2}}:{}),dessertes:ts};
 };
 return {...toPublic(root),id:root.id,family:root.family,perimeterCode:p,perimeter:refs.perimeter,publicRef:refs.publicRef,adminRef:refs.adminRef,variants:root.variants||[root.code],children:members.filter(r=>r.id!==root.id).map(toPublic),published:true};
}

export function snapshotRows(s){
 const out=[],p=s.perimeterCode;
 for(const x of [s,...(s.children||[])]){
 const l=levels[x.family]?.[0]||"D";
 out.push([p,x.code,x.order||l+p.slice(0,2)+"00",x.call,x.name]);
 if(x.family!=="SF"){
 const f=x.founder||{title:"ORIGINE ↔ ÉTAPE ↔ TERMINUS",title1:"ORIGINE → ÉTAPE → TERMINUS",title2:"TERMINUS → ÉTAPE → ORIGINE"};
 for(const [i,k] of ["5550","5560","5565"].entries())out.push([p,x.code,l+k,s.call,[f.title,f.title1,f.title2][i]]);
 }
 const trips=x.dessertes||[];
 // Grouper par niveau puis par sens : normal, exceptionnel, déviations.
 for(const letter of [...new Set(trips.map(t=>t.letter))])for(const i of [0,1])for(const t of trips.filter(t=>t.letter===letter)){
 const seq=i?t.second:t.first;
 out.push([p,x.code,t["order"+(i+1)],t.call||x.call,t["title"+(i+1)]||t.title+" — SENS "+(i+1)]);
 for(const st of seq)out.push([p,x.code,st.order,st.call,st.name]);
 }
 }
 return out;
}
