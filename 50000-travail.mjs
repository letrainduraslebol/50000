// Outils purs : aucune écriture de données ni attribution automatique de code.
export const normal=s=>String(s??"").trim().normalize("NFD").replace(/[\u0300-\u036f]/g,"").toUpperCase().replace(/[’‘]/g,"'").replace(/\s+/g," ");
export function oriented(b){
 const s=[...(b.seqs?.[0]||[])];
 if(s.length&&normal(s.at(-1))===normal(b.title?.[0])&&normal(s[0])!==normal(b.title?.[0]))s.reverse();
 return s;
}
export function displayed(b,edit){
 if(edit)return {id:b.id,title:edit.title||edit.first[0]+" — "+edit.first.at(-1),first:[...edit.first],second:[...edit.second],reverseProposed:false,revision:edit.revision||0,sources:b.sources};
 const first=oriented(b),mid=b.title?.[2];
 return {id:b.id,title:[first[0],mid&&first.slice(1,-1).some(x=>normal(x)===normal(mid))?mid:"",first.at(-1)].filter(Boolean).join(" — "),first,second:[...first].reverse(),reverseProposed:true,revision:0,sources:b.sources};
}
export function validateStops(first,second){
 for(const s of [first,second]){
  if(!Array.isArray(s)||s.length<2||s.length>49||s.some(x=>typeof x!=="string"||!x.trim()||x.length>240))throw Error("Chaque sens doit contenir 2 à 49 arrêts renseignés.");
 }
 if(normal(first[0])!==normal(second.at(-1))||normal(first.at(-1))!==normal(second[0]))throw Error("Les origines et terminus des deux sens doivent correspondre.");
 return true;
}
export function orderBlocks(ids,saved=[]){
 const available=new Set(ids),seen=new Set(),out=[];
 for(const id of [...saved,...ids])if(available.has(id)&&!seen.has(id)){seen.add(id);out.push(id);}
 return out;
}
export function move(arr,from,to){if(!Number.isInteger(from)||!Number.isInteger(to)||from<0||to<0||from>=arr.length||to>=arr.length)throw Error("Position invalide");const a=[...arr];a.splice(to,0,a.splice(from,1)[0]);return a;}
