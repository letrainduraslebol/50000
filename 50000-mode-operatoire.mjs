const chapters=[
  [
    "00978-00201-50500",
    "Objet et accès",
    "00980",
    [
      [
        "Objet",
        "Les notions de référence concernent nos activités. Le travail de constitution est privé jusqu'à sa publication volontaire."
      ],
      [
        "Accès",
        "Connectez-vous avec le compte Google administrateur autorisé. Le travail partagé est enregistré dans GitHub, avec réplication vers Firebase lorsque possible."
      ]
    ]
  ],
  [
    "00978-00201-50555",
    "Organisation et navigation",
    "00980",
    [
      [
        "Parcours",
        "00980 : accueil du travail. 00981 : importation. 00982 : tri. 00983 : atelier du périmètre. 00984 : nomenclatures finalisées."
      ],
      [
        "Atelier",
        "Les étapes 3 à 9 sont accessibles sur une seule adresse par périmètre. Chaque bloc avance indépendamment."
      ]
    ]
  ],
  [
    "00978-00201-50555-00101",
    "Règles de nomenclature",
    "00983",
    [
      [
        "Six colonnes",
        "RACINE — CODE — ORDRE — RATTACHEMENT — APPEL — DÉSIGNATION. La RACINE d'un code fondateur est le périmètre ; celle d'un code intégré est le code du SF fondateur."
      ],
      [
        "Familles",
        "Le SF est fondé dans l'ordre SR, ST, SS, SD. Une famille nationale ne contient qu'un ou plusieurs SN. Le SF peut réunir plusieurs codes ; les trois lignes 5550, 5560, 5565 sont conservées pour chaque code, sans dupliquer sa ligne constitutive."
      ],
      [
        "Plages",
        "Pour un périmètre P, SR, ST, SS utilisent P+1 à P+19 (PG/PC) ou P+1 à P+14 (PL), sans les positions 5, 10 et 15. SD : P+51 à P+54. SN : P+56 à P+59."
      ],
      [
        "Ordres",
        "D à H : SR, SD, SN ; L à P : ST ; Q à U : SS. Six déclinaisons par niveau : normale, SE, SW, SX, SY, SZ. Les bases directionnelles sont 5600/5650, 5700/5750, 5800/5850, 5900/5950 selon le préfixe 51, 52, 53, 54. Jusqu'à 49 arrêts par sens."
      ]
    ]
  ],
  [
    "00978-00201-50555-00106",
    "Importer les données",
    "00981",
    [
      [
        "Importer",
        "Chargez le classeur de trajets XLSX/XLSM ou CSV. Analysez les propositions, puis envoyez les nouveaux blocs au tri."
      ],
      [
        "Deux sens",
        "Si le retour n'est pas identifié sans ambiguïté, une proposition inversée est signalée. Contrôlez les deux sens avant validation. Les données sources sont conservées."
      ]
    ]
  ],
  [
    "00978-00201-50555-00107",
    "Trier et répartir",
    "00982",
    [
      [
        "Tri",
        "Sélectionnez un bloc, contrôlez les deux listes et corrigez son origine, son étape et son terminus. Choisissez son unique périmètre."
      ],
      [
        "Affecter",
        "L'action AFFECTER ET PASSER AU SUIVANT enregistre le bloc et le place à l'étape 3 de l'atelier. Une réaffectation reste possible lors de l'examen."
      ]
    ]
  ],
  [
    "00978-00201-50555-00111",
    "Construire les trajets",
    "00983",
    [
      [
        "Étape 3",
        "Examinez chaque bloc : les deux listes sont immédiatement visibles. Corrigez les titres et les arrêts, puis validez individuellement. Vous pouvez créer un bloc."
      ],
      [
        "Étape 4",
        "Sélectionnez les blocs empruntant le même itinéraire, préparez une fusion, comparez les arrêts, contrôlez les incertitudes. Conservez les blocs indépendants sans fusion si nécessaire."
      ],
      [
        "Étape 5",
        "Contrôlez les trajets résultants, corrigez-les, validez. Une fusion peut être annulée tant que son résultat n'est pas engagé dans un rassemblement."
      ]
    ]
  ],
  [
    "00978-00201-50555-00112",
    "Codifier les services",
    "00983",
    [
      [
        "Étape 6",
        "Rassemblez les trajets qui appartiendront à une même famille, sans les fusionner ni leur donner un code."
      ],
      [
        "Étape 7",
        "Attribuez l'APPEL SF à cinq lettres et la désignation du rassemblement."
      ],
      [
        "Étape 8",
        "Ajoutez les emplacements de nomenclature progressivement : code, famille, lettre, déclinaison, APPEL et trajet. Choisissez le code fondateur. Les deux sens et les arrêts sont générés automatiquement."
      ]
    ]
  ],
  [
    "00978-00201-50555-00113",
    "Classer et valider",
    "00983",
    [
      [
        "Classement",
        "Le tableau ne présente que les lignes attribuées. Les emplacements vacants sont calculés à la demande."
      ],
      [
        "Étape 9",
        "Contrôlez les six colonnes, l'en-tête territorial et les deux sens. La validation produit une nomenclature finalisée, sans la publier."
      ]
    ]
  ],
  [
    "00978-00201-50555-00114",
    "Publier",
    "00984",
    [
      [
        "Résultats",
        "Le 00984 présente uniquement les nomenclatures finalisées. MODIFIER reprend la famille dans son atelier."
      ],
      [
        "Publication",
        "Publiez volontairement une version finalisée et inchangée. Si Firebase est indisponible, la demande reste enregistrée dans GitHub. Vérifiez le message de confirmation et le résultat public."
      ],
      [
        "Évolution",
        "La dernière version publiée demeure accessible jusqu'à une nouvelle publication. Un nouveau trajet dévié peut être ajouté à une famille existante."
      ]
    ]
  ],
  [
    "00978-00201-50555-00116",
    "Consulter les nomenclatures et les arrêts",
    "00954",
    [
      [
        "Arrêts",
        "L'APPEL de chaque arrêt provient du référentiel 00954. Si une correspondance est absente ou ambiguë, le classement final est bloqué."
      ],
      [
        "Consultation",
        "Le 00554 est la consultation publique ; le 00984 permet de retrouver et exporter les résultats finalisés privés."
      ]
    ]
  ],
  [
    "00978-00201-50555-00117",
    "Historique et sécurité",
    "00980",
    [
      [
        "Conservation",
        "Les sources et anciens travaux restent dans le stockage partagé. Le nouvel avancement commence à l'examen ; aucune ancienne fusion n'est supprimée automatiquement."
      ],
      [
        "Sauvegarde",
        "Exportez la copie partagée depuis 00980. Les modifications locales éventuellement présentes sont exportées séparément. N'effacez pas le stockage du navigateur."
      ]
    ]
  ],
  [
    "00978-00201-50555-00118",
    "Résoudre les anomalies",
    "00980",
    [
      [
        "Conflit",
        "En cas de modification concurrente, rechargez avant de reprendre. Une erreur de synchronisation ne signifie pas que GitHub a perdu les travaux."
      ],
      [
        "Itinéraire et référentiel",
        "Contrôlez les arrêts et les titres, en particulier lors des fusions et des déviations. Ne validez pas une proposition incertaine sans examen."
      ],
      [
        "Publication",
        "Relancez la synchronisation depuis 00980 si une demande est en attente. Ne restaurez pas une ancienne sauvegarde pour corriger une interface."
      ]
    ]
  ]
];
const home="00978-00200";
export function renderV2Guide(root,ref){
 const {id,plan,esc}=ref,chapter=chapters.find(c=>c[0]===id),cards=cs=>ref.grid(cs.map(c=>ref.card("/"+c[0],plan[c[0]].title,c[1])));
 const nav='<div class="ref-modes"><a href="/00980">GESTION</a><a href="/'+home+'">SOMMAIRE DU MODE OPÉRATOIRE</a></div>';
 if(!chapter){root.innerHTML=nav+'<section class="guide-intro"><h2>Mode opératoire des outils de gestion</h2><p>Le parcours de travail, de la réception des données à la publication contrôlée des SF et SN.</p><p>Choisissez un chapitre ou recherchez un mot dans les douze chapitres.</p><label for="guide-search">Rechercher dans le mode opératoire</label><input id="guide-search" type="search" placeholder="Ex. arrêt, validation, sauvegarde"><div id="guide-chapters"></div></section>';const field=root.querySelector("#guide-search"),target=root.querySelector("#guide-chapters"),norm=s=>s.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase();const draw=()=>{const q=norm(field.value.trim()),cs=chapters.filter(c=>norm(JSON.stringify(c)+" "+plan[c[0]].title).includes(q));target.innerHTML=cs.length?cards(cs):"<p>Aucun chapitre correspondant.</p>"};field.oninput=draw;draw();return;}
 const index=chapters.indexOf(chapter);
 root.innerHTML=nav+'<section class="guide-intro"><p class="guide-kicker">CHAPITRE '+(index+1)+' / '+chapters.length+'</p><h2>'+esc(plan[id].title)+'</h2><p><a class="button" href="/'+chapter[2]+'">OUVRIR L’OUTIL ASSOCIÉ</a></p></section><div class="guide-steps">'+chapter[3].map(([title,body],i)=>'<section><p class="guide-kicker">POINT '+(i+1)+'</p><h3>'+esc(title)+'</h3><p>'+esc(body)+'</p></section>').join("")+'</div><div class="ref-modes">'+(index?'<a href="/'+chapters[index-1][0]+'">← CHAPITRE PRÉCÉDENT</a>':'')+(index<chapters.length-1?'<a href="/'+chapters[index+1][0]+'">CHAPITRE SUIVANT →</a>':'')+'</div>';
}
