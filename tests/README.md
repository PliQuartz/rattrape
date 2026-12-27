# Contrôles de Rattrape

Ces contrôles sont facultatifs. Les exemples de la [notice](../README.md) se vérifient aussi directement dans le navigateur.

## Calcul

Depuis le dossier contenant `index.html`, avec Node.js récent déjà installé (version utilisée lors des essais, 24.15.0), exécutez dans PowerShell

```powershell
node --test .\tests\calcul.test.cjs
```

Les 14 tests couvrent les fichiers de référence, le passage de minuit, les minimums, les égalités, les entrées rejetées, les limites et la répartition. Un témoin indépendant avance une horloge à partir des seules durées minimales sur 5 000 programmes reproductibles. Il vérifie la faisabilité et le premier manque de temps. Les cas réalisables doivent aussi respecter chaque heure imposée, l’ordre, les bornes de durée et les totaux. Ce témoin ne tranche pas entre les répartitions réalisables.

## Parcours hors ligne sous Windows

Utilisez l’une de ces commandes selon le navigateur déjà disponible. Aucun paquet à installer.

```powershell
node .\tests\navigateur.cjs "${env:ProgramFiles}\Google\Chrome\Application\chrome.exe"
node .\tests\navigateur.cjs "${env:ProgramFiles(x86)}\Microsoft\Edge\Application\msedge.exe"
```

Le script copie les cinq fichiers de l’application dans un dossier temporaire sous `tests`. Il lance un profil neuf sans fenêtre, désactive le réseau de la page avant le chargement et utilise un canal local avec le navigateur. Il faut pouvoir écrire dans ce dossier. Les fichiers téléchargés, le profil et la copie sont retirés à la fin. L’option `--captures` conserve uniquement des images d’essai dans `tests/captures`. Les captures de même nom y sont remplacées.

Le test vérifie l’accès au programme vierge, les noms et horaires exportés, le conflit et sa correction, les modifications de lignes, les limites et l’absence de requête extérieure de la page. Il contrôle les débordements sur 15 largeurs de 320 à 1 920 pixels pour quatre états. La copie est simulée pour préserver le presse-papiers existant. Le secours manuel est ouvert et vérifié.

Un essai réussi affiche les lignes **OK** et se termine avec le code 0. Un essai automatisé ne mesure ni le temps de prise en main d’une personne ni la facilité d’usage sur un téléphone physique.
