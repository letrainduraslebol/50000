
const etat=document.getElementById('auth-50000-etat');
const compte=document.getElementById('auth-50000-compte');
const connecter=document.getElementById('auth-50000-connexion');
const deconnecter=document.getElementById('auth-50000-deconnexion');
const info=document.getElementById('auth-50000-info');
const message=document.createElement('p');message.id='auth-50000-message';message.setAttribute('role','status');info.after(message);
const ADMIN_UID='jRBgNwyjApYB6MW6SO0bjMdtXAI3';
let ready=false,admin=false,epoch=0,unsubscribe=null;
const controls=new Map(),pending=new Set(),validIds=new Set(identifiantsTrajets);
function el(tag,text,cls){const e=document.createElement(tag);if(text!==undefined)e.textContent=text;if(cls)e.className=cls;return e;}
function libelle(code){const p=codePerimetres.get(code);return p?p[1]+' — '+p[2]+' — '+p[0]:'AUCUN';}
function updateControl(i,c){
  c.box.hidden=!admin;
  const id=identifiantsTrajets[i],code=affectationsCourantes?.get(id)||'';
  c.current.textContent='Périmètre d’affectation : ';
  if(ready&&code&&liensPerimetres[code]){const lien=el('a',libelle(code));lien.href=liensPerimetres[code];c.current.append(lien);}else c.current.append(ready?'AUCUN':'Synchronisation indisponible');
  if(c.previous!==code){c.previous=code;c.query.value='';c.renderOptions(code||nomenclatureRecherche.find(p=>p[0]===classementsPerimetres[i][1])?.[1]||'');}
  const busy=pending.has(id)||!ready||!admin;
  c.query.disabled=busy;c.select.disabled=busy;
  c.apply.textContent=code?'RÉAFFECTER':'AFFECTER';
  c.apply.disabled=busy||!c.select.value||c.select.value===code;
  c.remove.hidden=!code;c.remove.disabled=busy;
}
function controlFor(i,write){
  const section=sections[i],id=identifiantsTrajets[i];
  const box=el('div',undefined,'affectation-bloc');
  const title=el('h3','GESTION DE L’AFFECTATION'),current=el('p');
  const label=el('label','Rechercher un périmètre par code, appel ou nom');
  const query=el('input');query.type='search';query.id='choix-'+id;query.placeholder='Ex. PLASS, 51120, AMIENS';query.autocomplete='off';label.htmlFor=query.id;
  const selectLabel=el('label','Périmètre à affecter');const select=el('select');select.id='perimetre-'+id;selectLabel.htmlFor=select.id;
  const actions=el('div',undefined,'affectation-actions'),apply=el('button','AFFECTER'),remove=el('button','DÉSAFFECTER','desaffecter');apply.type=remove.type='button';
  actions.append(apply,remove);box.append(title,current,label,query,selectLabel,select,actions);section.append(box);
  const c={box,current,query,select,apply,remove,previous:undefined,renderOptions(preferred=''){
    const q=searchNormalize(query.value);const matches=nomenclatureRecherche.filter(p=>searchWords(searchNormalize(p.join(' ')),q));
    select.replaceChildren(new Option('Choisir un périmètre',''),...matches.map(p=>new Option(libelle(p[1]),p[1])));
    const exact=matches.find(p=>p.slice(0,3).some(v=>searchNormalize(v)===q));
    select.value=matches.some(p=>p[1]===preferred)?preferred:exact?exact[1]:matches.length===1?matches[0][1]:'';
  }};
  query.addEventListener('input',()=>{c.renderOptions('');updateControl(i,c);});
  select.addEventListener('change',()=>updateControl(i,c));
  apply.addEventListener('click',()=>write(i,select.value));
  remove.addEventListener('click',()=>{if(confirm('Désaffecter ce trajet dans les deux sens ?'))write(i,'');});
  controls.set(i,c);updateControl(i,c);return c;
}
function refresh(write){
  for(const [i,c] of controls)updateControl(i,c);
  if(admin)sections.forEach((section,i)=>{if(!section.hidden&&!controls.has(i))controlFor(i,write);});
}
try {
  const [{initializeApp},{getAuth,GoogleAuthProvider,signInWithPopup,signOut,onAuthStateChanged},{getFirestore,collection,doc,onSnapshot,runTransaction,serverTimestamp}]=await Promise.all([
    import('https://www.gstatic.com/firebasejs/13.4.0/firebase-app.js'),
    import('https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js'),
    import('https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js')
  ]);
  const firebaseConfig={
    apiKey:"AIzaSyBXoJSPawIYHqt4jPRHe1PbLRJ3-LOrlj8",
    authDomain:"le-train-du-ras-le-bol---50000.firebaseapp.com",
    projectId:"le-train-du-ras-le-bol---50000",
    storageBucket:"le-train-du-ras-le-bol---50000.firebasestorage.app",
    messagingSenderId:"453520001054",
    appId:"1:453520001054:web:f6a1b2d384ef34bc79c60f"
  };
  const app=initializeApp(firebaseConfig),auth=getAuth(app),db=getFirestore(app);
  auth.languageCode='fr';
  const provider=new GoogleAuthProvider();provider.setCustomParameters({prompt:'select_account'});
  const afficherErreur=e=>{
    const messages={'auth/popup-blocked':'La fenêtre Google est bloquée. Autorisez les fenêtres contextuelles pour ce site.','auth/popup-closed-by-user':'Connexion annulée. Vous pouvez réessayer.','auth/unauthorized-domain':'Ce domaine n’est pas autorisé dans Firebase Authentication.','auth/network-request-failed':'La connexion réseau a échoué. Réessayez.'};
    etat.textContent=messages[e.code]||'Connexion impossible : '+(e.code||'erreur inconnue');
  };
  function setReady(value){
    ready=value;filtreEtat.disabled=!value||vueAffectes;filtrePerimetreAffecte.disabled=!value;
    document.getElementById('etat-affectation-info').textContent=value?'Filtrage des affectations enregistrées.':'Disponible après synchronisation administrateur.';
    if(!value){affectationsCourantes=null;filtreEtat.value='';filtrePerimetreAffecte.value='';}
    filter();
  }
  async function write(i,code){
    const id=identifiantsTrajets[i];
    if(!admin||!ready||auth.currentUser?.uid!==ADMIN_UID||pending.has(id)||!validIds.has(id)||(code&&!codePerimetres.has(code)))return;
    const expected=affectationsCourantes?.get(id)||'';
    if(code===expected)return;
    const generation=epoch;pending.add(id);message.textContent='Enregistrement en cours…';refresh(write);
    try{
      await runTransaction(db,async tx=>{
        if(epoch!==generation||auth.currentUser?.uid!==ADMIN_UID)throw Error('session');
        const ref=doc(db,'affectations',id),snap=await tx.get(ref);
        const current=snap.exists()?snap.data().perimeterCode:'';
        if(current!==expected)throw Error('conflit');
        if(code)tx.set(ref,{perimeterCode:code,updatedAt:serverTimestamp()});else tx.delete(ref);
      });
      if(epoch===generation){message.textContent=code?(expected?'Trajet réaffecté : ':'Trajet affecté : ')+libelle(code):'Trajet désaffecté. Il est de nouveau disponible.';}
    }catch(e){if(epoch===generation)message.textContent=e.message==='conflit'?'Ce trajet a été modifié depuis un autre écran. Vérifiez son affectation et réessayez.':'Enregistrement non confirmé : '+(e.code||e.message||'erreur inconnue')+'. Vérifiez la connexion et réessayez.';}
    finally{pending.delete(id);if(epoch===generation)refresh(write);}
  }
  window.actualiserAffectationsVisibles=()=>refresh(write);
  onAuthStateChanged(auth,user=>{
    epoch++;const generation=epoch;
    if(unsubscribe){unsubscribe();unsubscribe=null;}
    admin=!!user&&user.uid===ADMIN_UID;message.textContent='';setReady(false);
    compte.hidden=!user;compte.textContent=user?'Compte connecté : '+(user.email||'Compte Google'):'';
    connecter.hidden=!!user;connecter.disabled=false;deconnecter.hidden=!user;deconnecter.disabled=false;
    etat.textContent=admin?'ADMINISTRATEUR CONNECTÉ':user?'Compte connecté — accès aux affectations non autorisé.':'Vous n’êtes pas connecté.';
    info.textContent=admin?'Synchronisation des affectations…':'Connectez-vous avec le compte administrateur pour gérer les affectations.';
    if(!admin)return;
    unsubscribe=onSnapshot(collection(db,'affectations'),{includeMetadataChanges:true},snapshot=>{
      if(epoch!==generation||!admin)return;
      if(snapshot.metadata.fromCache||snapshot.metadata.hasPendingWrites){if(snapshot.metadata.fromCache){setReady(false);info.textContent='Connexion au serveur indisponible ou en cours. Écriture désactivée.';}return;}
      const next=new Map();
      snapshot.forEach(d=>{const code=d.data().perimeterCode;if(validIds.has(d.id)&&codePerimetres.has(code))next.set(d.id,code);});
      affectationsCourantes=next;setReady(true);
      info.textContent=vueAffectes?nombreDansVue()+' bloc(s) affecté(s) sur cette page — '+next.size+' dans l’inventaire général.':next.size+' blocs affectés — '+(sections.length-next.size)+' blocs restant à affecter sur '+sections.length+'.';
    },e=>{if(epoch!==generation)return;setReady(false);info.textContent='Accès aux affectations impossible : '+(e.code||'erreur inconnue')+'. Vérifiez les règles Firestore.';});
  },afficherErreur);
  connecter.addEventListener('click',async()=>{connecter.disabled=true;etat.textContent='Connexion Google en cours…';try{await signInWithPopup(auth,provider);}catch(e){afficherErreur(e);}finally{connecter.disabled=false;}});
  deconnecter.addEventListener('click',async()=>{deconnecter.disabled=true;try{await signOut(auth);}catch(e){afficherErreur(e);}finally{deconnecter.disabled=false;}});
}catch(e){etat.textContent='Impossible de charger Firebase. Actualisez la page ou vérifiez la connexion réseau.';}
