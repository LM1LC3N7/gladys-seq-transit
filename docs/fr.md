# Brisbane & SEQ Transit

Les **prochains passages** des bus, trains, ferries et du tramway du sud-est du
Queensland (Brisbane, la Gold Coast, la Sunshine Coast, Ipswich…) en temps
réel, et l’**état des lignes de train**, près de chez vous, dans Gladys.

Intégration non officielle : elle n’est ni affiliée à Translink ou à l’État du
Queensland, ni approuvée par eux. Elle n’affiche ni le nom ni le logo de
Translink dans Gladys : les conditions des données ouvertes les réservent à une
approbation préalable, qui n’a pas été demandée.

Elle a été testée sur les flux réels, jamais dans une vraie maison : dites-nous
sur le forum Gladys comment elle se comporte chez vous.

## Avertissement sur les données (à lire)

Les passages et l’état des lignes viennent des données ouvertes de l’État du
Queensland (Department of Transport and Main Roads), sous licence [CC BY
4.0](https://creativecommons.org/licenses/by/4.0/) et ses [Open data terms and
conditions](https://www.translink.com.au/about-translink/open-data/terms-and-conditions).
L’État ne donne **aucune garantie** sur ces données : exactitude, fiabilité,
complétude, actualité, adéquation ou continuité du service. Cette intégration
non plus. **Vérifiez les horaires avant de partir**, et ne vous y fiez pas là
où un passage manqué aurait des conséquences. En utilisant cette intégration,
vous acceptez que l’État du Queensland et les auteurs de l’intégration ne
soient pas responsables des pertes liées à son usage, vous renoncez envers eux
à toute réclamation, et vous garantissez l’État du Queensland contre toute
réclamation liée à votre usage des données (la renonciation et l’indemnité,
« release and indemnify », que ses conditions demandent à chaque utilisateur).
L’État peut modifier ou retirer les données sans préavis : après environ 3
minutes sans lecture, les appareils l’indiquent alors (voir plus bas) au lieu
de garder de vieilles valeurs.

## Démarrer en 3 étapes

Aucune connaissance technique n’est nécessaire, et aucun compte : **rien à
créer, aucune clé**.

1. **Vérifiez l’adresse de votre maison dans Gladys** : _Paramètres →
   Maisons_. La maison doit avoir une position sur la carte. L’intégration s’en
   sert pour trouver les arrêts près de chez vous. La position reste dans votre
   Gladys.
2. **Installez l’intégration** depuis le catalogue des intégrations, et
   acceptez l’accès à la position de la maison. Ouvrez sa page de configuration
   et cliquez sur **Enregistrer**, sans rien remplir.
3. Ouvrez l’onglet **Découverte** de l’intégration. Les 3 arrêts les plus
   proches de chez vous y sont proposés, avec leur nom et la direction de leurs
   lignes, par ex. « Brisbane – UQ Lakes stop A (ligne → direction) », ainsi
   que l’appareil **Brisbane – Lignes ferroviaires**. Cliquez sur **Ajouter**
   pour chacun de ceux que vous voulez.

C’est tout. Vous avez maintenant les **prochains passages** de chaque arrêt et
l’état des lignes de train.

Le message en haut de la page de configuration dit quoi faire ensuite. Par
exemple : « Prêt : 3 arrêts et les lignes à ajouter. Ouvrez l’onglet
Découverte… ». Une fois tout ajouté, il cite aussi la source des données.

Les noms d’appareils commencent par **Brisbane –**, pour les retrouver
facilement dans la liste des appareils de Gladys, où que soit votre maison dans
le sud-est du Queensland. Vous pouvez les renommer librement dans Gladys.

### Afficher les passages sur le tableau de bord

1. Ouvrez le tableau de bord, puis cliquez sur **Modifier**.
2. Ajoutez un widget et choisissez **Passages Brisbane**.
3. Choisissez l’arrêt, puis enregistrez.

Le widget **État des lignes ferroviaires** s’ajoute de la même façon.

Les passages suivis en temps réel sont en vert. Les horaires prévus portent un
**~** et sont en gris : « ~12 min » veut dire « prévu dans 12 minutes ».

## D’où viennent les passages

- **Bus, trains, ferries, tramway** : les prévisions temps réel du sud-est du
  Queensland (GTFS-Realtime, ouvertes, « Authentication is not required »), en
  HTTPS, lues une fois par minute pour tous vos arrêts à la fois. Elles sont
  reconstruites environ toutes les 10 secondes ; l’intégration ne les lit
  jamais plus d’une fois toutes les 30 secondes. Chaque lecture apporte tout le réseau
  (environ 2,2 Mo, 0,6 Mo compressés, en décembre 2026) : environ 0,8 Go par
  jour à une lecture par minute. Sur une connexion limitée, augmentez
  l’intervalle des passages.
- **Véhicules pas encore suivis** : le flux n’annonce un trajet que lorsqu’il est en
  route ou part dans l’heure. Les horaires prévus de l’arrêt le
  complètent (en gris, avec un **~**). Un véhicule n’apparaît qu’une fois : dès qu’il est
  suivi, sa prévision remplace l’heure prévue. Un trajet annulé dans le flux, un arrêt
  qu’il saute et un véhicule vu passer ne sont pas affichés, ni un véhicule où
  personne ne peut monter : il termine sa course à l’arrêt, ou ne s’y arrête que
  pour la descente.
- **Une heure marquée ~ n’est pas une promesse** : le passage peut avoir été supprimé, ou
  le véhicule être passé en avance, sans que le flux l’annonce. Un véhicule en retard au
  départ de son premier arrêt quitte la liste 30 secondes après son heure prévue, et
  revient quand il est suivi.
- **Les horaires, les directions et les descriptions des arrêts** viennent de Transitous,
  un service communautaire gratuit. Chacun de vos arrêts l’interroge une fois par
  demi-heure (48 requêtes par jour) ; un arrêt très fréquenté avec un filtre de lignes
  l’interroge jusqu’à trois fois plus, pour trouver une ligne rare. Les arrêts proposés et
  ceux que vous cherchez sont demandés environ une fois par jour. Un redémarrage de
  l’intégration redemande.
- **Si les horaires ne répondent pas**, ou ne couvrent pas ce jour, les véhicules suivis
  s’affichent toujours, avec « (liste incomplète) » dans le résumé. Si aucun n’arrive non
  plus, l’arrêt dit que les passages sont inconnus, jamais un faux « aucun passage ». Les
  horaires sont redemandés quelques minutes plus tard, puis de moins en moins souvent
  tant que la panne dure.
- **Si le temps réel est en panne** depuis plus de 5 minutes, les horaires prévus prennent
  le relais, avec leur **~** et « (temps réel indisponible) » dans le résumé ; le widget,
  l’action de scène et la ligne d’état le disent aussi. Si les horaires manquent aussi,
  les passages sont inconnus.
- **État des lignes de train** : les alertes de service, lues toutes les
  2 minutes.

Quand un serveur répond par une erreur, est surchargé (HTTP 429, 5xx) ou ne
répond pas, l’intégration le laisse tranquille une minute, puis 2, 4… jusqu’à
6 heures, ou plus longtemps si le serveur le demande (`Retry-After`, plafonné
à 6 heures). Cette pause survit à un redémarrage de l’intégration. Une lecture
ratée ne change rien aux appareils. Les lignes affichent `Inconnu` après environ 3
minutes (3 lectures ratées de suite au moins) ; un arrêt sans temps réel ni horaires
affiche 999, une ligne vide et « Pas de données pour l’instant » après environ 7 minutes.
La ligne d’état de l’intégration dit quand aura lieu le prochain essai, jusqu’à
la prochaine bonne lecture. Un flux qui n’est plus publié à son adresse (HTTP
404 ou 410) est signalé comme tel. Les widgets et les actions de scène le
disent aussi. Une ligne perturbée ou rétablie entre-temps lance ses scènes,
une fois, à la première bonne lecture. Après une
panne plus courte, ou due à Gladys, « Passage imminent » peut partir en retard ; au-delà
de 5 minutes, il n’annonce pas les seuils franchis entre-temps.

## Surveiller d’autres arrêts (travail, école…)

Pour un arrêt loin de chez vous :

1. En bas de la page de configuration, cliquez sur **Chercher un arrêt**.
   Tapez une rue, un lieu ou le numéro de l’arrêt, par ex. « King George
   Square » ou « Central station ».
2. La réponse liste les arrêts avec leur numéro et la direction de leurs
   lignes, par ex. `000010 — Ann Street Stop 11 at King George Square (…)`.
3. Copiez le numéro (`000010`) dans **Arrêts**, enregistrez, puis ajoutez
   l’arrêt dans l’onglet **Découverte**.

Le numéro est celui à 6 positions inscrit sur le panneau de l’arrêt et dans le
calculateur d’itinéraire ; les zéros de tête peuvent être omis (`10` est
`000010`). Chaque quai d’une gare a son propre numéro (Central station, quai 3
est `600016`) : une gare entière n’en a pas. Un numéro tapé trop court est
complété sans question (`60010` devient `060010`, qui peut être un autre
arrêt) : contrôlez le nom de l’arrêt affiché dans l’onglet Découverte.

### Pour aller plus loin

Le champ **Arrêts** accepte plusieurs numéros séparés par des virgules, un
filtre de lignes après `@` et un nom après `:`.

| Saisie                  | Signification                                   |
| ----------------------- | ----------------------------------------------- |
| `000010`                | toutes les lignes passant à l’arrêt 000010      |
| `10@333`                | la ligne 333 seulement                          |
| `10@333\|330`           | les lignes 333 et 330                           |
| `10@333:Bus du travail` | la ligne 333, affichée « Bus du travail »       |
| `600016@BRSH`           | Central station quai 3, trains pour Shorncliffe |
| `11501`                 | UQ Lakes stop A (University of Queensland)      |

Les lignes portent le nom des horaires : `333`, `M1`, `F1` (ferries), `L1`
(tramway) ; une ligne de train est désignée par ses deux terminus (`BRSH` :
Brisbane City – Shorncliffe).

## Ce que contient chaque appareil

**Arrêt :**

- **Prochain passage**, **Passage 2**… : les minutes d’attente. 999 veut dire
  qu’aucun passage n’arrive, ni suivi ni prévu, ou qu’il n’y a pas de données pour
  l’instant (le résumé le précise).
- **Ligne du prochain passage**… : la ligne (« 333 », « BRSH »).
- **Prochains passages** : un résumé, par ex. `333 3 min · 330 ~25 min` (« ~ » : prévu, non
  suivi).

**Lignes ferroviaires :** pour chacune des 12 lignes de train de banlieue
(Airport, Beenleigh, Caboolture, Cleveland, Doomben, Ferny Grove, Gold Coast,
Ipswich/Rosewood, Redcliffe Peninsula, Shorncliffe, Springfield, Sunshine
Coast) et le tramway de la Gold Coast, un **état** (`Normal`, `Perturbé`,
`Avis` ou `Inconnu`) et le **message** de l’alerte. Une alerte sur un trajet
de la ligne avec service interrompu, réduit (fermetures de voie
comprises) ou gros retards est une perturbation ; toute autre annonce (horaire
modifié…) est un avis. Les alertes du SEQ nomment tous les trajets dont les
trains passent sur la section concernée : une ligne n’est `Perturbé` que si
l’un de ses propres trajets (vers le centre, ou entre ses deux bouts) est
nommé et, quand le titre de l’alerte nomme des lignes (« T5 Varsity Lakes and
T6 Beenleigh », « Nambour to Central train »), si le titre la nomme ; une
ligne nommée seulement par un train qui la traverse (Beenleigh – Ferny Grove)
reçoit un `Avis`. Une alerte qui ne nomme que des gares laisse la ligne
`Normal` : ascenseur, quai fermé, mais aussi un changement d’horaire annoncé
sur quelques gares (visible dans l’alerte, pas sur la ligne). `Inconnu` : le flux des
alertes date de plus de 10 minutes, ou n’a pas été lu depuis un moment.

## Scènes

**Déclencheurs :**

- **Passage imminent** : un bus, un train, un ferry ou un tramway **suivi en direct** passe
  sous 1, 2, 3, 5, 10 ou 15 minutes. Vos scènes existantes continuent de fonctionner, sans
  rien changer, sauf pour un véhicule où personne ne peut monter (fin de sa course, ou
  arrêt de descente seulement) : il n’est plus affiché et ne lance plus de scène.
  Exemple : « quand le 333 est à 5 minutes, allumer la lumière de l’entrée ».
- **Passage imminent (au choix)** : le même, avec un choix de plus, **Passages pris en
  compte**. « Suivis en direct seulement », le réglage de départ, est le déclencheur
  ci-dessus. « Aussi les passages prévus, non suivis » compte aussi les heures marquées
  **~** : la scène peut alors partir pour un véhicule qui passera bien plus tard, déjà
  passé en avance, ou supprimé. Elle ne part pas pour un véhicule qui n’est plus suivi et
  avait plus de 2 minutes d’avance ou de retard.
- Pour les deux :
  - À chaque passage, un véhicule ne lance qu’une fois la scène pour un même nombre de
    minutes, même si son heure oscille, ou s’il est d’abord prévu puis suivi (redémarrer
    l’intégration l’oublie). Si Gladys refuse l’événement, il est renvoyé une seule fois,
    à la lecture suivante, s’il est encore vrai.
  - Un véhicule déjà sous ce nombre de minutes quand il arrive dans la liste ne lance pas
    la scène, ni un véhicule déjà parti.
  - Après une panne, l’alerte peut partir en retard : écrivez {{minutes}} dans votre
    message, plutôt que le nombre de minutes choisi.
  - La scène reçoit l’arrêt, la ligne, les minutes, **Suivi en direct** (oui/non) et
    **Suivi ou prévu** (en toutes lettres).
- **État d’une ligne modifié** : une ligne est perturbée, revient à la normale
  ou reçoit un avis. Exemple : « si la ligne de Shorncliffe est perturbée,
  m’envoyer un message ».

**Actions :**

- **Lire les prochains passages** : par ex. un message chaque matin « Votre
  333 passe dans {{minutes}} minutes ({{timing}}) ». Elle donne le premier passage même quand
  il est seulement prévu : **Suivi en direct** et **Suivi ou prévu** le disent, **Suivant
  suivi en direct** le dit pour le suivant. Quand l’arrêt n’est plus desservi, ou que son
  numéro n’est pas du réseau, l’action réussit quand même : le **Tableau des passages**
  (`summary`) vaut « Arrêt plus desservi » ou « Arrêt inconnu : vérifiez son numéro », et
  les nombres (`minutes`, `following_minutes`, `count`) sont **vides**. `count` vaut 0
  seulement quand aucun passage n’arrive, ni suivi ni prévu. Quand les passages sont
  inconnus, ou que la ligne demandée peut manquer à la liste, l’action échoue et ne donne
  aucune valeur. Dans tous ces cas, la condition « `count` = 0 » est fausse.
- **Lire l’état d’une ligne** : renvoie l’état, l’alerte de service et
  `normal` (vrai ou faux).

## Dépannage

| Message ou symptôme                                                                                | Que faire                                                                                                                                                                  |
| -------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| « renseignez l’adresse de votre maison »                                                           | _Paramètres → Maisons_ : placez la maison sur la carte, puis enregistrez de nouveau la configuration.                                                                      |
| « Gladys n’a pas partagé la position de votre maison »                                             | Réinstallez l’intégration et acceptez l’accès à la position, ou tapez des numéros d’arrêt.                                                                                 |
| Rien dans l’onglet Découverte                                                                      | Lisez le message de la page de configuration : il dit ce qui manque.                                                                                                       |
| « Arrêt inconnu : vérifiez son numéro », « L’arrêt … n’est pas dans la liste des arrêts Brisbane » | Vérifiez le numéro sur le panneau. Un arrêt tout neuf arrive avec la version suivante de l’intégration.                                                                    |
| « Brisbane a mal répondu ces derniers temps : prochain essai dans … »                              | Rien à faire : l’intégration réessaie seule à ce moment ; les arrêts affichent les horaires prévus en attendant, les lignes `Inconnu`.                                     |
| « … n’est plus publié à son adresse »                                                              | Le flux a été déplacé ou retiré : jusqu’à son retour ou une nouvelle version, les arrêts affichent les horaires prévus (**~**) et les lignes `Inconnu`.                    |
| Un arrêt reste à 999                                                                               | Aucun passage dans les 16 prochaines heures, ni suivi ni prévu, ou un filtre de lignes qui ne correspond à aucune ligne de l’arrêt.                                        |
| « Arrêt plus desservi »                                                                            | Le réseau a supprimé, déplacé ou suspendu cet arrêt. Choisissez-en un autre avec « Chercher un arrêt » ; l'appareil remarche tout seul si l'arrêt est de nouveau desservi. |
| « Horaire indisponible »                                                                           | Transitous ne connaît pas cet arrêt pour l’instant, et aucun véhicule suivi n’arrive. Rien à faire : il est redemandé toutes les demi-heures.                              |
| « (liste incomplète) », « Le service d’horaires (Transitous) ne répond pas »                       | Rien à faire : les véhicules suivis restent affichés, et les horaires sont redemandés.                                                                                     |
| « (temps réel indisponible) »                                                                      | Rien à faire : les arrêts affichent les horaires prévus (**~**) jusqu’au retour du temps réel.                                                                             |
| La scène « Passage imminent » ne part pas                                                          | Le véhicule n’était pas suivi en direct (**~**) : prenez « Passage imminent (au choix) » et choisissez « Aussi les passages prévus, non suivis ».                          |

## Vie privée, données et licences

- La position de la maison sert seulement à chercher les arrêts proches, dans
  la liste d’arrêts livrée avec l’intégration : elle n’est envoyée nulle part.
- Données : le GTFS statique du sud-est du Queensland (la liste des arrêts,
  mise à jour à chaque version), le temps réel et les alertes de service,
  © État du Queensland (Department of Transport and Main Roads), publiés par
  Translink sous [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) et
  ses
  [Open data terms and conditions](https://www.translink.com.au/about-translink/open-data/terms-and-conditions)
  ([données ouvertes de Translink](https://www.translink.com.au/about-translink/open-data)).
  La liste des arrêts en est dérivée (numéros, noms et positions). Fournies
  sans garantie : voir l’avertissement en haut de cette page.
- Le nom, le réseau, le logo et les images Translink appartiennent à l’État
  du Queensland et ne s’emploient en public qu’avec son accord préalable (non
  demandé : aucun n’est affiché) ; cette intégration est non officielle, ni affiliée à Translink ou à l’État du
  Queensland, ni approuvée par eux.
- Horaires, directions et descriptions des arrêts :
  [Transitous](https://transitous.org/sources/), un service communautaire
  gratuit, à partir des mêmes données.
- Code de l’intégration : licence Apache 2.0.
