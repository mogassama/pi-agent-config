# Chantier — état au 4 décembre 2026

*Registre de la configuration pi. Ce qui est fait quitte « à faire », ce qui a été
tranché ne garde que sa raison, ce qu'une mesure a réfuté le dit.*

Branche `feat/subagent-extension`. `SUIVI.md` tient le journal et la liste de ce qui reste ;
ce fichier tient l'architecture, les invariants et les décisions, avec leurs raisons.

---

## 1. Où on en est

Trois étapes, chacune justifiée par la précédente.

**Août — la primitive de délégation**, écrite puis exécutée de bout en bout sur `csv-to-bq`
(360 lignes, 5 livrables, aucun accès GCP) : neuf runs, reproductibilité établie à 2 % sur les
tours. **Fin août — l'échelle**, sur Spark-C (2 978 lignes en onze modules) : dix runs,
le dernier sans aucun échec. **Septembre — le chantier `3c`** : un audit externe de l'objet
`f9791bd`, 91 preuves écrites avant toute correction, neuf lots et deux correctifs qui rendent
la parallélisation des writers possible sous preuves. Aucune régression d'audit ne reste
ouverte.

**État courant (04-12, soir, après la clôture de la phase 4) :** branche `feat/subagent-extension`, tête distante et commit publié `5dd9c50e7e28600848a1cc31d7b816fa05caa801` (message « feat(memory): portable memory, bounded brief, canonical .agents »), arbre `8210181c2ade956ec495cb28b042377f37a1bb6a`, parent unique `ab3b718f…` (portage documentaire du 03-12), delta de 118 chemins (69 ajouts, 25 modifications, 24 suppressions), dont les textes `SUIVI.md` et `CHANTIER.md` de la boîte v2 : **les textes versionnés sont ceux de la mise à jour du matin du 04-12** (`SUIVI.md` `7b9e2024…`, ce fichier `8c9e449c…`) ; ceux de cette mise à jour du soir ne sont pas encore au dépôt. Établi puis publié le 04-12 par Mo (actes A et D, adjugés conformes), par un push unique en avance rapide. **Huit consommations d'autorisation de push sont conservées, aucune autorisation n'est disponible** (les sept historiques, relevées identiques avant et après, et celle de la phase 4, `7f89e720…`) ; la prochaine recette de publication vérifie huit avant et neuf après. **La phase 4 (mémoire portable, écriture seulement) est close le 04-12** (décision `3d571618…`, manifeste `75d9003b…`) : mémoire portable préparée hors de l'arbre et publiée par commit dédié autorisé par Mo, `/brief` borné, skills et rôles canoniques sous `.agents/`, recette réelle A, B, C, D et R8 conforme (le commit de mémoire est dans un second dépôt jetable : aucun dépôt de projet réel écrit). **Aucun lecteur de `HANDOFF` ni de `DECISIONS` n'est activé** ; le préalable au lecteur (phase 7) est de deux relectures de `HANDOFF` par Mo. Le témoin préexistant du harnais (vérificateurs 135/136) est hors lot (Q2). **Aucune phase n'est ouverte** ; la configuration de modèles ne change pas ; le candidat technique qualifié historique demeure `2def810f…`, et aucune qualification générale de pi n'est déduite.

*État du 04-12, matin (après le portage documentaire, la charte de simplification générale et la clôture du lot G), remplacé le soir du 04-12 par le paragraphe ci-dessus et conservé — « tête distante et commit publié `ab3b718f…` », « les textes versionnés sont ceux de la consolidation du 03-12 », « sept consommations » et « la phase 4 garde sa condition d'entrée » y décrivent l'état du matin :* **État du matin du 04-12 :** branche `feat/subagent-extension`, tête distante et commit publié `ab3b718f5cb21e5c70c5055affa22c7e52e44995` (portage documentaire du suivi, message « docs(suivi): consolidate M5 and lots C and R »), arbre `8d8095f1f1094662eb08211ab1af2e74fc1ca3d3`, parent unique `0c725d46…` (lot R), delta de deux chemins, `CHANTIER.md` et `SUIVI.md` ; établi puis publié le 03-12, par un push unique en avance rapide, sans force ni étiquette. Les textes versionnés sont ceux de la consolidation du 03-12 (`SUIVI.md` `0c8564d2…`, ce fichier `41621ed6…`) ; le texte de cette mise à jour du 04-12 n'est pas encore au dépôt et son portage documentaire reste à soumettre. **Sept consommations d'autorisation de push sont conservées, aucune autorisation n'est disponible** (les six du 03-12 et celle du portage, `dba12cec…`) ; la prochaine recette de publication vérifie exactement sept consommations avant et huit après. La charte de simplification générale (manifeste `1e6ba9d4…`) remplace les anciennes règles générales (voir § 5 et § 9) ; le Projet claude.ai est une copie de lecture facultative, réalignée à la main par Mo le 03-12. Le lot G est clos le 04-12 (`7d0fafff…`) : G1 conforme, activation des quatre crochets attestée dans le dépôt de configuration, aucun dépôt de projet désigné ni qualifié ; G2, étude de faisabilité de la garde système (preuves de bac et sonde Mac limitée à son dépôt de test), rattachée à la phase 8 sans code dans G ; **dette, déduite de la portée observée : exposition transitoire des dépôts de projet jusqu'à la phase 8**. Le périmètre décidé du lot de solidification (D, C, R, G) est clos. **Le candidat technique qualifié historique demeure `2def810f56d96bb459716efda4d409028b14de72`, arbre `b1a99caa0e31e96cbc5279dbca19781335ac764b`** ; les qualifications natives de C (`10df05fb…`) et de R (`70794a42…`) restent consignées à part ; aucune qualification générale de pi, montée de version ni mesure QD n'en est déduite. **Aucune phase n'est ouverte** : la phase 4 garde sa condition d'entrée (décision sur `.agents/memory/`) ; la configuration de modèles ne change pas.

*État du 03-12 (après les lots C et R du lot de solidification et le nettoyage des résidus de R), remplacé le 04-12 par le paragraphe ci-dessus et conservé — « six consommations », « tête distante et commit publié `0c725d46…` », « les textes versionnés de ce dépôt restent ceux du 22-10 » et « G en attente de ses conditions » y décrivent l'état du 03-12 :* **État du 03-12 :** branche
`feat/subagent-extension`, tête distante et commit publié `0c725d4640750d6b8ffa2fbf64705fd8b5cc28a8` (lot R, message «
fix(pi-adapt): exact native provenance; pin npm packages »), arbre `70794a42f6051086b71d1c3cf8897352eaecf8a1`, parent
unique `2fd5e3a62b923503a9c1296299484cee6c68f670` (lot C, message « fix(subagent): enforce pi identity and extend
contracts », arbre `10df05fb01b9beba72f04d6bf65e4f40bfdb05d4`, parent unique
`b248766012a4a16f07408caae73acb143ff40ad5`, c'est-à-dire DOCP2). C et R ont été établis puis publiés le 03-12, chacun
par un acte d'établissement et un acte de publication adjugés conformes (décisions de Sol `d640f633…` et `d731343e…`
pour C, `9ed90234…` et `a036e9cc…` pour R ; constats `27a0b068…` et `7274473f…`), chaque push unique et en avance
rapide (sans force ni étiquette : constaté pour R, adjugé ainsi pour C). Les textes versionnés de ce dépôt restent
ceux du 22-10 (`b396ef5c…` et `f3af0b27…`) : aucun portage documentaire n'a eu lieu depuis DOCP2, et celui-ci reste à
soumettre, sur R publié. La qualification native de R sur le Mac est constatée conforme (décision `f2926083…`, retour
de manifeste `d5ef6a59…`, pi 0.86.0, Node 26.14.0, Git 2.56.1) ; celle de C l'avait été le 02-12 (décision
`d6e969ea…`). Le premier démarrage a été constaté conforme (décisions `6f416f72…` puis `96a4cf30…`).
`@tmustier/pi-raw-paste` (0.1.3) était déjà présent et conforme. Seul `pi-deepseek-provider` (3.0.4) a été installé,
par npm sans scripts de cycle de vie, puis vérifié par `bin/verifier-paquets`. Les deux points d'entrée ont été lus à
leur empreinte et évalués avec succès. L'appel des fabriques reste hors observation. **Mo peut reprendre l'usage
ordinaire de pi dans l'état constaté.** L'ancienne installation Git du fournisseur est inchangée. **Six consommations
d'autorisation de push sont conservées, aucune autorisation n'est disponible** : les quatre historiques du 28-11
(`6563304e…`, `12b229f4…`, `1d3c641d…`, `fe2921ee…`), celle de la publication de C (`25d20208…`) et celle de la
publication de R (`fec35125…`). Le nettoyage des résidus de fin de lot R est clos par Sol (décision `7417fe41…`) :
voir § 9, « Nettoyage des résidus » et « Outils et gestes nés du nettoyage ». **Le candidat technique qualifié
historique demeure `2def810f56d96bb459716efda4d409028b14de72`, arbre `b1a99caa0e31e96cbc5279dbca19781335ac764b`**
(désignation historique du lot pi-adapt, conservée) : les qualifications natives des arbres exacts de C (`10df05fb…`)
et de R (`70794a42…`) sont consignées à part, sous pi 0.86.0, Node 26.14.0 et Git 2.56.1, chacune dans son périmètre
et avec sa décision ; aucune qualification générale de pi, montée de version ni mesure QD n'en est déduite. **Aucune
phase n'est ouverte** : le lot de solidification est entamé (C et R publiés ; R1 sans code, R3 réservé, G en attente
de ses conditions) ; la phase 4 garde sa condition d'entrée (décision sur `.agents/memory/`) ; les modèles de la
composition proposée restent des candidats à éprouver et la configuration de modèles ne change pas.

*État du 28-11 après la migration du Mac et l'adjudication M5, remplacé le 03-12 par le paragraphe ci-dessus et
conservé — « tête distante et commit publié `b2487660…` », « quatre consommations » et « ce registre ne constate
aucune reprise effective » y décrivent l'état du 28-11 :* branche `feat/subagent-extension`, tête
distante documentée et commit publié `b248766012a4a16f07408caae73acb143ff40ad5` (DOCP2, portage documentaire de la
clôture de la phase 2, parent unique `f73ad694…`), arbre `fb6affa52553ef8020f816a6a41a6f6c48cd5951`, 374 fichiers
suivis, qui porte les textes `b396ef5c…` (`SUIVI.md`) et `f3af0b27…` (ce fichier) du 22-10. Établi le 22-10 de
17:45:19Z à 17:45:23Z puis publié le 22-10 de 18:03:03Z à 18:03:11Z (décisions de Sol `3cbe82f9…` (réalignement des
copies du Projet), `3bfeb4ea…` (établissement conforme), `2596c621…` (lanceur conforme, acte 2 autorisé) et
`9bfe43ff…` (clôture du portage), relevées dans la reprise du 23-10 et le registre des résultats, §§ 92 et 93) ; la
chaîne C1 à C4 de la phase 2 reste celle du paragraphe du 22-10 ci-dessous. **La migration du chantier vers le nouveau
Mac est close dans le périmètre comparé** (décision M5 de Sol du 28-11, manifeste `858bd2b0…` et empreinte du texte `9e819612…`, vérifiés par Sol.
Décision rendue selon le cadre `6b99c1b5…`,
`c7a51aab…` et la décision R3 `6a4c0eeb…`). L'état restauré est reçu comme conforme à la référence opérationnelle dans
les relevés comparés (HEAD et suivi local à `b2487660…`, configuration `42e28a8d…`, quatre crochets actifs, quatre
consommations d'autorisation de push présentes avec de nouveaux inodes, **aucune autorisation disponible**) ; les
outils présents (Git 2.56.1, Node v26.13.1, Python 3.15.2, macOS 27.2) sont reçus **pour l'usage ordinaire
seulement**, la combinaison avec Node v26.13.1 restant hors de la qualification du profil Mac d'octobre. **La reprise
ordinaire de pi 0.86.0 sur le nouveau Mac, quatre crochets actifs, est autorisée ; ce registre ne constate aucune
reprise effective** : une reprise observée serait datée à part. Règle d'exploitation inchangée : tout push exige une
autorisation exacte à usage unique, créée par l'opérateur ou sa recette, jamais par un agent ; **quatre consommations
sont historiques et conservées** (`6563304e…`, `12b229f4…`, `1d3c641d…`, `fe2921ee…`). Les recettes d'actes futurs
devront être adaptées et éprouvées pour le profil qu'elles utiliseront. Le candidat technique qualifié historique
demeure `2def810f…`, arbre `b1a99caa…` ; phases 0 (niveau B), 3 (niveau A) et 2 (techniquement close dans le périmètre
du plan v3.11) inchangées. **Aucune phase n'est ouverte** ; le lot de solidification (principe adjugé le 28-11, plan à
soumettre) est retenu après la reprise et avant la phase 4 ; les modèles de la composition proposée sont des candidats
à éprouver et la configuration ne change pas.

*État du 22-10 après la clôture de la phase 2, remplacé le 28-11 par le paragraphe ci-dessus et conservé — « trois consommations », « tête distante et commit publié `f73ad694…` » et « aucune phase suivante n'est ouverte » y décrivent l'état du 22-10 :* branche `feat/subagent-extension`, tête distante et
commit publié `f73ad694c14f98f01a8f1fc83a40e6d1bc514ed4` (C4 de la phase 2), arbre
`071d7d3fab7b1010292bcc4dfe7fa2f4d7e3389d`, au bout de quatre commits à parents uniques posés sur
`0237b74e949eb1a826d491751216f758324f715d` (DOC3, commit documentaire de la clôture de la phase 3, arbre
`af6772dae5a03065cea0cdcf4dbc38b7f83a138a`) : C1 `b1406c6c…`, C2 `0df69543…`, C3 `0860f916…` et C4. Établis le
22-10 (acte 1, seconde tentative : vérification native réelle V1–V6 sur le Mac, quatre commits, aucun push) puis
publiés le 22-10 (acte 2 : un push, une consommation de l'autorisation), les deux actes adjugés conformes ; une
première tentative d'acte 1 (21-10) s'était arrêtée en V5-R, avant toute pose, sans commit ni push. **Phase 2
techniquement close dans le périmètre du plan v3.11 et des décisions qui le bornent** (décision `c6f4056f…`) :
cela ne ferme aucune limite, exclusion, exception de couverture ni dette reçue (§ 5, § 8). La reprise ordinaire
de pi 0.86.0, quatre crochets actifs, est **autorisée** ; ce registre ne constate aucune reprise effective.
**Aucune phase suivante n'est ouverte.**

*État du 16-10 après la clôture de la phase 3, remplacé le 22-10 par le paragraphe ci-dessus et conservé — «
phase 2 : plan préalable à soumettre » et « construction non autorisée » y décrivent l'état du 16-10 :* branche
`feat/subagent-extension`, tête distante et
commit publié `186aac98a207b84cd0ddfca6fe0a34b4b127ed07` (C5), arbre `2ec4adf4089ee01bb60d1e30f7769c14bf05660f`,
au bout de six commits à parents uniques posés sur `604e89487e0eee2fa37ddfde7429aa3a41f785df` : C0 `59ab3aee…`
(portage de la clôture de la phase 0, arbre `65b1d2c1…`), C1 `54eb40e6…`, C2 `1672db59…`, C3 `3bc6ba86…`, C4
`4ca90fda…` et C5. Établis le 16-10 (acte 1) puis publiés le 16-10 (acte 2), les deux actes adjugés conformes.
*État du 15-10 après la clôture de la phase 0, remplacé le 16-10 et conservé :* branche `feat/subagent-extension`, tête distante et
commit publié `604e89487e0eee2fa37ddfde7429aa3a41f785df` (code de la phase 0, parent unique `32e2b3cb…`),
arbre `cffdccabbd958e22c5a30a249a40007eb02d2647`, au-dessus de `32e2b3cb7c1d014d64a79f24bf64ac5965b2cadd`
(POST-3c, commit documentaire, parent unique `8ac87262…`), arbre documentaire
`7ddf6c0d9aa2fd986699c621d2a1b1e08b6c3a6b`. *État du 15-10 avant la clôture (portage POST-3c), conservé :* tête
distante et commit publié `8ac87262ed01f38ad5e19dbf375a9420f04bcaf6` (POST-3b, commit documentaire, parent
unique `aa0fc55c…`), arbre documentaire `a53c81ef3de406c5e83b3761f52a837544474ceb`. *État du 14-10, conservé :* commit publié
`6a73e9ee1a84aad73e36756dad5556509a6019f9` (POST-2), arbre documentaire
`77d12c5b89cd1ccb4eadfbe363231168955f86df`. Neuf éléments, distincts (le sixième ajouté le 16-10, le septième le 22-10, le huitième le 28-11, le neuvième le 03-12) :

- **LOT-PI-ADAPT, clos le 13-10, niveau A, neutre sur pi 0.86.0** — commit
  `2def810f56d96bb459716efda4d409028b14de72`, parent `b54532045e1305bd48ee93ea8fdebdcca534b847`, arbre
  `b1a99caa0e31e96cbc5279dbca19781335ac764b` ; contrats C1–C8 contre le SDK réel, registre des surfaces
  et couche d'adaptation `subagent-only/pi-adapt.ts`. Items 1 à 3 reçus ; **cela ne clôt pas P3**.
  **Le candidat technique qualifié demeure cet arbre `b1a99caa…`** : ses portes historiques ne sont pas
  présentées comme rejouées sur `77d12c5b…`.
- **POST-1, établi** — `core.hooksPath` local activé sur les trois crochets qualifiés (voir § 9).
- **POST-2, achevé le 14-10** — README, nouveau `docs/MONTEE-PI.md`, skill `git-collaboration` ; publié
  sans force ni tags ; aucun nouveau run de qualification, QD ni changement de pi.
- **POST-3 et POST-3b, publiés et achevés (14-10, 15-10)** — `aa0fc55c…` (arbre `efb2ccd5…`), portage du
  suivi, puis `8ac87262…` (arbre `a53c81ef…`), inscription de la mesure de `maxParallel` en phase 8 ;
  documentation seule, aucun changement de réglage. Le nettoyage borné est achevé, avec son écart de
  séquence P1/P2 maintenu ; l'écart d'authentification préalable du manifeste de POST-3b est maintenu comme
  écart historique ; aucune autre conservation n'est levée.
- **Phase 0 : achevée au niveau B (15-10)** — mesure A et relevé de dépense par l'option `--contexte` de
  `bin/run-cost` (code publié dans `604e8948…`, arbre `cffdccab…`, au-dessus de POST-3c `32e2b3cb…`, arbre
  `7ddf6c0d…`), sans nouveau run. **Résultat : « attribution non établie »**, le résultat que le cadre
  prévoyait ; le rapport historique de référence est celui de r5 (`69228b2b…`), daté, sans causalité, sans
  montant, sans agrégation entre candidats. Ni qualification technique, ni gel, ni référence sur `b1a99caa…` ;
  aucune optimisation des phases 5 ou 6 n'est autorisée par ce résultat. Le plan révisé v3 (`8750c76b…`) est posé
  au Projet avec sa limite de preuve : son empreinte n'a pas été recalculée sur les octets du Projet. La reprise
  de pi 0.86.0 en usage ordinaire, crochets actifs, est autorisée. Détail et raisons : § 5 ; passages remplacés
  et preuves retenues : `SUIVI.md`, *Ce qui est fait*, « Phase 0 — clôture ».
  *Texte du portage POST-3c, remplacé le 15-10 et conservé :* « **Phase 0 : plan adjugé, réalisation à venir
  (15-10)** — mesure A et relevé de dépense par une option `--contexte` de `bin/run-cost`, niveau B, sans nouveau
  run ; rien n'est construit dans le dépôt ni mesuré. Ce registre n'en porte aucun résultat. Détail et raisons :
  § 5 ; plan et corpus : `SUIVI.md`, *Phase 0*. Le portage POST-3c, documentaire, précède tout code de phase 0. »
- **Phase 3 : achevée au niveau A (16-10), périmètre P1, P2, P3, D1 et D2** — chaîne C0–C5 établie (acte 1 :
  vérification native réelle V1–V6 sur le Mac, six commits, aucun push) puis publiée (acte 2 : un push, une
  consommation de l'autorisation), les deux actes adjugés conformes, clôture par la décision `e87b4ea6…`.
  Protection sur place des registres durables par un dépôt imbriqué (P1) ; instruments versés au dépôt sous
  `instruments/`, copies à l'octet sous garde d'intégrité (P2) ; garde du push par le crochet `pre-push`, à
  autorisation exacte à usage unique, et deux refus de `bash-guard` (P3) ; N1 indépendant de la longueur du
  TMPDIR (D1) ; `.DS_Store` admis sous `tests/pi-contrats` seulement (D2). **Quatre crochets actifs** depuis C2.
  La reprise ordinaire de pi 0.86.0 est **autorisée** ; ce portage ne constate pas qu'elle ait eu lieu. Aucune
  qualification générale de pi, montée de version ni mesure QD n'en est déduite ; `b1a99caa…` reste l'identité
  technique qualifiée historique ; la phase 0 reste close au niveau B. **La clôture ne ferme ni les dettes
  historiques ni les limites reçues à la livraison** (§ 5, § 8). Détail, preuves et passages remplacés :
  `SUIVI.md`, *Ce qui est fait*, « Phase 3 — clôture ».
- **Phase 2 : techniquement close (22-10), dans le périmètre du plan v3.11** — chaîne C1–C4 sur `0237b74e…` (C1
  `b1406c6cbfcdd3868ec2f7d2d4188f3a998cde4a`, C2 `0df6954322b7db457103e9065fb5c78c9fc70521`, C3
  `0860f9168d622419821350ccf27e9a77b7aa8392`, C4 `f73ad694c14f98f01a8f1fc83a40e6d1bc514ed4`), arbre `071d7d3f…`.
  Contrat pur de profils (C1) ; scission de la délégation d'`AGENTS.md` et d'`APPEND_SYSTEM.md` vers
  `subagent-only/DELEGATION.md`, profil simple posé à chaque `session_start`, `/subagents` (consulter, `on`,
  `off`), transitions et refus, avertissement durable, `task` désactivé en simple (C2) ; preuves des gardes en
  profil simple et contrôles de `/check-config` indépendants du profil (C3) ; README (C4). Acte 1 : une première
  tentative arrêtée en V5-R (21-10, aucun commit), puis une seconde conforme (22-10) après correction de
  l'instrument externe selon D1′, le candidat strictement inchangé ; acte 2 : un push sans force ni étiquette.
  Clôture par la décision `c6f4056f…`. **Aucun niveau n'est nommé par la décision pour cette phase, et ce
  registre n'en inscrit pas.** Ni la phase 0 (niveau B) ni la phase 3 (niveau A, périmètre antérieur) ne
  changent ; `b1a99caa…` reste l'identité technique qualifiée historique, la chaîne de la phase 2 étant une
  identité nouvelle et distincte. La reprise ordinaire de pi 0.86.0 est **autorisée**, non constatée. **La
  clôture ne ferme ni les dettes historiques ni les limites reçues** (§ 5, § 8). Détail, preuves, portées et
  passages remplacés : `SUIVI.md`, *Ce qui est fait*, « Phase 2 — clôture ».
- **DOCP2 et migration du Mac : close par M5 (28-11), reprise autorisée et non constatée** — DOCP2 `b2487660…` (arbre
  `fb6affa5…`), établi et publié le 22-10, porte les textes du 22-10 ; la quatrième consommation d'autorisation de
  push (`fe2921ee…`) est celle de sa publication. La migration vers le nouveau Mac est close dans le périmètre comparé
  : restauration déclarée par Mo le 25-11 depuis l'instantané `2026-10-23-101712`, restitution et relevé après
  restauration rapprochés par la construction (M3, manifeste `ff0c21c3…`, 16/16 ; 194/194 pièces avant et après, 168
  identiques et 26 différentes), état du dépôt conforme (P-a) ; différences d'outillage reçues pour l'usage ordinaire
  seulement (D1, P-b), mode du répertoire personnel (D2), mtime de `~/.pi/agent` (D3, cause non vérifiée), provenance
  réservée (D4) et écart documentaire de la boîte (D5, P-e) reçus avec leurs bornes. **Cela ne qualifie aucune version
  d'outil ni de pi et ne ferme aucune dette.** Détail : `SUIVI.md`, *Ce qui est fait*, « DOCP2 et migration du Mac ».
- **Lots C et R du lot de solidification, établis et publiés le 03-12 ; nettoyage des résidus de R clos** — C : commit
  `2fd5e3a6…`, arbre `10df05fb…`, parent `b2487660…`, delta de 22 chemins, qualifié nativement le 02-12 ; R : commit
  `0c725d46…`, arbre `70794a42…`, parent `2fd5e3a6…`, delta de 10 chemins, provenance native exacte des outils (R2) et
  épinglage des paquets npm (R4), qualification native conforme le 03-12, publication par Mo sur autorisation à usage
  unique consommée. Premier démarrage conforme (`@tmustier/pi-raw-paste` 0.1.3 et `pi-deepseek-provider` 3.0.4,
  vérifiés et évalués ; l'appel des fabriques reste hors observation). Nettoyage : 18 sous-arbres de passages natifs
  supprimés (538,5 Gio mesurés), 41 répertoires temporaires mis à l'écart, 12 anciens artefacts de pi supprimés (5,63
  Gio), 109 paquets exclusifs retirés au total, dont les trois paquets visés et 106 dépendances propres. L'inventaire
  initial rattachait dix alertes à la chaîne de pi-claude-bridge. L'audit après retrait a rendu le code 0 et un total
  nul. **Cela ne qualifie pas pi en général, n'ouvre aucune phase et ne ferme aucune dette.** Détail : `SUIVI.md`, *Ce
  qui est fait*, « Lots C et R du lot de solidification, premier démarrage de pi et nettoyage des résidus ».

- **Portage documentaire publié (03-12), charte de simplification générale (03-12) et lot G clos (04-12)** — portage :
  commit `ab3b718f…`, arbre `8d8095f1…`, parent unique `0c725d46…` (R), delta de `CHANTIER.md` et `SUIVI.md`, un push
  unique en avance rapide, septième consommation `dba12cec…`, six historiques conservées, aucune autorisation
  disponible ; portage Git clos. Charte : voir § 5 et § 9. Lot G : plan v4 adjugé, G1 conforme (activation des crochets
  attestée dans le dépôt de configuration, aucun dépôt de projet observé), G2 (étude de faisabilité, preuves de bac ; garde système rattachée à la phase 8, aucun code), clôture le 04-12.
  **Cela ne qualifie pas pi en général, n'ouvre aucune phase et ne ferme aucune dette.** Détail : `SUIVI.md`, *Ce
  qui est fait*, « Portage documentaire, charte de simplification, lot G et fin du lot de solidification ».
- **Phase 4 close (04-12)** — mémoire portable, écriture seulement : commit `5dd9c50e…`, arbre `8210181c…`, parent
  `ab3b718f…`, delta de 118 chemins (portage de `SUIVI.md` et `CHANTIER.md` de la boîte v2 compris), un push unique en
  avance rapide, huitième consommation `7f89e720…`, sept historiques conservées, aucune autorisation disponible.
  Recette réelle A, B, C, D et R8 conforme ; commit de mémoire `5ce1f131…` dans le second dépôt jetable de l'épreuve ;
  aucun lecteur activé. **Cela ne qualifie pas pi en général, n'ouvre aucune phase et ne ferme aucune dette hors le
  contenu de la phase 4.** Détail : `SUIVI.md`, *Ce qui est fait*, « Phase 4 — mémoire portable, clôturée le 04-12 ».

*Ordre de la suite (adjugé le 08-10, repris aux clôtures des phases 0, 3 et 2) :* LOT-PI-ADAPT clos, POST-1,
POST-2, POST-3 et POST-3b achevés, POST-3c, phase 0, phase 3 et phase 2 publiés (phase 0 achevée au niveau B,
attribution non établie ; phase 3 achevée au niveau A ; phase 2 techniquement close dans le périmètre de son
plan v3.11) → 4 → 5 → 6 → 7 → 8 → 9 → phase 9b (versions, dont montée directe de pi) → QD de référence sur
l'environnement final de 9b → phase 10 (modèles). **Une phase par lot**, après plan adjugé. **Aucune phase
suivante n'est ouverte** ; la phase 4 garde sa condition d'entrée (décision sur `.agents/memory/`). Aucune
phase, montée de pi ni QD n'est lancée par ce portage. Détail : `SUIVI.md`.

*Précisé le 28-11 (migration du Mac et lot de solidification) :* la migration est close dans le périmètre comparé et
la reprise ordinaire de pi 0.86.0 est autorisée (M5) ; **aucune phase n'est ouverte**. Le lot de solidification, dont
le principe est adjugé le 28-11 (`c7a51aab…`, P1), s'insère après la reprise et avant la phase 4 — diagnostic de pi
1.7.0 en bac d'abord (non qualifiant), puis contrats manquants, réduction ciblée des dépendances fragiles et gardes
appuyées sur Git et le système. L’adaptation en bac et le diagnostic relèvent de P2. La construction du reste du
lot attend son plan. La phase 4 garde sa condition d’entrée. Le calendrier des phases 9b et 10 est réservé au retour du diagnostic. Détail : § 10 et `SUIVI.md`. *Ordre du 22-10,
conservé ci-dessus :* il ne comporte pas le lot.

*Précisé le 03-12 (lots C et R, premier démarrage, nettoyage des résidus ; arbitrages de Sol, décision `005a7cc6…`) :*
le lot de solidification est entamé : C et R sont établis et publiés le 03-12. Le rattachement se fait au plan du lot
de solidification et à son addendum : C traite les contrats et la liaison d'identité ; R2 porte sur la provenance
native des outils et R4 sur les épinglages ; R1 reste sans code et R3 est réservé ; G attend ses conditions, G1 étant
un relevé des crochets et G2 une étude ; l'extraction d'`index.ts` reste hors lot. Les cases du plan restent telles
quelles. L'ordre du 28-11 (diagnostic de pi 1.7.0, contrats, surfaces fragiles, gardes appuyées sur Git et le système)
n'est pas modifié. Le diagnostic de pi 1.7.0 a été livré le 30 novembre. La campagne cible non qualifiante a été
exécutée en bac Linux sous Node 22.22.0. Elle compte 25 exécutions, deux empêchées avant lancement et 81 verdicts
satisfaits sur 82. La seconde campagne cible sous Node 26 reste suspendue. Le témoin sous Node 26 est devenu conforme
lors du rejeu distinct sous pi 0.86.0. La montée et le calendrier des phases 9b et 10 restent réservés à leurs
décisions propres. Le diagnostic reste premier dans l'ordre historique. La phase 4 garde sa condition d'entrée.

*Précisé le 04-12 (portage documentaire publié, charte, lot G ; adjudications de Sol `a5e10200…`, `1e6ba9d4…`, `3e3bc62d…`, `7d0fafff…`) :* le portage documentaire du suivi est publié (03-12, `ab3b718f…`, sur R) ; la charte de simplification générale est adoptée (03-12) ; le lot G est clos (04-12) et, avec D, C et R, **le périmètre décidé du lot de solidification est clos**. Les cases du plan restent telles quelles (celle des gardes appuyées sur Git et le système reste ouverte, avec une note : G1 et G2 sont faits) ; la garde système elle-même est rattachée à la phase 8. G3 reste hors lot, R1 sans code, R3 réservé ; l'extraction d'`index.ts` reste hors lot. L'ordre du 08-10 n'est pas modifié : **aucune phase n'est ouverte** ; la phase 4 garde sa condition d'entrée ; maxParallel reste en phase 8 et la montée de pi en phase 9b. Un nouveau portage documentaire (cette mise à jour) reste à soumettre, base publiée `ab3b718f…`, sept consommations en entrée.

*Précisé le 04-12, soir (clôture de la phase 4 ; décisions de Sol `3d571618…` et `d988c31c…`) :* la phase 4 est close et l'ordre du 08-10 n'est pas modifié (5 → 6 → 7 → 8 → 9 → 9b → QD → 10) ; **aucune phase suivante n'est ouverte**. La condition d'entrée de la phase 4 (sort de `.agents/memory/` face à la porte d'intégration) est levée : versionné, brouillon hors de l'arbre, commit dédié autorisé par Mo ; les mentions antérieures qui disent que la phase 4 attend cette décision sont des états datés, conservés. Le portage documentaire annoncé plus haut est fait par la recette de la phase 4 (commit `5dd9c50e…`) ; un nouveau portage, celui de la mise à jour du soir, reste à soumettre (base publiée `5dd9c50e…`, huit consommations en entrée).
**Aucune phase n'est ouverte.** Détail : § 10 et `SUIVI.md`.

*Ordre du 16-10, à la clôture de la phase 3, remplacé le 22-10 et conservé :* LOT-PI-ADAPT clos, POST-1, POST-2, POST-3 et POST-3b achevés, POST-3c, phase 0 et phase
3 publiés (phase 0 achevée au niveau B, attribution non établie ; phase 3 achevée au niveau A) → **phase 2, sur
son plan préalable à soumettre ; construction non autorisée** → 4 → 5 → 6 → 7 → 8 → 9 → phase 9b (versions, dont
montée directe de pi) → QD de référence sur l'environnement final de 9b → phase 10 (modèles). **Une phase par
lot**, après plan adjugé. Aucune phase suivante, montée de pi ni QD n'est lancée par ce portage. Détail :
`SUIVI.md`.

*Ordre du 15-10, à la clôture de la phase 0, remplacé le 16-10 et conservé — « le présent portage » y désigne le
portage de cette clôture :* LOT-PI-ADAPT
clos, POST-1, POST-2, POST-3 et POST-3b achevés, POST-3c et phase 0 publiés (phase 0 achevée au niveau B ;
attribution non établie) → **phase 3, avant la phase 2, sur un plan préalable à adjuger** → phase 2 → 4 → 5 →
6 → 7 → 8 → 9 → phase 9b (versions, dont montée directe de pi) → QD de référence sur l'environnement final de
9b → phase 10 (modèles). **Une phase par lot**, après plan adjugé. Aucune construction, activation ni exécution
de phase 3, aucune phase suivante, montée de pi ni QD n'est lancée par ce portage. Détail : `SUIVI.md`.
*Texte du portage POST-3c, remplacé le 15-10 et conservé :* « LOT-PI-ADAPT clos, POST-1, POST-2, POST-3 et POST-3b
achevés, portage POST-3c → phase 0 (mesure A et relevé de dépense ; plan adjugé, réalisation à venir) →
phase 3 → phase 2 → 4 → 5 → 6 → 7 → 8 → 9 → phase 9b (versions, dont montée directe de pi) → QD de référence
sur l'environnement final de 9b → phase 10 (modèles). **Une phase par lot**, après plan adjugé. Aucune mesure A,
phase suivante, montée de pi ni QD n'est lancée par ce portage. »

**État au 06-10, conservé :** `555b202f` (arbre `8b821da4`, patch-id `7af97b68`), **lot efficacité,
établi, gelé et poussé le 06-10** sur `1e07ae13` — quatre leviers d'efficacité et leur
mesure, après un diagnostic adjugé et cinq livraisons. **QD-EFF-a conforme** : unité
intégrée sans reprise, plan accepté au premier essai, 1 961 534 tokens avant coupure
(158,6 % de la cible 1 236 742), dont 77 % pour le worker ; **adjugé conforme**.
**QD-EFF-b conforme** (1 286 817 tokens) ; **moyenne 1 624 176, 131,3 % de la cible : cible
non atteinte**, chaque rôle restant en moyenne sous 110 % de sa baseline. **Jugement final
le 06-10 : P1 non atteint, lot non réussi** ; **lot clos le 06-10** (D-bis r2 conforme). *[Prescription du 06-10, remplacée le 08-10 — conservée pour l'historique :]* *Ensuite :* portage du suivi, puis couche d'adaptation et montée de pi par paliers,
QD de référence, puis phases 0, 3 et 2, trois items par lot par défaut ; davantage seulement
sur plan adjugé, avec un objectif commun, une qualification bornée et un retour arrière défini. Cible inchangée, atteignabilité non établie. Avant lui : `1e07ae13`,
objet final de **LOT-REPRISES-CORRECTIF, qualifié et clos le 01-10** — périmètre
d'écriture du plan gelé avant toute délégation (R1), pas de revue `approved` avec un
risque ouvert (R2), cycles de reprise mesurés (R3), revue bloquante tenue d'inspecter les
consommateurs conservés (RC) ; efficacité non qualifiée, moyenne 1 994 464. Puis
`cc88bb20` (LOT-REPRISES), `383a5f36` (lot ITE, phase P1 — **lot ITE clos le 30-09**, P0
qualifié, cible P1 non qualifiée, moyenne 4 220 484), `85c5519` (lot ITE, P0 — unité
intégrée terminale, plan terminal irrévocable, garde de mutation de l'orchestrateur,
`bin/run-cost`), `a562579` (lot post-pilote) et `83eb62a` (`PORTES-GEL` v4). **Le pilote
— premier run Spark-C à `maxParallel=2` — est fait, clos et qualifié** : onze unités
intégrées le 27-09, puis le critère `design_update` établi le 29-09. Ce qui suit est rangé par phases dans `SUIVI.md`.

Le chantier n'est plus dans la phase où l'on conçoit contre des hypothèses : il
est dans celle où chaque changement se justifie par un run antérieur, **ou par une preuve
rouge pour sa raison** avant d'être corrigée.

### Les trois premiers runs (août)

| | `3ed33e` | `ac451a` | `f0797e` |
|:--|--:|--:|--:|
| Délégations | 15 | 17 | **10** |
| Tours cumulés | — | 98 | **47** |
| Tokens cumulés | 4 170 000 | 2 248 389 | **802 051** |
| Coût Sonnet | — | ~1,55 $ | **~0,55 $** |
| worker / reviewer / scout | 8 / 7 / 0 | 5 / 7 / 5 | **5 / 4 / 1** |
| Livrable conforme aux données | **non** | oui | oui |

**`f0797e` est le premier run propre** : séquence `scout, worker, worker,
reviewer, worker, reviewer, worker, reviewer, worker, reviewer`, sans répétition
consécutive, cycle de revue `approved / needs_rework / needs_rework / approved`,
livrable correct et légèrement plus explicite que celui de Claude Code sur le
même bundle.

### Ce que chaque run a corrigé

**Après `3ed33e`** — la session persistante du worker relisait 24 fois un contenu
déjà présent à l'octet près, et 2,61 M de ses 3,32 M tokens étaient de
l'historique reporté. Le verdict du reviewer n'atteignait pas l'orchestrateur :
quatre revues `needs_rework` arrivaient en `[reviewer: ok, next=done]`. Et
`data/orders.csv` n'était nommé dans aucune des 15 tâches ni lu une seule fois
sur 104 lectures — le worker a déclaré un schéma à quatre colonnes contre un
fichier à cinq, tous les tests passaient, sept revues n'ont rien vu.

**Après `ac451a`** — les sept dernières délégations ne changeaient aucun fichier :
quatre revues consécutives, puis trois inventaires identiques. Personne n'avait à
décider que c'était fini. Et un scout a atteint son plafond de tours après
112 683 tokens sans rendre d'enveloppe.

**Après `f0797e`** — le reviewer recevait des chemins, donc aucune définition du
mot « changement » : il ne pouvait pas distinguer le neuf du préexistant, lisait
tout, et rejugeait tout.

### Inventaire

**19 skills** — 11 orientées relecture avec un `## Review delta`, 1 de mécanique
(`code-review`), 7 réservées à l'orchestrateur.

**5 agents** dans `subagent-only/agents/` :

| Rôle | Modèle | Session | Outils | `maxTurns` |
|:--|:--|:--|:--|--:|
| `worker` | `openai-codex/gpt-5.6-terra` (abonnement), `thinking: high`, repli sur `sol` | éphémère | read, grep, find, ls, bash, edit, write, submit | **30** |
| `integration-worker` | `openai-codex/gpt-5.6-terra`, `thinking: high`, repli sur `sol` — résout un conflit de merge entre une lane approuvée et la base d'intégration, n'implémente rien | éphémère | read, grep, find, ls, bash, edit, write, submit | 30 |
| `reviewer` | `anthropic/claude-sonnet-5` (API) | éphémère | **read, ls, submit** | **12** |
| `scout` | `deepseek/deepseek-flash` (depuis `83eb62a`), `thinking: low` | éphémère | read, grep, find, ls, submit — **sans `bash` depuis le 26 août** | 12 |
| `advisor` | `xai/grok-4.6`, `thinking: xhigh` — **en service depuis le 24 août** | éphémère | read, grep, find, ls, submit | 8 |

*Les nombres de cette table et le seuil d'inline du diff ont tous été
calibrés sur `csv-to-bq` — 360 lignes — et ont tous dû être relevés pour un
projet huit fois plus gros. Ce sont les seules valeurs de la configuration qui
portent une taille de projet.*

Trois familles de modèles, vérifiées par `pi-check-config`. **Aucun rôle n'est en
session persistante** : le régime a été coupé après `3ed33e`, et `spawn-args`
passe `--session-id` dans les deux cas — l'affinité de cache du fournisseur ne
dépend pas de la persistance d'historique.

**10 extensions locales** : `bash-guard`, `compaction-guard`, `pi-bq-cost-sentinel`, `pi-check-config`,
`pi-lint-gate`, `pi-project-brief`, `pi-secret-gate`, `pi-session-journal`, `subagent`,
`subagent-footer`. Deux paquets externes, **non épinglés** : `@tmustier/pi-raw-paste` (npm) et
`monotykamary/pi-deepseek-provider` (git). pi épinglé à **0.86.0** pour le pilote.
*[03-12] Depuis le lot R, les deux paquets externes sont épinglés en npm — `@tmustier/pi-raw-paste` 0.1.3 et
`pi-deepseek-provider` 3.0.4 — et vérifiés par `bin/verifier-paquets` ; l'ancienne installation Git du fournisseur est
conservée. La mention « non épinglés » ci-dessus décrit l'état antérieur au lot R.*

---

## 2. Ce qui reste

*La liste vit dans `SUIVI.md`, rangée par phases. Ici ne restent que les attentes de mesure
qui gouvernent une décision d'architecture.*

### Fait depuis la version précédente de ce registre

Les trois entrées « faisable maintenant » du 5 août sont closes : `pi-check-config`
est poussé dans sa version réécrite, `README.md` est réécrit — plus une seule
mention de `check-envelope`, `agent-io`, oracle ou planner —, et le dossier
`agents/` racine n'existe plus. `claude/strategic-forge/SKILL.md` est adapté :
ses seules mentions de `planner`, `oracle` et `inheritProjectContext` sont des
interdictions.

**`claude/` n'est pas chargé par pi.** Strategic Forge est une skill Claude.ai qui
tourne **en amont**, avant qu'une session pi ne commence, pour borner un gros
projet et produire le paquet figé. Le répertoire est ici pour être versionné avec
la configuration qu'il décrit, rien ne le découvre côté pi — les skills pi vivent
dans `skills/`. Conséquence à ne pas oublier : **une modification ici doit être
répercutée dans la skill installée sur Claude.ai**, sinon Forge continue de
générer des paquets qui décrivent une configuration périmée. C'est le seul fichier
du dépôt dont la copie qui s'exécute n'est pas celle qui est versionnée.
*Cas courant, vérifié le 27-09 :* le LOT 9 a réécrit `templates/pi/DESIGN.md` pour la
grammaire de `design_update` (`94eae75`) ; la copie installée sur Claude.ai, restée à l'ancien modèle, est à
remplacer —
`SUIVI.md`, *Hors phase*.

### En attente d'une mesure précise

| Quoi | Ce qui le débloque |
|:--|:--|
| **Le coût de contexte du worker** — mesure A | `09-worker` de `f0797e` : 205 699 tokens pour 3 858 de sortie, 26,8k de contexte moyen par tour contre 12k sur les deux workers précédents. Trois causes possibles — texte de tâche gonflé par les findings de la revue, sorties de `pi-lint-gate` qui restent en contexte, relectures dans la délégation — et **trois correctifs incompatibles**. *La commande d'analyse, que ce registre disait être dans `ANALYSE-f0797e`, n'a jamais été versionnée et est introuvable* ; elle est à réécrire sous `bin/`, et la mesure à faire sur le run 10 `a1c83f`. C'est la phase 0 de `SUIVI.md`. *[15-10, clôture de la phase 0 :] elle est achevée au niveau B ; le verdict est « attribution non établie » (§ 5), et la mesure s'est faite sur QD-EFF-a/b, pilote final et QD-P1b, non sur `a1c83f`.* Ne rien toucher au contexte avant |
| **Plafond de rounds de revue** | `f0797e` a fait quatre alternances worker/reviewer et s'est arrêté proprement. La défaillance que le plafond corrige n'a pas eu lieu ; l'ajouter maintenant serait du mécanisme sur une intuition |
| **Canal `needs_decision` pour le worker** | `pi-subagents` a `contact_supervisor`, bloquant, qui laisse le worker vivant pendant qu'il attend. Non transposable en `-p` ; l'équivalent atteignable est un champ d'enveloppe. Aucun run ne l'a encore rencontré |
| **Fiabilité du parallélisme sur un vrai projet** | Le pilote. Tout le reste — plafonds, admission, registres, reprise — est prouvé en L0 et dans les lots ; aucune suite ne dit qu'une exécution parallèle tient sur une tâche de production entière |

### ~~Le test Spark~~ — fait

Le « pipeline Spark de 2 978 lignes en onze modules » est Spark-C : dix runs, du premier
à 11,0 M tokens et huit plafonds au dixième sans aucun échec. Voir `SUIVI.md`. Le critère posé
ici tient toujours, et vaut pour le pilote : **la conformité du livrable décide, pas le coût.**
Un run moins cher qui livre un schéma inventé est une régression, pas une économie.

---

## 3. L'architecture, et pourquoi

**Profil courant depuis la phase 2 (22-10).** L’orchestrateur démarre en profil simple à chaque
`session_start`, sans hériter du profil de la session précédente. Le socle d’`AGENTS.md` reste commun ;
les fragments de délégation d’`AGENTS.md` et d’`APPEND_SYSTEM.md` sont réunis dans
`subagent-only/DELEGATION.md`, injecté en section nommée à chaque invite en profil sous-agents seulement.
`task` est enregistré mais désactivé en simple ; il n’est disponible qu’en sous-agents, sous ses gardes.
`/subagents` consulte ; `on` monte explicitement au repos et sous les préconditions adjugées ; `off`
descend au repos et refuse notamment un run non terminé ou illisible. Les gardes générales restent
chargées ; les gardes de run sont inertes en simple. Sur run non terminé ou illisible, le simple reste en
lecture seule ; l’avertissement dérive des observateurs communs, sans sondage propre. Les contrôles
sous-agents de `/check-config` restent bloquants et indépendants du profil, avec le contrôle de
`DELEGATION.md`. Cette composition concerne l’orchestrateur : les règles des enfants décrites ci-dessous
ne changent pas. Le coût de la bascule est non mesuré ; les limites et preuves restent celles de
`SUIVI.md`, « Phase 2 — clôture ». Cette précision ne lance aucune phase suivante.

### Trois invariants, dans l'ordre où ils s'appliquent

*Posés les 13 et 26 septembre. Ils gouvernent tout ce qui s'ajoute à cette configuration ;
chaque item de `SUIVI.md` les passe avant d'être écrit.*

**1. La configuration fonctionne à l'identique avec et sans le bundle Strategic Forge.**
Forge donne les grandes lignes, aide à préciser le projet et à le baliser ; il n'entre pas
dans le détail, et **il n'est la source unique d'aucune règle**. `INSTRUCTIONS.md`,
`ARCHITECTURE.md`, `DESIGN.md` et `CONVENTIONS.md` sont des artefacts de bundle : toute règle
qui n'existe que là disparaît en régime libre. Le plancher vit donc dans `~/.pi/agent/` —
`AGENTS.md` et les skills — et le bundle ne fait que **spécialiser ou déroger**. Précédent
mesuré : le bundle Spark-C a ajouté quatre dérogations à `CONVENTIONS.md` après six
défauts ; une dérogation suppose une règle antérieure.

*Et un enfant n'hérite de rien :* le worker ne voit jamais `AGENTS.md`.

```text
AGENTS.md            orchestrateur seulement — jamais injecté à un enfant
skills (authoring)   atteint le worker
skills (Review delta) atteint le reviewer
bundle               spécialise, déroge, borne — n'institue jamais
```

*Test :* retirer le bundle par la pensée. Si une règle disparaît, elle est au mauvais
endroit. Le bundle peut déplacer **quand** une question est répondue, jamais **si** elle est
posée.

**2. Ce qui est permanent est du code ; la prose ne porte que ce qui appelle un jugement.**
Critère : réussit ou échoue sans qu'un modèle ait son mot à dire. Une règle en prose, mesuré
ici, **est suivie une fois sur trois**.

```text
code        invariant et mécaniquement décidable → extension, garde, hook, runtime
prose armé  demande du jugement, infraction détectable → prose + déclencheur
prose       jugement irréductible → skill, moitié authoring ou Review delta
```

*Garde-fou :* ne jamais brancher une garde sur un champ que le modèle remplit lui-même. Un
contrôle de code se dérive du diff ou de l'arbre, pas d'une déclaration d'enveloppe.

**3. Ce qui est voulu s'active tout seul.** Pas d'option à cocher, pas de commande à se
rappeler pour le cas nominal ; une commande n'existe que pour **forcer** ou **consulter**.
C'est le deuxième invariant appliqué aux fonctionnalités : une option qu'il faut penser à
activer est une règle en prose. *Deux exceptions, à écrire comme telles :* un choix de
l'opérateur n'est pas un comportement (passer en sous-agents, lancer une campagne, pousser) ;
un mode qui multiplie le coût peut rester sur demande (`best-of-n`).

```text
où           hors bundle                          1er invariant
forme        code si permanent                    2e invariant
déclencheur  le runtime, jamais l'opérateur       3e invariant
             pour le cas nominal
```

### La parallélisation : des lanes isolées, un registre qui fait autorité

*Posée par le chantier `3c`, lots 1 à 9 et deux correctifs, du 11 au 26 septembre. Chaque
propriété ci-dessous est tenue par une preuve L0 et un mutant permanent.*

**Une lane par unité de travail.** Un writer travaille dans un worktree et une branche
propres à sa lane ; une lane porte une génération, et une unité n'a jamais deux lanes
ouvertes. Une seule admission sert le chemin simple et le lot. Le merge qui échoue sur un
conflit va à l'`integration-worker`, qui résout et n'implémente rien.

**Le registre durable fait autorité, pas la mémoire ni la réponse d'un appel.** Chaque run
tient sous `.pi-subagent-runs/` un registre de lanes et un registre d'intégrations en JSONL,
et un manifeste qui témoigne de leur existence. Tout ce qui décide — revue, violation,
risque, gel, merge — s'écrit d'abord dans le registre, puis se lit par la projection
autoritaire. Un risque se clé par `(run, unité, id)`, indépendamment de la génération.

**Inconnu n'est pas vide.** Avant toute consommation, la lecture établit un état C4 :
`KNOWN`, `EMPTY`, `UNKNOWN`, `LOST`, `MIGRATION_REQUIRED`, `RUN_WITHOUT_WITNESS`. Seuls les
deux premiers sont exploitables ; tout le reste refuse, **avant tout effet externe** — ni
séquence réservée, ni worktree, ni enfant, ni événement.

**La propriété du run est un bail.** Deux verrous, l'espace puis le run, toujours dans cet
ordre ; un vestige de transition se nomme au lieu de bloquer en silence. Perdre le bail
révoque toute la capacité en mémoire — une révocation n'est pas une libération.

**Une seule façon de finir.** Le setter général ne termine plus un run ; la fin est une
transition unique, publiée par lien puis retrait, reprise sans être réécrite. `completed`
est refusé tant que sept contrôles ne passent pas.

**Une seule chaîne d'intégration**, commune au merge ordinaire, à l'atterrissage et à la
reprise : `REVIEWED` sur l'arbre réellement montré → `FROZEN`, dont le commit est le seul
candidat au merge, revérifié juste avant → intégration git prouvée structurellement →
`MERGED` → phase Statut, où le runtime seul applique le `design_update` du plan gelé →
`INTEGRATED` final → nettoyage. La section critique couvre toute la transition ; les trois
fenêtres de crash se reprennent. Un échec du commit de Statut laisse `MERGED` et restaure
l'effet produit, rien de plus large.

### La couche d'adaptation de pi

*Posée par LOT-PI-ADAPT (clos le 13-10, niveau A, neutre sur pi 0.86.0).* Ce que la configuration
utilise de pi est isolé derrière `subagent-only/pi-adapt.ts`, vérifié par huit contrats C1–C8 contre le
SDK réel (`tests/pi-contrats/`), un registre des surfaces (`tests/pi-surface.json`) et son
reconnaisseur (`tests/l0-pi-surface.test.ts`), et des tests de neutralité (`tests/l0-pi-adapt.test.ts`).
Le registre est un inventaire des surfaces, pas une preuve exhaustive des événements, de
`ctx.compact`, des formats JSONL ni des usages hors adaptation (P3 non clos). Le niveau A ne qualifie
que pi 0.86.0 : la montée suit `docs/MONTEE-PI.md` et exige un plan adjugé. Les mécanismes à suivre en
dette sont au § 8.

### Un enfant n'hérite de rien

Chaque délégation lance un processus `pi` neuf : ni AGENTS.md, ni historique, ni
appels d'outils antérieurs, ni `APPEND_SYSTEM.md`.

**Une exception a existé, elle est retirée.** `.pi/BRIEF.md` était injecté en
`--append-system-prompt` au worker. L'audit du brief l'a retiré : `projectBrief` vaut `false`
par défaut, les deux rôles qui écrivent le déclarent explicitement, aucun enfant ne reçoit le
brief, et **l'orchestrateur en est le seul lecteur**. *La raison qui justifiait l'injection, conservée :* sans le brief, un worker à qui
AGENTS.md interdit de supposer une arborescence obéit en dépensant des tours à la découvrir,
et un tour coûte une relecture complète de contexte. Le scout trouve la structure en
cherchant ; le reviewer juge contre un barème, et les spécificités de projet appartiennent au
texte de tâche.

Le fork de `pi-subagents` valait **17 041 tokens, dont 2 frais** — presque tout en
lecture de cache. L'argument économique contre lui ne tenait donc pas ; ce qui le
condamne est le contrôle : du contexte parent non demandé, et un mode de
défaillance mesuré — le fork transmet le texte du parent mais pas ses appels
d'outils, d'où un reviewer accusant l'orchestrateur d'avoir fabriqué ses
délégations.

### Sémantique CLI, lue dans la source de pi 0.83.0

| Flag | Effet réel |
|:--|:--|
| `--tools` | Allowlist stricte sur les définitions built-in **et** extension |
| `-ns` / `-ne` | Coupent la découverte ; les chemins explicites survivent |
| `--skill <path>` | Injecte **nom + description + chemin**, jamais le corps — et seulement si `read` est présent |
| `--append-system-prompt` | Texte **ou** contenu de fichier : `existsSync` décide |
| `--session-id` | Combinable avec `--no-session` — affinité de cache sans historique |

### Un seul outil, `task`

190 tokens contre 5 468 pour les six de `pi-subagents`. Le rôle est un paramètre.
Seul le `summary` revient à l'orchestrateur ; l'enveloppe complète va dans
`.pi-subagent-runs/`.

**Ce qui traverse la frontière de l'outil, depuis `3ed33e`** : le `verdict`, le
nombre de findings et le nombre d'entrées hors périmètre, dans la ligne d'en-tête.
`status` répond à « la délégation est allée au bout » et vaut `ok` sur toute revue
qui a soumis, y compris une revue qui rejette. Ce sont deux questions
différentes ; la confusion a masqué quatre `needs_rework`.

### Le contrat de sortie est un outil, pas une consigne

`submit`, schéma TypeBox, `terminate: true`. **Mesuré** : sur dix runs reviewer de
`pi-subagents`, l'enveloppe apparaissait 5/5 quand le texte de tâche la nommait et
0/3 sinon. Une skill chargée n'impose jamais son format de sortie.

**Un champ requis dont le contenu n'est pas un produit naturel du rôle coûte plus
qu'il ne rapporte.** Mesuré sur `ac451a` : cinq revues sur sept ont échoué à leur
premier `submit`, sur `next` et `out_of_scope` — 203 098 tokens, 25 % du coût du
reviewer. Des quatre enveloppes qui n'ont émis `out_of_scope` qu'après rejet, deux
étaient vides et deux étaient des avertissements de périmètre. La seule entrée
substantielle du run venait d'un reviewer qui l'avait remplie spontanément.
`next` a été supprimé du schéma et dérivé du verdict ; `out_of_scope` est devenu
optionnel.

### Le reviewer juge un changement, donc il reçoit le changement

Depuis `f0797e`, l'extension ajoute le diff au texte de tâche du reviewer. Il est
construit depuis `changed_files` de l'enveloppe worker précédente, **pas depuis une
révision git** : les workers ne commitent jamais et un dépôt de bundle n'a qu'un
commit, donc `HEAD~1` échoue et le repli `git diff` renvoie tout depuis le bundle,
en grossissant à chaque livrable. Les fichiers non suivis sont diffés contre
`/dev/null` plutôt que passés par `git add -N`, qui muterait un index appartenant
au worker. Au-delà de 15 fichiers ou 32 kO, la tâche porte la liste et le reviewer
lit — seuil plus bas que les 50 kO d'oh-my-pi, parce que ce reviewer est plafonné
à six tours et le leur ne l'est pas.

*Depuis le LOT 6 (23 septembre), sous lanes :* le reviewer reçoit le delta git **entier**
depuis la dernière revue durable de la lane, et `REVIEWED` enregistre l'arbre réellement
montré — une écriture faite pendant la revue n'est plus comptée comme couverte.

Le diff est ce qui rend le critère « introduit par ce changement » applicable. Sans
frontière de patch, « préexistant » n'a pas de définition et le critère n'est pas
seulement absent : il est inapplicable.

### Les règles qui doivent tenir vivent dans le code

Trois fois, une règle écrite en prose dans `AGENTS.md` n'a pas tenu :

| Règle | Où elle était | Ce qu'elle est devenue |
|:--|:--|:--|
| « Nomme les fichiers dont le travail dépend » | `AGENTS.md` + description du paramètre `task` | Scan des fichiers de données non nommés, dans `spawn-args` |
| « La session s'arrête quand tous les items ont passé leur critère » | `INSTRUCTIONS.md` | Garde de boucle dans `index.ts`, refus avant `dispatch` |
| « Chercher est le travail du scout » | `AGENTS.md` | Trois règles contraires retirées du même fichier, plus un nudge déclenché sur preuve |

Le corollaire vaut aussi dans l'autre sens : une garde qui refuse et n'écrit rien
n'est pas mesurable. Les refus sont journalisés dans
`.pi-subagent-runs/<runId>-refusals.jsonl` — un fichier vide est une mesure, un
fichier absent est une supposition.

**Et la frontière, resserrée après le run `48acec`.** Le principe disait « ce qui
doit tenir inconditionnellement vit dans le code ». Une garde a été ajoutée puis
retirée un run plus tard parce qu'elle encodait comme invariant mécanique une
relation qui n'en est pas une : `severity(finding)` et `verdict(diff)` ne sont
pas la même variable. Un ensemble de LOW peut légitimement conduire à
`needs_rework` ; un MEDIUM certain peut être une remarque locale compatible avec
`approved`. La formulation juste est plus étroite :

> **Ce qui doit tenir indépendamment du jugement du rôle vit dans le code. Ce qui
> demande une appréciation d'ensemble reste au rôle.**

Bons candidats mécaniques : un reviewer ne juge pas son propre code, un scout
exige `find` + `scope`, pas de troisième revue identique, une enveloppe respecte
son schéma, un writer mort laisse son delta de fichiers. Le verdict, lui, est le
produit pour lequel on paie Sonnet.

### Le domaine appartient à la tâche

`task` prend un `skills` optionnel. Les définitions d'agent ne déclarent aucun
domaine par défaut : un défaut juste une fois sur trois est pire que pas de
défaut, et il inviterait l'orchestrateur à omettre le paramètre. `mechanism` reste
dans la définition — `code-review` est lié au rôle, pas à la tâche.

### Les skills sont découpées, pas dédoublées

Un marqueur unique `## Review delta`, dernière section. Le worker reçoit
l'authoring, le reviewer l'authoring plus le delta, l'advisor rien.

> **Une règle, un fichier. Une sévérité par surface où la règle peut être
> enfreinte.** Une sévérité dupliquée entre deux surfaces n'est pas un défaut ;
> une sévérité **contradictoire** en est un.

La garde du marqueur vit dans `pi-check-config`, pas dans le découpeur : y échouer
est gratuit, alors qu'à l'exécution ça abandonnait une délégation entière pour une
skill sans delta légitime.

---

## 4. Ce que les mesures ont corrigé

### Le corpus de 196 sessions ne mesurait rien

Entre 100 et 120 de ces sessions étaient du debug de configuration. Toutes les
fréquences qu'on en tirait — scout 3 fois, oracle 11 fois — décrivaient ce qui
avait été tapé en phase de test.

### La décomposition n'est pas additive

`2 023 − 959 = 1 064` tokens pour sept outils built-in, contre 679 annoncés.

> Un nombre obtenu par soustraction est un ordre de grandeur, pas une valeur.
> Seules les mesures directes se citent.

### Un coût nul supposé doit être vérifié

`ANTHROPIC_API_KEY` exportée globalement faisait basculer Claude Code en mode API,
abonnement ignoré.

> Le coût se lit sur la console du fournisseur, jamais sur l'`usage` rapporté par
> l'agent. Une délégation mesurée est sortie **4× au-dessus**.

### « Flash » est un nom de famille, pas une gamme de prix

Tarifs par modèle, plus par provider. **Et pas seulement le prix : le modèle de
cache.** DeepSeek écrit son préfixe gratuitement et le relit à ~1/60 de l'entrée ;
appliquer les multiplicateurs Anthropic (1,25 et 0,1) surfacturerait un scout d'un
facteur plusieurs. Les entrées de `RATES` acceptent des multiplicateurs
facultatifs. Le tarif DeepSeek encodé est **celui de pointe** : sa fenêtre couvre
08:00-12:00 heure de Paris, et une table qui annonce moins que la facture est pire
qu'une table qui annonce plus.

### La lecture ne coûte pas ce que `cacheRead` annonce

Erreur de diagnostic commise et corrigée sur `ac451a` : la lecture du projet
semblait coûter 0,13 $ sur 1,55 $. Mais `cacheWrite` **est** le coût d'entrée du
contenu dans le contexte — un fichier lu est écrit une fois en cache, puis relu à
chaque tour. La lecture coûtait 0,72 $, soit 46 %. Et 234 249 de `cacheWrite`
moins 76 819 de sortie réinjectée ≈ 157 000 tokens ingérés sur sept revues, soit
**sept fois le projet par revue**.

### Un plafond de tours ne met rien de côté : il perd tout

L'enfant est tué sans `submit`, l'enveloppe est `null`. Mesuré : un scout à
112 683 tokens pour une ligne d'échec. Les trois prompts demandent désormais de
conclure avant le plafond, et `dispatch` retient le dernier message de l'enfant
pour l'ajouter au résumé d'échec — un prompt est une demande, pas une garantie.

### Un rôle mal employé coûte plus qu'un rôle non appelé

Le scout des 112k tokens répondait à une demande d'*« inventaire final de
complétude »*. C'est un jugement, et son prompt dit « Report locations, not
opinions ». Le rôle a fonctionné ; l'affectation était fausse. Corollaire mesuré
sur `f0797e` : une guideline trop large — « is anything complete » au lieu de « is
what was just written complete » — a envoyé un scout inventorier un dépôt ne
contenant que le bundle.

### Ce que le chantier `3c` a appris — onze lots, cinq règles

*Chacune a coûté au moins une livraison refusée. Le détail source reste dans la Partie 1
de `SUIVI-en-attente.md`, boîte d'attente privée hors dépôt, désignée par [A] dans
`SUIVI.md`. Aucune archive correspondante n'est versionnée dans ce portage.*

**Un contrôle correct, placé après ce qu'il doit couvrir, ne couvre rien.** Le `catch` plus
bas que l'acquisition de propriété, la garde d'abandon après la branche terminale (LOT 1) ;
le pont qui retombe en mémoire sur un registre illisible (LOT 7) ; l'ancien gel lu dans le
registre brut, le second commit possible après `FROZEN` (LOT 8) ; la garde C4 posée après les
effets externes de délégation, un registre qui échappe à la garde (correctif C4). **Dix
occurrences en dix lots.** Le dernier plan en a fait une classe de falsification : remettre
le contrôle au mauvais endroit doit faire rougir une preuve.

> **Inconnu n'est pas vide.** Une absence, un état illisible, une version inconnue se
> refusent ; ils ne se traitent jamais comme le cas nominal.

**Une preuve doit être rouge pour SA raison.** Précondition impossible, refus obtenu pour
une cause étrangère, témoin absent, observation qui lève avant l'assertion : quinze
révisions de L0, toutes sur ce point. Et le symétrique : une preuve peut **verdir** pour une
raison étrangère quand une autre correction lui retire son chemin — la matrice preuves ×
corrections le voit, la suite non. Une falsification qui retire une entrée au lieu de la
garde mord par une autre porte et masque un câblage non couvert.

**Un instrument échoue en imprimant un résultat crédible.** La porte S4 a rendu trois fois
un vert creux ; une extraction a lu 27 preuves sur `PROPRIÉTÉ` là où il y en avait 45 ;
`|| true` change un échec en texte conforme. Une porte se juge sur son code de sortie **et**
sa sortie, et une contre-épreuve doit échouer pour la raison visée. *Et il dépend de la
machine qui le lance :* un tri sans locale fixée a donné deux empreintes pour les mêmes
diagnostics, VM et Mac (06-10). Toute liste comparée ou empreinte se calcule sous
`LC_ALL=C`, et une simulation se rejoue aussi en locale UTF-8.

**Seuls l'arbre et les compteurs installés font foi.** Un arbre soumis a différé de l'arbre
installé ; un relevé post-commit a été pris avant les commits. Le relevé se fait après, dans
un fichier, et se vérifie avant d'être envoyé.

**Un instrument qui vit hors du dépôt se perd.** La porte S4, la baseline `tsc --strict`, la
commande d'analyse de `f0797e` : trois fois. Ce qui prouve se versionne et se teste comme ce
qui est prouvé.

---

## 5. Décisions à ne pas rouvrir sans élément nouveau

| Décision | Raison |
|:--|:--|
| **`claude-bridge` retiré** | `src/index.ts:1249` passe le preset `claude_code` sans condition : ~26 000 tokens d'instructions d'un autre agent, dans un enfant dont le principe est de ne recevoir que ce qu'on lui passe |
| **Pas de `pi-anthropic-auth`** | Règle le problème à la racine mais utilise des jetons d'abonnement hors clients officiels. À 6 centimes la revue, l'API dispense de trancher |
| **Aucune session persistante** | Mesuré sur `3ed33e` : 24 relectures d'un contenu identique déjà en session, 79 % du coût worker en historique reporté. L'affinité de cache ne la justifie pas — `--session-id` est passé dans les deux régimes |
| **Le reviewer n'a ni `bash` ni `grep` ni `find`** | Il juge des fichiers, le scout les trouve, l'orchestrateur décide lesquels. `bash` serait un shell non gardé dans le rôle dont tout le contrat est de ne rien modifier — `reviewer.md` ne liste que `envelope`. oh-my-pi donne `bash` **et interdit explicitement** de s'en servir pour `git diff` |
| **Le reviewer n'édite pas** | Trois raisons : la sortie est le poste dominant ; `pi-check-config` interdit qu'une famille juge et exécute son propre travail, et un reviewer qui édite est un auteur ; le plancher de vérification (`pi-lint-gate`, `bash-guard`) est chez le worker, donc son code n'y passerait jamais |
| **Parallélisation des writers : rouverte, faite sous preuves** | *Raison d'origine :* les seuils d'oh-my-pi classent un projet sous 100 lignes ou ≤ 2 fichiers dans le bucket « 1 agent » ; le déclencheur n'est pas la taille du projet mais celle du diff. Écartée encore le 24 août sur le run 8 — quatre délégations disjointes, 10 % du temps mur, quatre mécanismes à réécrire. Rouverte en septembre sur un autre élément que la taille : l'isolation par lane et des registres durables, qui rendent la reprise et l'intégration prouvables. Faite en neuf lots et deux correctifs (§ 3). *Ce qui ne se rouvre pas :* le gain est le mur d'horloge, pas le coût — la parallélisation ne retire pas un token ; et le premier run parallèle réel reste à faire |
| **On ne retire pas `maxTurns` du worker** | `pi-subagents` l'interdit, sur une architecture où le worker peut escalader en cours de route. Ici, le plafond est compensé par la consigne de conclure et la récupération du dernier message ; le retirer rendrait le mode d'échec à 112k tokens sans filet |
| **Les deux skills d'architecture ne fusionnent pas** | Le fichier GCP implémente, il ne réénonce jamais |
| **Échelle ponytail coupée en deux** | Barreau 1 chez l'orchestrateur ; barreaux 2-6 dans `python-engineering`. Un worker à qui on donne ce barreau refuse du périmètre. **Revirement tranché le 13-09**, élément nouveau : bibliothèques pratiques plutôt que natives (`loguru`, `pendulum`), liste nommée + principe + confirmation, dans `python-engineering` seul pour que worker et reviewer jugent contre le même texte. Renverse le barreau 1 « bibliothèque standard d'abord » ; **pas encore appliqué** |
| **`bin/check-envelope` supprimé** | La validation se fait avant l'écriture, par pi, sur les arguments d'outil |
| **Pas de binaire OMP** | On part de pi et on prend outil par outil ce qui sert : six choses sur trente et une. OMP réalise en Rust ce que nous faisons en TypeScript appelant git — de la vitesse, pas de la garantie, pour le prix de ce que nous avons de plus rare : aucune étape d'installation |
| **`codebase-memory-mcp` : des morceaux, pas une reproduction** | Plus gros que tout le chantier `3c`. Et un graphe dans un `.md` n'est pas un graphe : un fichier se lit en entier, exactement le coût que le graphe existe pour éviter |
| **`AGENTS.md` n'est pas tronqué** | `project_doc_max_bytes` est un réglage de Codex CLI, pas de pi, qui concatène sans plafond. ~9 000 tokens chargés à chaque session, conservés à part par la compaction : coût connu et stable |
| **Pas d'advisor à chaque tour** | Cinq conditions cumulatives, deux invocations depuis le 24 août, et un reviewer déjà dur. L'advisor intervient quand les autres ne trouvent pas réponse à une question complexe |
| **Ordre test/code : une seule règle** | *Le test précède le code dès que le comportement attendu est connu ; sinon l'étape qui précède est la lecture de la source de vérité.* Le test écrit après épouse le code (`3ed33e`, schéma à quatre colonnes, tout vert) ; le pire défaut mesuré (`orders.csv` jamais lu) n'était rattrapable par aucun des deux paradigmes. Vit dans la moitié authoring des skills, pas dans `AGENTS.md` |
| **Worker et scout restent dans le cloud** | Bascule locale évaluée le 24-09 et abandonnée sur la performance et sur le coût. Seule condition de réouverture : un besoin de confidentialité |
| **Le reviewer reste sur Sonnet** | Deux portes mesurées contre des références connues (§ 6). Un juge moins cher qui ne conteste jamais rend le dispositif inutile |
| **Montée de pi directe vers la cible stable publiée** *(08-10)* | Remplace les paliers 0.87.0/0.99.0 du 06-10 : version exacte et identité complète épinglées, jamais `latest` ; paliers intermédiaires seulement en diagnostic autorisé. pi 1.0.1 retire `npm-shrinkwrap.json`, donc la seule version ne fixe pas l'installation. Aucune cible n'est choisie avant le plan de montée |
| **Une phase par lot** *(08-10)* | Remplace « trois items par lot par défaut » : plan adjugé (objectif, périmètre exact, qualification bornée, retour arrière) ; une phase trop large se découpe au plan, avant construction |
| **La phase 3 vient avant la phase 2** *(08-10)* | Exception explicite à l'ordre numérique : ses trois priorités (registres durables, instruments hors dépôt, garde du push) précèdent, sans plafond automatique de trois items |
| **Phase 0 : lecture directe, aucune origine par soustraction** *(15-10)* | Le solde d'un tour à l'autre (variation du contexte moins la sortie précédente) range dans une origine visible des éléments invisibles — sérialisation, schémas d'outils, raisonnement caché — et rend le résidu non indépendant : il s'annule par construction. Sont admis la lecture directe des textes observés, l'estimation caractères/4 indépendante des usages et un résidu signé, publié, jamais redistribué ; la résidence des textes reste une hypothèse non prouvée, affichée comme telle. Verdict « attribution non établie », tête du classement « premier poste estimé » : ni causalité ni correction de contexte n'en découlent, et aucun seuil n'est adopté faute de méthode validée pour borner l'erreur des catégories |
| **Corpus de la phase 0 : QD-EFF-a/b en principal** *(15-10)* | Remplace la cible `a1c83f`, dont l'inventaire n'a trouvé aucune pièce (absence bornée à cet inventaire). Deux runs donnent un écart observé a/b, pas une bande de bruit générale. Le pilote final et QD-P1b, distincts, servent à l'échelle et aux reprises ; pas d'agrégation entre candidats ; les résultats restent historiques, sans transfert à l'environnement technique actuel |
| **Python : aucun gel de version** *(15-10)* | Le Python stable courant de la machine est employé, résolu une fois puis invoqué explicitement ; son chemin et sa version sont relevés dans l'environnement réel de l'invocation, sans `PATH` imposé qui masquerait l'installation habituelle. Une version différente n'est pas un écart ; une sortie canonique différente l'est. Aucun repli automatique vers une ancienne version. *Relevés d'exécution du 15-10 :* Python 3.15.0 à l'établissement, Python 3.13.16 pour le rapport r5 produit en bac — des relevés, non un gel, une cible ni un minimum |
| **Phase 0 : achevée au niveau B, attribution non établie** *(15-10)* | Résultat prévu par le cadre reçu, non un échec à réparer pour obtenir une dominance. Les premiers postes sont des classements descriptifs estimés (caractères/4 non calibré, résidence non prouvée, résidu signé non redistribué, variantes avec et sans thinking) : aucune origine dominante ni cause n'est établie, aucun montant, aucune agrégation entre candidats ; le rapport de référence est celui de r5 (`69228b2b…`), historique et daté, sur les corpus déclarés. La publication de l'instrument ne transforme pas la mesure en qualification technique, gel ou référence sur `b1a99caa…` ; le résultat non établi n'autorise ni optimisation des phases 5 ou 6, ni nouveau QD. Les passages remplacés de la construction restent historiques et ne sont pas attribués au candidat final |
| **Prochaine phase : la phase 3, avant la phase 2, sur plan préalable à adjuger** *(15-10)* | Ses trois priorités (registres durables, instruments hors dépôt, garde du push) sont maintenues ; les autres dettes à inclure ou à laisser au backlog sont nommées dans le plan, sans plafond automatique de trois items. Le plan borne périmètre, conditions d'entrée, qualification et retour arrière ; aucune construction, activation, modification de production ni exécution avant son adjudication. maxParallel reste en phase 8, la montée de pi en phase 9b |
| **Conservations du bac précédent : devenues matériellement inaccessibles, non levées** *(15-10)* | L'inaccessibilité ne prouve pas la destruction ; aucune suppression n'est autorisée ou constatée ; aucune levée générale des conservations. Aucun acte ni résultat ne dépend d'une pièce présente seulement dans l'ancien bac |
| **Phase 3 : achevée au niveau A, périmètre P1, P2, P3, D1, D2** *(16-10)* | Chaîne C0–C5 établie puis publiée, deux actes conformes, vérification native réelle sur le Mac avant toute pose. **Ce n'est pas la fermeture des dettes historiques** : backlog B1 à B10, TOKEN_SOURCES, O2-1 et les limites adjugées à la livraison (§ 8) demeurent. Aucune qualification générale de pi, montée ni QD n'en est déduite ; `b1a99caa…` reste l'identité qualifiée historique, la phase 0 reste close au niveau B |
| **Registres durables : protection sur place, par un dépôt imbriqué** *(15-10)* | Choix cohérent avec la protection documentée de Git contre un nettoyage à simple force ; ne couvre ni double force, ni suppression explicite, ni retrait du marqueur. Aucun déplacement hors dépôt ni migration ouverte ; les runs anciens ne sont protégés qu'après leur passage par la nouvelle préparation |
| **Push : autorisation exacte à usage unique, consommée avant acceptation** *(15-10, 16-10)* | Un triplet source/référence/ancienne tête peut convenir à plusieurs dépôts ou destinations : l'autorisation est liée aussi au dépôt local et à la destination. La consommation exclusive précède l'acceptation, et une autorisation consommée ne se recrée pas. Garde contre l'erreur ordinaire, non contre un opérateur décidé ni contre un acteur modifiant l'espace personnel : une règle d'exploitation, non une garantie générale |
| **Instruments : copies à l'octet, S4 inchangée, O2-1 ouverte** *(15-10)* | L'identité est l'empreinte exacte, même si un commentaire historique nomme autrement la révision. S4 ne couvre ni `pre-push` ni les copies sous `instruments/` : la couverture complémentaire est la garde d'intégrité, la revue et leurs épreuves. Les versements ne requalifient pas les contrats de pi et ne lèvent pas O2-1 |
| **C2.1 : vérification ciblée, non la campagne `--qualifier` historique** *(15-10)* | La garde de la campagne historique exige un ancien commit et un ancien arbre : son refus serait prévisible sur le candidat. Ne pas modifier ses constantes, ne pas la désarmer, ne pas attribuer une campagne d'un ancien objet au candidat courant. Le pilote de phase 3 (hors dépôt, garde propre) ne requalifie pas LOT-PI-ADAPT et ne ferme pas O2-1 ; l'exclusion de M1–M7 reste déclarée |
| **Prochaine phase : la phase 2, plan préalable à soumettre, construction non autorisée** *(16-10)* | Ordre du 08-10 : la phase 3, qui précédait la phase 2 par exception, est achevée. La ligne du 15-10 sur la phase 3 est conservée comme historique. maxParallel reste en phase 8, la montée de pi en phase 9b |
| **Phase 2 : techniquement close, dans le périmètre du plan v3.11** *(22-10)* | Chaîne C1–C4 établie (acte 1 : vérification native réelle V1–V6 sur le Mac, quatre commits, aucun push) puis publiée (acte 2 : un push, une consommation), deux actes conformes ; décision `c6f4056f…`. **Ce n'est pas la fermeture des dettes ni des limites reçues** : exclusions E-T5 et E-B, « génération seule », H16, post-signalement terminal, écritures héritées de `dispatch`, O2-1, coût de la bascule (phase 6), O-P2-1 (phase 7) et le reste du § 8 demeurent ; aucun niveau n'est nommé pour cette phase. Remplace la ligne du 16-10 « Prochaine phase : la phase 2, plan préalable à soumettre », conservée comme historique. Aucune qualification générale de pi, montée ni QD n'en est déduite ; `b1a99caa…` reste l'identité qualifiée historique |
| **D1′ : exception limitée de l'instrument externe, non du juge commité** *(22-10)* | Autorité : le § 2 de l'adjudication du 13-10, distinct de l'ancienne règle D1 qui imposait un ordre. Exception bornée aux résolutions Node réussies de fichiers `.ts` sous `candidat/subagent-only/`, chaque fichier étant évalué par le jiti contrôlé dans le même fil, sans chargement Node de la cible et sans ordre relatif imposé. Elle qualifie l'instrument externe (juge dérivé, pilote corrigé, verrou Node v26.12.0 du profil Mac), le candidat restant inchangé ; **elle n'est ni le juge commité, ni le corpus, ni une qualification générale de pi (O2-1 entière)**. Nées d'un arrêt réel : le pilote R n'avait été qualifié que sous Node 22.22.0, et le Mac exécute Node v26.12.0 |
| **Profil simple par défaut ; bascule à chaud adoptée sans mesure** *(22-10)* | Le simple est posé à chaque `session_start`, non hérité ; `/subagents on` monte, `off` descend, tout autre argument est un refus d'usage ; descente refusée sur run non terminé ou illisible ; montée refusée avant tout effet sur état durable ou `DELEGATION.md` illisible (dérogation explicite au « toujours autorisée » du 13-09) ; `task` enregistré mais désactivé en simple. Le choix C1 (mécanismes structurés de pi 0.86.0) **ne garantit pas la conservation du cache** et son coût n'est pas mesuré : le chiffrage est reporté en phase 6 et ne devient pas une économie. **O-P2-1** (le brief force le prompt) reste en phase 7 ; la phase 2 n'a traité que la composition sans perte, sans modifier `pi-project-brief`. Les contrôles bloquants de `/check-config` sont indépendants du profil, avec un contrôle bloquant de `DELEGATION.md` (révision du compromis du 13-09) |
| **Autorisations de push : trois consommations historiques, aucune disponible** *(22-10)* | Consommées une fois chacune, conservées sous leurs noms et à leurs empreintes (`6563304e…`, `12b229f4…`, `1d3c641d…`) ; la troisième, créée exclusivement par la recette de l'acte 2, est celle du push de C4. Aucune suppression, remise à disposition ni recréation n'est autorisée ; l'inventaire porte sur `~/.pi/.allow-push*`, non sur tout `~/.pi`. Règle d'exploitation inchangée : exacte, à usage unique, créée par l'opérateur ou sa recette, jamais par un agent |
| **Reprise de pi 0.86.0 : autorisée, non constatée** *(22-10)* | La décision autorise Mo à reprendre l'usage ordinaire, quatre crochets actifs ; Sol ne lance pas pi et ne constate rien. « Reprise autorisée » n'est pas « reprise constatée » : une reprise observée serait datée à part. La reprise ne crée aucune autorisation de push et n'ouvre aucun changement de configuration ni d'outillage |
| **Prochaine phase : aucune n'est ouverte** *(22-10)* | L'ordre du 08-10 reste inchangé ; la phase 4 garde sa condition d'entrée (décision sur `.agents/memory/`). Aucun prototype, essai de phase suivante, mesure QD ni montée de pi n'est autorisé par ce portage. maxParallel reste en phase 8, la montée de pi en phase 9b |
| **Migration du chantier vers le nouveau Mac : close dans le périmètre comparé** *(28-11)* | Décision M5 (manifeste `858bd2b0…`). État restauré reçu conforme à la référence (HEAD `b2487660…`, configuration `42e28a8d…`, quatre crochets, quatre consommations, aucune autorisation disponible). Différences d'outillage (Git 2.56.1, Node v26.13.1, Python 3.15.2, macOS 27.2) reçues pour l'usage ordinaire seulement ; Node v26.13.1 hors de la qualification du profil Mac d'octobre. Restauration, instantané `2026-10-23-101712` et provenance des décisions postérieures au relevé final : déclarations ou réserves. Time Machine non vérifié ; cause de la mtime de `~/.pi/agent` non vérifiée. Ne qualifie aucune version et ne ferme aucune dette |
| **Reprise de pi 0.86.0 sur le nouveau Mac : autorisée, non constatée** *(28-11)* | Quatre crochets actifs. « Reprise autorisée » n'est pas « reprise constatée » : une reprise observée serait datée à part. N'ouvre ni changement de configuration, ni installation, ni montée de pi, ni application des choix de modèles. Le diagnostic isolé de pi 1.7.0 peut suivre M5 (P2) |
| **Autorisations de push : quatre consommations historiques, aucune disponible** *(28-11)* | Remplace la ligne du 22-10 (« trois consommations »), conservée comme historique : la quatrième (`fe2921ee…`) est celle de la publication de DOCP2. Mêmes règles : aucune suppression, remise à disposition ni recréation ; exacte, à usage unique, créée par l'opérateur ou sa recette, jamais par un agent. Les quatre sont les conservations d'entrée d'une éventuelle recette documentaire |
| **Recettes d'actes futurs : à adapter au profil qu'elles utiliseront** *(28-11)* | Les épingles des recettes historiques (Git 2.56.0, Node v26.12.0) gardent leur domaine de validité ; l'outillage présent (Git 2.56.1, Node v26.13.1) n'est pas qualifié par M5. Avant tout acte qui en dépend, l'épingle Git et le verrou Node du profil réellement utilisé sont présentés et prouvés, puis adjugés par Sol dans le dossier d'acte |
| **Lot de solidification : retenu après la reprise et avant la phase 4** *(28-11)* | Principe adjugé (`c7a51aab…`, P1), plan à soumettre : diagnostic de pi 1.7.0 en bac d'abord, puis contrats manquants, réduction ciblée des surfaces fragiles, gardes appuyées sur Git et le système ; extraction d'`index.ts` optionnelle. Le lot n'est pas une phase numérotée ; l'ordre du 08-10 est inchangé ; la phase 4 garde sa condition d'entrée ; le calendrier de 9b et 10 est réservé au retour du diagnostic |
| **Composition des modèles : candidats à éprouver, configuration inchangée** *(28-11)* | Trois éditeurs distincts pour worker, reviewer et advisor sur toute combinaison activable, un repli qualifié par rôle ; Sonnet reste le reviewer principal. Les candidats et leurs accès sont éprouvés avant toute activation, sur adjudication ; les données client exigent les conditions du trajet réellement utilisé. Détail : § 10 |
| **Charte de simplification générale** *(03-12)* | Remplace les anciennes règles générales de fonctionnement (manifeste `1e6ba9d4…`) : autonomie en bac dans le périmètre du lot, livraison groupée, une adjudication consolidée (y compris pour la recette sur le Mac réel), opérations engageantes soumises à adjudication et autorisation explicite (push : autorisation exacte à usage unique), validation par Opus puis contrôle indépendant de Sol puis tests finaux de Mo, nettoyage par l'annexe B. Annexe A : règles techniques maintenues. Les décisions techniques et historiques acquises gardent leur portée |
| **Une phase entière par lot** *(règles du soir du 03-12, rapportées par Mo le 04-12)* | Mode de travail validé par Mo, distinct de la charte : un plan, une construction autonome en bac, une livraison, une adjudication, une recette Mac regroupant tests, commit et push, une mise à jour du suivi en fin de phase. Il regroupe les gestes sans supprimer les adjudications ni autorisations propres aux opérations engageantes, que la charte maintient (art. 4, 5, 11). Nouvelle conversation seulement quand la conversation devient trop lourde ; nettoyage obligatoire avant chaque ouverture et chaque mise à jour du suivi |
| **Sources de référence du suivi ; le Projet claude.ai est une copie de lecture** *(03-12)* | `SUIVI.md` et `CHANTIER.md` publiés et la dernière boîte locale reçue font foi (décision `427a5994…`, charte art. 10). Actualisation du Projet facultative, par geste manuel de Mo (CHANTIER, SUIVI, boîte à la racine), relue et comparée à l'octet par Sonnet. L'essai d'écriture par Sonnet est arrêté avant écriture : l'outil exige la lecture intégrale du fichier dans la session, aucun moyen de remplacement exact n'est établi. Réalignement fait le 03-12, constat `f01aee30…` |
| **Autorisations de push : sept consommations historiques, aucune disponible** *(03-12)* | Remplace pour l'état courant la ligne du 28-11 (« quatre consommations »), conservée comme historique : s'ajoutent celle de la publication de C (`25d20208…`), celle de R (`fec35125…`) et celle du portage documentaire (`dba12cec…`). Mêmes règles : aucune suppression, remise à disposition ni recréation ; exacte, à usage unique, créée par l'opérateur ou sa recette, jamais par un agent. La prochaine recette de publication vérifie les sept historiques, leurs empreintes et le nombre exact de consommations (sept avant, huit après) |
| **Lot G clos ; garde système rattachée à la phase 8** *(04-12)* | Adjudication finale `7d0fafff…`, plan v4 `3e3bc62d…`. G1 conforme (`172a0d7c…`) : activation attestée dans le dépôt de configuration, portée système et globale vide, aucun dépôt de projet désigné ni qualifié ; sonde Seatbelt limitée à son dépôt de test (trois refus), profil complet et pi sous confinement à éprouver en phase 8. G2 (`860bb5a2…`) : faisabilité étudiée ; verdicts Linux et surcoût d'environ 3,7 ms par lancement = preuves de bac, lues sans rejeu ; garde rattachée à la phase 8 avec les lanes éphémères, aucun code dans G, aucune injection de crochets. G3 hors lot, R1 sans code, R3 réservé. Le lot de solidification est clos dans son périmètre décidé |
| **Exposition transitoire des dépôts de projet : dette acceptée jusqu'à la phase 8** *(04-12)* | D'après les portées relevées, un commit d'enfant dans un dépôt de projet ne serait arrêté que par `role-guard`, lexical ; déduit, non observé (aucun dépôt de projet n'a été désigné ni qualifié par G1). Dette connue et déclarée, sans généralisation aux configurations locales non relevées ; à reprendre au plan de la phase 8 |
| **Phase 4 close : mémoire portable, écriture seulement** *(04-12)* | Décision `3d571618…` (manifeste `75d9003b…`) sur le retour réel (`07b7a0ce…`). Brouillon hors de l'arbre ; `.agents/memory/` versionné dans les dépôts de projet (décision de Mo) ; **aucun commit déclenché par le runtime** : seul un commit dédié, dont Mo examine le contenu et autorise l'exécution, publie ; écrivain désactivé par défaut ; `LEARNINGS` manuel après initialisation ; porte d'intégration (`dirtyRoot`) inchangée. `/brief` : 3 000 octets et 40 lignes sur le bloc injecté, `.forge/` exclu. **Aucun lecteur de `HANDOFF` ni de `DECISIONS`** : lecteur et décision sur une vue dérivée ou une fusion avec `BRIEF` en phase 7, après deux relectures de `HANDOFF` par Mo |
| **Skills et rôles : source canonique sous `.agents/`** *(04-12)* | `skills/` devient `.agents/skills/` et `subagent-only/agents/` devient `.agents/agents/` (par `git mv`, historique gardé). Sorties désignées générées par `bin/generer-harnais`, déterministe : `.claude/skills` (liens), `.claude/agents`, `.codex/agents`, `.opencode/agents` ; aucune écriture dans `~/.claude`, `~/.codex` ni `~/.agents`. Les mentions de `skills/` et de `subagent-only/agents/` plus haut dans ce fichier décrivent l'état antérieur à la phase 4 |
| **Autorisations de push : huit consommations, aucune disponible** *(04-12)* | Remplace pour l'état courant la ligne du 03-12 (« sept consommations »), conservée comme historique : s'ajoute celle de la publication de la phase 4 (`7f89e720…`, mode 600, lien unique, répertoire 700). Mêmes règles : aucune suppression, remise à disposition ni recréation ; exacte, à usage unique, créée par l'opérateur ou sa recette, jamais par un agent. Le contrôle automatisé des historiques est fait (7 avant, 8 après) ; **reconduit : huit historiques, 8 avant et 9 après** |
| **Témoin préexistant du harnais : hors lot** *(Q2, 04-12)* | Vérificateurs 135/136, témoin normalisé `937250cf…` recalculé sur la base ; n'est pas une régression de la phase 4 et n'est pas une dette fermée. À instruire à part |

---

## 6. Ce qui est planifié, et sa condition d'entrée

### Reviewer et advisor — tranché par la mesure, contre le plan

**Le reviewer reste sur Sonnet 5, medium.** Deux portes franchies sur `anime-etl`, fichiers
aux défauts vérifiés à la main, même prompt et même plafond des deux côtés :

- **Gemini 3.7 Flash** retrouve `config.py` et `load.py`, rend `approved` avec zéro finding
  sur une double boucle quadratique réelle, et atteint son plafond de douze tours sans rendre
  d'enveloppe quand on le repasse en `high`. 71 % moins cher, et il ne voit pas.
- **DeepSeek V4 Pro** fait jeu égal fichier par fichier — quatre sur cinq chacun, zéro faux
  positif des deux côtés sur le témoin — puis s'effondre à l'échelle : **un finding sur onze
  revues** sur Spark-C, contre quatorze sur dix-sept pour Sonnet, même bundle.

**Qwen n'a jamais été atteint** : trois clés, trois régions, un 403 `AccessDenied.Unpurchased`
qui n'a pas bougé. Piste abandonnée, pas réfutée.

**L'advisor n'ira pas sur Sonnet.** Écrit, **en service depuis le 24 août**, sur `grok-4.6` — un
quatrième laboratoire, indépendant du worker et du reviewer, sur le seul rôle sans barème.
DeepSeek est écarté d'office : ne jamais contester est exactement le mode de défaillance qui
rend un arbitre inutile.

### Le plan initial, pour mémoire

*Clos : Qwen n'a jamais été atteint, le reviewer est resté sur Sonnet, l'advisor est en
service. Gardé pour la raison de chaque porte.*

**Le principe, repris d'oh-my-pi** : le meilleur modèle va où l'erreur coûte le
plus cher, pas où il tourne le plus souvent. Le reviewer applique un barème écrit
— la table de sévérité de la skill de domaine —, ce qui borne l'espace de son
jugement. L'advisor tranche des forks irréversibles **sans barème**. Les deux ne
demandent pas la même chose au modèle.

**L'économie visée.** Qwen 3.8 Max : 2 $ / 6 $ le million, contexte 1M, sorti le
3 août 2026, 6ᵉ sur 218 chez BenchLM avec le rang 1 en raisonnement. Contre Sonnet
5 à 2 $ / 10 $ : même prix en entrée, **40 % moins cher en sortie** — et la sortie
est le poste dominant du reviewer, mesuré à 0,77 $ sur ~1,55 $ pendant `ac451a`.

**Séquence arrêtée, avec sa porte de sortie à chaque étape.** Chaque étape existe
pour ne pas confondre deux causes, et chacune peut arrêter la suivante :

1. **`csv-to-bq` avec la configuration courante**, comparé à `f0797e` — 10
   délégations, 47 tours, 802 051 tokens, revues à 2/2/5/2. Trois changements y
   arrivent ensemble : le diff, les six critères d'admission, la clause
   cross-boundary. Les deux derniers doivent faire *baisser* le nombre de
   findings ; le premier doit faire baisser les tours. **Porte** : si le livrable
   cesse d'être conforme, on s'arrête là.
2. **Le pipeline Spark, sur pi et sur Claude Code**, mêmes bundles. Ce n'est plus
   une mesure de coût, c'est une mesure de niveau : est-ce que cette chaîne tient
   sur 2 978 lignes en onze modules. **Porte** : si pi n'est pas à la hauteur de
   Claude Code sur le même bundle, le problème n'est pas le modèle du reviewer et
   changer de juge ne le réglera pas.
3. **Qwen 3.8 Max sur les cinq fichiers d'`anime-etl` dont les verdicts sont
   connus.** Seule mesure de la séquence qui compare un jugement à une référence
   plutôt qu'à une autre exécution. Réserve à lever : à ce jour, seules des
   comparaisons publiées par le constructeur. **Porte** : un verdict qui diverge
   d'une référence connue arrête tout.
4. **Qwen sur le reviewer et `advisor` sur Sonnet 5, ensemble.** Les deux
   changements sont posés dans le même commit parce qu'ils sont un seul
   arbitrage : le meilleur modèle va où l'erreur coûte le plus cher.
5. **Le run Spark rejoué**, comparé au Spark de l'étape 2.

**Ce que l'étape 4 rend ambigu, et comment le lever.** Ajouter un rôle n'est pas
neutre même s'il n'est jamais appelé : `advisor.md` entre dans l'énumération du
paramètre `agent` et dans `agentMenu`, donc l'orchestrateur a une option de plus à
chaque routage. Deux vérifications suffisent à séparer les deux causes sur le run
de l'étape 5 :

```bash
ls .pi-subagent-runs/*advisor*.json 2>/dev/null | wc -l   # 0 → la comparaison est propre
```

et le contexte de départ de l'orchestrateur, qui doit monter du coût du nouveau
menu et de rien d'autre. Si un advisor a bien tourné, la comparaison porte sur
deux changements et il faut le dire plutôt que l'attribuer au reviewer.

**Ce qu'il faut vérifier avant l'étape 3**, et qui n'est pas acquis : que pi expose
un provider Qwen, et quel est son modèle de cache. L'entrée `RATES` naïve a déjà
coûté une correction sur DeepSeek — `cacheWrite` gratuit contre 1,25× l'entrée.

**Ce qui invaliderait le plan** : une baisse du nombre de findings à
`confidence: certain` aux étapes 3 ou 5. La sortie moins chère ne rachète pas un
portail de qualité plus faible.

### L'advisor — ce qui existe déjà et ce qui manquera le jour J

*Fait le 24 août : l'advisor est en service, `AGENTS.md` le place sur la seule route
d'escalade du régime libre. Gardé pour la raison des trois changements.*

L'infrastructure est prête : créer `subagent-only/agents/advisor.md` suffit à le
faire apparaître dans l'énumération du paramètre `agent`, `loadAgents` lisant le
répertoire et `agentMenu` construisant le menu depuis les descriptions. Aucun
changement de code. `envelope.ts` porte déjà `payloads.advisor` — `concerns[]
{level, what, why}` plus `recommendation` — et `slicer.ts` a
`MODE_BY_ROLE.advisor = "none"`.

Trois choses devront changer le même jour, sinon le menu proposera un rôle que la
documentation interdit :

- `AGENTS.md` — la ligne « designed but not written. Do not invoke it » devient une
  ligne dans la table de décision ;
- `AGENTS.md` — « There is no advisor role today: a fork with a high cost of being
  wrong goes straight to the operator » ;
- `dispatch.ts` / `deriveNext()` — un rôle sans `verdict` renvoie `done`. Un avis
  d'advisor n'est jamais `done` : sa sortie est une entrée de décision, donc
  `orchestrator`. Une branche à ajouter **à ce moment-là**, pas maintenant : une
  branche pour un rôle inexistant est l'abstraction « au cas où » qu'`AGENTS.md`
  interdit.

Le littéral `"advisor"` a déjà quitté l'union `Next` : il proposait une
destination non lançable. Quand l'advisor existera, la destination sera calculée,
pas choisie.

### Emprunts encore ouverts aux implémentations de référence

Lus intégralement : `pi-subagents@0.39.0` (`agents/` + `prompts/`) et
`can1357/oh-my-pi`. Ce qui reste à emprunter, par ordre d'utilité :

| Quoi | D'où | Condition |
|:--|:--|:--|
| **Plafond de rounds de revue** | `review-loop.md` — trois par défaut | Une alternance worker/reviewer qui ne converge pas. `f0797e` en a fait quatre et s'est arrêté seul |
| **Canal `needs_decision`** | `contact_supervisor` | Un worker bloqué par une décision non approuvée. Aucun run ne l'a rencontré |
| **`spawns: scout` au reviewer** | oh-my-pi | Contrepoids possible au retrait de `grep`. À n'envisager que si le diff ne suffit pas sur Spark — il déplacerait le contrôle de boucle hors du parent |

Déjà repris : la définition du round (« only when it made material changes »,
devenue le critère de changement matériel de la garde), les six critères
d'admission, la clause `<cross-boundary>`, le dosage `quick/medium/thorough` du
scout, l'obligation d'une seconde stratégie de recherche, les quatre conditions
d'arrêt et la synthèse écrite par l'orchestrateur.

Non repris volontairement : l'écriture d'un `context.md` par le scout — un canal
de plus, non validé, contraire au principe du contrat de sortie unique.

---

## 7. Manques identifiés, non urgents

**Backfill / reprocessing** et **évolution de schéma** — deux opérations
irréversibles, exactement le déclencheur d'advisor, et aucune skill ne les décrit.
À écrire quand l'advisor entre en service : chaque skill coûte ~145 tokens de
description dans chaque session.

**Pas de chemin de retour.** Les skills encodent ce qu'on savait avant, les prompts
déclenchent une tâche, rien n'encode ce que le système a appris. Huit revues
produites sur `anime-etl` n'ont jamais été relues. Le registre de findings — suivre
un finding de sa levée à sa clôture — reste non écrit, parce que sa forme dépend
d'une décision non prise : est-ce que l'orchestrateur *doit* clore un finding avant
de passer au livrable suivant, ou est-ce qu'un registre consultable suffit ? La
première réponse est un mécanisme contraignant, la seconde un fichier.
*Placé le 26-09 en phase 5 de `SUIVI.md`, avant le banc :* sans lui, un banc compte des
findings sans pouvoir en juger la justesse.

**Rien ne relie une revue à la tâche qu'elle juge.** L'artefact ne porte pas de
`parentArtifact`, ni la liste des skills injectées — seulement `injectedTokens`.
Deux champs, et le registre de findings devient possible.

**Lectures, pas installations** : `mishanefedov/skill-issue`,
`anthony-chaudhary/dos-kernel`, `vaquarkhan/data-engineering-agent-skills`.

---

**Risque de classification accepté.** Le régime est détecté par la présence des quatre
fichiers du bundle à la racine. C'est bien plus fort que les deux exigés auparavant — un
dépôt ordinaire portant `ARCHITECTURE.md` et `INSTRUCTIONS.md` n'est plus classé bundle —
mais quatre noms de fichiers restent une **heuristique de provenance** : rien n'empêche un
dépôt tiers de les porter tous les quatre sans qu'aucun vienne d'une session Forge validée.
La détection se dit structurelle et ne l'est pas tout à fait. Le seul correctif sans faux
positif serait un marqueur produit par Forge lui-même ; ne pas le choisir avant d'avoir
regardé ce que Forge peut émettre naturellement. En attendant, vérifier avant chaque
benchmark que le dépôt de test ne porte pas les quatre noms par hasard.

**Le reviewer reste sur Sonnet 5, et c'est mesuré.** Gemini 3.7 Flash coûte 71 % de moins et
retrouve deux défauts sur trois, dont celui de `load.py` que ni `flake8` ni `mypy` ne voient.
Il manque entièrement la double boucle de `transform.py` en `medium`, et en `high` il atteint
son plafond de douze tours sans rendre d'enveloppe. Un portail de qualité qui laisse passer un
défaut quadratique ne s'évalue pas au prix du tour.

Ce que la porte a aussi produit, et qui vaut au-delà du choix de modèle : le verdict de Sonnet
n'est pas stable sur une entrée identique — `blocked` puis `needs_rework` sur le même fichier
avec le même finding `HIGH certain`. La référence contre laquelle on mesure un juge est donc
elle-même bruitée, ce qui plaide pour comparer des **localisations trouvées** plutôt que des
verdicts.

## 8. Dette

**`evidence/2026-08-03_submit-validation.jsonl`** reste dans l'historique Git avec
cinq occurrences d'`anime_password`. Purge = réécriture d'historique, à froid. La
clé API concernée a été révoquée.

**Le contexte de l'orchestrateur n'est pas auto-portant.** Ses tours, son contexte
et sa ligne de routage n'existent que si `--session-dir` a été passé. Les refus de
la garde sont désormais journalisés, mais le reste appartient à la session — c'est
un défaut par défaut dans le lanceur de test, pas un changement de code.

**Des instruments de preuve vivent hors du dépôt** — la porte S4 v7 et la baseline
`tsc --strict` sont reconstruites depuis le répertoire d'audit local. Tant qu'ils n'y sont
pas, une preuve dépend d'un script joint et non d'un fichier relu. Suivi en phase 3 de
`SUIVI.md`.

*Précisé le 16-10 (clôture de la phase 3).* Le script S4 (`06de488f…`), son verrou d'outillage et les dix-huit
fichiers de l'instrument externe de qualification Mac r4 sont versés au dépôt sous `instruments/`, en copies à
l'octet protégées par une garde d'intégrité (C5 `186aac98…`). **Restent ouverts :** la baseline `tsc --strict`
et les références S4, non versées d'après les pièces reçues ; **O2-1** (instruments interne et externe distincts
; aucune requalification) ; S4 vert limité à sa projection, qui ne couvre ni `pre-push` ni ces copies.

**Le push n'est pas gardé en machine.** Le commit l'est — jeton à usage unique,
`pre-commit`, `reference-transaction`. Une adjudication « commit oui, push non » ne vit que
dans un message, et c'est ce qui a permis le seul écart de protocole du chantier `3c`.

*Précisé le 14-10 (POST-1).* Le jeton à usage unique relève du mécanisme TOKEN de `bash-guard`
pour les commandes interceptées, notamment `git commit` ; il ne décrit pas les trois crochets. Depuis le 13-10,
`core.hooksPath` local active `commit-msg`, `pre-commit` et `reference-transaction` : les deux derniers
refusent si `PI_SUBAGENT_ROLE` est non vide (le second en phase `prepared`), une variable vide n'étant
pas refusée. Ils ne rendent pas Git intégralement en lecture seule et ne prouvent pas à eux seuls
l'impossibilité d'un push enfant. **La dette de garde du push reste ouverte** (phase 3 du suivi).

*Précisé le 16-10 (clôture de la phase 3).* Depuis C2 (`1672db59…`, publié le 16-10), le crochet `pre-push`
refuse tout push sans autorisation exacte à usage unique (sept lignes, liée au dépôt local et à la destination,
pour une seule mise à jour), consommée avant acceptation ; `bash-guard` refuse, avant sa whitelist et le jeton
de commit, le fichier de cette autorisation et les contournements `--no-verify` et `commit -n` ; une ligne de la
skill `git-collaboration` énonce l'obligation. **Quatre crochets actifs.** *Ce que cela n'est pas :* une
garantie face à un opérateur décidé ou à un acteur qui modifie l'espace personnel (contrôles de propriétaire et
de longueur retirés du crochet, adjugé) ; `bash-guard` reste une garde lexicale, non un analyseur de shell ni un
confinement de tous les outils (redirections, continuations, certaines options citées, globs, outils `write` et
`edit` hors garantie ; faux positifs `-n` dans un message entre guillemets doubles et `git grep --no-verify`) ;
TOKEN_SOURCES, préexistant, reste au backlog. **La dette de garde du push est traitée dans son périmètre adjugé
et proposée à la clôture ; elle n'est pas fermée comme garantie générale.**

**Dettes ouvertes à la clôture de LOT-PI-ADAPT (13-10), inscrites et non réalisées** — détail et
conditions d'entrée de la montée dans `docs/MONTEE-PI.md` § 8 :

- **D-P3-N1 / TMPDIR.** N1 n'est pas portable au TMPDIR macOS par défaut : seules les portes M4 à
  `/Users/MoG` (10 caractères) sont qualifiées ; un témoin à 12 caractères a échoué ; aucun seuil
  universel. Dette de phase 3.
- **O1-7 / D-P3-PI-SURFACE-METADONNEES.** Un `.DS_Store` peut faire refuser le scanner de surfaces.
  Dette de phase 3.
- **O1-4.** `PI_VERSION_QUALIFIEE` est une déclaration, non la garde effective ; liaison à l'identité
  contrôlée à planifier avant toute montée.
- **O2-1.** Instrument interne et instrument externe distincts. L'instrument externe (18 fichiers) vit
  sous `/Users/MoG/audits/couche-pi/qualif-mac-correctif-r4/paquet/instrument/`, lié au candidat et à
  ses chemins ; le CLI interne n'est pas annoncé comme requalification opérationnelle de la production.
- **O2-4 et portabilité.** Formes jiti `fallback` et `json` non revendiquées comme éprouvées ; pas de
  portée générale Bash 3.2 ni TUI ; fournisseurs réseau non qualifiés.
- **P3 non clos.** Plan complémentaire des surfaces restantes exigé avant la montée.
- **Littéraux factices des tests.** `tests/guards.test.ts` et `tests/l0-a-harness.test.ts`, après une
  alerte GitHub déclarée fermée « Used in tests » : à construire à l'exécution dans un lot distinct, non
  urgent, à instruire (sites, nature synthétique, propriétés des tests préservées, aucune garde ni
  détecteur affaibli). Pas de promesse d'absence de nouvelle alerte, ni de conclusion sur les secrets de
  l'historique ; les autres dettes de sécurité historiques ci-dessus restent entières.

**Statut à la clôture de la phase 3 (16-10), proposition soumise à Sol.** *Traitées dans leur périmètre adjugé
:* D-P3-N1 / TMPDIR (C3 `3bc6ba86…` : N1 indépendant de la longueur du TMPDIR, dans le harnais seul ; D1 sous
des TMPDIR de 4, 12 et 47 caractères ; quatre portes égales au bac sur le Mac sous un TMPDIR de 108 caractères ;
limite : la normalisation en entrée de `describePlan` ne démontre pas le rendu brut pour toutes les longueurs de
racine) ; O1-7 / D-P3-PI-SURFACE-METADONNEES (C4 `4ca90fda…` : `.DS_Store` ordinaire admis sous
`tests/pi-contrats` par son nom exact, toute autre source non déclarée refusée ; limite : pas un filtre général
des non-suivis). *Restent ouvertes, inchangées :* O1-4 ; O2-1 ; O2-4 et portabilité ; P3 non clos (le « P3 » de
LOT-PI-ADAPT, distinct du P3 « garde du push » de la phase 3) ; littéraux factices des tests ; TOKEN_SOURCES ;
backlog B1 à B10 du plan de phase 3 (`66e79b46…`, hors dépôt), dont B3, constat documenté d'un abonnement à
`tool_result` sans clôture implicite du contrat ; dettes de sécurité historiques ci-dessus.

**Statut à la clôture de la phase 2 (22-10), précisions soumises à Sol.** *Aucune dette historique n'est fermée
par cette clôture ; les propositions de clôture d'items sont dans `SUIVI.md` (phase 2), chacune avec sa preuve
et sa portée.* *Traitées dans leur périmètre adjugé :* scission d'`AGENTS.md` pour la cohérence (C2 : partition
figée, `DELEGATION.md` `4027a6e3…` ; limite : la part économie reste en phase 6) ; profil simple par défaut et
bascule (C2, C1 pour le contrat pur ; limite : coût de la bascule non mesuré) ; avertissement de run durable (C2
; limite : aucune notification en mode sans interface) ; tests du chargement en profil simple (C3, avec C2 ;
limite : 527 mutants ne sont pas 527 invariants indépendants). *Précisions de dettes reçues, sans fermeture :*
O2-1 reste entière, D1′ ne qualifiant que l'instrument externe ; sigstore/TUF de Node 26.12.0 non vérifiés ;
deux mutants du pilote (M-G4a/F4, M-G7f/F14) ne montrent qu'un verdict absent ; G3/G4b doublés par G7 non
crédités ; fils Node, déterminisme non isolé partout, M2.16 non rejoué, angles morts des descendants Node.
*Limites propres à la phase 2, au backlog de preuve ou aux phases indiquées :* exclusions E-T5 et E-B, «
génération seule », H16 sans crédit discriminant, M-Q9 tué par refus nommé, remontée de la même instance avant
retour (atteignabilité ; `/reload` modèle de harnais), écritures héritées de `dispatch` (fermeture des mutations
d'autorité après retour, non « aucune écriture après T8 »), post-signalement terminal (exception de couverture
bornée, sans mutant, non équivalente, ni verte, ni tuée), runs anciens sans marqueur (exposition à `git clean`
jusqu'à leur préparation), coût de la bascule (phase 6), O-P2-1 (phase 7). *Restent ouvertes, inchangées :* O1-4
; O2-1 ; O2-4 et portabilité ; P3 non clos ; littéraux factices des tests ; TOKEN_SOURCES ; backlog B1 à B10 du
plan de phase 3 (`66e79b46…`, hors dépôt) ; dettes de sécurité historiques ci-dessus.

**Statut à la migration du Mac (28-11), précisions soumises à Sol.** *Aucune dette historique n'est fermée par M5.*
*Réserves reçues, sans fermeture :* la combinaison avec Node v26.13.1 (et Git 2.56.1) n'est pas qualifiée ; le
contrôle Time Machine est non vérifié (diagnostic de montage Code=18) ; la cause de la mtime de `~/.pi/agent` est non
vérifiée (P-d) ; la provenance des décisions de Sol postérieures au relevé final est non établie (D4) ; la
restauration et l'instantané sont des déclarations de Mo ; la boîte d'attente est en écart documentaire déclaré (D5),
sa régularisation attendant l'adjudication du dossier préparé ; un `git status` ordinaire peut rafraîchir `.git/index`
(P-g). Le retour du répertoire personnel au mode 0750 est documenté par le relevé du 28-11 (`cb839ac0…`, P-c).
*Restent ouvertes, inchangées :* O1-4 ; O2-1 ; O2-4 et portabilité ; P3 non clos ; littéraux factices des tests ;
TOKEN_SOURCES ; backlog B1 à B10 du plan de phase 3 (`66e79b46…`, hors dépôt) ; limites propres à la phase 2 ; dettes
de sécurité historiques ci-dessus.

**Statut au 03-12 (lots C et R, nettoyage des résidus de R).** *Aucune dette historique n'est fermée par ces lots ni
par le nettoyage.* *Écarts non établis, inscrits en dette (décision `005a7cc6…`) :* l'espace libre a augmenté de 547,1
Gio pour 538,5 Gio mesurés en T1 (écart de 8,6 Gio, cause indéterminée) et de 4,59 Gio pour 5,63 Gio mesurés en T3
(écart de 1,04 Gio, cause indéterminée) ; aucune investigation n'est ouverte. *Limites reçues de la qualification
native de R :* la ligne affichée du relevé à blanc manque au retour (l'analyse en lecture seule des trois fichiers
transmis donne « hors-ligne », code zéro) ; le nombre indiqué pour les fichiers temporaires de M6 est une borne
inférieure, issue d'un comptage interrompu. *Preuve de chargement des paquets externes :* bornée à l'évaluation
réussie des points d'entrée et au type de l'export par défaut ; l'appel des fabriques reste hors observation.
*Conservées en place, sauf décision distincte :* la sauvegarde du préfixe npm et la copie de répétition, les dossiers
mis à l'écart et les dossiers de preuve.


**Statut au 04-12 (portage documentaire, charte, lot G).** *Aucune dette historique n'est fermée par ces actes.* *Ajoutée :* exposition transitoire des dépôts de projet (§ 5) jusqu'à la phase 8. *Limites reçues de G :* G1 n'a désigné ni qualifié aucun dépôt de projet ; la sonde Seatbelt porte sur trois refus dans son dépôt de test et ne conclut ni à un profil complet ni à pi sous confinement ; les quinze verdicts Linux et la mesure d'environ 3,7 ms sont des preuves de bac, E1 portant sur les quatre vérifications du script et non sur un inventaire de l'hôte ; `sandbox-exec` est déprécié par Apple ; l'état écrit par un enfant pi (sessions, authentification, caches) et le réseau restent à mesurer ou à décider en phase 8. *Écart consigné :* l'invocation 2 de G1 a été lancée sans accord préalable après le refus de l'invocation 1 ; aucune autorisation rétroactive. *Restent ouvertes, inchangées :* O1-4 ; O2-1 ; O2-4 et portabilité ; P3 non clos ; littéraux factices des tests ; TOKEN_SOURCES ; backlog B1 à B10 du plan de phase 3 (`66e79b46…`, hors dépôt) ; limites propres à la phase 2 ; écarts d'espace libre non établis du 03-12 ; dettes de sécurité historiques ci-dessus.


**Statut au 04-12, soir (phase 4).** *Aucune dette historique n'est fermée par la phase 4.* *Ajoutée ou rappelée :* le témoin préexistant du harnais (Q2, vérificateurs 135/136), hors lot ; l'exposition transitoire des dépôts de projet (§ 5) reste due jusqu'à la phase 8. *Limites reçues de la phase 4 :* aucun lecteur, valeur de reprise non mesurée ; la publication s'arrête si un run est détecté avant le commit, la fenêtre exclusive relevant de Mo ; P4-X16 documente un écart constaté après le commit lorsque cette fenêtre est rompue, sans promettre d'arrêt ; un verrou laissé par une session morte attend le geste de Mo ; le candidat de brief produit par le modèle est écrit dans un temporaire de session hors de l'arbre, l'extension le valide et adopte le cache ; le commit de mémoire de l'épreuve est dans un second dépôt jetable, non dans un dépôt de projet réel ; les résultats de bac (1494 tests node, 140 python, 59 mutants) sont ceux de la livraison, lue par Sol. *Restent ouvertes, inchangées :* O1-4 ; O2-1 ; O2-4 et portabilité ; P3 non clos ; littéraux factices des tests ; TOKEN_SOURCES ; backlog B1 à B10 du plan de phase 3 (`66e79b46…`, hors dépôt) ; limites propres à la phase 2 ; écarts d'espace libre non établis du 03-12 ; dettes de sécurité historiques ci-dessus.

---

## 9. Méthode — comment un changement entre dans le dépôt

*Née au LOT 2, tenue jusqu'au correctif C4. Les règles ci-dessous décrivent le protocole
historique complet. Pour les lots futurs, les orientations adjugées le 06-10 s'appliquent
selon le niveau déclaré dans leur plan et adjugé avec lui.*

**Précisé le 04-12 (charte de simplification générale du 03-12, manifeste `1e6ba9d4…`).** La charte remplace les anciennes règles générales de fonctionnement ; le protocole décrit ci-dessous est conservé comme **historique** et comme source des preuves et des mutants de chaque lot, non comme procédure de livraison courante. Restent vivants : l'annexe A (règles techniques maintenues), l'annexe B (procédure standard de nettoyage, qui régit désormais le nettoyage décrit plus bas), l'article 5 (opérations engageantes), l'article 7 (toute recette livrée à Mo est intégralement éprouvée sur faux Mac, avec `TESTS.txt`), l'article 10 (suivi) et l'article 11 (proportionnalité et continuité). Les niveaux A, B et C ci-dessous sont des décisions historiques acquises et restent applicables dans leur périmètre.

**Niveaux A, B, C.** A couvre intégration, registres, lanes, gardes de sûreté, contrats C0,
adaptation pi et tout instrument dont le résultat autorise établissement, gel, push ou
conformité technique : protocole complet. B couvre le code et les instruments hors de ces
chemins, dans un périmètre déjà autorisé : plan court et livraison en une adjudication,
portes complètes, mutants des preuves nouvelles ou modifiées, sans simulation de chaîne
obligatoire. C couvre seulement la documentation passive et le portage du suivi : relecture
de Sol, puis commit documentaire autorisé, sans établissement ni QD ; contrats, consignes
actives et settings en sont exclus.

**Mutants à l'établissement.** Suite complète sur le candidat final. Aux commits
intermédiaires, sélection mécanique, versionnée et éprouvée par falsification : mutants
nouveaux ou modifiés, cibles et preuves touchées, dépendances déclarées. Une correspondance
inconnue impose la suite complète ; aucun mutant requis ne disparaît silencieusement.

**Revue adverse avant livraison.** Un relecteur indépendant de la construction joint ses
constats : entrées obligatoires absentes, illisibles, non objets, plurielles ou contradictoires
refusées ou indéterminées ; absences optionnelles explicitement prévues ; provenance complète ;
contrôle avant l'effet ; preuve rouge pour sa raison ; mutant retirant la garde visée ;
ordre canonique des listes (`LC_ALL=C` pour `sort` et `comm`), simulations aussi en locale
UTF-8 attestée ; contrats avec le SDK réel ; journaux conservés sans écrasement.

Ces orientations ne remplacent pas l'adjudication des plans et n'autorisent à elles seules
aucune modification, migration, qualification ou poussée.

**Cadrer, planifier, geler, puis écrire.** Un lot est cadré par questions, puis planifié ;
le plan est gelé par son empreinte avant la première ligne de code, avec son périmètre de
fichiers exact. Tout chemin hors périmètre, toute modification des contrats `C0` ou de
l'instrument revient à adjudication avant écriture.

**Preuves avant correctifs.** Une régression est d'abord écrite rouge sur une assertion de
propriété, puis corrigée, puis gardée par un mutant permanent qui doit la faire rougir.

**Livrer par étapes identifiées.** Au plus trois étapes et un seuil S4 par livraison ; par
étape, un patch, son `patch-id` et l'arbre attendu. L'installeur applique en
`git am --no-3way`, vérifie chaque arbre, refuse les fichiers non suivis, exige un code nul
pour chaque porte, et rend OK ou l'écart. Un refus partiel gèle les étapes validées.

**Deux machines, un résultat.** Les portes se jouent en bac à sable (Linux, Node 22), puis
chez Mo (macOS, Node 26) ; la version de Node est enregistrée, une divergence de propriété
arrête le lot.

*Précisé le 22-10 (clôture de la phase 2).* Une première tentative d'acte 1 s'est arrêtée en V5-R parce que le
pilote R n'avait été qualifié que sous Node 22.22.0 alors que le Mac exécute Node v26.12.0 : une qualification
sous une seule version de Node ne vaut pas pour l'autre. L'établissement a ensuite verrouillé Node v26.12.0
exactement, relu en tête de V5-R avant l'installation de pi, et les qualifications natives du bac ont été jouées
aux deux profils (Linux, Node 22.22.0 puis 26.12.0). Ce sont des qualifications au profil du bac, **non** un
passage natif sur le Mac ; le profil du Mac reste celui de l'acte 1 du 22-10.

**Trois rôles, séparés.** Claude construit dans son bac ; Sol adjuge le plan, la livraison,
l'installation et le push ; **Mo seul commite et pousse**, sur autorisation explicite.

**Une règle du bundle qui exige un geste de l'opérateur passe au protocole d'exploitation.**
Appris au pilote du 27-09 : « `/compact` à ~50 % ou après chaque livrable » était écrit dans
le bundle, mais `/compact` est une commande opérateur — l'orchestrateur ne pouvait pas
l'appliquer, et le contexte est monté à 211 k sans compaction. Règle adjugée pour toute
exécution de qualification : `/compact` par l'opérateur après chaque unité intégrée, visible
dans la chronologie, sans unité créée pour le provoquer. Une phrase dans le bundle ne suffit
plus ; le protocole prévoit un point de contrôle entre unités. *Et quand le geste est
permanent, il devient du code :* `compaction-guard`, gelé le 29-09, a pris le relais —
compaction automatique à 50 % de la fenêtre, reprise du run par l'extension quand la
compaction l'interrompt ; `/compact` manuel reste un recours, pas une cadence.

**La fin d'un run suit un ordre fixe** — report, cleanup en lecture seule, `cleanup
--apply` sous le bail, report de contrôle, `run completed` en dernier, vérification finale.
Au pilote, l'ordre inverse a laissé le run « actif » après onze unités intégrées : un trou
de protocole, pas un défaut du runtime.

**Une lecture ne laisse pas de trace.** Une lecture git menée à distance a laissé un
`.git/index.lock` vide dans un dépôt de qualification (29-09) : toute sonde git en lecture
se lance désormais avec `git --no-optional-locks`.

**Une porte prouve qu'elle a regardé.** Trois fois, un instrument a rendu vert sans rien
mesurer — S4 en septembre, puis la porte 17 du lot ITE deux fois, dont une sur zéro fichier
compilé à cause d'un `sed` BSD. La leçon, à appliquer à toute nouvelle porte : rapporter ce
qu'elle a examiné (fichiers compilés, entrées lues) et traiter un compte nul comme un échec.

**Les commits passent par trois crochets actifs (POST-1, 13-10).** `commit-msg` exige
`<type>[(<scope>)][!]: <subject>` — types `feat`, `fix`, `refactor`, `perf`, `docs`, `test`, `chore`,
`ci`, `build` ; scope optionnel ; première lettre du sujet en minuscule ; pas de point final ; **première
ligne de sujet non vide et non commentée de 72 caractères au plus, préfixe type/scope/! et séparateur
inclus, comptée par Bash**. L'impératif est une règle de rédaction,
non vérifiée par regex. Exceptions de préfixe (espace final inclus) : `Merge `, `Revert `, `fixup! `,
`squash! `, `amend! ` — jamais pour contourner un refus. Les messages du runtime `chore(subagent): …`
n'ont aucune exemption et leurs longueurs réelles ne sont pas qualifiées. **Jamais `--no-verify`** : un
refus est rapporté puis impose l'arrêt, sans raccourcissement ni répétition automatique. L'activation
est locale à ce dépôt (`core.hooksPath=/Users/MoG/.pi/agent/git-hooks`) et ne vaut pas activation
globale ; le chemin absolu ne garantit pas une isolation physique.

*Précisé le 16-10 (clôture de la phase 3).* Depuis C2, **quatre** crochets sont actifs : `commit-msg`,
`pre-commit`, `reference-transaction` et `pre-push`. Le quatrième refuse tout push sans l'autorisation exacte à
usage unique décrite au § 8 ; **créer cette autorisation est un geste de l'opérateur ou de sa recette, jamais
d'un agent**, et un refus se rapporte puis impose l'arrêt (aucun `--no-verify`, aucune recréation d'une
autorisation consommée). Si une autorisation reste disponible après un ARRÊT, elle est une capacité active : pi
arrêté, rien poussé, fichier ni retiré, ni déplacé, ni restauré sans décision propre de Sol. L'activation reste
locale à ce dépôt.

*Précisé le 22-10 (clôture de la phase 2).* Trois autorisations de push ont été consommées, chacune une fois, et
sont conservées : deux historiques (`6563304e…`, `12b229f4…`) et celle de l'acte 2 de la phase 2 (`1d3c641d…`),
créée exclusivement par la recette (fichier ordinaire, mode 600, lien unique, sept lignes) et consommée par le
push de C4. **Aucune n'est disponible.** L'inventaire de contrôle porte sur `~/.pi/.allow-push*` seulement : il
ne prouve pas l'identité de tout `~/.pi` ; les inodes relevés établissent une identité aux points de relevé,
sans garantie de continuité entre observations. Les quatre crochets sont restés actifs pendant les deux actes,
sans contournement, et la reprise ordinaire de pi 0.86.0 qui les accompagne est autorisée, non constatée par ce
registre.

*Précisé le 28-11 (migration du Mac).* Le profil observé sur le nouveau Mac (Git 2.56.1, Node v26.13.1, Python 3.15.2,
macOS 27.2, `/bin/bash` en 3.2.57 d'un binaire différent) n'est pas celui de l'acte 1 du 22-10 (Node v26.12.0, Git
2.56.0) : M5 le reçoit pour l'usage ordinaire seulement, sans le qualifier. Une recette d'acte future est adaptée et
éprouvée pour l'environnement qu'elle utilisera : l'épingle Git et le verrou Node du profil réellement utilisé sont
présentés et prouvés dans le dossier d'acte, puis adjugés par Sol ; les épingles historiques gardent leur domaine de
validité. Le décompte des autorisations de push est de **quatre** consommations historiques (`6563304e…`, `12b229f4…`,
`1d3c641d…`, `fe2921ee…`), aucune disponible, la quatrième étant celle de la publication de DOCP2 : le « trois » du
paragraphe du 22-10 est conservé comme historique. Les lectures de qualification gardent `--no-optional-locks` ; un
`git status` ordinaire peut rafraîchir `.git/index` sans que les entrées d'index ni leur relation à HEAD changent
(P-g).

**Une phase par lot (08-10).** Une phase ne devient un lot qu'après un plan adjugé : objectif commun,
périmètre exact, qualification bornée, retour arrière défini. Les conditions d'entrée restent : mesure A
avant tout changement de contexte, banc avant tout allègement, gel et pilote avant l'intégration.

**Le bac n'est pas un dépôt durable (15-10).** Toute pièce du bac destinée à durer est déposée sur le Mac,
dans un dossier neuf, sous manifeste vérifié, avant la fin de la conversation et avant que sa conservation
soit invoquée. Aucun futur acte ni résultat ne dépend d'une pièce présente seulement dans un ancien bac ;
une dépendance découverte est rapportée à Sol, sans substitution silencieuse. Les éléments contenant des
identifiants ne sont pas copiés par cette règle.

**Un portage documentaire ne touche que ses chemins (15-10).** POST-3c ne porte que `SUIVI.md` et
`CHANTIER.md` ; la boîte privée et le registre des résultats restent hors dépôt et hors push, et aucun
fichier de code n'y entre. Le commit documentaire précède le commit de code de la phase 0 ; si la seconde
étape d'un établissement échoue, il n'y a ni push ni retour automatique, et l'état partiel est conservé et
rapporté.

*Portage de la clôture de la phase 0 (15-10) :* même régime. Il ne touche que `SUIVI.md` et `CHANTIER.md` ;
aucun fichier de code n'y entre ; la boîte privée et le registre des résultats restent hors dépôt et hors push.
Sa base publiée est le commit `604e8948…`.

*Portage de la clôture de la phase 3 (16-10) :* même régime. Il ne touche que `SUIVI.md` et `CHANTIER.md` ;
aucun fichier de code n'y entre ; la boîte privée et le registre des résultats restent hors dépôt et hors push.
Sa base publiée est le commit `186aac98…`. Son établissement et sa publication auraient chacun leur autorisation
propre ; son push exigerait, comme tout push de ce dépôt, une autorisation exacte à usage unique (§ 8).

*Portage de la clôture de la phase 2 (22-10) :* même régime. Il ne touche que `SUIVI.md` et `CHANTIER.md` ;
aucun fichier de code n'y entre ; la boîte privée et le registre des résultats restent hors dépôt et hors push.
Sa base publiée est le commit `f73ad694…`. Son établissement et sa publication auraient chacun leur autorisation
propre ; son push exigerait, comme tout push de ce dépôt, une autorisation exacte à usage unique (§ 8). Les
trois consommations historiques sont les conservations d'entrée d'une éventuelle recette documentaire : la
troisième ne peut être omise pour réemployer une garde à deux historiques.

*Portage de la migration du Mac et des arbitrages du 28-11 (28-11) :* même régime. Il ne touche que `SUIVI.md` et
`CHANTIER.md` ; aucun fichier de code n'y entre ; la boîte privée et le registre des résultats restent hors dépôt et
hors push. Sa base publiée est le commit `b2487660…` (DOCP2). Son établissement et sa publication auraient chacun leur
autorisation propre ; son push exigerait, comme tout push de ce dépôt, une autorisation exacte à usage unique (§ 8).
Les quatre consommations historiques sont les conservations d'entrée d'une éventuelle recette documentaire : aucune ne
peut être omise pour réemployer une garde à trois historiques.

*Précision du 03-12 :* les quatre consommations historiques du paragraphe précédent sont l'état du 28-11. La future
recette de portage documentaire part de R publié (`0c725d46…`) et compte six consommations historiques en entrée
(`6563304e…`, `12b229f4…`, `1d3c641d…`, `fe2921ee…`, `25d20208…`, `fec35125…`), aucune ne pouvant être omise.

**Nettoyage des résidus avant toute nouvelle discussion et avant chaque mise à jour du suivi (règle permanente du
03-12).** Avant chaque ouverture d'une nouvelle discussion et avant chaque mise à jour du suivi par Sonnet, effectuer
le nettoyage des résidus. Appliquer les adjudications et autorisations propres aux gestes proposés. Reprendre cette
règle dans les prompts des nouvelles conversations. Pour la mise à jour du 03-12, le nettoyage est fait : lot R clos
par Sol (décision `7417fe41…`). Les anciens lots de septembre sont conservés (Q-N5). Restent en place, sauf décision
distincte : la sauvegarde du préfixe npm et la copie de répétition, les dossiers mis à l'écart et les dossiers de
preuve.

**Outils et gestes nés du nettoyage (03-12).**

- *Parcours par descripteurs.* La mesure du tri a échoué sur des chemins de stimulus qui dépassaient la limite de 1
  024 octets annoncée par le Mac. La recette s'est arrêtée avant le retrait. Le correctif utilise des opérations
  relatives aux descripteurs, avec l'outil `arbre-fd.py` sous le Python épinglé (modes `capacites`, `mesurer`,
  `supprimer`, `fichier`) : capacités vérifiées avant tout geste, répertoires ouverts sans suivre de lien, descendants
  traités par leur nom local et le descripteur du parent sans reconstituer de chemin long, identité de la racine
  comparée au plan, périphérique de chaque entrée contrôlé, relecture de l'identité juste avant chaque retrait (même
  périphérique, même inode, type attendu), racine retirée en dernier, cible comptée seulement après disparition
  constatée, arrêt au premier écart avec état partiel conservé.
- *Mises à l'écart.* Déplacements par renommage exclusif (`renommer-excl.py`), sans suppression ni écrasement. Pour M0
  (mise à l'écart du journal du lancement arrêté), l'état « renommage effectué, vérification incomplète » est consigné
  dès le code 0 du renommage ; il n'est confirmé « mise à l'écart vérifiée » qu'après les contrôles d'identité, de
  liste exacte et d'empreintes à destination ; sur échec d'un contrôle après le renommage, le déplacement déjà fait
  est annoncé et l'on s'arrête avant V1. Les déplacements de T2 sont établis par le renommage exclusif et l'identité
  d'origine conservée.
- *npm.* Répétition sur une copie identique au relevé, comparée octet pour octet avant le premier retrait ; retraits
  bornés par un graphe tiré du verrou et de l'installé (dépendances propres des paquets retirés, hors dépendances
  partagées avec les paquets déclarés) ; mode local imposé à toute commande npm ; audit concluant seulement avec le
  code 0 et un rapport valide dont le total est nul ; un échec après le geste garde le retrait, son état et la
  sauvegarde (« retrait effectué, audit non concluant »).

---

## 10. Migration hors Claude, harnais, solidité et modèles — arbitrages du 28-11

*Mo met fin à son abonnement Claude. Sonnet reste le reviewer principal selon le § 5. La configuration
applicable est celle du chantier. HC-1 est retenu comme protocole d’évaluation. HC-2 et HC-4 attendent leurs
plans. Le lot de solidification est placé après la reprise adjugée et avant la phase 4. Voir `SUIVI.md`,
« Lot de solidification » et « Migration hors Claude ».*

### Décisions du § 5 que ces propositions rouvriraient

| Décision actuelle (§ 5) | Proposition | Élément nouveau invoqué | État |
|:--|:--|:--|:--|
| **Le reviewer reste sur Sonnet** | HC-1 révisé | Sonnet 5.5 en `medium` comme cible principale. GLM-5.3 candidat au repli et à deux semaines de revue fantôme appariée | Protocole retenu. Passage éventuel en principal sur adjudication, avec 80 % des constats valides de Sonnet, faux positifs comparables, examen des omissions graves et confirmation écrite de Z.ai couvrant l’offre. Les données client exigent cette confirmation avant envoi. |
| **Le reviewer n'a ni `bash` ni `grep` ni `find`** | HC-2 : outils de lecture pour que le reviewer ne juge pas sur le diff seul | Besoin de rappel avec un autre modèle | Non adjugé. **Réserve de Mo (24-11) :** `bash` est contraire à la décision du 26-08 (scout, trois contournements) ; alternatives : `grep` et `find` avec le diff injecté, ou un outil `git_diff` typé en lecture seule. Le choix est ouvert |
| **Reviewer déclaré `anthropic/claude-sonnet-5`** | Sonnet 5.5 en `medium` comme cible principale | Accès et identité exacte à éprouver | La cible est retenue pour essai. L’activation sera adjugée sur les résultats. |
| **Régime bundle détecté par la présence de quatre fichiers à la racine** (fin du § 7, « Risque de classification accepté ») | HC-4 (1) : bundle déposé dans `.forge/`, détection sur `.forge/ARCHITECTURE.md` et `.forge/INSTRUCTIONS.md`, sans double détection | Nouvelle version de Strategic Forge | Non adjugé. La détection actuelle tient. **Retour à deux fichiers** (`.forge/ARCHITECTURE.md` et `.forge/INSTRUCTIONS.md`) alors que « Risque de classification accepté » juge la détection par quatre fichiers « bien plus forte que les deux exigés auparavant » : le risque accepté (heuristique de provenance) est à réévaluer au plan |
| **`claude/` n'est pas chargé par pi ; Forge est une skill Claude.ai qui tourne en amont** (§ 2) | HC-4 : Forge s'exécute dans pi, skill déposée dans `~/.agents/skills/strategic-forge/` | Fin de l'abonnement ; skill définitive produite | Non adjugé ; rapprochement relevé par ce suivi, non proposé par Mo. Si adopté, ce passage du § 2 et l'item « copie de Strategic Forge installée sur Claude.ai » (`SUIVI.md`, hors phase) sont à réécrire. **Question :** où vit la source versionnée, dans le dépôt (`claude/strategic-forge/`) ou dans le dossier d'agents de l'utilisateur |
| **L'advisor est en service sur `grok-4.6`** (§ 5, § 6) | HC-4 (8) : contre-expertise du bundle par l'advisor | Mo : l'advisor tourne déjà sous Grok | Concordant. Le point devient « comparer `advisor.md` existant au prompt et au schéma proposés par le document de Mo ». *[28-11]* Voir la ligne suivante : l'advisor changerait de modèle |
| **Advisor sur `grok-4.6`** (§ 6) | Gemini 4 Neon `high`, Grok 4.7 `xhigh` en repli | Vérifier accès dans pi, contre-expertise et schéma de réponse | Candidats à éprouver. Une combinaison activable maintient trois éditeurs distincts. |
| **Worker sur `openai-codex/gpt-5.6-terra`, `high`** (§ 1) | GPT-6.2 Sol `medium` pour le worker et l’integration-worker, API OpenAI en repli d’accès | 15 tâches, coût par unité intégrée et reprises | Candidats à éprouver. |
| **Scout sur `deepseek/deepseek-flash`** (§ 1) | GPT-6 Luna `low`, Haiku 5.5 `low` en repli | 30 questions de localisation, exactitude et temps réel | Candidats à éprouver. Les conditions de données s’appliquent au mode d’accès. |
| **Orchestrateur sur `gpt-5.6-sol`** (`settings.json`) | GPT-6.2 Sol `high`, API OpenAI en repli d’accès | Épreuve de découpage et de bascule | Candidats à éprouver. |
| **Phase 10 — modèles après les lots mesurés** | Composition envisagée avec la montée | Le support natif GPT-6.2 arrive dans pi 1.6.0 selon le changelog de pi | Calendrier réservé au retour du diagnostic. |
| **Montée de pi en phase 9b** | Diagnostic 1.7.0 après M5 (P2 de `c7a51aab…`) | Le harnais versionné ne reconnaît que la contre-épreuve 0.99.0 et le générateur attend un shrinkwrap | Adaptation en bac et diagnostic autorisés après reprise. Montée réservée au retour. |
| **Une phase par lot et niveaux A, B, C** (§ 9) | Deux revues, plan et livraison, avec des preuves de CI sous Linux et macOS | Réduire les allers-retours | Principe retenu. Le plan fixe la frontière A/B et la portée des preuves. Les actes gardent leurs autorisations propres. |

### Solidité face aux mises à jour de pi — ordre retenu le 28-11

*Prolonge la couche d'adaptation du § 3 (LOT-PI-ADAPT, niveau A, neutre sur 0.86.0). Constat établi le 28-11 par
lecture du code du dépôt publié (tête `b248766`) et de son registre `tests/pi-surface.json` :* le moteur
`subagent-only/` (≈ 16 500 lignes) n'importe pas pi, sauf `envelope/envelope.ts` et `role-guard.ts` (≈ 500 lignes,
chargés dans les enfants). `extensions/subagent/index.ts` (7 368 lignes) ne touche pi que par 2 commandes,
7 abonnements, 1 outil, la liste des outils (`getAllTools`, `getActiveTools`, `setActiveTools`) et quelques champs de
`ctx`. Le registre compte 77 surfaces de production : 36 sous contrat, 32 dans la couche, 9 hors couche.

- **Ce que cela corrige.** L'hypothèse du 27-11 (« tout est mêlé à pi ») est fausse : le contact est étroit et déjà
  largement verrouillé par les contrats C1–C8, et la contre-épreuve versionnée couvre le seul cas 0.99.0. Sortir la logique d'`index.ts` ne réduirait pas, seul, le risque de casse ; sa valeur est la
  testabilité et la portabilité vers un autre harnais. Elle devient optionnelle.
- **Les surfaces les plus fragiles.** (1) La composition du prompt dans `before_agent_start`, qui écrit dans les
  options internes du prompt et dépend de `system-prompt.js` (Q-P2-22), hors de portée du reconnaisseur (limite Q9).
  (2) La provenance des outils natifs (C3, garde P0-B), déjà cassée par 0.99.0. (3) Les enfants : options de ligne de
  commande (C6), flux JSON (C7), schéma de `submit`. (4) `compaction-guard`, qui contourne un défaut de pi 0.86.0.
  (5) `session_tree` et `tool_execution_end`, hors contrat ; `PI_VERSION_QUALIFIEE`, déclarative (O1-4). (6) Les
  paquets non épinglés.
- **Ordre retenu.** Après la reprise, d’abord le diagnostic de pi 1.7.0 (contre-épreuve, non qualifiante) ; puis combler les
  trous des contrats ; puis réduire les surfaces fragiles quand c'est bon marché ; enfin, gardes appuyées sur git et
  le système. L'extraction d'`index.ts` se décide après le diagnostic.
- **Articulation avec les invariants.** Cohérent avec le 2ᵉ invariant (ce qui est permanent est du code) et avec la
  leçon « un contrôle placé après ce qu'il doit couvrir ne couvre rien » : le diagnostic et les contrats précèdent
  toute porte et toute correction. Le 1ᵉʳ invariant n'est pas touché. L'arrêt V5-R du 21-10 venait du chargement du
  moteur par le chargeur de pi (jiti) sous une autre version de Node. La qualification de ce point repose sur l’instrument externe D1′.
- **Coût et effet attendus.** Le diagnostic demande une pièce nouvelle, l'identité de la version visée ; le reste se
  chiffre au plan. Aucun effet attendu sur la réactivité ni sur les tokens.

*Avancement au 03-12 (rattachement arbitré par Sol, décision `005a7cc6…`).* Le rattachement se fait au plan du lot de
solidification et à son addendum : C traite les contrats et la liaison d'identité ; R2 porte sur la provenance native
des outils et R4 sur les épinglages ; R1 reste sans code et R3 est réservé ; G attend ses conditions, G1 étant un
relevé des crochets et G2 une étude ; l'extraction d'`index.ts` reste hors lot. Les cases du plan restent telles
quelles. C : delta de 22 chemins, qualification native du 02-12. R : delta de 10 chemins, épinglages vérifiés par
`bin/verifier-paquets`, qualification native du 03-12 ; la provenance des outils natifs et les paquets non épinglés de
la liste ci-dessus sont traités dans ce périmètre. Le diagnostic de pi 1.7.0 a été livré le 30 novembre. La campagne
cible non qualifiante a été exécutée en bac Linux sous Node 22.22.0. Elle compte 25 exécutions, deux empêchées avant
lancement et 81 verdicts satisfaits sur 82. La seconde campagne cible sous Node 26 reste suspendue. Le témoin sous
Node 26 est devenu conforme lors du rejeu distinct sous pi 0.86.0. La montée et le calendrier des phases 9b et 10
restent réservés à leurs décisions propres. Le diagnostic reste premier dans l'ordre historique. *Qualifications
natives, consignées à part (la désignation historique du lot pi-adapt, `2def810f…`, est conservée) :* C, arbre
`10df05fb…`, décision `d6e969ea…` (02-12) ; R, arbre `70794a42…`, décision `f2926083…` (03-12) ; sous pi 0.86.0, Node
26.14.0 et Git 2.56.1, chacune dans son périmètre.

### Points d'articulation avec les invariants du § 3

- **2ᵉ invariant (ce qui est permanent est du code).** HC-4 (4) fait exécuter la commande de vérification par
  l'orchestrateur et non par déclaration du worker : cohérent avec le garde-fou « ne jamais brancher une garde sur
  un champ que le modèle remplit lui-même ». HC-4 (2) est en revanche une **phrase** de l'`AGENTS.md` global (pas de
  régime bundle dans une session Forge), avec une variante plus dure (profil ou variable d'environnement dédiés) seulement si la phrase échoue : à
  juger au plan contre ce même invariant.
- **1ᵉʳ invariant (même configuration avec et sans bundle).** Le déplacement du bundle dans `.forge/` ne change pas
  ce principe ; il change l'endroit où le régime se détecte. HC-4 (7) place le protocole des trois cas et le journal
  d'écarts dans l'`AGENTS.md` global, donc hors bundle : cohérent.
- **« Un enfant n'hérite de rien ».** HC-4 (3) exclut `.forge/` du brief de `pi-project-brief`, pour qu'aucun
  sous-agent ne reçoive le bundle par la bande : cohérent avec la règle actuelle. Toute articulation du brief et de
  la mémoire portable (phase 4) doit la respecter.
- **Séparation des éditeurs.** Elle s’applique au worker, au reviewer et à l’advisor, y compris après bascule.
  Si Grok 4.7 sert de repli au reviewer, le repli advisor chez xAI est incompatible avec cette combinaison.
  Les modèles et voies d’accès sont des candidats à éprouver avant activation.

### Propositions du 24-11 sur le harnais, rattachées aux phases

*Source examinée : un article de Daniel Moka (Craft Better Software, 24-11-2026), douze patterns de harnais,
confrontés à l'état de pi. Limites de la source : les seuils (90 %, 200 lignes) viennent du mini-harnais de
l'auteur ; aucune mesure ; l'article accompagne la vente d'un cours. Les six patterns déjà couverts par pi (fichier
d'instructions, sous-agents isolés, parallèle en worktrees, outils spécialisés, mode plan écarté, outils à la demande)
n'ajoutent rien ; le mode plan reste écarté (Forge en amont, plan gelé, adjudication).*

| Proposition | Rattachement proposé | Précision |
|:--|:--|:--|
| Porte de preuve en fin de worker, remontée en priorité | Migration hors Claude, avant la validation de HC-1 ; item existant de la phase 8 ; ou phase 5 (non décidé). *[28-11]* Ou lot de solidification | Preuve tirée de l'arbre et du diff, jamais d'un champ rempli par le worker ; refus motivé, une relance, puis échec nommé ; à joindre : « Aucun événement d'après-appel » (C6.4). Articuler avec HC-4 (4), une seule règle de « fini » |
| Plafond dur codé sur ce que `/brief` injecte ; articulation `.pi/BRIEF.md` / `.agents/memory/` / `.forge/` | Phase 4 | `.forge/` porte l'intention, `.agents/memory/` l'état, `BRIEF` une vue dérivée ou fondue dans `HANDOFF` ; condition d'entrée inchangée |
| Refonte de `/brief` (item 2D) | Avancée de la phase 7 à la phase 4 | Six points de solidité à porter au plan (`SUIVI.md`, phase 7) ; O-P2-1 reste en phase 7 ; une seule révision de `pi-project-brief` pour ce chantier et HC-4 |
| Classification des commandes de `bash-guard` | Phase 8, avec la sandbox OS | Garde lexicale par construction ; la seconde ligne reste la sandbox OS |
| Compaction : sorties de `read` anciennes résumées avant le résumé | Phase 6, après mesure | Effet sur le cache à mesurer |
| Consolidation de la mémoire | Après la phase 4 | Diff proposé à l'opérateur, jamais de réécriture silencieuse |

### Questions relevées par ce suivi, à soumettre à Sol au plan de chaque phase (si Mo le décide)

1. HC-1 : protocole révisé retenu le 28-11. Le plan fixe le corpus apparié, la validation des constats,
   les métriques et la qualification du repli. Toute activation ou promotion revient à adjudication.
2. HC-2 : quelle forme de lecture pour le reviewer, au regard de la décision du 26-08 ?
3. HC-4 : où vit la source versionnée de la skill ; quel est l'ordre entre le dépôt de la skill dans pi et les
   huit réglages ; la détection par deux noms de fichiers suffit-elle, ou faut-il le marqueur produit par Forge
   que le § 7 (« Risque de classification accepté ») envisageait ?
4. Porte de preuve : rattachement (migration, phase 5 ou phase 8), preuve minimale, durée maximale de la suite.
5. Déplacement de `/brief` de la phase 7 à la phase 4.
6. HC-4 et phase 7 : sans bundle, que fait pi — proposer `/skill:strategic-forge`, ou cadrer seul (item « Cadrer un
   sujet par questions quand il n'y a pas de bundle » de `SUIVI.md`, phase 7) ?
7. Lot de solidification : placé après la reprise et avant la phase 4. Diagnostic 1.7.0, contrats manquants,
   dépendances fragiles, puis gardes Git et système. Extraction d’`index.ts` optionnelle. Plan à soumettre
   sur le retour du diagnostic, identité d’installation et diff de l’adaptation en bac joints.
8. Montée et phase 10 : calendrier réservé au retour du diagnostic.
9. Méthode : deux revues de dossier et CI retenues au plan. La frontière A/B et la portée des preuves
   seront adjugées au plan. Les autorisations d’actes restent propres à chaque acte.
10. Modèles : trois éditeurs distincts sur toute combinaison active et un repli qualifié par rôle.
    Éprouver les candidats et les bascules. Avant données client, vérifier les conditions du trajet
    réellement utilisé. Le réglage des environnements complets Codex est distinct du réglage ChatGPT
    applicable aux conversations et tâches Codex.
11. Lots C, R et G, diagnostic de pi 1.7.0 — *arbitré le 03-12 (`005a7cc6…`)* : G attend ses conditions, le
    rattachement est consigné, les cases du plan restent en l'état, l'extraction d'`index.ts` reste hors lot ; le
    diagnostic a été livré le 30-11 (voir « Avancement au 03-12 »). *[04-12]* G est clos (clôture `7d0fafff…`) : G1 conforme, G2 rattachée à la phase 8 ; le périmètre décidé du lot de solidification est clos.
12. Référence technique — *arbitré le 03-12 (`005a7cc6…`)* : la désignation historique du lot pi-adapt (`2def810f…`)
    est conservée ; les qualifications natives des arbres exacts de C (`10df05fb…`, décision `d6e969ea…`) et de R
    (`70794a42…`, décision `f2926083…`) sont consignées à part, sous pi 0.86.0, Node 26.14.0 et Git 2.56.1, chacune
    dans son périmètre.
13. Portage documentaire : base publiée désormais `0c725d46…` (R) ; sa recette conserverait six consommations
    historiques, dont celles de C et de R. Quand le soumettre ? *[04-12]* Fait : établi puis publié le 03-12 (`ab3b718f…`), septième consommation `dba12cec…`. Le portage de la mise à jour du matin du 04-12 est fait par la recette de la phase 4 (commit `5dd9c50e…`, 04-12 soir). Un nouveau portage documentaire, celui de la mise à jour du soir, reste à soumettre : base publiée `5dd9c50e…`, huit consommations en entrée.

*Les décisions du § 5 gouvernent l'exploitation. Les questions 2 à 6 attendent les plans concernés. Ce § 10 est un
portage de propositions et d'arbitrages : il ne change aucune configuration, n'active aucun modèle et n'ouvre aucune
phase.*
