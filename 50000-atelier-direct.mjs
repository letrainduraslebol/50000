// Atelier direct : mêmes enregistrements atelier3, sans parcours obligatoire.
// Le moteur de codification et les contrôles de publication restent inchangés.
export function groupAfterRemoval(g, ids) {
 const members=(g.members||[]).filter(id=>!ids.has(id));
 const slots=(g.slots||[]).filter(s=>!ids.has(s.blockId));
 return {...g,members,slots,founderCode:slots.some(s=>s.code===g.founderCode)?g.founderCode:"",status:"draft",cancelled:!members.length&&!g.final&&!g.call};
}
export function checkSlot(C,p,g,otherGroups,s,previous=null) {
 if(!C.families.includes(s.family)||!C.codesFor(p,s.family).includes(s.code)||!C.letters[s.family].includes(s.letter)||!C.categories.includes(s.category))throw Error("Choisissez un CODE et un ORDRE disponibles.");
 const prefix=s.category==="normal"?s.family:s.category;
 if(!new RegExp("^"+prefix+"[A-Z]{3}$").test(s.call))throw Error("APPEL "+prefix+" à cinq lettres requis.");
 if(otherGroups.some(x=>x.id!==g.id&&!x.cancelled&&(x.slots||[]).some(z=>z.code===s.code)))throw Error("Ce CODE appartient déjà à un autre SF.");
 const slots=(g.slots||[]).filter(x=>x!==previous);
 if(slots.some(x=>C.slotKey(x)===C.slotKey(s)))throw Error("Cet emplacement est déjà occupé.");
 if(slots.some(x=>(x.family==="SN")!==(s.family==="SN")))throw Error("Un SF national ne comprend que des SN.");
 if(slots.some(x=>x.code===s.code&&x.family===s.family&&x.category===s.category&&x.call!==s.call))throw Error("Le même service ou la même déclinaison doit conserver son APPEL.");
 return [...slots,s];
}
export async function renderDirect(ctx) {
 const {api,current,C,normal,esc,opts,btn,shell,status,run,editor,wireEditor,readTrip,discardOk,isDirty,setDirty,blockItem,groupItem,table,hash,csv,uuid,visibleDesignations,stageNotice,selectPerim,active}=ctx;
 const p=current.v[1],pc=current.id,$=id=>document.getElementById(id);
 const val=id=>$(id)?.value||"";
 const data=()=>ctx.data(),local=()=>[...data().blocks.values()].filter(b=>b.perimeterCode===p);
 const mine=()=>data().groups.filter(g=>g.perimeterCode===p&&!g.cancelled);
 const groupOf=id=>mine().find(g=>g.id===id);
 const blockOf=id=>data().blocks.get(id);
 const memberships=b=>mine().filter(g=>(g.members||[]).includes(b.id)||(g.slots||[]).some(s=>s.blockId===b.id));
 const membership=b=>{const gg=memberships(b);if(gg.length>1||b.groupId&&(!gg.length||gg[0].id!==b.groupId))throw Error("Rattachement incohérent pour ce trajet. Aucune modification effectuée.");return gg[0];};
 const label=b=>b?.trip?visibleDesignations(b.trip).title:"Trajet introuvable";
 const searchText=b=>normal([label(b),b.trip.comment,b.trip.via,...b.trip.first,...b.trip.second,...memberships(b).flatMap(g=>[g.call,g.name,...(g.slots||[]).filter(s=>s.blockId===b.id).flatMap(s=>[s.code,s.call,C.order(s.code,s.letter,1),C.order(s.code,s.letter,2)])])].join(" "));
 const assigned=b=>memberships(b).some(g=>(g.slots||[]).some(s=>s.blockId===b.id));
 const groupName=g=>g.call?g.call+" — "+g.name:"SF À NOMMER — "+(g.members||[]).length+" trajet(s)";
 const note=b=>b.trip.comment?'<p class="a3-comment"><strong>COMMENTAIRE :</strong> '+esc(b.trip.comment)+'</p>':"";
 const action=(a,id,label,cls="secondary",extra="")=>'<button type="button" class="'+cls+'" data-direct-action="'+a+'" data-id="'+esc(id||"")+'" '+extra+'>'+esc(label)+'</button>';
 const confirmAction=message=>{if(confirm(message))return true;status("Aucune modification.");return false;};
 const blockStatus=b=>b.trashedAt?"CORBEILLE":b.cancelled?"ANNULÉ":b.consumedBy?"SOURCE DE FUSION":assigned(b)?"AFFECTÉ":memberships(b).length?"SF À COMPLÉTER":"À AFFECTER";
 const history=(b,g)=>[...(b.returnHistory||[]),{groupId:g.id,call:g.call||"",founderCode:g.founderCode||"",slots:(g.slots||[]).filter(s=>s.blockId===b.id),returnedAt:new Date().toISOString()}];
 const ancestry=(current.parents||[]).map(id=>api.geo.find(e=>e.id===id)).filter(Boolean).concat(current).map(e=>[...e.v.slice(0,3),api.geo.find(x=>x.id===e.parents.at(-1))?.id||e.id,e.v[3],e.v[4]]);
 let view="trips",filter="all",query="",page=0,groupId="",picked=new Set(),panel=null;
 const pageSize=10;
 const visibleTrips=()=>local().filter(active).filter(b=>(filter==="all"||(filter==="assigned")===assigned(b))&&searchText(b).includes(normal(query)));
 const editGroup=sessionStorage.getItem("50000-a3-edit-"+p);
 if(editGroup){sessionStorage.removeItem("50000-a3-edit-"+p);groupId=editGroup;view="services";}
 const ref=ctx.ref,stopMap=ctx.stopMap;
 function scroll(el){el?.scrollIntoView({block:"start",behavior:"auto"});}
 function closePanel(force=false){if(!force&&!discardOk())return false;panel?.remove();panel=null;setDirty(false);return true;}
 function openPanel(id,title,content){if(!closePanel())return null;const el=document.createElement("section");el.className="a3-direct-editor";el.innerHTML='<div class="a3-direct-editor-head"><h3>'+esc(title)+'</h3>'+action("close","","FERMER")+'</div>'+content;const card=[...api.root.querySelectorAll("[data-direct-card]")].find(x=>x.dataset.directCard===id);if(card)card.append(el);else $("a3-direct-panel").append(el);panel=el;scroll(el);return el;}
 async function write(items,message,focus=""){const result=await ctx.save(items);setDirty(false);panel=null;if(focus&&view==="trips"){const i=visibleTrips().findIndex(b=>b.id===focus);if(i>=0)page=Math.floor(i/pageSize);}draw();status(result+" — "+message);if(focus){const card=[...api.root.querySelectorAll("[data-direct-card]")].find(x=>x.dataset.directCard===focus);if(card)scroll(card);}}
 function routeLists(b){
  const d=visibleDesignations(b.trip);
  return '<div class="a3-directions a3-direct-directions">'+[[d.title1,b.trip.first],[d.title2,b.trip.second]].map(([title,seq])=>'<div><h4>'+esc(title)+'</h4><ol>'+seq.map(n=>{const e=stopMap.get(normal(n));return '<li><span>'+esc(e?.name||n)+'</span><small class="'+(e?"":"a3-direct-missing")+'">'+esc(e?.call||"APPEL À VÉRIFIER")+'</small></li>';}).join("")+'</ol></div>').join("")+'</div>';
 }
 function card(b,archive=false){
  const gg=memberships(b),slots=gg.flatMap(g=>(g.slots||[]).filter(s=>s.blockId===b.id).map((s,i)=>({s,g,index:g.slots.indexOf(s)})));
  const locations=slots.length?'<div class="a3-direct-locations"><strong>AFFECTATIONS</strong>'+slots.map(({s,g,index})=>'<div class="a3-direct-location"><span><strong>'+esc(s.code+" · "+C.order(s.code,s.letter,1)+" / "+C.order(s.code,s.letter,2))+'</strong><br>'+esc((g.call||"SF À NOMMER")+" · "+s.call+(s.category==="normal"?"":" · "+s.category))+'</span>'+action("slot-edit",b.id,"MODIFIER","secondary",'data-group="'+esc(g.id)+'" data-index="'+index+'"')+action("slot-remove",b.id,"RETIRER","secondary",'data-group="'+esc(g.id)+'" data-index="'+index+'"')+action("open-family",g.id,"VOIR LA NOMENCLATURE")+'</div>').join("")+'</div>':gg.length?'<p class="a3-direct-group">'+esc(groupName(gg[0]))+'</p>':"";
  return '<article class="a3-direct-card" data-direct-card="'+esc(b.id)+'"><div class="a3-direct-title"><h3>'+esc(label(b))+'</h3><span>'+esc(blockStatus(b))+'</span></div><div class="a3-direct-body">'+note(b)+(b.trip.via?'<p class="a3-direct-via"><strong>VIA :</strong> '+esc(b.trip.via)+'</p>':"")+(b.reverseProposed?'<p class="a3-warning">Retour proposé par inversion : vérifiez la liste des arrêts.</p>':"")+stageNotice(b)+routeLists(b)+locations+(archive?'<div class="a3-direct-actions">'+(b.trashedAt?action("restore",b.id,"RESTAURER"):!b.cancelled?action("duplicate",b.id,"DUPLIQUER"):"")+'</div>':'<div class="a3-direct-actions">'+action("assign",b.id,slots.length?"AJOUTER UNE AFFECTATION":"AFFECTER À LA NOMENCLATURE","accent")+action("edit",b.id,"MODIFIER")+action("invert",b.id,"INVERSER")+action("duplicate",b.id,"DUPLIQUER")+action("move",b.id,"CHANGER DE PÉRIMÈTRE")+(gg.length?action("detach",b.id,"RETIRER DU SF"):"")+(b.sourceKind==="fusion"?action("undo-fusion",b.id,"ANNULER LA FUSION"):"")+action("trash",b.id,"SUPPRIMER","danger")+'</div>'+(!gg.length?'<label class="a3-direct-select"><input type="checkbox" data-pick="'+esc(b.id)+'" '+(picked.has(b.id)?"checked":"")+'> Sélectionner pour fusionner</label>':""))+'</div></article>';
 }
 function draw(){
  const all=local().filter(active),n=all.filter(assigned).length;
  shell(api,current.v[1]+" — "+current.v[4],'<div class="a3-direct"><div class="a3-direct-tabs" aria-label="Atelier">'+action("view","trips","TRAJETS ("+all.length+")",view==="trips"?"accent":"secondary")+action("view","services","SERVICES ET NOMENCLATURE ("+mine().length+")",view==="services"?"accent":"secondary")+action("view","archive","CORBEILLE ET SOURCES",view==="archive"?"accent":"secondary")+'</div><div id="a3-direct-panel"></div><div id="a3-direct-content"></div></div>');
  api.root.querySelector(".a3-direct").onclick=onAction;
  if(view==="services")drawServices();else drawTrips(all,n);
 }
 function drawTrips(all,n){
  const host=$("a3-direct-content");
  if(view==="archive"){const archived=local().filter(b=>!active(b));host.innerHTML='<h3>CORBEILLE ET SOURCES ARCHIVÉES</h3><p>Les suppressions sont réversibles. Les sources de fusion restent conservées.</p><div class="a3-direct-list">'+archived.map(b=>card(b,true)).join("")+(archived.length?"":"<p>Aucun trajet archivé.</p>")+'</div>';return;}
  host.innerHTML='<div class="a3-direct-toolbar"><div><strong>'+all.length+' trajets · '+n+' affectés · '+(all.length-n)+' à affecter</strong></div><div class="a3-direct-actions">'+action("new","","+ CRÉER UN TRAJET","accent")+action("merge","","FUSIONNER LA SÉLECTION ("+picked.size+")")+'</div><div class="a3-direct-filters"><label>RECHERCHER UN TRAJET<input id="a3-direct-search" type="search" value="'+esc(query)+'" placeholder="Gare, trajet, commentaire, CODE, APPEL…"></label><label>AFFICHER<select id="a3-direct-filter">'+opts([["all","Tous les trajets"],["pending","À affecter"],["assigned","Affectés"]],filter)+'</select></label></div><p class="a3-direct-hint">Les arrêts sont visibles directement. Sélectionnez les trajets uniquement si vous souhaitez les fusionner.</p></div><div id="a3-direct-pages"></div><div class="a3-direct-list" id="a3-direct-list"></div><div id="a3-direct-pages-end"></div>';
  function list(){
   const visible=visibleTrips();
   const total=Math.max(1,Math.ceil(visible.length/pageSize));page=Math.max(0,Math.min(page,total-1));
   const controls='<div class="a3-direct-pagination">'+action("page","-1","← PRÉCÉDENTS","secondary",page===0?"disabled":"")+'<span>'+visible.length+' trajet(s) — page '+(page+1)+' / '+total+'</span>'+action("page","1","SUIVANTS →","secondary",page>=total-1?"disabled":"")+'</div>';
   $("a3-direct-pages").innerHTML=controls;$("a3-direct-pages-end").innerHTML=controls;
   $("a3-direct-list").innerHTML=visible.slice(page*pageSize,(page+1)*pageSize).map(b=>card(b)).join("")||"<p>Aucun trajet dans cette sélection.</p>";
   $("a3-direct-list").onchange=e=>{if(!e.target.matches("[data-pick]"))return;const id=e.target.dataset.pick;if(e.target.checked)picked.add(id);else picked.delete(id);const merge=host.querySelector('[data-direct-action="merge"]');merge.textContent="FUSIONNER LA SÉLECTION ("+picked.size+")";};
  }
  $("a3-direct-search").oninput=e=>{if(!closePanel()){e.target.value=query;return;}query=e.target.value;page=0;list();};
  $("a3-direct-filter").onchange=e=>{if(!closePanel()){e.target.value=filter;return;}filter=e.target.value;page=0;list();};list();
 }
 function drawServices(){
  const list=mine();if(!list.some(g=>g.id===groupId))groupId=list[0]?.id||"";
  const g=groupOf(groupId),host=$("a3-direct-content");
  host.innerHTML='<div class="a3-direct-toolbar"><h3>SERVICES FERROVIAIRES ET NOMENCLATURE</h3><div class="a3-direct-actions">'+action("new-family","","+ CRÉER UN SF","accent")+'</div>'+(list.length?'<label>SERVICE FERROVIAIRE<select id="a3-direct-family-select">'+opts(list.map(x=>[x.id,groupName(x)]),groupId)+'</select></label>':"<p>Aucun SF créé. Vous pouvez aussi le créer directement depuis un trajet.</p>")+'</div><div id="a3-direct-service"></div>';
  if(!g)return;
  $("a3-direct-family-select").onchange=e=>{if(!closePanel()){e.target.value=groupId;return;}groupId=e.target.value;drawServices();};
  let rows=[],error="";try{rows=C.familyRows(p,pc,{...g,call:g.call||"SFXXX",name:g.name||"SERVICES FERROVIAIRES NON ATTRIBUÉS"},mine(),data().blocks,stopMap,false);}catch(e){error=e.message;}
  let validation="";try{C.validateFamily(p,g,mine(),data().blocks,stopMap);}catch(e){validation=e.message;}
  const codes=[...new Set((g.slots||[]).map(s=>s.code))];
  $("a3-direct-service").innerHTML='<section class="a3-direct-service"><div class="a3-direct-title"><h3>'+esc(groupName(g))+'</h3><span>'+esc(g.status==="final"?"FINALISÉ":"EN CONSTRUCTION")+'</span></div><div class="a3-direct-body"><div class="a3-direct-actions">'+action("name-family",g.id,"MODIFIER LE NOM / APPEL")+(g.members.length?action("show-family",g.id,"VOIR SES TRAJETS"):"")+'</div><p>'+g.members.length+' trajet(s) · '+g.slots.length+' affectation(s)</p>'+(codes.length?'<label>CODE FONDATEUR<select id="a3-direct-founder"><option value="">Choisir</option>'+opts(codes.map(c=>[c,c]),g.founderCode)+'</select></label>':"")+(validation?'<p class="a3-warning">'+esc(validation)+'</p>':"")+(error?'<p class="a3-error">'+esc(error)+'</p>':"")+'<h4>NOMENCLATURE EN COURS</h4>'+(rows.length?table([...ancestry,...rows]):"<p>Aucune affectation enregistrée.</p>")+'<div class="a3-direct-actions">'+(rows.length?action("export",g.id,"EXPORTER CSV"):"")+action("finalize",g.id,"FINALISER LA NOMENCLATURE","accent",validation||error?"disabled":"")+action("publish",g.id,"PUBLIER","secondary",g.status!=="final"||validation||error?"disabled":"")+'</div><p>La publication est indépendante des modifications en cours.</p></div></section>';
  if($("a3-direct-founder"))$("a3-direct-founder").onchange=e=>{const code=e.target.value;if(!closePanel()){e.target.value=g.founderCode||"";return;}void run(()=>write([groupItem({...g,founderCode:code,status:"draft"})],"Code fondateur enregistré."));};
 }
 function namePanel(g=null){
  const host=openPanel("",g?"NOMMER LE SERVICE FERROVIAIRE":"CRÉER UN SERVICE FERROVIAIRE",'<label>APPEL SF<input id="a3-direct-sf-call" maxlength="5" value="'+esc(g?.call||"SF")+'"></label><label>DÉSIGNATION<input id="a3-direct-sf-name" value="'+esc(g?.name||"SERVICES FERROVIAIRES ")+'"></label>'+btn("a3-direct-name-save","ENREGISTRER","accent"));
  if(!host)return;host.oninput=()=>setDirty(true);$("a3-direct-name-save").onclick=()=>run(async()=>{const call=val("a3-direct-sf-call").trim().toUpperCase(),name=val("a3-direct-sf-name").trim().toUpperCase();checkName(call,name,g?.id);const next={...(g||{id:uuid(),perimeterCode:p,members:[],slots:[]}),call,name,status:"draft"};groupId=next.id;await write([groupItem(next)],"SF enregistré.");});
 }
 function checkName(call,name,id){if(!/^SF[A-Z]{3}$/.test(call)||!name||name==="SERVICES FERROVIAIRES")throw Error("Renseignez l’APPEL SF à cinq lettres et sa désignation.");if(mine().some(x=>x.id!==id&&x.call===call))throw Error("Cet APPEL SF est déjà utilisé.");}
 function editPanel(b=null,mergeSources=null){
  const t=b?.trip||(mergeSources?C.fusion(mergeSources.map(x=>x.trip)):{origin:"",stage:"",terminus:"",via:"",comment:"",first:["",""],second:["",""]});
  const host=openPanel(b?.id||"",mergeSources?"FUSIONNER LES TRAJETS":b?"MODIFIER LE TRAJET":"CRÉER UN TRAJET",(mergeSources?'<p class="a3-warning">'+esc((t.viaConflict?"VIA différents. ":"")+(t.ambiguous?"Ordre ou itinéraire ambigu : vérifiez les listes. ":"")+"Les sources seront conservées.")+'</p>':"")+'<div id="a3-direct-trip-editor">'+editor(t,ref)+'</div>'+btn("a3-direct-trip-save",mergeSources?"ENREGISTRER LA FUSION":"ENREGISTRER LE TRAJET","accent"));
  if(!host)return;wireEditor($("a3-direct-trip-editor"));
  $("a3-direct-trip-save").onclick=()=>run(async()=>{
   const trip=readTrip();C.checkTrip(trip,null,!!mergeSources||!!(b&&assigned(b)));
   if(mergeSources){
    if(mergeSources.some(x=>!active(x)||memberships(x).length))throw Error("Les trajets affectés doivent être détachés avant une fusion.");
    if(!confirmAction("Fusionner ces "+mergeSources.length+" trajets ? Les sources restent archivées."))return;
    const id="fusion-"+uuid(),next={id,sourceKind:"fusion",perimeterCode:p,stage:5,trip,sourceIds:mergeSources.map(x=>x.id)};
    picked.clear();await write([blockItem(next),...mergeSources.map(x=>blockItem({...x,consumedBy:id}))],"Fusion enregistrée.");return;
   }
   const next={...(b||{id:"manuel-"+uuid(),sourceKind:"manuel",perimeterCode:p,stage:3,sourceIds:[]}),trip,stageProposal:false,reverseProposed:false};
   const g=b?membership(b):null;await write([blockItem(next),...(g?[groupItem({...g,status:"draft"})]:[])],"Trajet enregistré.",next.id);
  });
 }
 function assignPanel(b,g0=null,old=null){
  const owner=membership(b),initial=g0||owner||groupOf(groupId);
  const choices=owner&&(owner.slots||[]).some(s=>s.blockId===b.id)?[owner]:mine();
  const host=openPanel(b.id,old?"MODIFIER L’AFFECTATION":"AFFECTER À LA NOMENCLATURE",'<div class="a3-direct-assignment"><label>SERVICE FERROVIAIRE<select id="a3-direct-sf"><option value="">+ CRÉER UN SF</option>'+opts(choices.map(g=>[g.id,groupName(g)]),initial?.id)+'</select></label><div id="a3-direct-new-sf"></div><div class="a3-direct-filters"><label>TYPE DE SERVICE<select id="a3-direct-kind">'+opts(C.families.map(f=>[f,f+" — "+C.labels[f]]),old?.family||"SR")+'</select></label><label>CODE<select id="a3-direct-code"></select></label><label>ORDRE<select id="a3-direct-letter"></select></label><label>DÉCLINAISON<select id="a3-direct-category">'+opts(C.categories.map(c=>[c,c==="normal"?"Normal":c]),old?.category||"normal")+'</select></label><label>APPEL DU SERVICE<input id="a3-direct-call" maxlength="5" value="'+esc(old?.call||"SR")+'"></label></div><div id="a3-direct-order"></div><div id="a3-direct-slot-preview"></div>'+btn("a3-direct-assign-save","ENREGISTRER L’AFFECTATION","accent")+'</div>');
  if(!host)return;
  const sf=$("a3-direct-sf"),kind=$("a3-direct-kind"),code=$("a3-direct-code"),letter=$("a3-direct-letter"),category=$("a3-direct-category"),call=$("a3-direct-call");
  if(owner&&(owner.slots||[]).some(s=>s.blockId===b.id)){sf.value=owner.id;sf.disabled=true;}
  else if(initial&&choices.some(g=>g.id===initial.id))sf.value=initial.id;
  const selectedGroup=()=>groupOf(sf.value);
  function nameFields(){const g=selectedGroup();$("a3-direct-new-sf").innerHTML=(!g||!g.call)?'<div class="a3-direct-filters"><label>APPEL SF<input id="a3-direct-new-call" maxlength="5" value="'+esc(g?.call||"SF")+'"></label><label>DÉSIGNATION<input id="a3-direct-new-name" value="'+esc(g?.name||"SERVICES FERROVIAIRES ")+'"></label></div>':"";}
  function sameCall(){const g=selectedGroup(),f=kind.value,c=category.value;return (g?.slots||[]).find(s=>s!==old&&s.code===code.value&&s.family===f&&s.category===c)?.call;}
  function updateCall(force=false){const known=sameCall(),prefix=category.value==="normal"?kind.value:category.value;if(known){call.value=known;call.readOnly=true;}else{call.readOnly=false;if(force||!call.value.startsWith(prefix))call.value=prefix;}}
  function position(){
   const c=code.value,l=letter.value;if(!c||!l){$("a3-direct-order").textContent="Aucun emplacement disponible.";return;}
   const d=visibleDesignations(b.trip);
   $("a3-direct-order").innerHTML='<p><strong>'+esc(C.order(c,l,1))+'</strong> — '+esc(d.title1)+'</p><p><strong>'+esc(C.order(c,l,2))+'</strong> — '+esc(d.title2)+'</p>';
   const missing=[...new Set([...b.trip.first,...b.trip.second].filter(n=>!stopMap.get(normal(n))))];
   $("a3-direct-slot-preview").innerHTML='<p>ORDRE, APPEL et RATTACHEMENT des arrêts sont générés automatiquement.'+(missing.length?' <strong>APPEL à vérifier : '+esc(missing.join(", "))+'</strong> — brouillon uniquement jusqu’à correction.':"")+'</p>';
  }
  function letters(pref=""){const g=selectedGroup(),f=kind.value,c=code.value,cat=category.value;letter.innerHTML=opts([...C.letters[f]].filter(l=>!(g?.slots||[]).some(s=>s!==old&&C.slotKey(s)===C.slotKey({code:c,family:f,letter:l,category:cat}))).map(l=>[l,l+" — "+(l===C.letters[f][0]?"GLOBAL":"PARTIEL")]),pref);updateCall();position();}
  function codes(pref="",level=""){const g=selectedGroup(),f=kind.value,cc=C.codesFor(p,f).filter(c=>!mine().some(x=>x.id!==g?.id&&(x.slots||[]).some(s=>s.code===c)));code.innerHTML='<option value="">Choisir un CODE</option>'+opts(cc.map(c=>[c,c]),pref);if(pref&&cc.includes(pref))code.value=pref;else code.value="";letters(level);}
  nameFields();codes(old?.code||"",old?.letter||"");if(old)call.value=old.call;else updateCall();
  sf.onchange=()=>{nameFields();codes();};kind.onchange=()=>{updateCall(true);codes();};code.onchange=()=>letters();category.onchange=()=>{updateCall(true);letters();};letter.onchange=position;
  host.oninput=host.onchange=e=>{if(e.target.matches("input,select"))setDirty(true);};
  $("a3-direct-assign-save").onclick=()=>run(async()=>{
   const t=b.trip;C.checkTrip(t,null,true);
   const liveOwner=membership(b),existing=selectedGroup();let g=existing||{id:uuid(),perimeterCode:p,members:[],slots:[],status:"draft"};
   if(liveOwner&&liveOwner.id!==g.id&&(liveOwner.slots||[]).some(s=>s.blockId===b.id))throw Error("Retirez d’abord les affectations existantes avant de changer de SF.");
   if(!g.call){const sfCall=val("a3-direct-new-call").trim().toUpperCase(),name=val("a3-direct-new-name").trim().toUpperCase();checkName(sfCall,name,g.id);g={...g,call:sfCall,name};}
   const s={code:code.value,family:kind.value,letter:letter.value,category:category.value,call:call.value.trim().toUpperCase(),blockId:b.id};
   const slots=checkSlot(C,p,g,mine(),s,old);
   if((b.reverseProposed||b.stageProposal)&&!confirmAction("Confirmez-vous les deux listes d’arrêts et la désignation proposées ?"))return;
   if(liveOwner&&liveOwner.id!==g.id&&!confirmAction("Rattacher ce trajet au nouveau SF ? Il sera retiré de son ancien rassemblement."))return;
   const items=[];if(liveOwner&&liveOwner.id!==g.id)items.push(groupItem(groupAfterRemoval(liveOwner,new Set([b.id]))));
   const next={...g,members:[...new Set([...(g.members||[]),b.id])],slots,founderCode:slots.some(z=>z.code===g.founderCode)?g.founderCode:s.code,status:"draft",cancelled:false};
   items.push(groupItem(next),blockItem({...b,groupId:next.id,stage:6,reverseProposed:false,stageProposal:false}));
   groupId=next.id;await write(items,"Affectation enregistrée.",b.id);
  });
 }
 async function removeSlot(b,g,index){
  if(!g||!g.slots[index]||g.slots[index].blockId!==b.id)throw Error("Affectation introuvable.");
  if(!confirmAction("Retirer seulement cette affectation ? Le trajet est conservé."))return;
  const slots=g.slots.filter((_,i)=>i!==index);
  await write([groupItem({...g,slots,founderCode:slots.some(s=>s.code===g.founderCode)?g.founderCode:"",status:"draft"}),blockItem({...b,returnHistory:[...(b.returnHistory||[]),{groupId:g.id,call:g.call||"",slots:[g.slots[index]],returnedAt:new Date().toISOString()}]})],"Affectation retirée.",b.id);
 }
 function movePanel(b){
  const host=openPanel(b.id,"CHANGER DE PÉRIMÈTRE",'<label>PÉRIMÈTRE DE DESTINATION>'+selectPerim("a3-direct-target",p)+'</label>'+btn("a3-direct-move-save","RÉAFFECTER LE TRAJET","accent"));if(!host)return;
  host.onchange=()=>setDirty(true);
  $("a3-direct-move-save").onclick=()=>run(async()=>{const target=val("a3-direct-target"),g=membership(b);if(!api.perims.some(e=>e.v[1]===target)||target===p)throw Error("Choisissez un autre périmètre.");if(!confirmAction("Déplacer ce trajet ?"+(g?" Il sera détaché du SF et ses affectations devront être refaites. La version publiée est conservée.":"")))return;const next={...b,perimeterCode:target,groupId:"",stage:3,...(g?{returnHistory:history(b,g)}:{})};const items=[blockItem(next),...(g?[groupItem(groupAfterRemoval(g,new Set([b.id])))]:[])];if(b.sourceKind==="historique")items.push(api.assignment(b.id,target));picked.delete(b.id);await write(items,"Trajet déplacé.");});
 }
 async function onAction(e){
  const button=e.target.closest("[data-direct-action]");if(!button||button.disabled)return;
  const a=button.dataset.directAction,id=button.dataset.id,b=blockOf(id);
  if(a==="close"){closePanel();return;}
  if(!closePanel())return;
  try{
   if(a==="view"){view=id;page=0;draw();return;}
   if(a==="page"){page+=Number(id);draw();scroll($("a3-direct-pages"));return;}
   if(a==="new"){editPanel();return;}
   if(a==="new-family"){namePanel();return;}
   if(a==="name-family"){namePanel(groupOf(id));return;}
   if(a==="open-family"){groupId=id;view="services";draw();return;}
   if(a==="show-family"){const g=groupOf(id);query=g.call||"";filter="all";view="trips";page=0;draw();return;}
   if(a==="merge"){const sources=local().filter(x=>picked.has(x.id)&&active(x));if(sources.length<2)throw Error("Sélectionnez au moins deux trajets.");if(sources.length>40)throw Error("Sélectionnez au maximum 40 trajets.");if(sources.some(x=>memberships(x).length))throw Error("Retirez les affectations avant de fusionner ces trajets.");editPanel(null,sources);return;}
   if(a==="export"){const g=groupOf(id);const rows=C.familyRows(p,pc,{...g,call:g.call||"SFXXX",name:g.name||"SERVICES FERROVIAIRES NON ATTRIBUÉS"},mine(),data().blocks,stopMap,false);csv([...ancestry,...rows],"50000-"+(g.founderCode||p)+".csv");return;}
   if(a==="finalize"||a==="publish"){const g=groupOf(id);return run(async()=>{const rows=C.familyRows(p,pc,g,mine(),data().blocks,stopMap);if(a==="publish"){if(g.status!=="final"||g.final?.signature!==await hash(JSON.stringify(rows)))throw Error("Finalisez de nouveau cette nomenclature avant publication.");if(confirmAction("Publier "+g.call+" ?"))status(await api.publish(g));return;}if(!confirmAction("Finaliser "+g.call+" ? Cette opération ne publie rien."))return;const final={rows:[...ancestry,...rows],serviceRows:rows,code:g.founderCode,call:g.call,name:g.name,signature:await hash(JSON.stringify(rows))};await write([groupItem({...g,status:"final",final})],"Nomenclature finalisée.");});}
   if(!b||b.perimeterCode!==p)throw Error("Trajet introuvable.");
   if(a==="duplicate")return run(async()=>{if(b.cancelled||b.trashedAt)throw Error("Restaurez d’abord le trajet.");const copy=C.duplicateBlock(b,"copie-"+uuid(),p);view="trips";filter="all";query="";page=0;await write([blockItem(copy)],"Copie indépendante créée.",copy.id);});
   if(a==="restore")return run(async()=>{if(!confirmAction("Restaurer le trajet dans l’atelier ?"))return;await write([blockItem(C.restoreBlock(b))],"Trajet restauré.");});
   if(!active(b))throw Error("Ce trajet est archivé.");
   if(a==="edit"){editPanel(b);return;}
   if(a==="assign"){assignPanel(b);return;}
   if(a==="slot-edit"){const g=groupOf(button.dataset.group),old=g?.slots[Number(button.dataset.index)];if(!old||old.blockId!==b.id)throw Error("Affectation introuvable.");assignPanel(b,g,old);return;}
   if(a==="slot-remove")return run(()=>removeSlot(b,groupOf(button.dataset.group),Number(button.dataset.index)));
   if(a==="move"){movePanel(b);return;}
   if(a==="detach")return run(async()=>{const g=membership(b);if(!g)throw Error("Ce trajet est déjà indépendant.");if(!confirmAction("Retirer ce trajet du SF ? Ses affectations seront conservées dans l’historique, les autres trajets et la publication précédente restent intacts."))return;await write([blockItem({...b,groupId:"",stage:3,returnHistory:history(b,g)}),groupItem(groupAfterRemoval(g,new Set([b.id])))],"Trajet indépendant, prêt à être réaffecté.",b.id);});
   if(a==="invert")return run(async()=>{const g=membership(b);if(!confirmAction("Inverser le trajet complet, sa désignation et les deux listes d’arrêts ?"+(g?" Les affectations restent en place, la nomenclature devra être finalisée de nouveau.":"")))return;const t=C.cleanTrip({...b.trip,origin:b.trip.terminus,terminus:b.trip.origin,first:b.trip.second,second:b.trip.first});C.checkTrip(t,null,false);await write([blockItem({...b,trip:t}),...(g?[groupItem({...g,status:"draft"})]:[])],"Trajet inversé.",b.id);});
   if(a==="trash")return run(async()=>{const g=membership(b);if(!confirmAction("Placer le trajet dans la corbeille ?"+(g?" Ses affectations seront retirées et conservées dans l’historique ; les autres trajets et la publication précédente restent intacts.":"")))return;const groups=g?data().groups.map(x=>x.id===g.id?groupAfterRemoval(g,new Set([b.id])):x):data().groups;const detached=g?{...b,groupId:"",stage:3,returnHistory:history(b,g)}:b;const next=C.trashBlock(detached,groups,new Date().toISOString());picked.delete(b.id);await write([blockItem(next),...(g?[groupItem(groupAfterRemoval(g,new Set([b.id])))]:[])],"Trajet placé dans la corbeille.");});
   if(a==="undo-fusion")return run(async()=>{if(membership(b))throw Error("Retirez d’abord les affectations et le rattachement au SF de ce trajet.");const src=(b.sourceIds||[]).map(blockOf);if(!src.length||src.some(s=>!s||s.consumedBy!==b.id))throw Error("Sources modifiées ou introuvables.");if(!confirmAction("Annuler cette fusion et réactiver les trajets sources ?"))return;await write([blockItem({...b,cancelled:true}),...src.map(x=>blockItem({...x,consumedBy:"",stage:4}))],"Sources réactivées.");});
  }catch(err){status(err.message||String(err),true);}
 }
 draw();
}
