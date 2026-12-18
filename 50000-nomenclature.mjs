
const app=document.getElementById("app"), input=document.getElementById("ref-search"),root=document.getElementById("ref-services"),count=document.getElementById("ref-count"),empty=document.getElementById("ref-empty");
const norm=s=>s.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toUpperCase().replace(/[’']/g," ");
function search(){
 const terms=norm(input.value).trim().split(/\s+/).filter(Boolean);let n=0;
 for(const row of root.querySelectorAll("[data-notion]")){
  const value=norm(Array.from(row.cells,c=>c.textContent).join(" "));
  row.hidden=!terms.every(t=>value.includes(t));if(!row.hidden)n++;
 }
 for(const table of root.querySelectorAll(".doc-table"))table.hidden=!Array.from(table.querySelectorAll("[data-notion]")).some(row=>!row.hidden);
 for(const section of root.querySelectorAll(".doc-region")){
  const tables=Array.from(section.querySelectorAll(".doc-table"));
  section.hidden=!tables.some(t=>!t.hidden);
  if(!section.hidden&&tables[0]?.querySelector("thead"))tables[0].hidden=false;
 }
 count.textContent=n+" notion"+(n===1?"":"s")+" de référence";empty.hidden=n!==0;
}
input.addEventListener("input",search);search();
function decode(v){
 if("stringValue"in v)return v.stringValue;
 if("integerValue"in v)return Number(v.integerValue);
 if("booleanValue"in v)return v.booleanValue;
 if("timestampValue"in v)return v.timestampValue;
 if("doubleValue"in v)return v.doubleValue;
 if("nullValue"in v)return null;
 if("arrayValue"in v)return(v.arrayValue.values||[]).map(decode);
 if("mapValue"in v)return Object.fromEntries(Object.entries(v.mapValue.fields||{}).map(([k,x])=>[k,decode(x)]));
 throw Error("Valeur non reconnue.");
}
async function publications(){
 let token="",rows=[];
 do{
 const r=await fetch("https://firestore.googleapis.com/v1/projects/le-train-du-ras-le-bol---50000/databases/(default)/documents/publication50000?pageSize=200"+(token?"&pageToken="+encodeURIComponent(token):""),{cache:"no-cache"});
 if(!r.ok)throw Error("Lecture des publications indisponible ("+r.status+").");
 const j=await r.json();rows.push(...(j.documents||[]).map(d=>Object.fromEntries(Object.entries(d.fields||{}).map(([k,v])=>[k,decode(v)]))));token=j.nextPageToken||"";
 }while(token);
 return rows.filter(s=>s.published&&["SF","SN"].includes(s.family));
}
function serviceRow(v,href,kind){
 const row=document.createElement("tr");row.className="row-service-"+kind;row.setAttribute("data-notion","");
 v.forEach((value,i)=>{const td=row.insertCell();if(i===v.length-1){const a=document.createElement("a");a.href=href;a.textContent=String(value??"");td.append(a);}else td.textContent=String(value??"");});
 return row;
}
if(app.dataset.publications==="1"){
 const status=document.getElementById("doc-pub-status"),wanted=new URLSearchParams(location.search).get("service"),perimeters=Array.from(root.querySelectorAll("tr.row-pg,tr.row-pc,tr.row-pl"));
 const exportButton=document.getElementById("ref-export");
 exportButton.addEventListener("click",()=>{
 const rows=Array.from(root.querySelectorAll("[data-notion]"),r=>Array.from(r.cells,c=>c.textContent));
 const csv="\ufeff"+[app.dataset.sixColumns==="1"?["RACINE","CODE","ORDRE","RATTACHEMENT","APPEL","DÉSIGNATION"]:["ORIGINE","CODE","ORDRE","APPEL","DÉSIGNATION"],...rows].map(r=>r.map(v=>'"'+(/^[=+@-]/.test(v)?"'":"")+v.replace(/"/g,'""')+'"').join(";")).join("\r\n");
 const u=URL.createObjectURL(new Blob([csv],{type:"text/csv;charset=utf-8"})),a=document.createElement("a");a.href=u;a.download="50000-nomenclature-"+location.pathname.replace(/^\//,"").replace(/\.html$/,"").replace(/\/$/,"")+".csv";document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),1000);
 });
 try{
 const [{snapshotRows},all]=await Promise.all([import("/50000-codification-v2.mjs?v=20261207-04"),publications()]);
 const v3=all.some(s=>perimeters.some(p=>p.cells[1].textContent===String(s.perimeterCode))&&(!wanted||s.id===wanted)&&s.children?.[0]?.rowsFormat==="atelier3");
 if(v3){
 app.dataset.sixColumns="1";
 const territories=[...root.querySelectorAll("[data-notion]")],original=territories.map(row=>({row,code:row.cells[1].textContent,call:row.cells[3].textContent}));
 for(const row of territories){
 const cells=[...row.cells],parent=row.classList.contains("row-rm")?cells[3].textContent:original.find(t=>t.row!==row&&t.code===cells[0].textContent&&t.row.matches(".row-rm,.row-sg,.row-sc"))?.call||"";
 row.insertCell(3).textContent=parent;
 }
 for(const table of root.querySelectorAll(".doc-table")){
 const col=table.querySelector(".doc-short");if(col)col.span=5;
 table.classList.add("doc-six");
 const header=table.querySelector("thead tr");if(header){header.cells[0].textContent="RACINE";const th=document.createElement("th");th.scope="col";th.textContent="RATTACHEMENT";header.insertBefore(th,header.cells[3]);}
 }
 }
 let found=0;
 for(const p of perimeters){
 const code=p.cells[1].textContent,base=p.querySelector("a").getAttribute("href");
 const services=all.filter(s=>String(s.perimeterCode)===code&&(!wanted||s.id===wanted)).sort((a,b)=>String(a.code).localeCompare(String(b.code)));
 let tail=p;
 for(const s of services){
 const href=base+"?service="+encodeURIComponent(s.id);
 const rows=s.children?.[0]?.rowsFormat==="atelier3"?s.children[0].nomenclatureRows:snapshotRows(s).map(v=>v3?[...v.slice(0,3),"",...v.slice(3)]:v);
 for(const [i,v] of rows.entries()){
 const order=String(v[2]),kind=i===0?"root":/^[D-HL-PQ-U]5550$/.test(order)?"code":/^[D-HL-PQ-U]55(?:60|65)$/.test(order)?"direction":/^[D-HL-PQ-U](?:56|57|58|59)(?:00|50)$/.test(order)?"trip":"stop";
 const row=serviceRow(v,href,kind);tail.after(row);tail=row;
 }
 found++;
 }
 }
 status.textContent=found?"":wanted?"Service non publié ou retiré.":"Aucun SF ou SN publié dans cette sélection.";
 status.hidden=!!found;
 }catch(e){status.textContent=e.message+" — référentiel territorial uniquement.";status.setAttribute("role","alert");}
 search();
}
