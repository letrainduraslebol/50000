import * as C from "./50000-atelier-v3.mjs?v=20261218-1";
import {normal,designations} from "./50000-atelier.mjs?v=20261208-10";
const esc=s=>String(s??"").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&#39;");
const $=id=>document.getElementById(id);
const btn=(id,label,cls="")=>'<button type="button" id="'+id+'" class="'+cls+'">'+esc(label)+'</button>';
const opts=(rows,value="")=>rows.map(([v,l])=>'<option value="'+esc(v)+'" '+(v===value?"selected":"")+'>'+esc(l)+'</option>').join("");
const blockKey=id=>"registre-atelier3-bloc-"+id;
const groupKey=id=>"registre-atelier3-groupe-"+id;
const names={2:"À TRIER",3:"À EXAMINER",4:"EXAMINÉ — À FUSIONNER OU CONSERVER",5:"À CONTRÔLER",6:"PRÊT À RASSEMBLER"};
const stageTitles={3:"EXAMEN DES BLOCS",4:"FUSION DES BLOCS",5:"EXAMEN DES TRAJETS",6:"RASSEMBLEMENT",7:"SERVICES FERROVIAIRES",8:"CLASSEMENT FINAL",9:"VÉRIFICATION ET PUBLICATION"};
const blockState=b=>b.trashedAt?"CORBEILLE":b.consumedBy?"FUSIONNÉ":b.groupId?"RASSEMBLÉ":b.cancelled?"ANNULÉ":names[b.stage]||"À EXAMINER";
const active=b=>!b.cancelled&&!b.consumedBy&&!b.trashedAt;
const value=(id)=>$(id)?.value||"";
const uuid=()=>crypto.randomUUID();
const visibleDesignations=t=>designations(C.needsStage(t)&&!t.stage?{...t,stage:"ÉTAPE À RENSEIGNER"}:t);
const tripLabel=b=>b?.trip?visibleDesignations(b.trip).title:"Trajet introuvable";
const commentLine=t=>t?.comment?.trim()?'<span class="a3-comment"><strong>COMMENTAIRE :</strong> '+esc(t.comment)+'</span>':"";
const blockSearch=b=>normal([tripLabel(b),b.trip.comment||"",...b.trip.first,...b.trip.second].join(" "));
const blockCard=(b,state)=>'<span class="a3-block-info"><strong class="a3-block-title">'+esc(tripLabel(b))+'</strong><span class="a3-block-state">'+esc((b.copiedFrom?"COPIE — ":"")+state)+'</span>'+commentLine(b.trip)+'<span class="a3-stop-count">'+b.trip.first.length+' arrêts — sens 1 · '+b.trip.second.length+' arrêts — sens 2</span></span>';
const stageNotice=b=>b.stageProposal?'<p class="a3-warning">ÉTAPE PROPOSÉE : '+esc(b.trip.stage)+' — vérifiez ou corrigez cette étape avant de poursuivre.</p>':C.needsStage(b.trip)&&!b.trip.stage?'<p class="a3-warning">ÉTAPE À RENSEIGNER — ce trajet comporte des arrêts intermédiaires.</p>':"";
// Déclinaison du document territorial : la classe dépend de l'entité,
 // jamais uniquement des deux derniers chiffres de l'ORDRE.
function nomenclatureRowClass(r){
 const order=String(r[2]),call=String(r[4]);
 if(/^A/.test(order))return "a3-doc-rm";
 if(/^B/.test(order))return call.startsWith("SC")?"a3-doc-sc":"a3-doc-sg";
 if(/^C/.test(order))return call.startsWith("PL")?"a3-doc-pl":"a3-doc-p";
 if(call.startsWith("SF")&&/^[D-HL-PQ-U]5[1-4]00$/.test(order))return "a3-doc-sf";
 if(/^[D-HL-PQ-U]5550$/.test(order))return "a3-doc-code";
 if(/^[D-HL-PQ-U]55(?:60|65)$/.test(order))return "a3-doc-direction";
 if(/^[D-HL-PQ-U](?:56|57|58|59)(?:00|50)$/.test(order))return "a3-doc-trip";
 return "a3-doc-stop";
}
function table(rows){
 return '<div class="a3-table-wrap a3-nomenclature-wrap"><table class="a3-table a3-nomenclature"><colgroup><col class="a3-doc-short"><col class="a3-doc-short"><col class="a3-doc-short"><col class="a3-doc-parent"><col class="a3-doc-short"><col class="a3-doc-name"></colgroup><thead><tr>'+["RACINE","CODE","ORDRE","RATTACHEMENT","APPEL","DÉSIGNATION"].map(x=>'<th scope="col">'+x+'</th>').join("")+'</tr></thead><tbody>'+rows.map(r=>'<tr class="'+nomenclatureRowClass(r)+'">'+r.map(x=>'<td>'+esc(x)+'</td>').join("")+'</tr>').join("")+'</tbody></table></div>';
}
function readOnly(t){const d=visibleDesignations(t);return '<h3>'+esc(d.title)+'</h3>'+commentLine(t)+'<div class="a3-directions">'+[["SENS 1",d.title1,t.first],["SENS 2",d.title2,t.second]].map(([l,name,seq])=>'<div><h4>'+l+' — '+esc(name)+'</h4><ol>'+seq.map(n=>'<li>'+esc(n)+'</li>').join("")+'</ol></div>').join("")+'</div>';}
function editor(t,reference){
 const d=visibleDesignations(t);
 return '<div class="a3-editor"><div class="a3-title-actions"><button type="button" class="secondary" data-stop-action="swap-title">⇄ ÉCHANGER ORIGINE ET TERMINUS</button><button type="button" class="accent" data-stop-action="swap-trip">⇄ INVERSER LE TRAJET COMPLET</button></div><div class="a3-fields">'+["origin","stage","terminus"].map((k,i)=>'<label>'+["ORIGINE","ÉTAPE","TERMINUS"][i]+'<input id="a3-'+(k==="stage"?"trip-stage":k)+'" value="'+esc(t[k]||"")+'"'+(k==="stage"?' list="a3-stage-options" placeholder="Indiquer l’étape du trajet"':"")+'></label>').join("")+'</div><div class="a3-trip-notes"><label class="a3-via-field">VIA (FACULTATIF)<input id="a3-via" value="'+esc(t.via||"")+'" placeholder="Précision d’itinéraire, si nécessaire"></label><label class="a3-comment-field">COMMENTAIRE (FACULTATIF)<input id="a3-comment" value="'+esc(t.comment||"")+'" placeholder="Omnibus, semi-direct, travaux…"></label></div><datalist id="a3-stage-options">'+C.stageCandidates(t).map(n=>'<option value="'+esc(n)+'"></option>').join("")+'</datalist><p class="a3-stage-rule">L’étape est obligatoire si le trajet dessert un arrêt intermédiaire. Elle reste librement modifiable ; le titre des deux sens est actualisé automatiquement.</p><h3 id="a3-title">'+esc(d.title)+'</h3><div class="a3-direction-actions"><button type="button" class="secondary" data-stop-action="swap">⇄ ÉCHANGER LES DEUX SENS</button><button type="button" class="secondary" data-stop-action="reverse-both">↕ INVERSER L’ORDRE DES DEUX LISTES</button></div><div class="a3-directions">'+["first","second"].map((k,i)=>'<div data-direction="'+k+'"><h4 id="a3-dir-'+k+'">'+esc("SENS "+(i+1)+" — "+(i?d.title2:d.title1))+'</h4><button type="button" class="secondary a3-reverse" data-stop-action="reverse">↕ INVERSER L’ORDRE DES ARRÊTS</button><div class="a3-add-stop"><label>POSITION<input class="a3-insert-position" type="number" min="1" max="'+(t[k].length+1)+'" step="1" placeholder="Fin" aria-label="Position du nouvel arrêt, sens '+(i+1)+'"></label><button type="button" class="secondary" data-stop-action="add">+ AJOUTER UN ARRÊT</button></div><div class="a3-stops">'+t[k].map((n,j)=>stopRow(n,j)).join("")+'</div></div>').join("")+'</div><datalist id="a3-stop-list">'+reference.map(e=>'<option value="'+esc(e.name)+'">'+esc(e.call)+'</option>').join("")+'</datalist></div>';
}
function stopRow(n,i){return '<div class="a3-stop"><span>'+Number(i+1)+'</span><input aria-label="Arrêt '+(i+1)+'" list="a3-stop-list" value="'+esc(n)+'"><button type="button" class="secondary" data-stop-action="up" aria-label="Monter">↑</button><button type="button" class="secondary" data-stop-action="down" aria-label="Descendre">↓</button><button type="button" class="danger" data-stop-action="delete" aria-label="Supprimer">×</button></div>';}
function readTrip(){return C.cleanTrip({origin:value("a3-origin"),stage:value("a3-trip-stage"),terminus:value("a3-terminus"),via:value("a3-via"),comment:value("a3-comment"),...Object.fromEntries(["first","second"].map(k=>[k,[...document.querySelectorAll('[data-direction="'+k+'"] .a3-stop input')].map(e=>e.value.trim())]))});}
let editorDirty=false;
const discardOk=()=>!editorDirty||confirm("Des modifications ne sont pas enregistrées. Les abandonner ?");
window.addEventListener("beforeunload",e=>{if(editorDirty){e.preventDefault();e.returnValue="";}});
function wireEditor(host){
 editorDirty=false;
 host.oninput=e=>{if(e?.target?.matches(".a3-insert-position")){e.target.setCustomValidity("");return;}editorDirty=true;const d=visibleDesignations(readTrip());$("a3-title").textContent=d.title;$("a3-dir-first").textContent="SENS 1 — "+d.title1;$("a3-dir-second").textContent="SENS 2 — "+d.title2;};
 const renumber=list=>{
  [...list.children].forEach((el,i)=>{el.firstElementChild.textContent=i+1;el.querySelector("input").setAttribute("aria-label","Arrêt "+(i+1));});
  const pos=list.closest("[data-direction]").querySelector(".a3-insert-position");
  pos.max=String(list.children.length+1);pos.setCustomValidity("");
  if(pos.value&&Number(pos.value)>Number(pos.max))pos.value="";
 };
 const reverse=list=>{for(const r of [...list.children].reverse())list.append(r);};
 host.onclick=e=>{
  const b=e.target.closest("[data-stop-action]");if(!b)return;
  const action=b.dataset.stopAction,first=host.querySelector('[data-direction="first"] .a3-stops'),second=host.querySelector('[data-direction="second"] .a3-stops');
  editorDirty=true;
  if(action==="swap-title"||action==="swap-trip"){
   const o=host.querySelector("#a3-origin"),t=host.querySelector("#a3-terminus");
   [o.value,t.value]=[t.value,o.value];
   if(action==="swap-trip"){
    const a=[...first.children],z=[...second.children];first.replaceChildren(...z);second.replaceChildren(...a);renumber(first);renumber(second);
   }
   host.oninput();return;
  }
  if(action==="swap"){
   const a=[...first.children],z=[...second.children];first.replaceChildren(...z);second.replaceChildren(...a);renumber(first);renumber(second);return;
  }
  if(action==="reverse-both"){reverse(first);reverse(second);renumber(first);renumber(second);return;}
  const d=b.closest("[data-direction]"),list=d.querySelector(".a3-stops"),r=b.closest(".a3-stop");
  if(action==="reverse")reverse(list);
  if(action==="add"){
   const field=d.querySelector(".a3-insert-position"),n=list.children.length;
   field.setCustomValidity("");
   const pos=field.value===""?n+1:Number(field.value);
   if(field.validity.badInput||!Number.isInteger(pos)||pos<1||pos>n+1){field.setCustomValidity("Indiquez une position de 1 à "+(n+1)+".");field.reportValidity();return;}
   if(n>=49){field.setCustomValidity("Maximum de 49 arrêts par sens.");field.reportValidity();return;}
   const template=document.createElement("template");template.innerHTML=stopRow("",pos-1);
   const row=template.content.firstElementChild;list.insertBefore(row,list.children[pos-1]||null);
   field.value="";field.setCustomValidity("");renumber(list);row.querySelector("input").focus();return;
  }
  if(action==="delete")r.remove();if(action==="up"&&r.previousElementSibling)list.insertBefore(r,r.previousElementSibling);if(action==="down"&&r.nextElementSibling)list.insertBefore(r.nextElementSibling,r);
  renumber(list);
 };

}
async function hash(s){const a=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(s));return Array.from(new Uint8Array(a),b=>b.toString(16).padStart(2,"0")).join("");}
export async function collectBlocks(api){
 const map=new Map(),s=api.data();
 for(const b of s.baseline){const p=s.assignments.get(b.id)||"",t=api.workBlock(b);map.set(b.id,{id:b.id,sourceKind:"historique",perimeterCode:p,stage:p?3:2,trip:C.cleanTrip(t),reverseProposed:t.reverseProposed,sourceIds:[b.id]});}
 // Réutiliser les imports antérieurs non écartés. Les fusions historiques sont archivées.
 for(const q of s.queue){
  for(const item of C.pairImports(q.variants.filter(v=>v.review!=="ignored"))){
   const id="import-"+(await hash(JSON.stringify(item.signatures))).slice(0,40);
   map.set(id,{id,sourceKind:"import",perimeterCode:q.perimeterCode||"",stage:q.perimeterCode?3:2,trip:item.trip,reverseProposed:item.reverseProposed,signatures:item.signatures,sourceRoutes:item.sourceRoutes,sourceIds:[]});
  }
 }
 for(const r of s.records.values())if(r.type==="desserte"&&!r.fusionCancelled&&!(r.sources||[]).length){
  map.set(r.id,{id:r.id,sourceKind:"ancien bloc indépendant",perimeterCode:r.perimeterCode,stage:3,trip:C.cleanTrip(r),reverseProposed:!!r.reverseProposed,sourceIds:[r.id]});
 }
 for(const r of s.records.values())if(r.recordKind==="atelier3-bloc"){
  const old=map.get(r.blockId),b={...r.block,id:r.blockId};
  const recovered=C.recoverStage(b.trip,old?.trip);
  map.set(b.id,{...b,trip:recovered.trip,stageProposal:!!b.stageProposal||recovered.proposed});
 }
 for(const [id,b] of map){
  if(b.trip.stage)continue;
  const recovered=C.recoverStage(b.trip);
  if(recovered.proposed)map.set(id,{...b,trip:recovered.trip,stageProposal:true});
 }
 return map;
}
export function collectGroups(api){return [...api.data().records.values()].filter(r=>r.recordKind==="atelier3-groupe").map(r=>({...r.group,id:r.groupId}));}
function shell(api,title,body){editorDirty=false;document.body.classList.add("atelier-v3");api.root.classList.add("a3");api.root.innerHTML='<nav class="a3-nav" aria-label="Travail"><a href="/00980">ACCUEIL DU TRAVAIL</a><a href="/00981">IMPORTATION</a><a href="/00982">TRI</a><a href="/00983">ATELIERS</a><a href="/00984">RÉSULTATS</a></nav><h2>'+esc(title)+'</h2><p id="a3-status" role="status" aria-live="polite"></p>'+body;}
function perimeterCity(e){
 return e.v[4].replace(/^PÉRIMÈTRE (?:GESTIONNAIRE|COORDINATEUR|LOCAL)\s+/u,"").replace(/^DU\s+/u,"LE ").replace(/^DES\s+/u,"LES ").replace(/^(?:DE\s+|D[’'])/u,"");
}
function perimLinks(api,phase){
 const regions=api.geo.filter(e=>e.cls==="regroupement"),sectors=api.geo.filter(e=>e.cls==="gestionnaire"||e.cls==="coordinateur");
 const values=e=>e.v[1]==="53000"?[...e.v.slice(0,3),"RMNGE","REGROUPEMENT DES MOBILITÉS DU NORD ET DU GRAND-EST"]:e.id==="PLAYA"?[...e.v.slice(0,4),"PÉRIMÈTRE LOCAL DE AULNOYE-AYMERIES"]:e.v;
 const cols='<colgroup><col span="4" class="doc-short"><col class="doc-name"></colgroup>';
 const headers='<thead><tr>'+["ORIGINE","CODE","ORDRE","APPEL","DÉSIGNATION"].map(x=>'<th scope="col">'+x+'</th>').join("")+'</tr></thead>';
 const row=(e,region,sector)=>{
  const v=values(e),kind=v[3].slice(0,2).toLowerCase(),isPerim=api.perims.some(p=>p.id===e.id);
  const search=[...v,...values(region),...(sector?values(sector):[])].join(" ");
  return '<tr class="row-'+kind+'"'+(isPerim?' data-perim data-search="'+esc(search)+'"':'')+'>'+v.map((x,i)=>'<td>'+(isPerim&&i===4?'<a href="'+esc(api.url(phase,e))+'" aria-label="'+esc(v.join(" — "))+'">'+esc(x)+'</a>':esc(x))+'</td>').join("")+'</tr>';
 };
 const groups=regions.map(r=>{
  const v=values(r),own=sectors.filter(e=>e.group===r.id);
  const sectorBody=sec=>'<tbody data-sector="'+esc(sec.id)+'">'+row(sec,r,sec)+api.perims.filter(e=>e.sector===sec.id).map(e=>row(e,r,sec)).join("")+'</tbody>';
  const tables=own.filter(sec=>sec.cls==="gestionnaire").map(sec=>'<table class="doc-table" aria-label="'+esc(sec.v[4])+'">'+cols+sectorBody(sec)+own.filter(e=>e.cls==="coordinateur"&&e.v[0]===sec.v[1]).map(sectorBody).join("")+'</table>').join("");
  return '<section class="doc-region" data-region id="a3-region-'+esc(v[1])+'" aria-label="'+esc(v[4])+'"><table class="doc-table" aria-label="'+esc(v[4])+'">'+cols+headers+'<tbody>'+row(r,r,null)+'</tbody></table>'+tables+'</section>';
 }).join("");
 return '<div class="nomenclature-doc a3-territory-doc"><div class="doc-search"><label for="a3-perim-search">RECHERCHER UN PÉRIMÈTRE</label><input id="a3-perim-search" type="search" placeholder="Ville, code, APPEL, secteur ou regroupement"><p id="a3-perim-count" role="status" aria-live="polite"></p></div><div class="doc-tables">'+groups+'</div><p id="a3-perim-empty" hidden>Aucun périmètre correspondant.</p></div>';
}
function bindPerims(){
 const field=$("a3-perim-search");if(!field)return;
 const draw=()=>{
  const terms=normal(field.value).split(/[\s|]+/).filter(Boolean);
  for(const a of document.querySelectorAll("[data-perim]"))a.hidden=!terms.every(t=>normal(a.dataset.search).includes(t));
  let found=0,total=0;
  for(const s of document.querySelectorAll("[data-sector]")){
   const n=[...s.querySelectorAll("[data-perim]")].filter(a=>!a.hidden).length;s.hidden=n===0;
   if(n){found++;total+=n;}
  }
  for(const r of document.querySelectorAll("[data-region]")){
   const tables=[...r.querySelectorAll(".doc-table")];r.hidden=![...r.querySelectorAll("[data-sector]")].some(s=>!s.hidden);
   for(const t of tables.slice(1))t.hidden=![...t.querySelectorAll("[data-sector]")].some(s=>!s.hidden);
  }
  $("a3-perim-count").textContent=total+" périmètre"+(total===1?"":"s")+" — "+found+" secteur"+(found===1?"":"s");
  $("a3-perim-empty").hidden=found!==0;
 };
 field.oninput=draw;draw();
}
function status(text,error=false){const e=$("a3-status");if(e){e.textContent=text;e.className=error?"a3-error":"a3-ok";}}
let busy=false;
async function run(task){if(busy)return;busy=true;const buttons=[...document.querySelectorAll(".a3 button")].filter(b=>!b.disabled);buttons.forEach(b=>b.disabled=true);status("Enregistrement…");try{await task();}catch(e){status(e.message||String(e),true);}finally{busy=false;buttons.forEach(b=>{if(b.isConnected)b.disabled=false;});}}
const blockItem=b=>({id:blockKey(b.id),value:{type:"registre",recordKind:"atelier3-bloc",blockId:b.id,perimeterCode:b.perimeterCode,title:b.trip.title,block:b}});
const groupItem=g=>({id:groupKey(g.id),value:{type:"registre",recordKind:"atelier3-groupe",groupId:g.id,perimeterCode:g.perimeterCode,title:g.name||"Rassemblement",group:g}});
function csv(rows,name){const t="\ufeff"+[["RACINE","CODE","ORDRE","RATTACHEMENT","APPEL","DÉSIGNATION"],...rows].map(r=>r.map(s=>'"'+String(s).replace(/"/g,'""')+'"').join(";")).join("\r\n"),u=URL.createObjectURL(new Blob([t],{type:"text/csv;charset=utf-8"})),a=document.createElement("a");a.href=u;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(u),1000);}
export async function renderWork(api,phase,current){
 if(phase==="00980"){
  shell(api,"ACCUEIL DU TRAVAIL",'<section class="a3-storage"><h3>STOCKAGE PARTAGÉ — GITHUB</h3><p>Mode de travail automatique : GitHub. Firebase est réservé à la réplication et à la diffusion publique.</p><div class="a3-actions">'+btn("github-mode-switch","TRAVAILLER SUR GITHUB","accent")+btn("a3-github-check","VÉRIFIER LA CONNEXION GITHUB","secondary")+'</div><p id="a3-github-status" role="status" aria-live="polite">Connexion au stockage non encore vérifiée.</p></section><div class="a3-home">'+[["00981","1 — IMPORTATION","Charger les nouveaux trajets."],["00982","2 — TRI","Affecter chaque bloc à un périmètre."],["00983","3 À 9 — ATELIERS","Poursuivre les travaux de constitution."],["00984","RÉSULTATS","Consulter les nomenclatures finalisées."]].map(([id,t,d])=>'<a href="/'+id+'"><strong>'+t+'</strong><span>'+d+'</span></a>').join("")+'</div><div class="a3-actions"><a href="/00954">RÉFÉRENTIEL DES ARRÊTS</a>'+btn("a3-backup","EXPORTER UNE SAUVEGARDE","secondary")+btn("a3-sync","RELANCER LA SYNCHRONISATION","secondary")+'</div>');
  async function verifyGitHub(open){
 const out=$("a3-github-status");out.textContent="Vérification du stockage partagé…";
 try{const counts=await api.githubCheck();out.textContent="GITHUB CONNECTÉ — "+counts.blocks+" blocs de référence, "+counts.stops+" arrêts.";out.className="a3-ok";if(open)location.assign("/00983");}
 catch(e){out.textContent="Connexion GitHub non confirmée — "+(e.message||String(e))+". Aucun basculement vers un autre stockage.";out.className="a3-error";}
 }
 $("github-mode-switch").onclick=()=>run(()=>verifyGitHub(true));$("a3-github-check").onclick=()=>run(()=>verifyGitHub(false));
 if(api.localPending?.())api.root.insertAdjacentHTML("beforeend",'<p class="a3-warning">Des modifications locales existent encore sur cet appareil. Elles ne sont ni effacées ni écrasées. Exportez-les avec la sauvegarde.</p>');$("a3-backup").onclick=()=>api.backup();$("a3-sync").onclick=()=>run(async()=>status(await api.sync()));
  api.root.insertAdjacentHTML("beforeend",'<details><summary>STOCKAGE ET SYNCHRONISATION — SI NÉCESSAIRE</summary><p>Le travail est enregistré dans GitHub. Firebase est utilisé pour diffuser les nomenclatures publiées. La première synchronisation nécessite une comparaison en lecture seule.</p><div class="a3-actions">'+btn("a3-audit","COMPARER FIREBASE ET GITHUB","secondary")+'<button type="button" class="accent" id="a3-init" hidden>ACTIVER LA SYNCHRONISATION</button><a href="/50000-00984">OUTIL DE SAUVEGARDE HISTORIQUE</a></div></details>');
  let audit=null;$("a3-audit").onclick=()=>run(async()=>{audit=await api.syncAudit();$("a3-init").hidden=true;if(audit.existing){status("Synchronisation déjà initialisée. Relancez la synchronisation.");return;}if(audit.issues.length){status("Rapprochement nécessaire : "+audit.issues.join(" | "),true);return;}$("a3-init").hidden=false;status("Comparaison réussie. "+audit.plan.pending.length+" modifications à recopier.");});
  $("a3-init").onclick=()=>run(async()=>{if(!audit||audit.issues?.length||!confirm("Initialiser la réplique Firebase après comparaison ? Aucun conflit ne sera écrasé."))return;status(await api.syncInit(audit));$("a3-init").hidden=true;});return;
 }
 if(phase==="00983"&&!current){shell(api,"CHOISIR UN PÉRIMÈTRE",perimLinks(api,"00983"));bindPerims();return;}
 await api.load();
 let blocks=await collectBlocks(api),groups=collectGroups(api);
 const refresh=async()=>{blocks=await collectBlocks(api);groups=collectGroups(api);};
 const save=async(items)=>{const msg=await api.save(items);await refresh();return msg;};
 const ref=await api.stops(),stopMap=C.stopMap(ref);
 const selectPerim=(id,p="")=>'<select id="'+id+'"><option value="">Choisir un périmètre</option>'+opts(api.perims.map(e=>[e.v[1],e.v[1]+" — "+e.v[4]]),p)+'</select>';
 if(phase==="00981"){
  shell(api,"IMPORTATION",'<p>Chargez le fichier 45000 (XLSX, XLSM ou CSV). Les variantes restent distinctes ; les deux sens sont rapprochés sans fusion automatique des arrêts.</p><input id="csv" type="file" accept=".xlsx,.xlsm,.csv"><div class="a3-actions">'+btn("a3-import-analyze","ANALYSER LE FICHIER")+'</div><div id="a3-import-preview"></div>');
  $("a3-import-analyze").onclick=()=>run(async()=>{
   const f=await api.readFile("csv"),parsed=api.parse(f.text);
   if(parsed.errors.length)throw Error(parsed.errors.length+" lignes non conformes : "+parsed.errors.slice(0,20).join(", "));
   const existing=new Set([...blocks.values()].flatMap(b=>b.signatures||[]));
   const candidates=api.compare(parsed).groups.flatMap(g=>g.variants).filter(v=>!existing.has(v.signature));
   const paired=C.pairImports(candidates),items=[];
   for(const v of paired){const id="import-"+(await hash(JSON.stringify(v.signatures))).slice(0,40);if(!blocks.has(id))items.push({id,sourceKind:"import",stage:2,perimeterCode:"",trip:v.trip,signatures:v.signatures,sourceRoutes:v.sourceRoutes,sourceIds:[],reverseProposed:v.reverseProposed,sourceFile:f.name});}
   $("a3-import-preview").innerHTML='<p>'+items.length+' nouveaux blocs — '+paired.filter(x=>x.reverseProposed).length+' retours proposés à contrôler.</p>'+btn("a3-import-save","ENVOYER AU TRI","accent")+'<div class="a3-blocks">'+items.slice(0,10).map(b=>stageNotice(b)+readOnly(b.trip)).join("")+'</div>';
   $("a3-import-save").disabled=!items.length;
   $("a3-import-save").onclick=()=>run(async()=>{for(let i=0;i<items.length;i+=40){await save(items.slice(i,i+40).map(blockItem));status(Math.min(i+40,items.length)+" / "+items.length+" blocs enregistrés.");}location.assign("/00982");});
   status("Analyse terminée — aucun enregistrement effectué.");
  });return;
 }
 if(phase==="00982"){
  let chosen="",showAssigned=false;
  shell(api,"TRI ET RÉPARTITION",'<div class="a3-actions"><label>RECHERCHER UN BLOC<input id="a3-filter" type="search"></label><label><input id="a3-show-assigned" type="checkbox"> Afficher aussi les blocs affectés</label></div><div id="a3-tri-list"></div><div id="a3-tri-editor"></div>');
  function draw(){
   const list=[...blocks.values()].filter(b=>active(b)&&(!b.perimeterCode||showAssigned)&&blockSearch(b).includes(normal(value("a3-filter"))));
   $("a3-tri-list").innerHTML='<p>'+list.length+' blocs</p><div class="a3-picklist">'+list.map(b=>'<button type="button" data-tri-id="'+esc(b.id)+'" class="'+(b.perimeterCode?"accent":"secondary")+'">'+blockCard(b,b.perimeterCode||"À TRIER")+'</button>').join("")+'</div>';
   if(!list.some(b=>b.id===chosen))chosen=list[0]?.id||"";
   const b=blocks.get(chosen),host=$("a3-tri-editor");
   if(!b){host.innerHTML="<p>Aucun bloc à trier.</p>";return;}
   host.innerHTML='<p class="a3-state">'+esc(blockState(b))+'</p>'+editor(b.trip,ref)+'<label>PÉRIMÈTRE DE DESTINATION</label>'+selectPerim("a3-target",b.perimeterCode)+btn("a3-assign","AFFECTER ET PASSER AU SUIVANT","accent")+btn("a3-tri-duplicate","DUPLIQUER LE BLOC","secondary");
   wireEditor(host);
   $("a3-tri-duplicate").onclick=()=>run(async()=>{const t=readTrip();C.checkTrip(t,null,false);if(!confirm("Créer une copie indépendante à trier ? Le bloc original reste inchangé."))return;const copy={id:"copie-"+uuid(),sourceKind:"duplication",copiedFrom:b.id,perimeterCode:"",stage:2,trip:t,sourceIds:[],reverseProposed:!!b.reverseProposed,stageProposal:!!b.stageProposal};const msg=await save([blockItem(copy)]);editorDirty=false;chosen=copy.id;draw();status(msg+" — copie disponible au tri.");});
   $("a3-assign").onclick=()=>run(async()=>{const p=value("a3-target"),t=readTrip();if(!p)throw Error("Choisissez le périmètre.");if(b.groupId||b.stage>3)throw Error("Ce bloc est déjà engagé dans l’atelier. Reprenez-le à son étape.");C.checkTrip(t,null,false);const next={...b,perimeterCode:p,stage:3,trip:t,stageProposal:false};const items=[blockItem(next)];if(b.sourceKind==="historique")items.push(api.assignment(b.id,p));const msg=await save(items);editorDirty=false;chosen="";draw();status(msg);});
  }
  $("a3-filter").oninput=draw;$("a3-show-assigned").onchange=e=>{showAssigned=e.target.checked;draw();};$("a3-tri-list").onclick=e=>{const b=e.target.closest("[data-tri-id]");if(b&&discardOk()){chosen=b.dataset.triId;draw();}};draw();return;
 }
 if(phase==="00984"){
  const p=current?.v[1]||"",list=groups.filter(g=>g.final&&(!p||g.perimeterCode===p));
  shell(api,"NOMENCLATURES FINALISÉES",'<p>'+list.length+' familles finalisées.</p><label>RECHERCHER<input id="a3-results-filter" type="search"></label><div id="a3-results-list"></div>');
  async function draw(){
   const host=$("a3-results-list");host.innerHTML="";
   for(const g of list.filter(g=>normal([g.final.name,g.final.call,g.final.code,g.perimeterCode].join(" ")).includes(normal(value("a3-results-filter"))))){
    const box=document.createElement("section");box.className="a3-panel";box.innerHTML='<h3>'+esc(g.final.code+" — "+g.final.call+" — "+g.final.name)+'</h3><p>'+esc(g.status==="final"?"FINALISÉ":"VERSION FINALISÉE — MODIFICATION EN COURS")+'</p><div class="a3-actions"><button type="button" data-show class="secondary">VOIR LA NOMENCLATURE</button><button type="button" data-edit>MODIFIER</button><button type="button" data-publish class="accent" '+(g.status!=="final"?"disabled":"")+'>PUBLIER</button><button type="button" data-export class="secondary">EXPORTER</button></div><p data-pub-state></p><div data-rows></div>';host.append(box);
    box.querySelector("[data-show]").onclick=()=>box.querySelector("[data-rows]").innerHTML=table(g.final.rows);
    box.querySelector("[data-edit]").onclick=()=>{sessionStorage.setItem("50000-a3-edit-"+g.perimeterCode,g.id);location.assign(api.url("00983",api.perims.find(e=>e.v[1]===g.perimeterCode)));};
    box.querySelector("[data-export]").onclick=()=>csv(g.final.rows,"50000-"+g.final.code+".csv");
    box.querySelector("[data-publish]").onclick=()=>run(async()=>{if(!confirm("Publier "+g.final.call+" ?"))return;status(await api.publish(g));box.querySelector("[data-pub-state]").textContent=await api.pubLabel(g.id);});
    box.querySelector("[data-pub-state]").textContent=await api.pubLabel(g.id);
   }
  }
  $("a3-results-filter").oninput=draw;await draw();return;
 }
 if(phase!=="00983"||!current)throw Error("Atelier introuvable.");
 const p=current.v[1],pc=current.id;
 let stage=3,selectedId="",selected=new Set(),draft=null,selectedGroup="",slotDraft=null,examQuery="";
 const expandedReviewTrips=new Set();
 const editGroup=sessionStorage.getItem("50000-a3-edit-"+p);if(editGroup){sessionStorage.removeItem("50000-a3-edit-"+p);selectedGroup=editGroup;stage=8;}
 const local=()=>[...blocks.values()].filter(b=>b.perimeterCode===p);
 const mine=()=>groups.filter(g=>g.perimeterCode===p&&!g.cancelled);
 const groupOf=id=>mine().find(g=>g.id===id);
 const eligible=s=>local().filter(b=>active(b)&&b.stage===s&&!b.groupId);
 const newTrip=()=>({origin:"",stage:"",terminus:"",via:"",comment:"",first:["",""],second:["",""]});
 async function duplicateBlocks(sources,editedTrip){
  if(!sources.length)throw Error("Sélectionnez au moins un bloc à dupliquer.");
  if(sources.some(b=>!b||b.cancelled||b.trashedAt||!b.trip||b.perimeterCode!==p))throw Error("Un bloc sélectionné ne peut pas être dupliqué.");
  if(editorDirty&&editedTrip===undefined)throw Error("Enregistrez d’abord les modifications en cours, puis dupliquez le bloc.");
  if(editedTrip!==undefined&&sources.length!==1)throw Error("Sélectionnez un seul bloc à modifier.");
  if(editedTrip!==undefined)C.checkTrip(editedTrip,null,false);
  const copies=sources.map(b=>C.duplicateBlock(b,"copie-"+uuid(),p,editedTrip===undefined?b.trip:editedTrip));
  if(!confirm("Créer "+copies.length+" copie(s) indépendante(s) à l’étape 3 ? Les blocs originaux, leur avancement et leurs affectations resteront inchangés."+(editorDirty?" Les modifications actuellement saisies seront enregistrées dans la copie uniquement.":"")))return;
  const msg=await save(copies.map(blockItem));
  stage=3;examQuery="";selected.clear();draft=null;selectedId=copies[0].id;render();revealEditor($("a3-stage"));
  status(msg+" — "+copies.length+" copie(s) créée(s). La première est ouverte pour modification.");
 }
 const trash=()=>local().filter(b=>b.trashedAt).sort((a,b)=>b.trashedAt.localeCompare(a.trashedAt));
 const canTrash=b=>!!b&&active(b)&&!b.groupId&&!groups.some(g=>!g.cancelled&&((g.members||[]).includes(b.id)||(g.slots||[]).some(s=>s.blockId===b.id)));
 const dangerZone=(content,note="")=>'<details class="a3-danger-zone"><summary>ZONE ROUGE — ACTIONS SENSIBLES</summary><div class="a3-sensitive-body">'+(note?'<p>'+esc(note)+'</p>':"")+content+'</div></details>';
 const secondaryMenu=content=>'<details class="a3-secondary-menu"><summary>AUTRES COMMANDES</summary><div class="a3-secondary-body">'+content+'</div></details>';
 const phaseGroups=[["CONSTRUCTION",[3,4,5]],["ORGANISATION",[6,7]],["CODIFICATION",[8,9]]];
 const stageHelp={3:"Vérifiez le titre et les arrêts des deux sens, puis transmettez le bloc à la fusion.",4:"Comparez les variantes du même itinéraire. Fusionnez-les ou conservez-les séparément.",5:"Contrôlez chaque trajet avant de le transmettre au rassemblement.",6:"Rassemblez les trajets appartenant au même service, sans les fusionner.",7:"Donnez un APPEL et une désignation à chaque service ferroviaire.",8:"Affectez chaque trajet à son emplacement de nomenclature.",9:"Contrôlez la nomenclature, validez-la, puis publiez-la volontairement.",0:"Retrouvez les blocs supprimés et restaurez-les à leur étape d’origine."};
 const revealEditor=el=>el.scrollIntoView({block:"start",behavior:"auto"});
 const clearEditor=el=>{el.innerHTML="";editorDirty=false;};
 const pickSummary=()=>'<div class="a3-selection-status" role="status" id="a3-selection-status"></div>';
 function updatePicked(list,visible=list){
  const n=list.filter(b=>selected.has(b.id)).length,shown=visible.filter(b=>selected.has(b.id)).length,el=$("a3-selection-status");
  if(el)el.textContent=n+" bloc(s) sélectionné(s)"+(n>shown?" — dont "+(n-shown)+" masqué(s) par la recherche":"");
 }

 async function trashBlocks(sources){
  if(!sources.length)throw Error("Sélectionnez au moins un bloc.");
  if(editorDirty)throw Error("Enregistrez d’abord les modifications en cours avant la mise à la corbeille.");
  if(sources.some(b=>!b||b.perimeterCode!==p))throw Error("Bloc hors du périmètre.");
  const at=new Date().toISOString(),items=sources.map(b=>blockItem(C.trashBlock(b,groups,at)));
  const fusion=sources.some(b=>b.sourceKind==="fusion");
  if(!confirm("Mettre "+items.length+" bloc(s) à la corbeille ? Vous pourrez les restaurer à leur étape actuelle."+(fusion?" Les sources de fusion resteront archivées ; annulez la fusion si vous souhaitez les réactiver.":"")))return;
  const msg=await save(items);selected.clear();draft=null;selectedId="";render();
  status(msg+" — "+items.length+" bloc(s) dans la corbeille.");
 }
 async function restoreFromTrash(ids){
  if(!ids.length)throw Error("Sélectionnez un bloc à restaurer.");
  if(editorDirty)throw Error("Enregistrez d’abord les modifications en cours.");
  const sources=ids.map(id=>blocks.get(id));
  if(sources.some(b=>!b||b.perimeterCode!==p||!b.trashedAt))throw Error("Bloc absent de cette corbeille.");
  if(!confirm("Restaurer "+sources.length+" bloc(s) à leur étape d’origine ?"))return;
  const msg=await save(sources.map(b=>blockItem(C.restoreBlock(b))));render();status(msg+" — "+sources.length+" bloc(s) restauré(s).");
 }
 function drawTrash(){
  const host=$("a3-stage");host.innerHTML='<h3>CORBEILLE DU PÉRIMÈTRE</h3><p>Les blocs sont conservés avec leurs arrêts, commentaire, VIA et étape. Aucun effacement définitif.</p><label>RECHERCHER DANS LA CORBEILLE<input id="a3-trash-filter" type="search"></label><div id="a3-trash-list"></div>';
  function draw(){
   const list=trash().filter(b=>blockSearch(b).includes(normal(value("a3-trash-filter"))));
   $("a3-trash-list").innerHTML=list.length?list.map(b=>'<details class="a3-trash-item"><summary>'+esc(tripLabel(b))+' <small>Étape '+esc(b.stage)+' — '+esc(new Date(b.trashedAt).toLocaleString("fr-FR"))+'</small></summary>'+readOnly(b.trip)+'<button type="button" class="secondary" data-restore-block="'+esc(b.id)+'">RESTAURER LE BLOC</button></details>').join(""):"<p>Corbeille vide ou aucun résultat.</p>";
   $("a3-trash-list").querySelectorAll("[data-restore-block]").forEach(b=>b.onclick=()=>run(()=>restoreFromTrash([b.dataset.restoreBlock])));
  }
  $("a3-trash-filter").oninput=draw;draw();
 }
 const trashButton=id=>'<button type="button" class="danger" data-trash-block="'+esc(id)+'">METTRE À LA CORBEILLE</button>';
 function bindTrashButtons(host){host.querySelectorAll("[data-trash-block]").forEach(b=>b.onclick=()=>run(()=>trashBlocks([blocks.get(b.dataset.trashBlock)])));}
 const duplicateButton=id=>'<button type="button" class="secondary a3-duplicate-member" data-duplicate-block="'+esc(id)+'">DUPLIQUER LE BLOC</button>';
 function bindDuplicateButtons(host){host.querySelectorAll("[data-duplicate-block]").forEach(b=>b.onclick=()=>run(()=>duplicateBlocks([blocks.get(b.dataset.duplicateBlock)])));}
 const returnButton=(id,target,label)=>'<button type="button" class="secondary" data-return-block="'+esc(id)+'" data-return-stage="'+target+'">'+esc(label)+'</button>';
 const returnControls=(id,from)=>returnButton(id,3,"RENVOYER À L’EXAMEN (3)")+(from>5?returnButton(id,5,"REPRENDRE L’EXAMEN DU TRAJET (5)"):"")+(from>=5?returnButton(id,4,"REVENIR À LA FUSION (4)"):"")+(from>=7?returnButton(id,6,"RENVOYER AU RASSEMBLEMENT (6)"):"");
 async function returnBlocks(sources,target){
  if(![3,4,5,6].includes(target)||!sources.length)throw Error("Sélectionnez un ou plusieurs blocs à reprendre.");
  if(editorDirty)throw Error("Enregistrez d’abord les modifications en cours ou fermez le formulaire.");
  if(sources.some(b=>!b||!active(b)||b.perimeterCode!==p||target>b.stage||target===b.stage&&!b.groupId))throw Error("Un bloc ne peut pas revenir à cette étape.");
  const ids=new Set(sources.map(b=>b.id)),affected=mine().filter(g=>g.members.some(id=>ids.has(id))||g.slots.some(s=>ids.has(s.blockId)));
  for(const b of sources)if(b.groupId&&!affected.some(g=>g.id===b.groupId&&g.members.includes(b.id)))throw Error("Rattachement incohérent : aucun changement enregistré.");
  const n=affected.reduce((sum,g)=>sum+g.slots.filter(s=>ids.has(s.blockId)).length,0);
  const warning=affected.length?" Le(s) trajet(s) seront retirés de leur rassemblement."+(n?" "+n+" affectation(s) de ces trajets seront retirées et devront être refaites.":"")+" Les autres trajets et affectations sont conservés. Les versions finalisées ou publiées existantes ne sont pas modifiées.":"";
  if(!confirm("Renvoyer "+sources.length+" bloc(s) à l’étape "+target+" — "+stageTitles[target]+" ? Les titres, arrêts, commentaires et sources sont conservés."+warning))return;
  const items=affected.map(g=>{
   const members=g.members.filter(id=>!ids.has(id)),slots=g.slots.filter(s=>!ids.has(s.blockId));
   return groupItem({...g,members,slots,founderCode:slots.some(s=>s.code===g.founderCode)?g.founderCode:"",status:"draft",cancelled:!members.length&&!g.final});
  });
  const returnedAt=new Date().toISOString();
  for(const b of sources){
   const previous=affected.flatMap(g=>g.members.includes(b.id)?[{groupId:g.id,call:g.call||"",founderCode:g.founderCode||"",slots:g.slots.filter(s=>s.blockId===b.id),returnedAt}]:[]);
   items.push(blockItem({...b,groupId:"",stage:target,...(previous.length?{returnHistory:[...(b.returnHistory||[]),...previous]}:{})}));
  }
  const msg=await save(items);
  stage=target;examQuery="";selected.clear();draft=null;selectedId=sources[0].id;slotDraft=null;render();revealEditor($("a3-stage"));status(msg+" — "+sources.length+" bloc(s) renvoyé(s) à l’étape "+target+".");
 }
 function bindReturnButtons(host){host.querySelectorAll("[data-return-block]").forEach(b=>b.onclick=()=>run(()=>returnBlocks([blocks.get(b.dataset.returnBlock)],Number(b.dataset.returnStage))));}

 function setStage(s){if(!discardOk())return;stage=s;examQuery="";selected.clear();draft=null;selectedId="";render();revealEditor($("a3-stage"));}
 function counts(s){return s===6?eligible(6).length:s===7?mine().filter(g=>!g.call).length:s===8?mine().filter(g=>g.call&&g.status!=="final").length:s===9?mine().filter(g=>g.status==="ready"||g.status==="final").length:eligible(s).length;}
 function render(){
  shell(api,current.v[1]+" — "+current.v[4],'<div class="a3-workspace"><aside class="a3-work-sidebar"><nav class="a3-step-nav" aria-label="Étapes de l’atelier">'+phaseGroups.map(([label,steps])=>'<div class="a3-phase-group"><h3>'+label+'</h3>'+steps.map(s=>'<button type="button" data-stage="'+s+'" '+(s===stage?'aria-current="step" ':"")+'class="'+(s===stage?"accent":"secondary")+'"><strong>'+s+' — '+stageTitles[s]+'</strong><small>'+counts(s)+'</small></button>').join("")+'</div>').join("")+'</nav><div class="a3-trash-nav"><button type="button" id="a3-trash-open" class="'+(stage===0?"danger":"secondary")+'">CORBEILLE ('+trash().length+')</button></div></aside><div class="a3-work-main"><div class="a3-work-context"><span>'+esc(stage===0?"CORBEILLE":phaseGroups.find(x=>x[1].includes(stage))?.[0]||"")+'</span><strong>'+esc(stage===0?"BLOCS SUPPRIMÉS":"ÉTAPE "+stage+" / 9")+'</strong><p>'+esc(stageHelp[stage]||"")+'</p></div><div id="a3-stage"></div><details class="a3-progress"><summary>ÉTAT DE TOUS LES BLOCS DU PÉRIMÈTRE</summary><label>RECHERCHER UN BLOC<input id="a3-progress-filter" type="search"></label><div id="a3-progress-list"></div></details></div></div>');
  api.root.querySelector(".a3-work-main").prepend($("a3-status"));
  document.querySelectorAll("[data-stage]").forEach(b=>b.onclick=()=>setStage(Number(b.dataset.stage)));$("a3-trash-open").onclick=()=>setStage(0);
  const progress=()=>{$("a3-progress-list").innerHTML=local().filter(b=>!b.trashedAt&&blockSearch(b).includes(normal(value("a3-progress-filter")))).map(b=>'<p class="a3-member" data-block-state="'+esc(b.consumedBy?"treated":b.groupId?"treated":b.cancelled?"cancelled":b.stage===3?"pending":"treated")+'">'+esc(tripLabel(b))+' — '+esc(blockState(b))+commentLine(b.trip)+(b.cancelled?"":' '+duplicateButton(b.id))+(canTrash(b)?'<span class="a3-danger-inline">'+trashButton(b.id)+'</span>':"")+'</p>').join("");bindDuplicateButtons($("a3-progress-list"));bindTrashButtons($("a3-progress-list"));};
  $("a3-progress-filter").oninput=progress;document.querySelector(".a3-progress").ontoggle=e=>{if(e.target.open)progress();};
  if(stage===0)drawTrash();else if(stage===3||stage===5)drawExamine();else if(stage===4)drawFusion();else if(stage===6)drawGroups();else if(stage===7)drawNaming();else if(stage===8)drawClassify();else drawReview();
 }
 function drawExamine(){
  const host=$("a3-stage");let list=eligible(stage).filter(b=>blockSearch(b).includes(normal(examQuery)));
  const examOptions=()=>opts(list.map(x=>[x.id,(x.copiedFrom?"[COPIE] ":"")+tripLabel(x)+(x.trip.comment?" — "+x.trip.comment:"")]),selectedId);
  if(!draft&&!list.some(b=>b.id===selectedId))selectedId=list[0]?.id||"";
  const b=draft||blocks.get(selectedId);
  host.innerHTML='<h3>'+stageTitles[stage]+'</h3><div class="a3-exam-queue"><div class="a3-queue-top"><strong>LISTE DES BLOCS <span id="a3-exam-count">('+list.length+')</span></strong>'+(stage===3?btn("a3-new","+ CRÉER UN BLOC","secondary"):"")+'</div><label>RECHERCHER UN TRAJET OU UN COMMENTAIRE<input id="a3-exam-filter" type="search" value="'+esc(examQuery)+'"></label><label>BLOC À EXAMINER<select id="a3-block-select" size="5">'+examOptions()+'</select></label></div>'+(b?'<p class="a3-state">'+esc(draft?"NOUVEAU BLOC":(b.copiedFrom?"COPIE — ":"")+blockState(b))+' — '+(list.findIndex(x=>x.id===b.id)+1)+' / '+list.length+'</p>'+(b.reverseProposed?'<p class="a3-warning">Le sens 2 est proposé par inversion : contrôlez-le avant validation.</p>':'')+stageNotice(b)+'<div id="a3-editor-host">'+editor(b.trip,ref)+'</div><div class="a3-primary-actions">'+btn("a3-save","ENREGISTRER SANS VALIDER","secondary")+btn("a3-validate","VALIDER ET PASSER AU SUIVANT","accent")+'</div><div class="a3-queue-navigation">'+btn("a3-prev","← PRÉCÉDENT","secondary")+btn("a3-next","SUIVANT SANS VALIDER →","secondary")+'</div>'+(draft?"":'<div class="a3-primary-actions">'+btn("a3-duplicate","DUPLIQUER LE BLOC","secondary")+(stage===5?returnControls(b.id,5):"")+'</div>')+dangerZone((stage===3?'<div class="a3-actions"><label>RÉAFFECTER À UN AUTRE PÉRIMÈTRE'+selectPerim("a3-target",p)+'</label>'+btn("a3-reassign","RÉAFFECTER","danger")+'</div>':b.sourceKind==="fusion"?btn("a3-cancel","ANNULER LA FUSION","danger"):"")+(!draft?btn("a3-trash","METTRE À LA CORBEILLE","danger"):""),"Les blocs mis à la corbeille restent restaurables."):'<p>Aucun bloc restant à examiner à cette étape.</p>'+btn("a3-go-next","OUVRIR L’ÉTAPE SUIVANTE","accent"));
  $("a3-exam-filter").oninput=e=>{examQuery=e.target.value;list=eligible(stage).filter(b=>blockSearch(b).includes(normal(examQuery)));$("a3-block-select").innerHTML=examOptions();$("a3-block-select").value=selectedId;$("a3-exam-count").textContent="("+list.length+")";};$("a3-block-select").onchange=e=>{if(!discardOk()){e.target.value=selectedId;return;}draft=null;selectedId=e.target.value;drawExamine();};
  if($("a3-new"))$("a3-new").onclick=()=>{if(!discardOk())return;draft={id:"manuel-"+uuid(),sourceKind:"manuel",perimeterCode:p,stage:3,trip:newTrip(),sourceIds:[]};selectedId="";drawExamine();};
  if(!b){$("a3-go-next").onclick=()=>setStage(stage+1);return;}
  wireEditor($("a3-editor-host"));
  const go=dir=>{if(!list.length||!discardOk())return;draft=null;const at=list.findIndex(x=>x.id===b.id);selectedId=list[at<0?(dir>0?0:list.length-1):(at+dir+list.length)%list.length].id;drawExamine();};
  $("a3-prev").onclick=()=>go(-1);$("a3-next").onclick=()=>go(1);
  async function write(validate){
   const t=readTrip();C.checkTrip(t,validate&&stage===5?stopMap:null,validate);
   const next={...b,trip:t,stageProposal:false,reverseProposed:validate?false:b.reverseProposed,stage:validate?stage+1:stage};
   const msg=await save([blockItem(next)]);draft=null;selectedId=validate?"":next.id;render();status(msg);
  }
  $("a3-save").onclick=()=>run(()=>write(false));$("a3-validate").onclick=()=>run(()=>write(true));
  if($("a3-duplicate"))$("a3-duplicate").onclick=()=>run(()=>duplicateBlocks([b],readTrip()));bindReturnButtons(host);
  if($("a3-trash"))$("a3-trash").onclick=()=>run(()=>trashBlocks([b]));
  if($("a3-reassign"))$("a3-reassign").onclick=()=>run(async()=>{const target=value("a3-target"),t=readTrip();if(!target||target===p)throw Error("Choisissez un autre périmètre.");C.checkTrip(t,null,false);if(!confirm("Réaffecter ce bloc ?"))return;const next={...b,trip:t,stageProposal:false,stage:3,perimeterCode:target};const items=[blockItem(next)];if(b.sourceKind==="historique")items.push(api.assignment(b.id,target));const msg=await save(items);draft=null;selectedId="";render();status(msg);});
  if($("a3-cancel"))$("a3-cancel").onclick=()=>run(async()=>{if(!confirm("Annuler cette fusion et rendre ses sources disponibles à l’étape 4 ?"))return;const src=b.sourceIds.map(id=>blocks.get(id));if(src.some(s=>!s||s.consumedBy!==b.id))throw Error("Sources modifiées ou introuvables.");const msg=await save([blockItem({...b,cancelled:true}),...src.map(s=>blockItem({...s,consumedBy:"",stage:4}))]);selectedId="";render();status(msg);});
 }
 function checkList(list){return '<div class="a3-picklist">'+list.map(b=>'<label class="a3-check '+(selected.has(b.id)?"picked":"")+'"><input type="checkbox" data-select-block="'+esc(b.id)+'" '+(selected.has(b.id)?"checked":"")+'>'+blockCard(b,blockState(b))+'</label>').join("")+'</div>';}
 function bindPick(fn){document.querySelectorAll("[data-select-block]").forEach(b=>b.onchange=()=>{if(!discardOk()){b.checked=selected.has(b.dataset.selectBlock);return;}if(b.checked)selected.add(b.dataset.selectBlock);else selected.delete(b.dataset.selectBlock);b.closest(".a3-check")?.classList.toggle("picked",b.checked);fn();});}
 function drawFusion(){
  const host=$("a3-stage"),list=eligible(4),chosen=list.filter(b=>selected.has(b.id));
  host.innerHTML='<h3>FUSION DES BLOCS</h3><div class="a3-selection-toolbar">'+pickSummary()+'<div class="a3-primary-actions">'+btn("a3-merge","PRÉPARER LA FUSION","accent")+btn("a3-keep","CONSERVER SÉPARÉMENT","secondary")+btn("a3-fusion-clear","DÉSÉLECTIONNER","secondary")+'</div>'+'<div class="a3-primary-actions">'+btn("a3-fusion-edit","MODIFIER UN BLOC","secondary")+btn("a3-fusion-duplicate","DUPLIQUER LA SÉLECTION","secondary")+btn("a3-fusion-back","RENVOYER À L’EXAMEN (3)","secondary")+'</div>'+'</div><label>RECHERCHER UN TRAJET OU UN COMMENTAIRE<input id="a3-fusion-filter" type="search"></label><div id="a3-fusion-list" class="a3-scroll-list">'+checkList(list)+'</div><details class="a3-comparison"><summary>COMPARER LES ARRÊTS DES BLOCS SÉLECTIONNÉS</summary><div id="a3-fusion-compare">'+chosen.map(b=>stageNotice(b)+readOnly(b.trip)).join("")+'</div></details><div id="a3-fusion-editor"></div>'+dangerZone('<label>RÉAFFECTER À UN AUTRE PÉRIMÈTRE'+selectPerim("a3-fusion-target")+'</label>'+btn("a3-fusion-reassign","RÉAFFECTER LES BLOCS","danger")+btn("a3-fusion-trash","METTRE LA SÉLECTION À LA CORBEILLE","danger"),"Les blocs réaffectés reviennent à l’étape 3. Les blocs supprimés restent restaurables.");
  function filtered(){const q=normal(value("a3-fusion-filter")),visible=list.filter(b=>blockSearch(b).includes(q));$("a3-fusion-list").innerHTML=checkList(visible);updatePicked(list,visible);bindPick(()=>{clearEditor($("a3-fusion-editor"));$("a3-fusion-compare").innerHTML=list.filter(b=>selected.has(b.id)).map(b=>stageNotice(b)+readOnly(b.trip)).join("");updatePicked(list,visible);});}
  $("a3-fusion-filter").oninput=filtered;filtered();
  $("a3-fusion-clear").onclick=()=>{if(!discardOk())return;selected.clear();clearEditor($("a3-fusion-editor"));$("a3-fusion-compare").innerHTML="";filtered();};
  $("a3-fusion-duplicate").onclick=()=>run(()=>duplicateBlocks(list.filter(b=>selected.has(b.id))));
  $("a3-fusion-trash").onclick=()=>run(()=>trashBlocks(list.filter(b=>selected.has(b.id))));
  async function returnToExamination(target){
   const picked=list.filter(b=>selected.has(b.id));
   if(!picked.length)throw Error("Sélectionnez un ou plusieurs blocs.");
   if(editorDirty)throw Error("Enregistrez d’abord les modifications en cours, ou quittez l’éditeur sans les conserver.");
   const dest=api.perims.find(e=>e.v[1]===target);
   if(!dest)throw Error("Choisissez un périmètre de destination.");
   const moving=target!==p;
   if(!confirm((moving?"Réaffecter vers "+dest.v[4]:"Renvoyer à l’examen dans ce périmètre")+" : "+picked.length+" bloc(s) ? Les trajets et arrêts enregistrés sont conservés."))return;
   const items=[];
   for(const b of picked){
    items.push(blockItem({...b,perimeterCode:target,stage:3}));
    if(moving&&b.sourceKind==="historique")items.push(api.assignment(b.id,target));
   }
   const msg=await save(items);
   selected.clear();render();
   status(msg+" — "+picked.length+" bloc(s) à examiner dans "+dest.v[4]+".");
   if(moving)$("a3-status").insertAdjacentHTML("beforeend",' <a href="'+esc(api.url("00983",dest))+'">OUVRIR LE PÉRIMÈTRE DE DESTINATION</a>');
  }
  $("a3-fusion-back").onclick=()=>run(()=>returnToExamination(p));
  $("a3-fusion-reassign").onclick=()=>run(async()=>{
   const target=value("a3-fusion-target");
   if(!target||target===p)throw Error("Choisissez un autre périmètre.");
   await returnToExamination(target);
  });
  $("a3-fusion-edit").onclick=()=>{
   const picked=list.filter(b=>selected.has(b.id));if(picked.length!==1){status("Sélectionnez un seul bloc à modifier.",true);return;}
   if(!discardOk())return;const b=picked[0];$("a3-fusion-editor").innerHTML='<div id="a3-editor-host">'+editor(b.trip,ref)+'</div>'+btn("a3-fusion-edit-save","ENREGISTRER LE BLOC","accent");
   wireEditor($("a3-editor-host"));revealEditor($("a3-fusion-editor"));$("a3-fusion-edit-save").onclick=()=>run(async()=>{const t=readTrip();C.checkTrip(t);const msg=await save([blockItem({...b,trip:t,stageProposal:false})]);render();status(msg);});
  };
  $("a3-keep").onclick=()=>run(async()=>{if(editorDirty)throw Error("Enregistrez d’abord les modifications en cours.");const picked=list.filter(b=>selected.has(b.id));if(!picked.length)throw Error("Sélectionnez un ou plusieurs blocs.");for(const b of picked)C.checkTrip(b.trip);const proposals=picked.filter(b=>b.stageProposal);if(proposals.length&&!confirm("Confirmer les étapes proposées ?\n"+proposals.map(b=>b.trip.title).join("\n")))return;const msg=await save(picked.map(b=>blockItem({...b,stage:5,stageProposal:false})));selected.clear();render();status(msg);});
  $("a3-merge").onclick=()=>{if(!discardOk())return;try{const picked=list.filter(b=>selected.has(b.id)),t=C.fusion(picked.map(b=>b.trip));$("a3-fusion-editor").innerHTML='<p class="a3-warning">'+(t.viaConflict?"Les indications VIA diffèrent : renseignez le VIA correct si nécessaire. ":"")+(t.ambiguous?"Vérifiez les éventuelles ambiguïtés de la fusion et corrigez si nécessaire. ":"")+'Confirmez l’identité de l’itinéraire physique. Les sources ne seront pas supprimées.</p><div id="a3-editor-host">'+editor(t,ref)+'</div>'+btn("a3-merge-save","VALIDER LA FUSION ET TRANSMETTRE","accent");wireEditor($("a3-editor-host"));revealEditor($("a3-fusion-editor"));$("a3-merge-save").onclick=()=>run(async()=>{const trip=readTrip();C.checkTrip(trip);const id="fusion-"+uuid(),b={id,sourceKind:"fusion",perimeterCode:p,stage:5,trip,sourceIds:picked.map(x=>x.id)};if(!confirm("Confirmer cette fusion ?"))return;const msg=await save([blockItem(b),...picked.map(x=>blockItem({...x,consumedBy:id}))]);selected.clear();render();status(msg);});}catch(e){status(e.message,true);}};
 }
 function drawGroups(){
  const host=$("a3-stage"),list=eligible(6),gg=mine();
  host.innerHTML='<h3>RASSEMBLEMENT DES BLOCS</h3><div class="a3-selection-toolbar">'+pickSummary()+'<div class="a3-primary-actions">'+btn("a3-group-new","CRÉER UN RASSEMBLEMENT","accent")+'</div>'+'<div class="a3-primary-actions">'+btn("a3-return-exam3","RENVOYER À L’EXAMEN (3)","secondary")+btn("a3-return-fusion","REVENIR À LA FUSION (4)","secondary")+btn("a3-return-exam","REPRENDRE L’EXAMEN DU TRAJET (5)","secondary")+btn("a3-group-duplicate","DUPLIQUER LA SÉLECTION","secondary")+'</div>'+'<div class="a3-actions"><label>AJOUTER À UN RASSEMBLEMENT<select id="a3-group-target"><option value="">Choisir</option>'+opts(gg.map((g,i)=>[g.id,(g.call?g.call:"Rassemblement "+(i+1))+" — "+g.members.length+" trajets"]))+'</select></label>'+btn("a3-group-add","AJOUTER","secondary")+'</div></div><label>RECHERCHER UN TRAJET OU UN COMMENTAIRE<input id="a3-group-filter" type="search"></label><div id="a3-group-pick" class="a3-scroll-list">'+checkList(list)+'</div>'+dangerZone(btn("a3-group-trash","METTRE LES BLOCS SÉLECTIONNÉS À LA CORBEILLE","danger"),"Seuls les blocs indépendants peuvent être supprimés.")+'<details class="a3-existing-groups"><summary>RASSEMBLEMENTS EXISTANTS ('+gg.length+')</summary><div class="a3-group-list">'+gg.map((g,i)=>'<section class="a3-panel"><h4>'+esc(g.call||"RASSEMBLEMENT "+(i+1))+'</h4>'+g.members.map(id=>'<p class="a3-member a3-member-card"><span class="a3-member-heading"><strong class="a3-member-title">'+esc(tripLabel(blocks.get(id)))+'</strong></span>'+commentLine(blocks.get(id)?.trip)+'<span class="a3-member-actions">'+duplicateButton(id)+returnControls(id,7)+' <button type="button" class="danger" data-ungroup="'+esc(id)+'" data-group="'+esc(g.id)+'">RETIRER</button></span></p>').join("")+'</section>').join("")+'</div></details>';
  function filterGroup(){const visible=list.filter(b=>blockSearch(b).includes(normal(value("a3-group-filter"))));$("a3-group-pick").innerHTML=checkList(visible);updatePicked(list,visible);bindPick(()=>updatePicked(list,visible));}
  $("a3-group-filter").oninput=filterGroup;filterGroup();bindDuplicateButtons(host);bindReturnButtons(host);
  $("a3-group-duplicate").onclick=()=>run(()=>duplicateBlocks(list.filter(b=>selected.has(b.id))));
  $("a3-group-trash").onclick=()=>run(()=>trashBlocks(list.filter(b=>selected.has(b.id))));
  $("a3-return-exam").onclick=()=>run(()=>returnBlocks(list.filter(b=>selected.has(b.id)),5));$("a3-return-exam3").onclick=()=>run(()=>returnBlocks(list.filter(b=>selected.has(b.id)),3));$("a3-return-fusion").onclick=()=>run(()=>returnBlocks(list.filter(b=>selected.has(b.id)),4));
  async function group(existing){const members=list.filter(b=>selected.has(b.id));if(!members.length)throw Error("Sélectionnez les trajets.");const g=existing||{id:uuid(),perimeterCode:p,members:[],slots:[],status:"draft"};const next={...g,status:"draft",members:[...new Set([...g.members,...members.map(x=>x.id)])]};const msg=await save([groupItem(next),...members.map(b=>blockItem({...b,groupId:g.id}))]);selected.clear();render();status(msg);}
  $("a3-group-new").onclick=()=>run(()=>group(null));$("a3-group-add").onclick=()=>run(()=>{const g=groupOf(value("a3-group-target"));if(!g)throw Error("Choisissez un rassemblement.");return group(g);});
  document.querySelectorAll("[data-ungroup]").forEach(b=>b.onclick=()=>run(async()=>{const g=groupOf(b.dataset.group),x=blocks.get(b.dataset.ungroup),members=g.members.filter(id=>id!==x.id);const msg=await save([groupItem({...g,members,slots:g.slots.filter(s=>s.blockId!==x.id),status:"draft",cancelled:!members.length&&!g.final}),blockItem({...x,groupId:""})]);render();status(msg);}));
 }
 function chooseGroup(list){return '<label>FAMILLE / RASSEMBLEMENT<select id="a3-group-select"><option value="">Choisir</option>'+opts(list.map((g,i)=>[g.id,g.call?g.call+" — "+g.name:"Rassemblement "+(i+1)+" — "+g.members.length+" trajets"]),selectedGroup)+'</select></label>';}
 function bindGroup(fn){$("a3-group-select").onchange=e=>{if(!discardOk()){e.target.value=selectedGroup;return;}selectedGroup=e.target.value;slotDraft=null;editorDirty=false;fn();};}
 function pickGroup(list){if(!list.some(g=>g.id===selectedGroup))selectedGroup=list[0]?.id||"";return groupOf(selectedGroup);}
 function drawNaming(){
  const list=mine(),g=pickGroup(list),host=$("a3-stage");host.innerHTML='<h3>CONSTITUTION DES SERVICES FERROVIAIRES</h3>'+chooseGroup(list)+(g?'<div class="a3-members">'+g.members.map(id=>'<p class="a3-member-card"><span class="a3-member-heading"><strong class="a3-member-title">'+esc(tripLabel(blocks.get(id)))+'</strong></span>'+commentLine(blocks.get(id)?.trip)+'<span class="a3-member-actions">'+duplicateButton(id)+returnControls(id,7)+'</span></p>').join("")+'</div><label>APPEL SF<input id="a3-sf-call" maxlength="5" value="'+esc(g.call||"SF")+'"></label><label>DÉSIGNATION<input id="a3-sf-name" value="'+esc(g.name||"SERVICES FERROVIAIRES ")+'"></label>'+btn("a3-sf-save","ENREGISTRER LA FAMILLE","accent"):"<p>Aucun rassemblement.</p>");bindGroup(drawNaming);bindDuplicateButtons(host);bindReturnButtons(host);if(g){$("a3-sf-call").oninput=$("a3-sf-name").oninput=()=>{editorDirty=true;};}
  if(g)$("a3-sf-save").onclick=()=>run(async()=>{const call=value("a3-sf-call").trim().toUpperCase(),name=value("a3-sf-name").trim().toUpperCase();if(!/^SF[A-Z]{3}$/.test(call)||!name||mine().some(x=>x.id!==g.id&&x.call===call))throw Error("APPEL SF unique à cinq lettres et désignation requis.");const msg=await save([groupItem({...g,call,name,status:"draft"})]);render();status(msg);});
 }
 function drawClassify(){
  const list=mine().filter(g=>g.call),g=pickGroup(list),host=$("a3-stage");
  const assignedIds=new Set(g?.slots.map(s=>s.blockId)||[]),pending=g?.members.filter(id=>!assignedIds.has(id))||[],assigned=g?.members.filter(id=>assignedIds.has(id))||[];
  const memberCard=id=>'<article class="a3-member-card" data-member-id="'+esc(id)+'"><div class="a3-member-heading"><strong class="a3-member-title">'+esc(tripLabel(blocks.get(id)))+'</strong><span class="a3-member-status">'+(g.slots.some(s=>s.blockId===id)?"AFFECTÉ":"À AFFECTER")+'</span></div>'+commentLine(blocks.get(id)?.trip)+'<div class="a3-member-actions"><button type="button" class="accent" data-assign-member="'+esc(id)+'">'+(g.slots.some(s=>s.blockId===id)?"AJOUTER UNE AFFECTATION":"AFFECTER CE TRAJET")+'</button>'+duplicateButton(id)+returnButton(id,3,"RENVOYER À L’EXAMEN (3)")+secondaryMenu(returnButton(id,4,"REVENIR À LA FUSION (4)")+returnButton(id,5,"REPRENDRE L’EXAMEN DU TRAJET (5)")+returnButton(id,6,"RENVOYER AU RASSEMBLEMENT (6)") + ' <button type="button" class="secondary" data-edit-member="'+esc(id)+'">MODIFIER LE TRAJET</button>')+'</div></article>';
  const pendingCards=pending.length?'<div class="a3-members a3-classify-members" id="a3-pending-members">'+pending.map(memberCard).join("")+'</div>':'<p class="a3-ok" id="a3-pending-members">Tous les trajets de ce service sont affectés.</p>';
  const assignedCards=assigned.length?'<details class="a3-preview-details" id="a3-assigned-members"><summary><strong>TRAJETS DÉJÀ AFFECTÉS ('+assigned.length+') — CONSULTER / MODIFIER</strong></summary><div class="a3-members a3-classify-members">'+assigned.map(memberCard).join("")+'</div></details>':"";
  host.innerHTML='<h3>CLASSEMENT FINAL</h3>'+chooseGroup(list)+(g?'<div class="a3-classify-summary"><strong>'+g.members.filter(id=>g.slots.some(s=>s.blockId===id)).length+' / '+g.members.length+' trajets affectés</strong><span>'+g.slots.length+' affectation(s)</span></div><h4 class="a3-section-label" id="a3-pending-heading">TRAJETS À AFFECTER ('+pending.length+')</h4>'+pendingCards+assignedCards+'<div id="a3-classify-editors"><div id="a3-slot-editor"></div><div id="a3-member-editor"></div></div><div class="a3-primary-actions">'+btn("a3-add-slot","AJOUTER UNE LIGNE / UN TRAJET","secondary")+'</div><section class="a3-classify-panel"><h4>AFFECTATIONS ENREGISTRÉES</h4><label>CODE FONDATEUR<select id="a3-founder"><option value="">Choisir</option>'+opts([...new Set(g.slots.map(s=>s.code))].map(c=>[c,c]),g.founderCode)+'</select></label><div id="a3-assigned"></div></section><details class="a3-preview-details"><summary>APERÇU DE LA NOMENCLATURE</summary><div id="a3-preview"></div></details><div id="a3-classify-warning"></div><div class="a3-primary-actions">'+btn("a3-classify","TRANSMETTRE À LA VÉRIFICATION","accent")+'</div>':"<p>Aucune famille nommée.</p>");
  bindGroup(drawClassify);if(!g)return;bindDuplicateButtons(host);bindReturnButtons(host);
  const parkEditors=()=>{const home=$("a3-classify-editors");for(const id of ["a3-slot-editor","a3-member-editor"]){const el=$(id);el.innerHTML="";home.append(el);}editorDirty=false;};
  const attachEditor=(el,id)=>{const card=[...host.querySelectorAll("[data-member-id]")].find(n=>n.dataset.memberId===id);if(card){const details=card.closest("details#a3-assigned-members");if(details)details.open=true;card.after(el);}};
  document.querySelectorAll("[data-edit-member]").forEach(button=>button.onclick=()=>{
   if(!discardOk())return;parkEditors();const b=blocks.get(button.dataset.editMember);attachEditor($("a3-member-editor"),b.id);
   $("a3-member-editor").innerHTML='<div id="a3-editor-host">'+editor(b.trip,ref)+'</div>'+btn("a3-edit-member-save","ENREGISTRER LE TRAJET MODIFIÉ","accent")+btn("a3-close-member","FERMER","secondary");
   wireEditor($("a3-editor-host"));$("a3-close-member").onclick=()=>{if(discardOk())parkEditors();};revealEditor($("a3-member-editor"));$("a3-edit-member-save").onclick=()=>run(async()=>{const t=readTrip();C.checkTrip(t,stopMap);const msg=await save([blockItem({...b,trip:t,stageProposal:false}),groupItem({...g,status:"draft"})]);render();status(msg);});
  });
  $("a3-assigned").innerHTML='<div class="a3-table-wrap"><table class="a3-table"><thead><tr><th>CODE</th><th>ORDRE</th><th>APPEL</th><th>TRAJET</th><th>ACTION</th></tr></thead><tbody>'+g.slots.map((s,i)=>'<tr><td>'+esc(s.code)+'</td><td>'+esc(C.order(s.code,s.letter,1))+' / '+esc(C.order(s.code,s.letter,2))+'</td><td>'+esc(s.call)+'</td><td>'+esc(tripLabel(blocks.get(s.blockId)))+'</td><td><button type="button" data-slot-edit="'+i+'" class="secondary">MODIFIER</button><button type="button" data-slot-remove="'+i+'" class="danger">RETIRER</button></td></tr>').join("")+'</tbody></table></div>';
  const openSlot=(existing=null,blockId="")=>{if(!discardOk())return;parkEditors();attachEditor($("a3-slot-editor"),blockId||existing?.blockId);
   const q=existing?.code||"",family=existing?.family||"SR",l=existing?.letter||C.letters[family][0],cat=existing?.category||"normal";
   $("a3-slot-editor").innerHTML='<section class="a3-panel"><h4>AFFECTER UN TRAJET À LA NOMENCLATURE</h4><label>RECHERCHER UN CODE OU UN ORDRE<input type="search" id="a3-code-search" value="'+esc(q)+'"></label><label>FAMILLE<select id="a3-family">'+opts(C.families.map(f=>[f,f]),family)+'</select></label><label>CODE<select id="a3-code"></select></label><label>NIVEAU<select id="a3-letter"></select></label><label>DÉCLINAISON<select id="a3-category">'+opts(C.categories.map(c=>[c,c==="normal"?"Normal":c]),cat)+'</select></label><label>APPEL<input id="a3-call" maxlength="5" value="'+esc(existing?.call||family)+'"></label><label>TRAJET<select id="a3-trip">'+opts(g.members.map(id=>[id,tripLabel(blocks.get(id))+(blocks.get(id)?.trip.comment?" — "+blocks.get(id).trip.comment:"")]),existing?.blockId||blockId)+'</select></label><div id="a3-position"></div>'+btn("a3-slot-save","AFFECTER LE TRAJET","accent")+btn("a3-close-slot","FERMER","secondary")+'</section>';
   const redraw=()=>{const f=value("a3-family"),q=normal(value("a3-code-search")),old=value("a3-code")||existing?.code||"",prev=value("a3-letter")||l;const cc=C.codesFor(p,f).filter(c=>!mine().some(x=>x.id!==g.id&&x.slots.some(s=>s.code===c))&&(!q||c.includes(q)||[...C.letters[f]].some(a=>[C.order(c,a,1),C.order(c,a,2),...C.headerOrders(c,f)].some(o=>o.includes(q)))));$("a3-code").innerHTML=opts(cc.map(c=>[c,c]),old);$("a3-letter").innerHTML=opts([...C.letters[f]].map(a=>[a,a]),prev);position();};
   function position(){const code=value("a3-code"),letter=value("a3-letter"),f=value("a3-family"),c=value("a3-category");$("a3-position").textContent=code&&letter?code+" — "+C.order(code,letter,1)+" / "+C.order(code,letter,2)+" — "+(c==="normal"?f:c):"Aucun code correspondant.";}
   $("a3-code-search").oninput=redraw;$("a3-family").onchange=()=>{$("a3-call").value=value("a3-family");$("a3-code-search").value="";redraw();};$("a3-code").onchange=position;$("a3-letter").onchange=position;$("a3-category").onchange=()=>{$("a3-call").value=value("a3-category")==="normal"?value("a3-family"):value("a3-category");position();};redraw();
   $("a3-close-slot").onclick=()=>{if(discardOk())parkEditors();};$("a3-slot-editor").oninput=()=>{editorDirty=true;};$("a3-slot-editor").onchange=()=>{editorDirty=true;};revealEditor($("a3-slot-editor"));
   $("a3-slot-save").onclick=()=>run(async()=>{const s={code:value("a3-code"),family:value("a3-family"),letter:value("a3-letter"),category:value("a3-category"),call:value("a3-call").trim().toUpperCase(),blockId:value("a3-trip")};if(!s.code||!s.letter||!s.blockId||!new RegExp("^"+(s.category==="normal"?s.family:s.category)+"[A-Z]{3}$").test(s.call))throw Error("Complétez l’emplacement, l’APPEL et le trajet.");const slots=g.slots.filter(x=>x!==existing);if(slots.some(x=>C.slotKey(x)===C.slotKey(s)))throw Error("Cet emplacement est déjà occupé.");if(slots.some(x=>(x.family==="SN")!==(s.family==="SN")))throw Error("Un SF national ne comprend que des SN.");const msg=await save([groupItem({...g,slots:[...slots,s],founderCode:value("a3-founder")||g.founderCode||s.code,status:"draft"})]);render();revealEditor($("a3-pending-heading"));status(msg);});
  };
  $("a3-add-slot").onclick=()=>openSlot();document.querySelectorAll("[data-assign-member]").forEach(b=>b.onclick=()=>openSlot(null,b.dataset.assignMember));document.querySelectorAll("[data-slot-edit]").forEach(b=>b.onclick=()=>openSlot(g.slots[Number(b.dataset.slotEdit)]));document.querySelectorAll("[data-slot-remove]").forEach(b=>b.onclick=()=>run(async()=>{if(!confirm("Retirer cette affectation ? Le trajet est conservé."))return;const msg=await save([groupItem({...g,slots:g.slots.filter((_,i)=>i!==Number(b.dataset.slotRemove)),status:"draft"})]);render();status(msg);}));
  $("a3-classify").onclick=()=>run(async()=>{if(editorDirty)throw Error("Enregistrez ou fermez le formulaire en cours avant de transmettre.");const next={...g,founderCode:value("a3-founder"),status:"ready"};C.familyRows(p,pc,next,mine(),blocks,stopMap);const msg=await save([groupItem(next)]);stage=9;render();revealEditor($("a3-stage"));status(msg);});
  try{
   const preview=C.familyRows(p,pc,{...g,founderCode:value("a3-founder")},mine(),blocks,stopMap,false);
   $("a3-preview").innerHTML=table(preview)+(preview.length?"":"<p>Aucune ligne affectée. Utilisez AJOUTER UNE LIGNE / UN TRAJET.</p>");
   C.validateFamily(p,{...g,founderCode:value("a3-founder")},mine(),blocks,stopMap);
  }catch(e){$("a3-classify-warning").innerHTML='<p class="a3-warning">'+esc(e.message)+'</p>';}
  $("a3-founder").onchange=()=>run(async()=>{if(editorDirty){$("a3-founder").value=g.founderCode||"";throw Error("Enregistrez ou fermez le formulaire en cours.");}const msg=await save([groupItem({...g,founderCode:value("a3-founder"),status:"draft"})]);render();status(msg);});
 }
 function drawReview(){
  const list=mine().filter(g=>g.status==="ready"||g.status==="final"),g=pickGroup(list),host=$("a3-stage");host.innerHTML='<h3>VÉRIFICATION AVANT PUBLICATION</h3>'+chooseGroup(list)+(g?'<p class="a3-review-hint">Ouvrez uniquement les arrêts du trajet que vous souhaitez vérifier.</p><div id="a3-final-table"></div><div class="a3-actions">'+btn("a3-review-back","REVENIR AU CLASSEMENT (8)","secondary")+btn("a3-finalize","VALIDER LA NOMENCLATURE","accent")+btn("a3-publish","PUBLIER")+'</div><details class="a3-preview-details" id="a3-review-members"><summary><strong>TRAJETS DU SERVICE (' +g.members.length+ ')</strong> — CONSULTER / MODIFIER</summary><div class="a3-members">'+g.members.map(id=>'<p class="a3-member-card"><span class="a3-member-heading"><strong class="a3-member-title">'+esc(tripLabel(blocks.get(id)))+'</strong></span>'+commentLine(blocks.get(id)?.trip)+'<span class="a3-member-actions">'+duplicateButton(id)+returnControls(id,9)+'</span></p>').join("")+'</div></details>':"<p>Aucune famille transmise à la vérification.</p>");bindGroup(drawReview);if(!g)return;bindDuplicateButtons(host);bindReturnButtons(host);$("a3-review-back").onclick=()=>run(async()=>{if(!confirm("Revenir au classement de cette famille ? Les affectations et la version finalisée ou publiée sont conservées."))return;const msg=await save([groupItem({...g,status:"draft"})]);stage=8;render();revealEditor($("a3-stage"));status(msg);});
  try{
   const rows=C.familyRows(p,pc,g,mine(),blocks,stopMap);
   const ancestry=(current.parents||[]).map(id=>api.geo.find(e=>e.id===id)).filter(Boolean).concat(current).map(e=>[...e.v.slice(0,3),api.geo.find(x=>x.id===e.parents.at(-1))?.id||e.id,e.v[3],e.v[4]]);
   // Affichage seul : toutes les lignes originales restent utilisées pour
   // valider, signer et publier. Chaque trajet directionnel possède son bouton.
   const isStopRow=r=>/^[D-HL-PQ-U](?:56|57|58|59)(?:0[1-9]|[1-4][0-9]|5[1-9]|[6-9][0-9])$/.test(r[2]);
   const isTripRow=r=>/^[D-HL-PQ-U](?:56|57|58|59)(?:00|50)$/.test(r[2]);
   const isTitleRow=r=>/^[D-HL-PQ-U]55(?:50|60|65)$/.test(r[2]);
   const prefix=/^SERVICE (?:RÉGIONAL|TRANSFRONTALIER|SAISONNIER|DIAMÉTRAL|NATIONAL) (?:GLOBAL|PARTIEL|EXCEPTIONNEL|DÉVIÉ) /;
   const displayRows=rows.map(r=>isTripRow(r)?[...r.slice(0,5),r[5].replace(prefix,"")]:r);
   const target=$("a3-final-table");
   target.innerHTML=table([...ancestry,...displayRows]);
   const rendered=[...target.querySelectorAll("tbody tr")].slice(ancestry.length);
   for(let i=0;i<rows.length;i++){
    const r=rows[i],tr=rendered[i];
    if(isTitleRow(r))tr.classList.add("a3-review-trip-heading");
    if(!isTripRow(r))continue;
    tr.classList.add("a3-review-trip-heading");
    const stopRows=[];
    // Le moteur produit les arrêts immédiatement après leur trajet. Ne jamais
    // regrouper seulement par ORDRE : les variantes peuvent avoir le même ORDRE.
    for(let j=i+1;j<rows.length&&isStopRow(rows[j]);j++){
     const stop=rendered[j];stop.id="a3-review-stop-"+j;stop.classList.add("a3-review-stop");
     stopRows.push(stop);
    }
    if(!stopRows.length)continue;
    const key=JSON.stringify([g.id,i,...r]);
    const cell=tr.cells[5],label=document.createElement("span"),wrap=document.createElement("div"),toggle=document.createElement("button");
    label.textContent=displayRows[i][5];wrap.className="a3-review-trip-cell";
    toggle.type="button";toggle.className="secondary a3-review-trip-toggle";
    toggle.setAttribute("aria-controls",stopRows.map(el=>el.id).join(" "));
    toggle.dataset.reviewTrip=String(i);
    const update=()=>{
     const open=expandedReviewTrips.has(key);
     for(const stop of stopRows)stop.hidden=!open;
     toggle.setAttribute("aria-expanded",String(open));
     toggle.textContent=(open?"▾ MASQUER":"▸ AFFICHER")+" LES ARRÊTS ("+stopRows.length+")";
     toggle.setAttribute("aria-label",(open?"Masquer":"Afficher")+" les "+stopRows.length+" arrêts de "+displayRows[i][5]);
    };
    toggle.onclick=()=>{if(expandedReviewTrips.has(key))expandedReviewTrips.delete(key);else expandedReviewTrips.add(key);update();};
    wrap.append(label,toggle);cell.replaceChildren(wrap);update();
   }
   $("a3-publish").disabled=g.status!=="final";
   $("a3-finalize").onclick=()=>run(async()=>{if(!confirm("Valider cette nomenclature ?"))return;const final={rows:[...ancestry,...rows],serviceRows:rows,code:g.founderCode,call:g.call,name:g.name,signature:await hash(JSON.stringify(rows))};const msg=await save([groupItem({...g,status:"final",final})]);render();status(msg);});
   $("a3-publish").onclick=()=>run(async()=>{if(g.status!=="final"||g.final.signature!==await hash(JSON.stringify(rows)))throw Error("La nomenclature a changé. Validez de nouveau.");if(!confirm("Publier "+g.call+" ?"))return;status(await api.publish(g));});
  }catch(e){$("a3-final-table").innerHTML='<p class="a3-error">'+esc(e.message)+'</p>';$("a3-finalize").disabled=true;$("a3-publish").disabled=true;}
 }
 render();
}
