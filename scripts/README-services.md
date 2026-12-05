# Génération des pages SF — préparation

Le générateur accepte exclusivement une liste de services explicitement publiés. Aucun accès Firebase ni déclencheur GitHub Actions n'est installé. Ne jamais déposer d'export privé dans ce dépôt public.

Champs : id stable, perimeter (appel du périmètre), code (chaîne de cinq chiffres), call (SF + trois lettres), name, variants (tableau des codes comprenant code), published (true). L'utilisateur choisit les codes, sans obligation de continuité. La validation refuse les doublons, les codes territoriaux occupés et les appels invalides. Les références SF reprennent le préfixe du périmètre, suivi du code et de l'appel SF (convention proposée, à confirmer). Les variantes ne créent pas des pages SF distinctes.

Prévisualisation : `node scripts/generer-services.mjs /chemin/registre-public.json`. Écriture locale : ajouter `--write`. Aucun transfert automatique ni suppression des anciennes pages. Le registre ne contient que les champs publics explicitement sélectionnés.

Avant activation : sécuriser les collections de brouillons et de publication avec les règles Firestore ; vérifier les codes sur l'ensemble des brouillons et publications dans une transaction ; définir la liaison authentifiée de publication avec GitHub et la gestion des retraits. Ne jamais exposer de jeton GitHub dans le JavaScript navigateur. Les nouvelles pages d'articles et de journal restent sans contenu.
