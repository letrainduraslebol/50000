const chapters=[
  [
    "00978-00201-50500",
    "Objet et accès",
    "00550",
    [
      [
        "Objet du travail",
        "Les pages de gestion permettent de préparer, contrôler, valider et publier les services ferroviaires de référence de nos activités. Le mode opératoire décrit l'utilisation des outils ; il ne remplace pas les cours de présentation générale."
      ],
      [
        "Accès",
        "Ouvrir l'espace de gestion, puis se connecter avec le compte Google administrateur autorisé. Vérifier la mention ADMINISTRATEUR CONNECTÉ. Une connexion Google seule ne donne pas les droits de modification."
      ],
      [
        "Séparation des données",
        "Les données sources, les constructions, les codifications et les publications sont distinctes. Un travail enregistré n'est jamais publié automatiquement."
      ],
      [
        "Avant la première utilisation",
        "Effectuer une sauvegarde complète, importer le référentiel des arrêts sur 00954, puis contrôler les affectations. Si Firebase refuse une opération, ne pas considérer la donnée comme enregistrée à distance."
      ]
    ]
  ],
  [
    "00978-00201-50555",
    "Organisation et navigation",
    "00980",
    [
      [
        "Choisir une entité",
        "Sélectionner un regroupement, un secteur ou un périmètre. Les 3 regroupements, les 19 secteurs (11 gestionnaires et 8 coordinateurs), et les 57 périmètres (19 gestionnaires ou coordinateurs et 38 locaux) sont issus du référentiel territorial."
      ],
      [
        "Repérer le niveau",
        "Les pages générales et sectorielles orientent vers les périmètres et synthétisent l'état des travaux. Les opérations portant sur un service s'effectuent dans son périmètre."
      ],
      [
        "Parcours",
        "00973 Importation → 00974 Tri → 00981 Construction → 00982 Codification → 00983 Classement → 00984 Publication. Les liens de navigation permettent de passer d'une étape à l'autre."
      ],
      [
        "Contrôle",
        "Vérifier le code et l'appel du périmètre avant de commencer. Les rattachements existants ne sont pas recalculés à partir d'une carte."
      ]
    ]
  ],
  [
    "00978-00201-50555-00101",
    "Règles de nomenclature",
    "00982",
    [
      [
        "Colonnes",
        "ORIGINE — CODE — ORDRE — APPEL — DÉSIGNATION. Le code identifie l'emplacement dans la grille ; l'ordre distingue les lignes et les parcours. Ne pas utiliser un code déjà réservé à un autre service."
      ],
      [
        "Familles",
        "SF et SN sont les services de référence. Les services SR, SD, ST et SS sont rattachés au SF ; un SD peut être rattaché à un SR du même SF. SE désigne un parcours exceptionnel ; SX, SY et SZ distinguent des parcours déviés."
      ],
      [
        "Plages",
        "Pour un périmètre de base P, les codes SF admissibles sont P+1 à P+19 (gestionnaire ou coordinateur) ou P+1 à P+14 (local), en excluant les terminaisons 0 et 5. Les SD occupent P+51 à P+54, les SN P+56 à P+59. Les SR, ST et SS utilisent les codes réservés au SF parent."
      ],
      [
        "Lettres",
        "D à H : SR, SD et SN ; L à P : ST ; Q à U : SS. La première lettre correspond au parcours global, les suivantes aux parcours partiels. Chaque niveau offre une place normale, une exceptionnelle et trois déviées."
      ],
      [
        "Ordres",
        "Les trois repères 5550, 5560 et 5565 sont fixes. Pour les préfixes territoriaux 51, 52, 53 et 54, les bases directionnelles sont respectivement 5600/5650, 5700/5750, 5800/5850 et 5900/5950, précédées de la lettre de niveau. Les arrêts suivent leur rang dans le sens considéré (1 à 49)."
      ],
      [
        "Exemple technique",
        "Dans le périmètre 51100, un emplacement SF 51101 est admissible s'il est libre ; un parcours SR de niveau D utilise D5600 et D5650. Le premier arrêt du premier sens prend D5601. Ceci illustre la règle, et ne crée aucun service réel."
      ]
    ]
  ],
  [
    "00978-00201-50555-00106",
    "Importer les données",
    "00973",
    [
      [
        "Préparer",
        "Utiliser le fichier source des trajets prévu par l'outil d'importation. Conserver l'original. Ne pas confondre ce fichier avec le classeur du référentiel des arrêts."
      ],
      [
        "Analyser",
        "Sélectionner le fichier sur 00973 et lancer l'analyse. Examiner les lignes rejetées, les nouveaux blocs, les correspondances et les variantes. Une analyse n'est pas une validation des services."
      ],
      [
        "Enregistrer",
        "Enregistrer les éléments proposés après vérification. Vérifier le message de résultat. Les blocs historiques ne sont pas remplacés par l'importation."
      ],
      [
        "Suite",
        "Accéder à 00974 pour traiter les éléments nouveaux ou ambigus. En cas d'échec, conserver le fichier et corriger la cause indiquée avant de recommencer."
      ]
    ]
  ],
  [
    "00978-00201-50555-00107",
    "Trier et répartir",
    "00974",
    [
      [
        "Contrôler l'affectation",
        "Rechercher le bloc ou le trajet par sa désignation. Examiner son périmètre, ses variantes et les propositions de correspondance. Ne pas affecter sur la seule similitude d'un nom."
      ],
      [
        "Traiter les nouveaux blocs",
        "Choisir un périmètre réel du référentiel et enregistrer l'affectation proposée ; retenir uniquement les variantes utiles après contrôle. Un élément ambigu doit être examiné avant utilisation."
      ],
      [
        "Modifier une affectation historique",
        "Utiliser les commandes de réaffectation ou de désaffectation prévues dans le tableau historique. Contrôler les conséquences sur les constructions dépendantes : une modification peut imposer une nouvelle validation."
      ],
      [
        "Vérifier",
        "Ouvrir la page 00981 du périmètre et vérifier que les sources attendues sont accessibles. Une affectation ne constitue pas un service codifié."
      ]
    ]
  ],
  [
    "00978-00201-50555-00111",
    "Construire les trajets",
    "00981",
    [
      [
        "Sources",
        "Choisir le périmètre, rechercher les blocs historiques affectés et examiner les nouveaux blocs. Les originaux restent conservés ; la construction porte sur une copie de travail."
      ],
      [
        "Remodeler",
        "Utiliser les commandes de création, de fusion ou de découpage proposées. Vérifier les sources reprises, la désignation et l'enchaînement des arrêts."
      ],
      [
        "Deux sens",
        "Saisir ou contrôler séparément les arrêts du premier et du second sens. L'inversion proposée est une aide et non une preuve de l'existence du parcours retour. Vérifier chaque arrêt."
      ],
      [
        "Enregistrer puis valider",
        "Enregistrer le trajet, le retrouver dans VALIDATION DE LA CONSTRUCTION et ouvrir sa fiche. Contrôler les deux listes et confirmer la validation. Le trajet doit appartenir au bon périmètre."
      ],
      [
        "Reprise",
        "Toute modification de la construction ou de ses affectations peut rendre la validation caduque. Reprendre le contrôle et la validation avant de codifier ou de republier."
      ]
    ]
  ],
  [
    "00978-00201-50555-00112",
    "Codifier les services",
    "00982",
    [
      [
        "Préparer",
        "Vérifier que le référentiel 00954 est enregistré et que les trajets nécessaires sont validés sur 00981. Ouvrir 00982 dans le même périmètre."
      ],
      [
        "Créer un SF",
        "Choisir NOUVEAU SERVICE, famille SF, un code libre, un appel de cinq lettres et une désignation. Réserver les codes nécessaires au groupe, dont le principal. Enregistrer."
      ],
      [
        "Créer un service rattaché",
        "Choisir SR, SD, ST ou SS, le code autorisé, l'appel, la désignation et le rattachement au SF (ou SR autorisé pour SD). Choisir les trajets validés dans les niveaux de la grille."
      ],
      [
        "Créer un SN",
        "Choisir SN, un code de sa plage, son appel et sa désignation, puis ses trajets. Le SN constitue son propre groupe de référence."
      ],
      [
        "Parcours",
        "Ouvrir le niveau global ou partiel ; sélectionner la place normale ou, si nécessaire, SE, SX, SY ou SZ. Les variantes exceptionnelles et déviées demandent leur appel et leur désignation. Laisser les emplacements inutilisés vacants."
      ],
      [
        "Enregistrer",
        "Enregistrer la codification. Consulter la grille complète et la liste des services. L'export CSV est lisible dans Excel. Les appels et désignations sont à renseigner par l'administrateur."
      ],
      [
        "Transmettre",
        "Après avoir constitué tout le SF ou SN, utiliser TRANSMETTRE AU CLASSEMENT. Le moteur vérifie les rattachements, les trajets validés et les appels d'arrêts. Seule la version enregistrée est transmise."
      ]
    ]
  ],
  [
    "00978-00201-50555-00113",
    "Classer et valider",
    "00983",
    [
      [
        "Ouvrir",
        "Choisir le périmètre de travail et le SF ou SN transmis. Cliquer sur CONTRÔLER LA NOMENCLATURE pour afficher les cinq colonnes et les deux sens."
      ],
      [
        "Contrôles",
        "Vérifier code, ordre, appel, désignation, rattachement, type de parcours et suite des arrêts. Comparer les appels au référentiel 00954. Exporter le tableau si un contrôle externe est utile."
      ],
      [
        "Valider",
        "Quand tout est correct, cliquer sur VALIDER LE CLASSEMENT et confirmer. La version classée est identifiée par une empreinte et reçoit ses références d'accès."
      ],
      [
        "Corriger",
        "En cas d'erreur, revenir à 00982, ou à 00981 si le trajet est en cause. Enregistrer les corrections, transmettre de nouveau et reprendre la validation. Le classement ne publie rien."
      ]
    ]
  ],
  [
    "00978-00201-50555-00114",
    "Publier",
    "00984",
    [
      [
        "Préconditions",
        "Un SF ou SN doit être constitué, transmis, classé et inchangé depuis sa validation. La connexion à Firebase est nécessaire."
      ],
      [
        "Contrôle final",
        "Sur 00984, ouvrir le périmètre puis utiliser CONTRÔLER LA NOMENCLATURE. Vérifier la version avant de cliquer sur PUBLIER et confirmer."
      ],
      [
        "Effet",
        "Le moteur relit les révisions, les affectations et le référentiel avant d'écrire l'instantané public. La publication ne remplace que la version publique du service concerné."
      ],
      [
        "Vérifier en public",
        "Ouvrir 00550 ou 00554, retrouver le périmètre puis le service. Seules les données effectivement publiées sont visibles."
      ],
      [
        "Retrait et modification",
        "RETIRER LA PUBLICATION retire l'instantané, sans effacer le travail de constitution. Modifier un service déjà publié ne remplace pas son ancienne version publique avant une nouvelle publication validée."
      ]
    ]
  ],
  [
    "00978-00201-50555-00116",
    "Consulter les nomenclatures et les arrêts",
    "00954",
    [
      [
        "Référentiel des arrêts",
        "Sur 00954, charger le classeur validé 45000 – Arrêts.xlsx, onglet Arrêts. La colonne A contient l'arrêt et la colonne B son Code (appel de cinq lettres). Les appels doivent être uniques."
      ],
      [
        "Vérification",
        "Cliquer sur VÉRIFIER LE FICHIER. Examiner les doublons et les ambiguïtés éventuelles. Enregistrer le référentiel après sauvegarde. Le classeur de référence transmis contient 2 511 entrées."
      ],
      [
        "Usage",
        "Le moteur retrouve l'appel par la désignation réelle de l'arrêt lors du classement. Un arrêt manquant ou ambigu doit être résolu dans le référentiel, et non par un appel inventé."
      ],
      [
        "Nomenclatures",
        "00982 affiche la grille du périmètre, y compris les emplacements vacants. 00983 permet de contrôler les services classés. 00554 donne accès aux nomenclatures publiques sans les brouillons ni les emplacements vacants."
      ],
      [
        "Cartographie",
        "Les rattachements territoriaux sont définis par le référentiel. La carte géographique des parcours requiert des coordonnées contrôlées ; les contours ne doivent pas être déduits d'une simple appartenance administrative."
      ]
    ]
  ],
  [
    "00978-00201-50555-00117",
    "Historique et sécurité",
    "00976",
    [
      [
        "Suivi",
        "Ouvrir 00976 pour consulter les opérations enregistrées. Les créations, modifications, validations et publications de travail sont distinctes des données sources."
      ],
      [
        "Sauvegarde",
        "Depuis 00980, ouvrir l'outil de sauvegarde existant 50000-00984. Télécharger une sauvegarde complète JSON avant une modification importante et la conserver en lieu sûr. Vérifier son empreinte."
      ],
      [
        "Restauration",
        "Ne restaurer qu'un fichier du projet correspondant. Examiner le résultat du contrôle et les différences ; préférer une restauration limitée aux données nécessaires. Le mode exact peut supprimer des documents absents du fichier."
      ],
      [
        "Après restauration",
        "Recontrôler les affectations, les trajets et les services. Les révisions restaurées peuvent rendre une validation de trajet ou de classement caduque. Une restauration des données de travail n'est pas une autorisation de republier."
      ],
      [
        "Travail local",
        "Si l'outil indique un mode local, télécharger également le travail local et ne pas le confondre avec une sauvegarde Firebase. La publication exige le mode distant."
      ]
    ]
  ],
  [
    "00978-00201-50555-00118",
    "Résoudre les anomalies",
    "00980",
    [
      [
        "Accès refusé",
        "Vérifier le compte Google autorisé et la connexion. Les règles Firebase doivent permettre les opérations sur les collections nécessaires. Ne pas affaiblir les règles pour contourner un refus."
      ],
      [
        "Trajet absent",
        "Vérifier le périmètre, la source retenue, l'enregistrement du remodelage et la validation des deux sens. Retourner à 00981 si le trajet doit être revalidé."
      ],
      [
        "Code indisponible",
        "Contrôler la famille, la plage du périmètre et les réservations du SF parent. Choisir uniquement un code libre de la grille."
      ],
      [
        "Arrêt inconnu",
        "Contrôler la désignation exacte et le référentiel 00954. Un appel de cinq lettres doit provenir d'une entrée vérifiée ; ne pas créer un appel de circonstance."
      ],
      [
        "Publication bloquée",
        "Lire le message, recharger le registre si sa révision a changé et recommencer le classement si nécessaire. Vérifier le résultat public avant de conclure que la publication a abouti."
      ],
      [
        "Incident durable",
        "Conserver le code du périmètre, l'étape, le message exact, la date et une sauvegarde récente. Ne pas effacer de données pour tenter de réparer une erreur."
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
