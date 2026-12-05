// Lecteur OOXML local (XLSX/XLSM) : aucune macro, aucun envoi de fichier.
const decoder=new TextDecoder("utf-8",{fatal:true});
const xmlText=s=>s.replace(/&(?:#x([0-9a-f]+)|#([0-9]+)|amp|lt|gt|quot|apos);/gi,(m,h,d)=>h?String.fromCodePoint(parseInt(h,16)):d?String.fromCodePoint(Number(d)):({"&amp;":"&","&lt;":"<","&gt;":">","&quot;":'"',"&apos;":"'"}[m]||m));
const colIndex=s=>{let n=0;for(const c of s)n=n*26+c.charCodeAt(0)-64;return n-1;};
const attr=(s,name)=>{const a=s.match(new RegExp("(?:^|\\s)"+name+"\\s*=\\s*(?:\"([^\"]*)\"|'([^']*)')"));return a?xmlText(a[1]??a[2]):"";};
const tagText=(s,tag)=>[...s.matchAll(new RegExp("<(?:\\w+:)?"+tag+"(?:\\s[^>]*)?>([\\s\\S]*?)<\\/(?:\\w+:)?"+tag+">","g"))].map(m=>xmlText(m[1])).join("");
export function sheetCsv(xml,strings,first,last){
 const out=[],size=last-first+1,quote=s=>'"'+String(s??"").replace(/"/g,'""')+'"';
 for(const row of xml.matchAll(/<(?:\w+:)?row\b([^>]*?)(?:\/>|>([\s\S]*?)<\/(?:\w+:)?row>)/g)){
  if(!row[2])continue;
  const cells=new Array(size).fill("");let current=-1;
  for(const c of row[2].matchAll(/<(?:\w+:)?c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/(?:\w+:)?c>)/g)){
   const address=attr(c[1],"r"),m=address.match(/^([A-Z]+)\d+$/);current=m?colIndex(m[1]):current+1;if(current<first||current>last||!c[2])continue;
   const type=attr(c[1],"t"),value=tagText(c[2],"v");let v=value;
   if(type==="s"){const n=Number(value);if(!value||!Number.isInteger(n)||n<0||n>=strings.length)throw Error("Référence de chaîne Excel invalide.");v=strings[n];}
   else if(type==="inlineStr")v=tagText(c[2],"t");
   else if(type==="e")v="#ERREUR_EXCEL";
   cells[current-first]=v;
  }
  if(cells.some(x=>x!==""))out.push(cells.map(quote).join(";"));
 }
 if(!out.length)throw Error("La feuille sélectionnée est vide.");
 return out.join("\n");
}
class Zip{
 constructor(buffer){
  this.bytes=new Uint8Array(buffer);this.view=new DataView(buffer);this.entries=new Map();const v=this.view;
  let end=-1;for(let i=v.byteLength-22;i>=Math.max(0,v.byteLength-65557);i--)if(v.getUint32(i,true)===0x06054b50&&i+22+v.getUint16(i+20,true)===v.byteLength){end=i;break;}
  if(end<0)throw Error("Classeur Excel ZIP invalide.");
  if(v.getUint16(end+4,true)!==0||v.getUint16(end+6,true)!==0)throw Error("Archive Excel fractionnée non prise en charge.");
  const count=v.getUint16(end+10,true);let offset=v.getUint32(end+16,true);
  if(count===65535||offset===0xffffffff)throw Error("Classeur ZIP64 non pris en charge.");
  for(let i=0;i<count;i++){
   if(offset+46>v.byteLength||v.getUint32(offset,true)!==0x02014b50)throw Error("Répertoire Excel invalide.");
   const flags=v.getUint16(offset+8,true),method=v.getUint16(offset+10,true),compressed=v.getUint32(offset+20,true),size=v.getUint32(offset+24,true),n=v.getUint16(offset+28,true),extra=v.getUint16(offset+30,true),comment=v.getUint16(offset+32,true),local=v.getUint32(offset+42,true);
   if(offset+46+n+extra+comment>v.byteLength)throw Error("Entrée Excel tronquée.");
   const name=decoder.decode(this.bytes.subarray(offset+46,offset+46+n));this.entries.set(name,{flags,method,compressed,size,local});offset+=46+n+extra+comment;
  }
 }
 async text(name,max=360*1024*1024){
  const e=this.entries.get(name);if(!e)throw Error("Composant Excel introuvable : "+name);
  if(e.flags&1)throw Error("Classeur chiffré : ouvrez-le et enregistrez une copie non chiffrée.");
  if(e.size>max)throw Error("Feuille Excel trop volumineuse pour ce navigateur.");
  const v=this.view;if(e.local+30>v.byteLength||v.getUint32(e.local,true)!==0x04034b50)throw Error("Entrée Excel invalide.");
  const start=e.local+30+v.getUint16(e.local+26,true)+v.getUint16(e.local+28,true);if(start+e.compressed>v.byteLength)throw Error("Entrée Excel tronquée.");
  const data=this.bytes.subarray(start,start+e.compressed);
  if(e.method===0){if(data.length!==e.size)throw Error("Taille Excel incohérente.");return decoder.decode(data);}
  if(e.method!==8||typeof DecompressionStream==="undefined")throw Error("Décompression Excel indisponible sur ce navigateur. Utilisez un navigateur récent ou un CSV.");
  const reader=new Blob([data]).stream().pipeThrough(new DecompressionStream("deflate-raw")).getReader();let total=0;const parts=[],d=new TextDecoder("utf-8",{fatal:true});
  try{while(true){const {done,value}=await reader.read();if(done)break;total+=value.length;if(total>max||total>e.size)throw Error("Taille Excel incohérente.");parts.push(d.decode(value,{stream:true}));}parts.push(d.decode());if(total!==e.size)throw Error("Entrée Excel tronquée.");return parts.join("");}finally{reader.releaseLock();}
 }
}
const norm=s=>String(s??"").trim().normalize("NFD").replace(/[\u0300-\u036f]/g,"").toUpperCase();
function parseXml(s){const doc=new DOMParser().parseFromString(s,"application/xml");if(doc.getElementsByTagName("parsererror").length)throw Error("XML Excel invalide.");return doc;}
function resolve(target){const path=target.startsWith("/")?target.slice(1):"xl/"+target;const stack=[];for(const x of path.split("/")){if(x==="..")stack.pop();else if(x&&x!==".")stack.push(x);}return stack.join("/");}
export async function excelToCsv(file,type){
 if(!/\.(xlsx|xlsm)$/i.test(file.name))throw Error("Utilisez un classeur XLSX ou XLSM.");
 const zip=new Zip(await file.arrayBuffer());
 const wb=parseXml(await zip.text("xl/workbook.xml",8*1024*1024)),rels=parseXml(await zip.text("xl/_rels/workbook.xml.rels",8*1024*1024));
 const sheets=[...wb.getElementsByTagNameNS("*","sheet")],wanted=type==="stops"?"ARRETS":"DETAILS";
 const sheet=sheets.find(s=>norm(s.getAttribute("name"))===wanted);
 if(!sheet)throw Error("Onglet "+(type==="stops"?"Arrêts":"Détails")+" introuvable.");
 const id=sheet.getAttributeNS("http://schemas.openxmlformats.org/officeDocument/2006/relationships","id")||sheet.getAttribute("r:id");
 const rel=[...rels.getElementsByTagNameNS("*","Relationship")].find(x=>x.getAttribute("Id")===id);
 if(!rel||rel.getAttribute("TargetMode")==="External")throw Error("Feuille Excel introuvable ou externe.");
 const target=resolve(rel.getAttribute("Target"));
 const strings=[];
 if(zip.entries.has("xl/sharedStrings.xml")){
  const ss=await zip.text("xl/sharedStrings.xml",100*1024*1024);
  for(const m of ss.matchAll(/<(?:\w+:)?si\b[^>]*>([\s\S]*?)<\/(?:\w+:)?si>/g))strings.push(tagText(m[1].replace(/<(?:\w+:)?rPh\b[^>]*>[\s\S]*?<\/(?:\w+:)?rPh>/g,""),"t"));
 }
 const xml=await zip.text(target);return sheetCsv(xml,strings,type==="stops"?0:12,type==="stops"?1:63);
}
