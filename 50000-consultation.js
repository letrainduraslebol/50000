(function app(){
"use strict";
const db=window.NOMENCLATURE_50000;if(!db)return;
const rows=db.entities, by=new Map(rows.map(o=>[o.id,o])), groups=rows.filter(o=>o.cls==="regroupement"), sectors=rows.filter(o=>o.cls==="gestionnaire"||o.cls==="coordinateur"), perims=rows.filter(o=>o.cls==="perimetre"||o.cls==="local");
const root=document.querySelector("main"), current=by.get(root.dataset.entity)||null, groupSelect=document.getElementById("filtre-regroupement"), sectorSelect=document.getElementById("filtre-secteur"), perimeterSelect=document.getElementById("filtre-perimetre"), search=document.getElementById("recherche"), result=document.getElementById("resultats");
const esc=s=>String(s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");
const norm=s=>String(s).normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/[’']/g," ").toUpperCase();
const query=new URLSearchParams(location.search).get("q")||"";search.value=query;
const option=(list,all,val)=>'<option value="">'+esc(all)+'</option>'+list.map(o=>'<option value="'+esc(o.id)+'"'+(o.id===val?' selected':'')+'>'+esc(o.id+' — '+o.v[4])+'</option>').join("");
function refresh(g,s,p){groupSelect.innerHTML=option(groups,"Tous les regroupements",g);const ss=sectors.filter(o=>!g||o.group===g);if(!ss.some(o=>o.id===s))s="";sectorSelect.innerHTML=option(ss,"Tous les secteurs",s);const pp=perims.filter(o=>(!g||o.group===g)&&(!s||o.sector===s));if(!pp.some(o=>o.id===p))p="";perimeterSelect.innerHTML=option(pp,"Tous les périmètres",p);}
refresh(current?.group||"",current?.sector||"",current&&perims.includes(current)?current.id:"");
groupSelect.addEventListener("change",()=>refresh(groupSelect.value,"",""));
sectorSelect.addEventListener("change",()=>{const s=by.get(sectorSelect.value);refresh(s?.group||groupSelect.value,s?.id||"","");});
perimeterSelect.addEventListener("change",()=>{const p=by.get(perimeterSelect.value);refresh(p?.group||groupSelect.value,p?.sector||sectorSelect.value,p?.id||"");});
document.getElementById("filtres").addEventListener("submit",e=>{e.preventDefault();const o=by.get(perimeterSelect.value||sectorSelect.value||groupSelect.value);const q=search.value.trim();location.href=(o?.path||"50000.html")+(q?"?q="+encodeURIComponent(q):"");});
const table=(label,trs)=>'<div class="table-wrap" tabindex="0" role="region" aria-label="'+esc(label)+'"><table aria-label="'+esc(label)+'"><colgroup><col class="origine"><col class="code"><col class="ordre"><col class="appel"><col class="designation"></colgroup><thead><tr>'+["ORIGINE","CODE","ORDRE","APPEL","DÉSIGNATION"].map(x=>'<th scope="col">'+x+'</th>').join("")+'</tr></thead><tbody>'+trs+'</tbody></table></div>';
const geo=o=>'<tr class="'+o.cls+' ligne-navigation">'+o.v.map((v,i)=>'<td>'+(i===4?'<a href="'+o.path+'">'+esc(v)+'</a>':esc(v))+'</td>').join("")+'</tr>';
const words=norm(query.trim()).split(/\s+/).filter(Boolean);const matches=v=>words.every(w=>norm(v.join(" ")).includes(w));
const detailrow=v=>'<tr class="'+(v[2]==="D5000"?"service":v[2]==="E5000"?"reference-trajet":"desserte")+(words.length&&matches(v)?" correspondance":"")+'">'+v.map(x=>'<td>'+esc(x)+'</td>').join("")+'</tr>';
const scope=o=>!current||o.id===current.id||(current.cls==="regroupement"&&o.group===current.id)||((current.cls==="gestionnaire"||current.cls==="coordinateur")&&o.sector===current.id);
const own=s=>perims.filter(p=>p.sector===s.id);
function blocks(p){const rs=db.details[p.id]||[],out=[];for(const v of rs){if(v[2]==="D5000")out.push([]);out.at(-1).push(v);}return out;}
function services(p,filter){const bs=blocks(p).filter(b=>!filter||b.some(matches));return bs.map(b=>'<details class="service-bloc"'+(filter?' open':'')+'><summary><span>'+esc(b[0][4])+'<span class="service-meta">'+esc(b[0][1]+' · '+b[0][3]+' · '+b.filter(v=>v[2]==="E5000").length+' références de trajet')+'</span></span></summary>'+table(b[0][4],b.map(detailrow).join(""))+'</details>').join("");}
function perimeter(p,filter){const body=services(p,filter);if(filter&&!body)return "";return '<section class="perimetre-bloc"><h3><a href="'+p.path+'">'+esc(p.v[4])+'</a></h3>'+(body||'<p class="etat">La nomenclature approfondie de ce périmètre reste à compléter.</p>')+'</section>';}
function groupTables(g){const gs=sectors.filter(s=>s.cls==="gestionnaire"&&s.group===g.id);return gs.map(s=>table(s.v[4],[s,...own(s),...sectors.filter(c=>c.cls==="coordinateur"&&c.parents.includes(s.id)).flatMap(c=>[c,...own(c)])].map(geo).join(""))).join("");}
if(words.length){const eligible=rows.filter(scope),found=eligible.filter(o=>matches(o.v));const ps=perims.filter(scope), hits=ps.map(p=>perimeter(p,true)).filter(Boolean);result.innerHTML='<h2>RÉSULTATS DE RECHERCHE</h2><p class="compteur">Recherche : '+esc(query)+'</p>'+(found.length?table("Références géographiques",found.map(geo).join("")):"")+(hits.length?hits.join(""):"")+(found.length||hits.length?"":'<p>Aucun résultat dans le périmètre de recherche sélectionné. Élargissez les filtres pour rechercher ailleurs.</p>');}
else if(!current){result.innerHTML='<section class="bloc"><h2>REGROUPEMENTS</h2><p>Sélectionnez un regroupement, un secteur ou un périmètre, ou recherchez directement un code, un appel ou une désignation.</p>'+table("Regroupements",groups.map(geo).join(""))+'</section><details class="liste-complete"><summary>Afficher la nomenclature complète des secteurs et des périmètres</summary>'+groups.map(g=>table(g.v[4],geo(g))+groupTables(g)).join("")+'</details>';}
else if(current.cls==="regroupement"){result.innerHTML='<h2>SECTEURS ET PÉRIMÈTRES</h2>'+groupTables(current);}
else if(sectors.includes(current)){const ps=own(current),coords=sectors.filter(c=>c.cls==="coordinateur"&&c.parents.includes(current.id));result.innerHTML='<section class="bloc"><h2>PÉRIMÈTRES DU SECTEUR</h2>'+table(current.v[4],ps.map(geo).join(""))+(coords.length?'<h3>SECTEUR COORDINATEUR</h3>'+table("Secteur coordinateur",coords.map(geo).join("")):"")+'</section><h2>SERVICES FERROVIAIRES</h2>'+ps.map(p=>perimeter(p,false)).join("");}
else{result.innerHTML='<section class="bloc">'+table(current.v[4],geo(current))+'</section><h2>SERVICES FERROVIAIRES</h2>'+(services(current,false)||'<p class="etat">La nomenclature approfondie de ce périmètre reste à compléter.</p>');}
result.addEventListener("click",e=>{if(e.defaultPrevented||e.button!==0||e.ctrlKey||e.metaKey||e.altKey||e.shiftKey||e.target.closest("a")||String(window.getSelection()).length)return;const row=e.target.closest("tr.ligne-navigation");const a=row?.querySelector("a");if(a)location.href=a.href;});
window.addEventListener("beforeprint",()=>{document.querySelectorAll("details").forEach(d=>{d.dataset.printWasOpen=d.open?"1":"0";d.open=true;});});window.addEventListener("afterprint",()=>{document.querySelectorAll("details").forEach(d=>{if(d.dataset.printWasOpen!==undefined){d.open=d.dataset.printWasOpen==="1";delete d.dataset.printWasOpen;}});});
})();

/* Navigation commune, indépendante des fonctions métier. */
import("/navigation-commune.js").catch(()=>{});
