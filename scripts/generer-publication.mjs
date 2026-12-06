// Génération des seules pages SF publiées. Aucun accès aux collections de travail.
import fs from "node:fs/promises";
import path from "node:path";
import {fileURLToPath} from "node:url";
import {serviceRefs} from "../50000-codification.mjs";
const root=fileURLToPath(new URL("..",import.meta.url));
const raw=await fs.readFile(path.join(root,"50000-00001.js"),"utf8");
const geo=JSON.parse(raw.match(/window\.GEO50000\s*=\s*(\[[\s\S]*?\]);/)[1]);
const base="https://firestore.googleapis.com/v1/projects/le-train-du-ras-le-bol---50000/databases/(default)/documents/publication50000";
function decode(v){if("stringValue" in v)return v.stringValue;if("integerValue" in v)return Number(v.integerValue);if("doubleValue" in v)return v.doubleValue;if("booleanValue" in v)return v.booleanValue;if("timestampValue" in v)return v.timestampValue;if("nullValue" in v)return null;if("arrayValue" in v)return (v.arrayValue.values||[]).map(decode);if("mapValue" in v)return Object.fromEntries(Object.entries(v.mapValue.fields||{}).map(([k,x])=>[k,decode(x)]));throw Error("Champ Firestore non pris en charge.");}
let rows=[],token="";
do{const res=await fetch(base+"?pageSize=200"+(token?"&pageToken="+encodeURIComponent(token):""));if(res.status===403){console.log("Firebase public non activé ; aucune modification.");process.exit(0);}if(!res.ok)throw Error("Lecture des publications : "+res.status);const data=await res.json();rows.push(...(data.documents||[]).map(d=>Object.fromEntries(Object.entries(d.fields||{}).map(([k,v])=>[k,decode(v)]))));token=data.nextPageToken||"";}while(token);
const esc=s=>String(s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&#39;");
const files=[],manifest=[],seen=new Set();
for(const s of rows.filter(x=>x.published===true&&x.family==="SF"&&!String(x.publicRef||"").startsWith("00554-")).sort((a,b)=>a.publicRef.localeCompare(b.publicRef))){
 if(!/^[a-zA-Z0-9_-]{1,80}$/.test(s.id)||!/^5[1-4]\d{3}$/.test(s.code)||!/^SF(?:[A-Z]{3})?$/.test(s.call)||typeof s.name!=="string")throw Error("SF publié non conforme.");
 const refs=serviceRefs(geo,s);if(refs.publicRef!==s.publicRef||refs.adminRef!==s.adminRef)throw Error("Référence publique incohérente : "+s.code);
 const title=s.code+" — "+s.call+" — "+s.name;
 for(const ref of [refs.publicRef,refs.adminRef]){
  if(seen.has(ref))throw Error("Collision de référence : "+ref);seen.add(ref);
  const target=path.join(root,ref+".html"),template=path.join(root,ref.replace(/-\d{5}-SF$/,"")+".html");
  let html=await fs.readFile(template,"utf8");if(!html.includes('data-kind="territory"'))throw Error("Gabarit absent : "+ref);
  html=html.replace(/<title>[\s\S]*?<\/title>/,()=>"<title>"+esc(ref+" — "+title)+"</title>").replace('data-kind="territory"','data-kind="service" data-service="'+esc(s.id)+'"').replace(/<p class="reference">[^<]*<\/p>/,()=>'<p class="reference">'+esc(ref)+'</p>').replace(/<h1>[\s\S]*?<\/h1>/,()=>"<h1>"+esc(title)+"</h1>");
  try{const before=await fs.readFile(target,"utf8");if(!before.includes('data-kind="service"'))throw Error("Refus d’écraser une page non SF : "+ref);}catch(e){if(e.code!=="ENOENT")throw e;}
  files.push([target,html]);
 }
 manifest.push({id:s.id,publicRef:refs.publicRef,adminRef:refs.adminRef});
}
files.push([path.join(root,"50000-services-publies.json"),JSON.stringify(manifest,null,2)+"\n"]);
let changed=0;
for(const [file,content] of files){let old=null;try{old=await fs.readFile(file,"utf8");}catch(e){if(e.code!=="ENOENT")throw e;}if(old!==content){await fs.writeFile(file,content,"utf8");changed++;}}
console.log(manifest.length+" SF publiés ; "+changed+" fichiers modifiés. Les autres pages sont conservées.");
