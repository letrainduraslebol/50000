import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {buildServices} from '../50000-services-registre.mjs';
const root=fileURLToPath(new URL('..',import.meta.url));
const geoRaw=await fs.readFile(path.join(root,'50000-00001.js'),'utf8');
const geo=JSON.parse(geoRaw.match(/window\.GEO50000\s*=\s*(\[[\s\S]*?\]);/)[1]);
const source=process.argv[2];if(!source)throw Error('Indiquer un JSON EXPLICITEMENT PUBLIÉ (jamais un export de travail).');
const services=buildServices(geo,JSON.parse(await fs.readFile(source,'utf8')));
const templates=await Promise.all(['50000-00550.html','50000-00950.html'].map(p=>fs.readFile(path.join(root,p),'utf8')));
const esc=s=>s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
const files=[];
for(const s of services) for(const [i,ref] of [s.publicRef,s.adminRef].entries()){
 const title=s.code+' — '+s.call+' — '+s.name;
 const content=templates[i].replace(/<title>[\s\S]*?<\/title>/,()=>'<title>'+esc(ref+' — '+title)+'</title>').replace(/data-kind="[^"]*"/,'data-kind="service"').replace(/data-entity="[^"]*"/,'data-entity="'+s.perimeter+'" data-service="'+s.id+'"').replace(/<p class="reference">[^<]*<\/p>/,'<p class="reference">'+ref+'</p>').replace(/<h1>[\s\S]*?<\/h1>/,()=>'<h1>'+esc(title)+'</h1>');
 const dest=path.join(root,ref+'.html');try{const old=await fs.readFile(dest,'utf8');if(!old.includes('data-kind="service"'))throw Error('Fichier existant non SF : '+ref);}catch(e){if(e.code!=='ENOENT')throw e;}files.push([dest,content]);
}
if(!process.argv.includes('--write')){console.log(JSON.stringify({services:services.length,pages:files.length,references:services.map(s=>[s.publicRef,s.adminRef])},null,2));process.exit(0);}
// Tous les contrôles ci-dessus précèdent les écritures. Aucun fichier existant hors SF n'est modifié.
for(const [dest,content] of files)await fs.writeFile(dest,content,'utf8');
await fs.writeFile(path.join(root,'50000-services-publies.json'),JSON.stringify(services,null,2)+'\n','utf8');
console.log(files.length+' pages SF produites. Aucun envoi vers GitHub ni Firebase.');
