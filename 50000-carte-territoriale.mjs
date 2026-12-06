// Ancrages communaux uniquement. Aucun contour de secteur n'est déduit.
const norm=s=>String(s).normalize("NFD").replace(/[\u0300-\u036f]/g,"").toUpperCase().replace(/[-’']/g," ").replace(/\s+/g," ").trim();
export function communeName(e){const name=e.v[4].replace(/^PÉRIMÈTRE (?:GESTIONNAIRE|COORDINATEUR|LOCAL) (?:DE |D[’']|DU )/,"");return name==="HAVRE"?"Le Havre":name==="MANS"?"Le Mans":name==="LAROCHE-MIGENNES"?"Migennes":name;}
export function mapAnchors(geo,current,perim){
 const groups=geo.filter(e=>e.cls==="regroupement"),hubs={RMSUE:"PGLYN",RMGRO:"PGTLS",RMGRN:"PGLLE"};
 if(!current)return groups.map(e=>({entity:e,city:communeName(geo.find(x=>x.id===hubs[e.id]))}));
 const entities=geo.filter(e=>perim(e)&&(e.id===current.id||e.parents.includes(current.id)));
 return entities.map(e=>({entity:e,city:communeName(e)}));
}
export function selectCommune(city,results){
 const exact=results.filter(r=>norm(r.nom)===norm(city)&&r.centre?.type==="Point"&&Array.isArray(r.centre.coordinates)&&r.centre.coordinates.length===2&&r.centre.coordinates.every(Number.isFinite));
 if(exact.length!==1)return null;
 const r=exact[0], [lon,lat]=r.centre.coordinates;return {name:r.nom,code:r.code,lat,lon};
}
async function coordinates(city){const key="50000-commune-v1-"+norm(city);try{const cached=JSON.parse(sessionStorage.getItem(key)||"null");if(cached&&Number.isFinite(cached.lat)&&Number.isFinite(cached.lon))return cached;}catch{}
 const q=new URLSearchParams({nom:city,fields:"nom,code,centre",limit:"20"}),response=await fetch("https://geo.api.gouv.fr/communes?"+q,{signal:AbortSignal.timeout(10000)});if(!response.ok)throw Error("Référentiel géographique indisponible.");const point=selectCommune(city,await response.json());if(!point)throw Error("Commune ambiguë ou non trouvée : "+city);try{sessionStorage.setItem(key,JSON.stringify(point));}catch{}return point;}
let loading;
function leaflet(){if(window.L)return Promise.resolve(window.L);if(loading)return loading;loading=new Promise((resolve,reject)=>{const css=document.createElement("link");css.rel="stylesheet";css.href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css";css.integrity="sha256-p4NxAoJBhIIN+hmNHrzRCf9tD/miZyoHS5obTRR9BMY=";css.crossOrigin="anonymous";document.head.append(css);const script=document.createElement("script");script.src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js";script.integrity="sha256-20nQCchB9co0qIjJZRGuk2/Z9VM+kNiyxNV1lvTlZBo=";script.crossOrigin="anonymous";script.onload=()=>resolve(window.L);script.onerror=()=>reject(Error("Fond cartographique indisponible."));document.head.append(script);setTimeout(()=>reject(Error("Chargement de la carte interrompu.")),15000);});return loading;}
export async function renderTerritoryMap(target,{geo,current,perim,url}){
 const anchors=mapAnchors(geo,current,perim),canvas=target.querySelector(".territory-map"),status=target.querySelector("[role=status]"),list=target.querySelector(".map-accessible");
 const links=anchors.map(a=>{const el=document.createElement("a");el.href=url("00553",a.entity);el.textContent=a.entity.v[1]+" — "+a.entity.id+" — "+a.city;return el;});list.replaceChildren(...links);
 try{const L=await leaflet(),m=L.map(canvas).setView([46.6,2.4],5);L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png",{maxZoom:19,attribution:'&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'}).addTo(m);const markers=[],failures=[];
 for(let i=0;i<anchors.length;i+=4){const batch=anchors.slice(i,i+4),results=await Promise.allSettled(batch.map(async a=>({...a,point:await coordinates(a.city)})));for(const [j,r] of results.entries()){if(r.status!=="fulfilled"){failures.push(batch[j].city);continue;}const {entity:e,point,city}=r.value,p=[point.lat,point.lon],color=e.cls==="local"?"#136a9a":"#002b59",marker=L.circleMarker(p,{radius:e.cls==="regroupement"?12:e.cls==="local"?7:10,color:"#002b59",weight:2,fillColor:e.cls==="regroupement"?"#ffce3e":color,fillOpacity:.9}).addTo(m);const content=document.createElement("div"),title=document.createElement("strong"),sub=document.createElement("p"),a=document.createElement("a");title.textContent=e.v[1]+" — "+e.id;sub.textContent=e.v[4]+" · "+city;a.href=url("00553",e);a.textContent="Ouvrir la page";content.append(title,sub,a);marker.bindPopup(content);marker.bindTooltip(e.id,{direction:"top"});markers.push(p);}status.textContent=markers.length+" / "+anchors.length+" ancrages localisés.";}
 if(markers.length)m.fitBounds(markers,{padding:[28,28],maxZoom:11});if(failures.length)status.textContent+=" Ancrages non affichés : "+failures.join(", ")+".";
 if(!markers.length)status.textContent="Aucun point géographique confirmé ; utilisez les liens ci-dessous.";
 }catch(e){canvas.hidden=true;status.textContent=e.message+" Les liens territoriaux restent disponibles.";}
}
