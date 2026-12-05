// Validation partagée : aucun accès à Firebase, aucun code attribué automatiquement.
export function buildServices(geo,services){
 const by=new Map(geo.map(e=>[e.id,e])), occupied=new Set(geo.map(e=>e.v[1])), ids=new Set(), calls=new Set(), refs=new Set();
 if(!Array.isArray(services))throw Error("Liste SF invalide");
 return services.map(s=>{
  if(!s||s.published!==true||typeof s.id!=="string"||!/^[a-zA-Z0-9_-]{1,80}$/.test(s.id)||ids.has(s.id))throw Error("SF non publié ou identifiant invalide/en double");
  const p=by.get(s.perimeter);if(!p||!["perimetre","local"].includes(p.cls))throw Error("Périmètre inconnu");
  if(typeof s.call!=="string"||!/^SF[A-Z]{3}$/.test(s.call)||calls.has(s.call))throw Error("Appel SF invalide/en double");
  if(typeof s.name!=="string"||!s.name.trim()||s.name.length>240)throw Error("Désignation invalide");
  if(typeof s.code!=="string"||!/^\d{5}$/.test(s.code)||!Array.isArray(s.variants)||!s.variants.includes(s.code)||new Set(s.variants).size!==s.variants.length)throw Error("Code ou variantes invalides");
  for(const c of s.variants){if(typeof c!=="string"||!/^\d{5}$/.test(c)||occupied.has(c))throw Error("Code déjà occupé ou invalide : "+c);occupied.add(c);}
  ids.add(s.id);calls.add(s.call);
  const group=by.get(p.group).v[1],sector=by.get(p.sector).v[1],section=group==="53000"?"53":"51",suffix=group+"-"+sector+"-"+p.v[1]+"-"+p.id+"-"+s.code+"-"+s.call;
  const publicRef="50000-005"+section+"-"+suffix,adminRef="50000-009"+section+"-"+suffix;
  if(refs.has(publicRef)||refs.has(adminRef))throw Error("Collision URL");refs.add(publicRef);refs.add(adminRef);
  return {id:s.id,perimeter:p.id,code:s.code,call:s.call,name:s.name.trim(),variants:[...s.variants],publicRef,adminRef,published:true};
 });
}
