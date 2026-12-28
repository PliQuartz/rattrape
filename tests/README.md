# Contrôles de Rattrape

Ces contrôles sont facultatifs. Les exemples de la [notice](../README.md) se vérifient aussi directement dans le navigateur.

## Calcul et fichier modifiable

Depuis le dossier contenant `index.html`, avec Node.js récent déjà installé (version utilisée lors des essais, 24.15.0), exécutez dans PowerShell

```powershell
node --test .\tests\calcul.test.cjs .\tests\programme.test.cjs
```

Les 14 tests couvrent les fichiers de référence, le passage de minuit, les minimums, les égalités, les entrées rejetées, les limites et la répartition. Un témoin indépendant avance une horloge à partir des seules durées minimales sur 5 000 programmes reproductibles. Il vérifie la faisabilité et le premier manque de temps. Les cas réalisables doivent aussi respecter chaque heure imposée, l’ordre, les bornes de durée et les totaux. Ce témoin ne tranche pas entre les répartitions réalisables.

Les 12 tests de reprise ajoutent un aller-retour sur les exemples, un atelier de gravure, 720 cas autour de minuit et des fichiers inadaptés. Ils contrôlent notamment qu’un minimum laissé vide reste vide quand la durée change.

Le [fichier de gravure](../exemples/gravure.json) illustre le format. L’objet racine contient exactement `format` (« rattrape »), `schema` (entier 1), `start`, `end` (heures HH:MM), `tomorrow` (booléen) et `items` (1 à 40 lignes ordonnées). Chaque ligne contient `label` (texte), `duration` (minutes entières), `min` (minutes ou null) et `fixed` (heure ou null). L’enregistrement normalise les heures, les nombres et les espaces aux extrémités des noms. Le lecteur traite les champs comme des données et vérifie la faisabilité avec le moteur de calcul avant tout remplacement.

## Parcours hors ligne sous Windows

Utilisez l’une de ces commandes selon le navigateur déjà disponible. Aucun paquet à installer.

```powershell
node .\tests\navigateur.cjs "${env:ProgramFiles}\Google\Chrome\Application\chrome.exe"
node .\tests\navigateur.cjs "${env:ProgramFiles(x86)}\Microsoft\Edge\Application\msedge.exe"
```

Le script copie les six fichiers de l’application dans un dossier temporaire sous `tests`. Il lance un profil neuf sans fenêtre, désactive le réseau de la page avant le chargement et utilise un canal local avec le navigateur. Il faut pouvoir écrire dans ce dossier. Les fichiers téléchargés, les profils et la copie sont retirés à la fin. L’option `--captures` conserve uniquement des images d’essai dans `tests/captures`. Les captures de même nom y sont remplacées.

Le test vérifie l’accès au programme vierge, les noms et horaires exportés, le conflit et sa correction, les modifications de lignes, les limites et l’absence de requête extérieure de la page. Il contrôle les débordements sur 15 largeurs de 320 à 1 920 pixels pour cinq états. La copie est simulée pour préserver le presse-papiers existant. Le secours manuel est ouvert et vérifié.

Le même script appelle `reprise.cjs`. Il saisit les quatre lignes du programme fictif, attend la fin des téléchargements et ferme le navigateur. Un second profil neuf rouvre les fichiers. Les champs et le TXT d’origine sont comparés. Le test change 17 en 24, vérifie le départ de 13:40 et la nouvelle copie, annule un remplacement et refuse sept fichiers sans perdre les saisies. Les contrôles couvrent aussi une confirmation rouverte immédiatement après annulation, une lecture tardive, un retrait annulé après un refus et les heures fixes du lendemain. Pour refaire ce parcours sans outil de test, suivre [Reprendre un atelier](../README.md#reprendre-un-atelier).

Enfin, `confirmation.cjs` recrée deux paires de fichiers de même nom dans des répertoires distincts et vérifie les textes affichés et la description accessible de la confirmation.

- À 360 px, les ateliers de reliure finissent à 19:15 ou 19:11 pour une même limite à 19:15. Deux annulations doivent conserver la reprise saisie à 18:14. Après ouverture du second, la démonstration reste à 18:45.
- Les cartes nord et sud finissent toutes deux à 00:10 le lendemain. La deuxième séquence les distingue. À 320 px, le test ouvre le détail au clavier et vérifie la durée prévue, le minimum et le début fixe de minuit. Il contrôle aussi la visibilité des commandes en paysage à 568 × 320. Les fichiers enregistrés après ouverture sont comparés octet par octet aux fichiers choisis.
- La fin calculée passe de 23:59 à 00:00 puis à 00:01 pour une limite à 00:10 le lendemain. Le test compare la confirmation, le message d’ouverture et l’horaire.
- À 320 × 480, deux programmes diffèrent seulement à la ligne 40. Le test atteint cette ligne au clavier, annule et vérifie que la liste suivante repart en haut. Il refuse aussi un schéma inconnu. Les champs et l’horaire doivent rester intacts.
- Les deux variantes de gravure présentent les mêmes horaires. Le détail doit distinguer 17 de 24 minutes. Pour l’ensemble de ces essais de confirmation, le navigateur ne doit signaler que les deux téléchargements demandés.

Les sélections de fichier sont pilotées par le navigateur. Les téléchargements contrôlés utilisent des dossiers distincts. Ce test ne prédit pas le traitement des noms identiques dans votre dossier de téléchargements.

Un essai réussi affiche les lignes **OK** et se termine avec le code 0. Un essai automatisé ne mesure ni le temps de prise en main d’une personne ni la facilité d’usage sur un téléphone physique.
