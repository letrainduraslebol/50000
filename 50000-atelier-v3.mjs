// Règles du nouvel atelier. Aucune écriture ni dépendance au navigateur.
import {parts,designations,normal,mergePair} from "./50000-atelier.mjs?v=20261208-10";
import {validateStops} from "./50000-travail.mjs";
export const families=["SR","ST","SS","SD","SN"];
export const letters={SR:"DEFGH",ST:"LMNOP",SS:"QRSTU",SD:"DEFGH",SN:"DEFGH"};
export const categories=["normal","SE","SW","SX","SY","SZ"];
export const labels={SR:"RÉGIONAL",ST:"TRANSFRONTALIER",SS:"SAISONNIER",SD:"DIAMÉTRAL",SN:"NATIONAL"};
export function codesFor(p,f){
 if(!/^5[1-4]\d{3}$/.test(p)||![0,20,35].includes(Number(p.slice(-2)))||!families.includes(f))throw Error("Périmètre ou famille non conforme.");
 const n=Number(p),count=n%100===0?19:14;
 return (f==="SD"?[51,52,53,54]:f==="SN"?[56,57,58,59]:Array.from({length:count},(_,i)=>i+1).filter(i=>i%5!==0)).map(i=>String(n+i));
}
export function order(code,l,sense,position=0){
 if(!/^5[1-4]\d{3}$/.test(code)||! /^[D-HL-PQ-U]$/.test(l)||![1,2].includes(sense)||!Number.isInteger(position)||position<0||position>49)throw Error("Ordre non conforme.");
 return l+((Number(code.slice(0,2))+5)*100+(sense===2?50:0)+position);
}
export function headerOrders(code,f){const l=letters[f]?.[0];if(!l)throw Error("Famille non conforme.");return [l+code.slice(0,2)+"00",l+"5550",l+"5560",l+"5565"];}
export function slotKey(s){return [s.code,s.family,s.letter,s.category].join(":");}
export function* blankRows(p,perimeterCall){
 const codes=[...new Set(families.flatMap(f=>codesFor(p,f)))].sort();
 for(const code of codes)for(const f of families.filter(f=>codesFor(p,f).includes(code))){
  const header=headerOrders(code,f);
  for(const [i,name] of ["SERVICES FERROVIAIRES NON ATTRIBUÉS","ORIGINE ↔ ÉTAPE ↔ TERMINUS","ORIGINE → ÉTAPE → TERMINUS","TERMINUS → ÉTAPE → ORIGINE"].entries())yield [p,code,header[i],perimeterCall,"SFXXX",name];
  for(const l of letters[f])for(const sense of [1,2])for(const cat of categories){
   const call=(cat==="normal"?f:cat)+"XXX",parent=cat==="normal"?"SFXXX":f+"XXX";
   const d=sense===1?"ORIGINE → ÉTAPE → TERMINUS":"TERMINUS → ÉTAPE → ORIGINE";
   yield [p,code,order(code,l,sense),parent,call,"SERVICE "+labels[f]+" "+(cat==="normal"?(l===letters[f][0]?"GLOBAL":"PARTIEL"):cat==="SE"?"EXCEPTIONNEL":"DÉVIÉ")+" "+d];
   for(let i=1;i<=49;i++)yield [p,code,order(code,l,sense,i),call,"ARRET","ARRET NON ATTRIBUÉ"];
  }
 }
}
export function cleanTrip(t){
 const x=parts(t),clean=s=>String(s??"").trim().toUpperCase();
 const trip={origin:clean(x.origin),stage:clean(x.stage),terminus:clean(x.terminus),via:clean(t.via).replace(/^(?:VIA\s+)+/i,"").trim(),comment:String(t.comment??"").trim(),first:(t.first||[]).map(clean),second:(t.second||[]).map(clean)};
 return {...trip,...designations(trip)};
}
export const needsStage=t=>(t.first?.length||0)>2||(t.second?.length||0)>2;
export function stageCandidates(t){
 const b=new Set((t.second||[]).slice(1,-1).map(normal));
 return [...new Map((t.first||[]).slice(1,-1).filter(n=>n&&b.has(normal(n))).map(n=>[normal(n),n])).values()];
}
export function recoverStage(t,source){
 if(t.stage||!needsStage(t))return {trip:t,proposed:false};
 const candidates=stageCandidates(t),stage=source?.stage||(candidates.length===1?candidates[0]:"");
 return {trip:stage?cleanTrip({...t,stage}):t,proposed:!!stage};
}
export function checkTrip(t,stops,requireStage=true){
 validateStops(t.first,t.second);
 if(!t.origin||!t.terminus)throw Error("L’origine et le terminus sont nécessaires.");
 if(requireStage&&needsStage(t)&&!String(t.stage||"").trim())throw Error("ÉTAPE À RENSEIGNER : ce trajet dessert des arrêts intermédiaires. Indiquez son étape dans la désignation.");
 if(t.first.some((x,i)=>t.first.slice(0,i).some(n=>normal(n)===normal(x)))||t.second.some((x,i)=>t.second.slice(0,i).some(n=>normal(n)===normal(x))))throw Error("Un arrêt est répété dans un sens. Contrôlez le trajet.");
 if(stops)for(const s of [...t.first,...t.second])if(!stops.get(normal(s)))throw Error("APPEL absent ou ambigu pour "+s+". Vérifiez le référentiel 00954.");
 return true;
}
export function stopMap(entries){
 const m=new Map();for(const e of entries){const k=normal(e.name);if(m.has(k)&&m.get(k)?.call!==e.call)m.set(k,null);else if(!m.has(k))m.set(k,e);}return m;
}
export function fusion(trips){
 if(trips.length<2)throw Error("Sélectionnez au moins deux blocs.");
 let t=cleanTrip(trips[0]),ambiguous=false;
 t.comment=[...new Map(trips.map(x=>String(x.comment??"").trim()).filter(Boolean).map(c=>[normal(c),c])).values()].join(" / ");
 const vias=[...new Map(trips.map(x=>String(x.via??"").trim().replace(/^(?:VIA\s+)+/i,"").trim()).filter(Boolean).map(v=>[normal(v),v])).values()];
 const viaConflict=vias.length>1;
 if(!t.via&&vias.length===1)t.via=vias[0];
 if(viaConflict){t.via="";ambiguous=true;}
 for(const x of trips.slice(1)){const merged=mergePair(t,x);ambiguous||=merged.ambiguous;t={...t,...merged};}
 if(normal(t.first[0])!==normal(trips[0].first[0])||normal(t.first.at(-1))!==normal(trips[0].first.at(-1)))ambiguous=true;
 return {...cleanTrip(t),ambiguous,viaConflict};
}
// Un bloc importé ne mélange pas automatiquement plusieurs variantes. Un retour
// manquant est une proposition explicite, à confirmer pendant l'examen.
export function pairImports(variants){
 const remaining=variants.slice(),out=[];
 while(remaining.length){
  const a=remaining.shift(),matches=remaining.map((b,i)=>({b,i})).filter(({b})=>normal(b.origin)===normal(a.destination)&&normal(b.destination)===normal(a.origin)&&b.routeId===a.routeId);
  const exact=matches.filter(({b})=>JSON.stringify(b.stops.map(normal))===JSON.stringify(a.stops.map(normal).reverse()));
  const m=exact.length===1?exact[0]:matches.length===1?matches[0]:null;
  const b=m?remaining.splice(m.i,1)[0]:null;
  out.push({trip:cleanTrip({origin:a.origin,stage:"",terminus:a.destination,first:a.stops,second:b?b.stops:[...a.stops].reverse()}),reverseProposed:!b,signatures:[a.signature,...(b?[b.signature]:[])].sort(),sourceRoutes:[a,...(b?[b]:[])].map(v=>({routeId:v.routeId,routeName:v.routeName,signature:v.signature}))});
 }
 return out;
}
export function validateFamily(p,g,groups,blocks,stops){
 if(!/^SF[A-Z]{3}$/.test(g.call||"")||!g.name?.trim())throw Error("Renseignez l’APPEL SF à cinq lettres et la désignation.");
 if(groups.some(x=>x.id!==g.id&&x.call===g.call))throw Error("APPEL SF déjà utilisé.");
 if(!g.slots?.length)throw Error("Affectez les trajets à la nomenclature.");
 const fs=new Set(g.slots.map(s=>s.family));
 if(fs.has("SN")&&fs.size>1)throw Error("Un SF national ne comprend que des SN.");
 const used=new Set(),calls=new Map(),normalSlots=new Set(g.slots.filter(s=>s.category==="normal").map(s=>[s.code,s.family,s.letter].join(":")));
 for(const s of g.slots){
  if(!codesFor(p,s.family).includes(s.code)||!letters[s.family].includes(s.letter)||!categories.includes(s.category))throw Error("Emplacement hors codification.");
  const key=slotKey(s);if(used.has(key))throw Error("Emplacement en double.");used.add(key);
  if(groups.some(x=>x.id!==g.id&&x.slots?.some(z=>z.code===s.code)))throw Error("Ce code appartient déjà à un autre SF.");
  const prefix=s.category==="normal"?s.family:s.category;
  if(!new RegExp("^"+prefix+"[A-Z]{3}$").test(s.call||""))throw Error("APPEL "+prefix+" à cinq lettres requis.");
  const callKey=[s.code,s.family,s.category].join(":");
  if(calls.has(callKey)&&calls.get(callKey)!==s.call)throw Error("Un même service ou une même déclinaison doit conserver son APPEL.");
  calls.set(callKey,s.call);
  if(s.category!=="normal"&&!normalSlots.has([s.code,s.family,s.letter].join(":")))throw Error("Affectez le parcours normal du niveau avant sa déclinaison.");
  const b=blocks.get(s.blockId);if(!b||b.trashedAt||!g.members.includes(s.blockId)||b.stage!==6)throw Error("Trajet non rassemblé ou non validé.");
  checkTrip(b.trip,stops);
 }
 if(g.members.some(id=>!g.slots.some(s=>s.blockId===id)))throw Error("Il reste des trajets du rassemblement non affectés.");
 const ranked=g.slots.slice().sort((a,b)=>families.indexOf(a.family)-families.indexOf(b.family)||a.code.localeCompare(b.code));
 const founder=ranked[0].family;
 if(!ranked.some(s=>s.code===g.founderCode&&s.family===founder&&s.letter===letters[founder][0]&&s.category==="normal"))throw Error("Choisissez le code fondateur parmi les parcours globaux de la famille prioritaire.");
 for(const code of new Set(g.slots.map(s=>s.code))){
  const members=g.slots.filter(s=>s.code===code),f=members.slice().sort((a,b)=>families.indexOf(a.family)-families.indexOf(b.family))[0].family;
  if(!members.some(s=>s.family===f&&s.letter===letters[f][0]&&s.category==="normal"))throw Error("Le code "+code+" doit avoir un trajet global fondateur.");
 }
 return true;
}
export function familyRows(p,pc,g,groups,blocks,stops,strict=true){
 if(strict)validateFamily(p,g,groups,blocks,stops);
 if(!g.slots?.length)return [];
 const founder=g.founderCode&&g.slots.some(s=>s.code===g.founderCode)?g.founderCode:g.slots[0].code;
 const out=[],codes=[founder,...[...new Set(g.slots.map(s=>s.code))].filter(c=>c!==founder).sort()];
 for(const code of codes){
  const root=code===founder?p:founder,ss=g.slots.filter(s=>s.code===code);
  const f=ss.slice().sort((a,b)=>families.indexOf(a.family)-families.indexOf(b.family))[0].family;
  const slot=ss.find(s=>s.family===f&&s.letter===letters[f][0]&&s.category==="normal"),d=slot?designations(blocks.get(slot.blockId).trip):{title:"ORIGINE ↔ ÉTAPE ↔ TERMINUS",title1:"ORIGINE → ÉTAPE → TERMINUS",title2:"TERMINUS → ÉTAPE → ORIGINE"};
  const h=headerOrders(code,f);
  if(code===founder)out.push([root,code,h[0],pc,g.call,g.name]);
  for(const [i,name] of [d.title,d.title1,d.title2].entries())out.push([root,code,h[i+1],pc,g.call,name]);
  for(const family of families)for(const l of letters[family])for(const sense of [1,2])for(const cat of categories){
   const s=ss.find(s=>s.family===family&&s.letter===l&&s.category===cat);if(!s)continue;
   const t=blocks.get(s.blockId).trip,ds=designations(t),normalSlot=ss.find(z=>z.family===family&&z.letter===l&&z.category==="normal");
   const parent=cat==="normal"?g.call:normalSlot?.call||family+"XXX";
   const tag=cat==="normal"?(l===letters[family][0]?"GLOBAL":"PARTIEL"):cat==="SE"?"EXCEPTIONNEL":"DÉVIÉ";
   out.push([root,code,order(code,l,sense),parent,s.call,"SERVICE "+labels[family]+" "+tag+" "+(sense===1?ds.title1:ds.title2)]);
   for(const [i,n] of (sense===1?t.first:t.second).entries()){const e=stops.get(normal(n));out.push([root,code,order(code,l,sense,i+1),s.call,e?.call||"ARRET",e?.name||n]);}
  }
 }
 return out;
}

export function makeSnapshot(p,pc,g,groups,blocks,stops,refs){
 const rows=familyRows(p,pc,g,groups,blocks,stops),children=[];
 for(const code of [g.founderCode,...[...new Set(g.slots.map(s=>s.code))].filter(c=>c!==g.founderCode).sort()])for(const family of families){
  const slots=g.slots.filter(s=>s.code===code&&s.family===family);if(!slots.length)continue;
  const call=slots.find(s=>s.category==="normal")?.call,base=letters[family][0];
  const dessertes=slots.slice().sort((a,b)=>a.letter.localeCompare(b.letter)||categories.indexOf(a.category)-categories.indexOf(b.category)).map(s=>{
   const t=blocks.get(s.blockId).trip,d=designations(t);
   const seq=(list,sense)=>list.map((n,i)=>{const e=stops.get(normal(n));return {name:e.name,call:e.call,position:i+1,order:order(code,s.letter,sense,i+1)};});
   return {id:s.blockId,...d,letter:s.letter,category:s.category,call:s.call,order1:order(code,s.letter,1),order2:order(code,s.letter,2),first:seq(t.first,1),second:seq(t.second,2)};
  });
  children.push({id:g.id+"-"+code+"-"+family,family,code,call,name:"SERVICE "+labels[family],parentId:g.id,order:base+code.slice(0,2)+"00",headerOrders:headerOrders(code,family).slice(1),dessertes});
 }
 children[0].rowsFormat="atelier3";children[0].nomenclatureRows=rows;
 return {id:g.id,family:"SF",code:g.founderCode,call:g.call,name:g.name,dessertes:[],children,perimeter:pc,perimeterCode:p,variants:[...new Set(g.slots.map(s=>s.code))].sort(),publicRef:refs.publicRef,adminRef:refs.adminRef,published:true};
}

// A copy has its own identity and progress. It does not inherit membership,
// publication, source-consumption, import signatures or any code allocation.
export function duplicateBlock(source,id,perimeterCode,trip=source.trip){
 if(!source?.id||!id||id===source.id||!perimeterCode||!trip)throw Error("Bloc à dupliquer non valide.");
 return {id,sourceKind:"duplication",copiedFrom:source.id,perimeterCode,stage:3,trip:cleanTrip(trip),sourceIds:[],reverseProposed:!!source.reverseProposed,stageProposal:!!source.stageProposal};
}

// Reversible deletion. Preserve the full original record and workflow stage.
export function trashBlock(b,groups,at){
 if(!b||b.trashedAt||b.cancelled)throw Error("Bloc indisponible ou déjà dans la corbeille.");
 if(b.consumedBy)throw Error("Ce bloc est une source de fusion. Annulez d’abord la fusion si vous souhaitez le supprimer.");
 if(b.groupId||groups.some(g=>!g.cancelled&&((g.members||[]).includes(b.id)||(g.slots||[]).some(s=>s.blockId===b.id))))throw Error("Ce bloc est rattaché à un service. Retirez-le d’abord du rassemblement.");
 if(!at)throw Error("Date de mise à la corbeille manquante.");
 return {...b,trashedAt:at};
}
export function restoreBlock(b){
 if(!b?.trashedAt)throw Error("Bloc absent de la corbeille.");
 const {trashedAt,...rest}=b;return rest;
}
