// Atelier : les propositions ne modifient jamais les blocs sources.
export const normal=s=>String(s??"").trim().normalize("NFD").replace(/[\u0300-\u036f]/g,"").toUpperCase().replace(/[’‘]/g,"'").replace(/\s+/g," ");
export function parts(t){
 if(t.origin!==undefined)return {origin:t.origin,stage:t.stage||"",terminus:t.terminus};
 const a=String(t.title||"").split(" | ")[0].split(/\s+(?:↔|→|—|–|-)\s+/).map(x=>x.trim()).filter(Boolean);
 return {origin:a.length>1?a[0]:t.first?.[0]||"",stage:a.length>2?a.slice(1,-1).join(" ↔ "):"",terminus:a.length>1?a.at(-1):t.first?.at(-1)||""};
}
export function designations(t){
 const {origin,stage,terminus}=parts(t),a=[origin,stage,terminus].filter(Boolean);
 return {title:a.join(" ↔ "),title1:a.join(" → "),title2:[...a].reverse().join(" → ")};
}
// Fusion par ordre partiel : les contraintes de chaque liste sont conservées.
// Si plusieurs ordres sont possibles, une proposition stable est affichée, jamais validée automatiquement.
export function mergeStops(a,b){
 const aa=a.map(normal),bb=b.map(normal);
 if(new Set(aa).size!==aa.length||new Set(bb).size!==bb.length)throw Error("Arrêt répété : fusion manuelle nécessaire.");
 if(!aa.some(x=>bb.includes(x)))throw Error("Aucun arrêt commun : raccordement à préparer manuellement.");
 const names=new Map(),edges=new Map(),degrees=new Map();
 for(const x of [...a,...b]){const k=normal(x);if(!names.has(k)){names.set(k,x);edges.set(k,new Set());degrees.set(k,0);}}
 for(const seq of [aa,bb])for(let i=1;i<seq.length;i++){const u=seq[i-1],v=seq[i];if(!edges.get(u).has(v)){edges.get(u).add(v);degrees.set(v,degrees.get(v)+1);}}
 const out=[];let ambiguous=false;
 while(out.length<names.size){const available=[...names.keys()].filter(k=>degrees.get(k)===0);if(!available.length)throw Error("Ordres incompatibles : comparez les listes et corrigez manuellement.");if(available.length>1)ambiguous=true;const k=available[0];out.push(names.get(k));degrees.set(k,-1);for(const v of edges.get(k))degrees.set(v,degrees.get(v)-1);}
 return {stops:out,ambiguous};
}
export function mergePair(a,b){
 const common=a.first.map(normal).filter(x=>b.first.map(normal).includes(x));
 const reverse=common.length>1&&b.first.map(normal).indexOf(common[0])>b.first.map(normal).indexOf(common.at(-1));
 const choices=reverse?[[b.second,b.first],[b.first,b.second]]:[[b.first,b.second],[b.second,b.first]];
 const candidates=[];
 for(const [f,r] of choices){try{const first=mergeStops(a.first,f),second=mergeStops(a.second,r);if(normal(first.stops[0])!==normal(second.stops.at(-1))||normal(first.stops.at(-1))!==normal(second.stops[0]))continue;candidates.push({first:first.stops,second:second.stops,ambiguous:first.ambiguous||second.ambiguous});}catch{}}
 if(!candidates.length)throw Error("Fusion impossible sans correction : aucun ordre cohérent dans les deux sens.");
 const best=candidates[0];return {...best,ambiguous:best.ambiguous||candidates.length>1};
}
