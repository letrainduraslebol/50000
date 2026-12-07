export const E=(function engine(){
 const raw=v=>String(v??"").trim().normalize("NFC");
 const norm=v=>raw(v).normalize("NFD").replace(/[\u0300-\u036f]/g,"").toUpperCase().replace(/[’‘]/g,"'").replace(/[‐‑‒–—−]/g,"-").replace(/\s+/g," ").replace(/^ROMANECHE-THORINS-MAISON-BLANCHE$/,"ROMANECHE-THORINS");
 const amberieu=v=>/^(?:AMBERIEU|AMBERIEU-EN-BUGEY(?: \(AMBERIEU\))?)$/.test(norm(v));
 const stopName=v=>amberieu(v)?"AMBÉRIEU-EN-BUGEY":raw(v).toUpperCase();
 const stopSequence=seq=>seq.reduce((out,v)=>{const s=stopName(v);if(s==="AMBÉRIEU-EN-BUGEY"&&out.at(-1)===s)return out;out.push(s);return out;},[]);
 const stopTitle=v=>raw(v).toUpperCase().replace(/AMB[ÉE]RIEU(?:-EN-BUGEY(?: \(AMB[ÉE]RIEU\))?)?(?![\p{L}-])/gu,"AMBÉRIEU-EN-BUGEY");
 function stopReference(entries){const hasAmberieu=entries.some(x=>amberieu(x.name));if(hasAmberieu&&!entries.some(x=>amberieu(x.name)&&x.call==="AMBBU"))throw Error("AMBÉRIEU-EN-BUGEY doit conserver l’APPEL AMBBU.");return entries.filter(x=>!amberieu(x.name)||x.call==="AMBBU").map(x=>({...x,name:stopName(x.name)}));}
 const route=v=>raw(v).toLowerCase();
 const routeBase=v=>route(v).replace(/^snc:(?=fr:line::)/,"");
 const pair=(a,b)=>JSON.stringify([norm(stopName(a)),norm(stopName(b))].sort());
 const seqKey=s=>JSON.stringify(stopSequence(s).map(norm));
 const sig=v=>JSON.stringify([route(v.routeId),norm(v.routeName),v.stops.map(norm)]);
 const displayStop=s=>norm(s)==="ROMANECHE-THORINS"?"ROMANÈCHE-THORINS":stopName(s);
 function csv(text,delim){
  text=text.replace(/^\uFEFF/,"");const rows=[];let row=[],cell="",quoted=false,closed=false;
  for(let i=0;i<text.length;i++){
   const ch=text[i];
   if(quoted){if(ch==='"'){if(text[i+1]==='"'){cell+='"';i++;}else{quoted=false;closed=true;}}else cell+=ch;continue;}
   if(ch==='"'&&!cell&&!closed){quoted=true;continue;}
   if(ch===delim||ch==="\n"||ch==="\r"){row.push(cell);cell="";closed=false;if(ch!==delim){rows.push(row);row=[];if(ch==="\r"&&text[i+1]==="\n")i++;}continue;}
   if(closed)throw Error("CSV : caractère après guillemet fermant.");if(ch==='"')throw Error("CSV : guillemet inattendu.");cell+=ch;
  }
  if(quoted)throw Error("CSV : guillemet non fermé.");
  if(cell||row.length||closed){row.push(cell);rows.push(row);}
  return rows.filter(r=>r.some(x=>x.trim()!==""));
 }
 const headers=["ID ROUTE","NOM ROUTE","ORIGINE","TERMINUS",...Array.from({length:48},(_,i)=>"ST"+String(i+1).padStart(3,"0"))];
 function parseFile(text,type="routes"){
  for(const delim of [";",",","\t"]){
   let rows;try{rows=csv(text,delim);}catch{continue;}if(!rows.length)continue;
   if(type==="stops"){if(norm(rows[0][0])==="ARRET"&&norm(rows[0][1])==="CODE"){const entries=[],codes=new Set();for(let i=1;i<rows.length;i++){const name=raw(rows[i][0]),call=raw(rows[i][1]).toUpperCase();if(!name||!/^[A-Z]{5}$/.test(call)||codes.has(call)||rows[i].slice(2).some(x=>raw(x)))throw Error("Référentiel : ligne "+(i+1)+" invalide ou appel en double.");codes.add(call);entries.push({name,call});}return entries;}}
   else for(const offset of [0,12]){if(!headers.every((h,i)=>norm(rows[0][i+offset])===h))continue;const unique=new Map(),errors=[];let blank=0,sourceRows=0;for(let i=1;i<rows.length;i++){const a=rows[i].slice(offset,offset+52).map(raw);if(!a[0]){blank++;continue;}sourceRows++;const [routeId,routeName,origin,destination]=a, cells=a.slice(4),stops=cells.filter(Boolean);const gap=cells.slice(0,cells.findLastIndex(Boolean)+1).some(x=>!x);if(a.length<4||!routeName||!origin||!destination||stops.length<2||gap||norm(stops[0])!==norm(origin)||norm(stops[stops.length-1])!==norm(destination)){errors.push(i+1);continue;}const item={routeId,routeName,origin:stopName(origin),destination:stopName(destination),stops:stopSequence(stops),signature:""};item.signature=sig(item);if(!unique.has(item.signature))unique.set(item.signature,item);}
    return {variants:[...unique.values()],errors,blank,sourceRows,offset};
   }
  }
  throw Error(type==="stops"?"En-têtes Arrêt et Code attendus.":"En-têtes M à BL non conformes : ID ROUTE, NOM ROUTE, ORIGINE, TERMINUS, ST001 à ST048.");
 }
 function compare(blocks,assignment,existing,parsed){
  const indexed=new Map(),knownRoutes=new Set(),existingByPair=new Map(existing.map(x=>[x.pair,x])), seen=new Set(existing.flatMap(x=>x.variants.map(v=>v.signature))), seenPairs=new Set(), groups=new Map();
  for(const b of blocks){for(const s of b.seqs){const k=pair(s[0],s[s.length-1]);if(!indexed.has(k))indexed.set(k,[]);indexed.get(k).push({b,s});}for(const [name,id] of b.sources)knownRoutes.add(routeBase(id));}
  let exact=0,already=0,newRoutes=new Set(),routeChanges=0;
  for(const v of parsed.variants){const k=pair(v.origin,v.destination);seenPairs.add(k);if(seen.has(v.signature)){already++;continue;}
   const refs=indexed.get(k)||[],prev=existingByPair.get(k),sameSeq=refs.filter(({s})=>seqKey(s)===seqKey(v.stops)||seqKey([...s].reverse())===seqKey(v.stops));const sameRoute=({b})=>b.sources.some(([name,id])=>route(id)===route(v.routeId)&&norm(name)===norm(v.routeName));
   if(sameSeq.some(sameRoute)){exact++;continue;}
   const sameBase=refs.filter(({b})=>b.sources.some(([name,id])=>routeBase(id)===routeBase(v.routeId)));const relevant=sameSeq.length?sameSeq:sameBase.length?sameBase:refs;
   const candidateIds=[...new Set(relevant.map(x=>x.b.id))];
   const codes=[...new Set(candidateIds.map(id=>assignment.get(id)||""))];
   const newPair=refs.length===0&&!prev;
   const kind=newPair?"new":sameSeq.length?"reference":"update";
   if(!knownRoutes.has(routeBase(v.routeId))&&!existing.some(x=>x.variants.some(w=>routeBase(w.routeId)===routeBase(v.routeId))))newRoutes.add(v.routeId);
   if(kind==="reference")routeChanges++;
   const g=groups.get(k)||{pair:k,kind:newPair?"new":prev?.kind==="new"&&!prev.perimeterCode?"new":"update",perimeterCode:prev?.perimeterCode||(codes.length===1?codes[0]:""),candidateIds:[],variants:[]};
   if(candidateIds.length){g.candidateIds=[...new Set([...g.candidateIds,...candidateIds])];const cs=[...new Set(g.candidateIds.map(id=>assignment.get(id)||""))];if(!prev)g.perimeterCode=cs.length===1?cs[0]:"";}
   g.variants.push({...v,kind,review:"pending",newRoute:!knownRoutes.has(routeBase(v.routeId))});
   groups.set(k,g);
  }
  return {groups:[...groups.values()],exact,already,routeChanges,newRoutes:[...newRoutes],absent:[...indexed.keys()].filter(k=>!seenPairs.has(k))};
 }
 return {raw,norm,route,routeBase,pair,sig,displayStop,stopName,stopSequence,stopTitle,stopReference,parseFile,compare};
})();
